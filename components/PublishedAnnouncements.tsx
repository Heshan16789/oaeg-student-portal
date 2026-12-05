"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { createClient } from "../lib/supabase/client";

type Announcement = {
  id: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  cover_image: string | null;
  published_at: string | null;
};

export default function PublishedAnnouncements() {
  const [items, setItems] = useState<Announcement[]>([]);
  const [images, setImages] = useState<Record<string, string>>({});
  const [expanded, setExpanded] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      const supabase = createClient();
      const { data, error: queryError } = await supabase
        .from("announcements")
        .select("id,title,excerpt,content,category,cover_image,published_at")
        .eq("status", "published")
        .order("published_at", { ascending: false });
      if (!active) return;
      if (queryError) setError("Unable to load announcements right now.");
      else {
        const rows = (data ?? []) as Announcement[];
        setItems(rows);
        const signed: Record<string, string> = {};
        await Promise.all(rows.map(async row => {
          if (!row.cover_image) return;
          const { data: file } = await supabase.storage.from("announcement-images").createSignedUrl(row.cover_image, 3600);
          if (file?.signedUrl) signed[row.id] = file.signedUrl;
        }));
        if (active) setImages(signed);
      }
      setLoading(false);
    }
    void load();
    return () => { active = false; };
  }, []);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div><h2 className="text-xl font-bold">Latest from OAEG</h2><p className="mt-1 text-sm text-slate-500">News, events and opportunities from the Student Chapter.</p></div>
        <span className="text-xs font-semibold uppercase tracking-wider text-[#9a6a13]">Stay connected</span>
      </div>
      {loading ? <p className="py-8 text-center text-sm text-slate-500">Loading latest updates...</p> : error ? <p role="alert" className="py-6 text-sm text-red-700">{error}</p> : items.length === 0 ? <div className="py-10 text-center"><p className="font-semibold text-slate-700">No announcements yet</p><p className="mt-1 text-sm text-slate-500">New OAEG updates will appear here when published.</p></div> : <div className="mt-5 grid gap-5 lg:grid-cols-2">
        {items.map(item => <article key={item.id} className="overflow-hidden rounded-xl border border-slate-200">
          {images[item.id] && <Image src={images[item.id]} alt="" width={1000} height={560} unoptimized className="h-52 w-full object-cover" />}
          <div className="p-5">
            <div className="flex flex-wrap items-center justify-between gap-2"><span className="rounded-full bg-[#f8e6e4] px-3 py-1 text-xs font-semibold text-[#8d211b]">{item.category}</span><time className="text-xs text-slate-500">{item.published_at ? new Date(item.published_at).toLocaleDateString() : ""}</time></div>
            <h3 className="mt-3 text-xl font-bold text-slate-900">{item.title}</h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">{item.excerpt}</p>
            {expanded === item.id && <div className="mt-4 whitespace-pre-wrap border-t border-slate-100 pt-4 text-sm leading-7 text-slate-700">{item.content}</div>}
            <button type="button" onClick={() => setExpanded(current => current === item.id ? null : item.id)} className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-[#9a6a13] hover:text-[#702216]">{expanded === item.id ? "Show less" : "Read More"} <span aria-hidden="true">→</span></button>
          </div>
        </article>)}
      </div>}
    </section>
  );
}
