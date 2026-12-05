"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Image from "next/image";
import { createClient } from "../lib/supabase/client";

type AnnouncementCategory =
  | "NEWS"
  | "EVENT"
  | "OPPORTUNITY"
  | "MEMBERSHIP"
  | "ANNOUNCEMENT";

type AnnouncementForm = {
  title: string;
  excerpt: string;
  content: string;
  category: AnnouncementCategory;
  status: "draft" | "published";
};

type Announcement = {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  category: AnnouncementCategory;
  cover_image: string | null;
  status: "draft" | "published";
  published_at: string | null;
  created_at: string;
};

const emptyForm: AnnouncementForm = {
  title: "",
  excerpt: "",
  content: "",
  category: "NEWS",
  status: "draft" as "draft" | "published",
};

const categories: AnnouncementCategory[] = [
  "NEWS",
  "EVENT",
  "OPPORTUNITY",
  "MEMBERSHIP",
  "ANNOUNCEMENT",
];

function makeSlug(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export default function AnnouncementManager() {
  const [items, setItems] = useState<Announcement[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const supabase = createClient();
    const { data, error: queryError } = await supabase
      .from("announcements")
      .select("*")
      .order("created_at", { ascending: false });
    if (queryError) setError(queryError.message);
    else setItems((data ?? []) as Announcement[]);
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  function startEdit(item: Announcement) {
    setEditingId(item.id);
    setForm({
      title: item.title,
      excerpt: item.excerpt,
      content: item.content,
      category: item.category,
      status: item.status,
    });
    setImageFile(null);
    setImagePreview(null);
    setMessage("");
    setError("");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function resetForm() {
    setEditingId(null);
    setForm(emptyForm);
    setImageFile(null);
    setImagePreview(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setMessage("");
    const supabase = createClient();

    try {
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError || !authData.user) throw new Error("Your session has expired. Please sign in again.");

      let coverImage: string | null = null;
      if (imageFile) {
        if (!["image/jpeg", "image/png", "image/webp"].includes(imageFile.type)) {
          throw new Error("Use a JPEG, PNG, or WebP cover image.");
        }
        if (imageFile.size > 5 * 1024 * 1024) throw new Error("Cover image must be 5 MB or smaller.");
        const extension = imageFile.name.split(".").pop()?.toLowerCase() || "jpg";
        const path = `${authData.user.id}/${crypto.randomUUID()}.${extension}`;
        const { error: uploadError } = await supabase.storage
          .from("announcement-images")
          .upload(path, imageFile, { contentType: imageFile.type, upsert: false });
        if (uploadError) throw uploadError;
        coverImage = path;
      }

      const payload = {
        title: form.title.trim(),
        slug: `${makeSlug(form.title)}-${editingId ? editingId.slice(0, 8) : crypto.randomUUID().slice(0, 8)}`,
        excerpt: form.excerpt.trim(),
        content: form.content.trim(),
        category: form.category,
        status: form.status,
        cover_image: coverImage,
        published_at: form.status === "published" ? new Date().toISOString() : null,
        created_by: authData.user.id,
      };

      const result = editingId
        ? await supabase.from("announcements").update({
            title: payload.title,
            slug: payload.slug,
            excerpt: payload.excerpt,
            content: payload.content,
            category: payload.category,
            status: payload.status,
            ...(coverImage ? { cover_image: coverImage } : {}),
            published_at: form.status === "published" ? new Date().toISOString() : null,
          }).eq("id", editingId)
        : await supabase.from("announcements").insert(payload);

      if (result.error) throw result.error;
      setMessage(form.status === "published" ? "Announcement published." : "Draft saved.");
      resetForm();
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save announcement.");
    } finally {
      setSaving(false);
    }
  }

  async function changeStatus(item: Announcement, status: "draft" | "published") {
    setError("");
    const { error: updateError } = await createClient()
      .from("announcements")
      .update({
        status,
        published_at: status === "published" ? new Date().toISOString() : null,
      })
      .eq("id", item.id);
    if (updateError) setError(updateError.message);
    else {
      setMessage(status === "published" ? "Announcement published." : "Announcement unpublished.");
      await load();
    }
  }

  async function remove(item: Announcement) {
    if (!window.confirm(`Delete "${item.title}"? This cannot be undone.`)) return;
    const { error: deleteError } = await createClient()
      .from("announcements")
      .delete()
      .eq("id", item.id);
    if (deleteError) setError(deleteError.message);
    else { setMessage("Announcement deleted."); await load(); }
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#9a6a13]">Content management</p>
        <h2 className="mt-2 text-3xl font-bold text-[#681b18]">Announcements</h2>
        <p className="mt-1 text-slate-600">Publish news, events and opportunities for approved OAEG members.</p>
      </header>

      {message && <p role="status" className="rounded-xl bg-green-50 p-3 text-sm text-green-800">{message}</p>}
      {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <form onSubmit={handleSubmit} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-xl font-bold">{editingId ? "Edit announcement" : "Create announcement"}</h3>
          {editingId && <button type="button" onClick={resetForm} className="text-sm font-semibold text-slate-500 hover:text-slate-900">Cancel editing</button>}
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="space-y-1 text-sm font-medium">Title
            <input required maxLength={180} value={form.title} onChange={e => setForm(v => ({ ...v, title: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2.5 outline-none focus:border-[#702216]" placeholder="What it takes to be a CEO" />
          </label>
          <label className="space-y-1 text-sm font-medium">Category
            <select
              value={form.category}
              onChange={e =>
                setForm(v => ({
                  ...v,
                  category: e.target.value as AnnouncementCategory,
                }))
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2.5"
            >
              {categories.map(category => <option key={category}>{category}</option>)}
            </select>
          </label>
        </div>
        <label className="block space-y-1 text-sm font-medium">Short description
          <textarea required maxLength={400} rows={2} value={form.excerpt} onChange={e => setForm(v => ({ ...v, excerpt: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2.5" placeholder="A short summary shown on the dashboard..." />
        </label>
        <label className="block space-y-1 text-sm font-medium">Full article
          <textarea required rows={9} value={form.content} onChange={e => setForm(v => ({ ...v, content: e.target.value }))} className="w-full rounded-lg border border-slate-300 px-3 py-2.5" placeholder="Write the complete announcement or article here. Separate paragraphs with blank lines." />
        </label>
        <div className="grid gap-4 md:grid-cols-2 md:items-end">
          <label className="block space-y-1 text-sm font-medium">Cover image (optional, max 5 MB)
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => {
              const file = e.target.files?.[0] ?? null;
              setImageFile(file);
              setImagePreview(file ? URL.createObjectURL(file) : null);
            }} className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-[#f2e8d7] file:px-3 file:py-2 file:font-semibold file:text-[#702216]" />
          </label>
          <label className="block space-y-1 text-sm font-medium">Publication status
            <select value={form.status} onChange={e => setForm(v => ({ ...v, status: e.target.value as "draft" | "published" }))} className="w-full rounded-lg border border-slate-300 px-3 py-2.5">
              <option value="draft">Save as draft</option><option value="published">Publish now</option>
            </select>
          </label>
        </div>
        {imagePreview && <Image src={imagePreview} alt="Cover preview" width={900} height={420} unoptimized className="max-h-56 w-full rounded-xl object-cover" />}
        <div className="flex flex-wrap gap-3">
          <button disabled={saving} className="rounded-lg bg-[#702216] px-5 py-3 text-sm font-semibold text-white hover:bg-[#59190f] disabled:opacity-60">{saving ? "Saving..." : editingId ? "Save changes" : form.status === "published" ? "Publish announcement" : "Save draft"}</button>
          {!editingId && <button type="button" onClick={() => setForm(emptyForm)} className="rounded-lg border border-slate-300 px-5 py-3 text-sm font-semibold">Clear</button>}
        </div>
      </form>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-5"><h3 className="text-xl font-bold">All announcements</h3><p className="mt-1 text-sm text-slate-500">Drafts are visible only to administrators.</p></div>
        {loading ? <p className="p-8 text-center text-slate-500">Loading announcements...</p> : items.length === 0 ? <p className="p-8 text-center text-slate-500">No announcements yet. Create your first one above.</p> : <div className="divide-y divide-slate-100">
          {items.map(item => <article key={item.id} className="flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-[#f8e6e4] px-3 py-1 text-xs font-semibold text-[#8d211b]">{item.category}</span><span className={`rounded-full px-3 py-1 text-xs font-semibold ${item.status === "published" ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"}`}>{item.status}</span></div><h4 className="mt-2 font-bold">{item.title}</h4><p className="mt-1 line-clamp-2 text-sm text-slate-600">{item.excerpt}</p><p className="mt-2 text-xs text-slate-400">{new Date(item.created_at).toLocaleString()}</p></div>
            <div className="flex shrink-0 flex-wrap gap-2"><button onClick={() => startEdit(item)} className="rounded-lg border px-3 py-2 text-sm font-semibold hover:bg-slate-50">Edit</button><button onClick={() => void changeStatus(item, item.status === "published" ? "draft" : "published")} className="rounded-lg border px-3 py-2 text-sm font-semibold hover:bg-slate-50">{item.status === "published" ? "Unpublish" : "Publish"}</button><button onClick={() => void remove(item)} className="rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-700 hover:bg-red-50">Delete</button></div>
          </article>)}
        </div>}
      </section>
    </div>
  );
}
