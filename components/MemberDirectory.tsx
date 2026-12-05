

"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export type DirectoryMember = {
  id: string;
  name: string;
  role: string;
  isExecutive: boolean;
  university: string;
  degree: string;
  studyYear: string;
  interests: string[];
  email: string;
  phone: string;
  photoUrl: string | null;
  linkedinUrl?: string;
};

export type DirectoryFilters = {
  name: string;
  university: string;
  degree: string;
  specialization: string;
};

const emptyFilters: DirectoryFilters = {
  name: "",
  university: "",
  degree: "",
  specialization: "",
};

const filterFields = [
  { key: "name", label: "Name", placeholder: "Enter member name…" },
  { key: "university", label: "University", placeholder: "Enter university…" },
  { key: "degree", label: "Degree", placeholder: "Enter degree…" },
  {
    key: "specialization",
    label: "Specialization",
    placeholder: "e.g. AI or Robotics…",
  },
] as const;

type MemberDirectoryRow = {
  user_id: string;
  display_name: string | null;
  university: string | null;
  degree: string | null;
  study_year: string | null;
  specializations: string[] | null;
  photo_path: string | null;
  linkedin_url: string | null;
  email: string | null;
  phone: string | null;
};

export function filterDirectory(
  members: DirectoryMember[],
  filters: DirectoryFilters
) {
  const matches = (value: string, query: string) =>
    query
      .trim()
      .toLowerCase()
      .split(/\s+/)
      .filter(Boolean)
      .every((word) => value.toLowerCase().includes(word));

  return members.filter(
    (member) =>
      matches(member.name, filters.name) &&
      matches(member.university, filters.university) &&
      matches(member.degree, filters.degree) &&
      matches(member.interests.join(" "), filters.specialization)
  );
}

export default function MemberDirectory() {
  const [supabase] = useState(() => createClient());

  const [members, setMembers] = useState<DirectoryMember[]>([]);
  const [filters, setFilters] = useState<DirectoryFilters>(emptyFilters);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadMembers() {
      setLoading(true);
      setError(null);

      const { data, error: fetchError } = await supabase
        .from("member_directory")
        .select(
          "user_id, display_name, university, degree, study_year, specializations, photo_path, linkedin_url, email, phone"
        )
        .order("display_name", { ascending: true })
        .returns<MemberDirectoryRow[]>();

      if (fetchError) {
        console.error("Member directory error:", fetchError);
        setError("Unable to load the member directory.");
        setLoading(false);
        return;
      }

      const directoryRows: MemberDirectoryRow[] = data ?? [];

      const membersWithPhotos = await Promise.all(
        directoryRows.map(async (member) => {
          let photoUrl: string | null = null;

          if (member.photo_path) {
            const { data: photoData, error: photoError } =
              await supabase.storage
                .from("member-photos")
                .createSignedUrl(member.photo_path, 3600);

            if (photoError) {
              console.error("Member photo error:", photoError);
            }

            photoUrl = photoData?.signedUrl ?? null;
          }

          return {
            id: member.user_id,
            name: member.display_name || "OAEG Member",
            role: "Student Member",
            isExecutive: false,
            university: member.university || "Not specified",
            degree: member.degree || "Not specified",
            studyYear: member.study_year || "",
            interests: member.specializations ?? [],
            email: member.email || "",
            phone: member.phone || "",
            photoUrl,
            linkedinUrl: member.linkedin_url ?? undefined,
          };
        })
      );

      setMembers(membersWithPhotos);
      setLoading(false);
    }

    loadMembers();
  }, [supabase]);

  const searching = Object.values(filters).some((value) =>
    value.trim().length > 0
  );

  const visibleMembers = filterDirectory(members, filters);

  return (
    <section className="space-y-6">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="h-1.5 bg-[#ead19a]" />

        <div className="p-5 md:p-7">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9a6500]">
            OAEG Student Chapter
          </p>

          <h2 className="mt-2 text-3xl font-bold text-[#681b18]">
            Member directory
          </h2>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {filterFields.map((field) => (
              <div key={field.key}>
                <label
                  htmlFor={`directory-${field.key}`}
                  className="mb-2 block text-sm font-semibold text-slate-700"
                >
                  {field.label}
                </label>

                <input
                  id={`directory-${field.key}`}
                  type="search"
                  value={filters[field.key]}
                  onChange={(event) =>
                    setFilters((current) => ({
                      ...current,
                      [field.key]: event.target.value,
                    }))
                  }
                  placeholder={field.placeholder}
                  className="w-full min-w-0 rounded-xl border border-slate-300 bg-[#faf9f6] px-4 py-3.5 text-sm outline-none placeholder:text-slate-400 focus:border-[#702216] focus:ring-2 focus:ring-[#702216]/15"
                />
              </div>
            ))}
          </div>

          {searching && (
            <button
              type="button"
              onClick={() => setFilters(emptyFilters)}
              className="mt-3 rounded-lg px-3 py-2 text-sm font-semibold text-[#702216] hover:bg-[#f2e8d7]"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      <div className="w-full text-center">
        <h1 className="text-4xl font-bold text-slate-900">
          {searching ? "Search results" : "Meet the Members"}
        </h1>

        {!searching && (
          <p className="mt-3 text-lg text-slate-600">
            Meet the members of the guild
          </p>
        )}
      </div>

      {loading ? (
        <p className="py-12 text-center text-slate-500">
          Loading members...
        </p>
      ) : error ? (
        <p className="rounded-xl bg-red-50 p-5 text-center text-red-700">
          {error}
        </p>
      ) : visibleMembers.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {visibleMembers.map((member) => (
            <MemberCard key={member.id} member={member} />
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <p className="font-semibold text-slate-800">
            {searching
              ? "No matching members"
              : "No member profiles available yet"}
          </p>

          <p className="mt-2 text-sm text-slate-500">
            {searching
              ? "Try changing or clearing one of your filters."
              : "Approved members will appear here once they complete their directory profiles."}
          </p>
        </div>
      )}
    </section>
  );
}

function linkedInHref(value?: string) {
  if (!value) return null;

  try {
    const url = new URL(value);

    return url.protocol === "https:" &&
      (url.hostname === "linkedin.com" ||
        url.hostname.endsWith(".linkedin.com"))
      ? url.href
      : null;
  } catch {
    return null;
  }
}

function MemberCard({ member }: { member: DirectoryMember }) {
  const [photoFailed, setPhotoFailed] = useState(false);

  const initials = member.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join("")
    .toUpperCase();

  const linkedin = linkedInHref(member.linkedinUrl);

  return (
    <article className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md">
      <div className="relative aspect-[4/3] overflow-hidden bg-[#eee5d4]">
        {member.photoUrl && !photoFailed ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={member.photoUrl}
            alt={`${member.name}'s profile photo`}
            loading="lazy"
            onError={() => setPhotoFailed(true)}
            className="h-full w-full object-cover object-top"
          />
        ) : (
          <div className="flex h-full items-center justify-center bg-gradient-to-br from-[#f5eddd] to-[#dfc89c]">
            <span className="grid h-24 w-24 place-items-center rounded-full border border-[#702216]/10 bg-white/60 text-3xl font-semibold text-[#702216]">
              {initials}
            </span>
          </div>
        )}

        {linkedin && (
          <a
            href={linkedin}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${member.name} on LinkedIn (opens in new tab)`}
            className="absolute right-0 top-0 grid h-11 w-11 place-items-center rounded-bl-xl bg-[#ead19a] font-bold text-[#702216] hover:bg-[#e0c182]"
          >
            in
          </a>
        )}
      </div>

      <div className="bg-[#702216] px-4 py-4 text-center text-white">
        <h4 className="text-lg font-bold">{member.name}</h4>
        <p className="mt-1 text-sm text-[#f0dcae]">{member.role}</p>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4 text-sm">
        <div>
          <p className="font-medium text-slate-800">{member.university}</p>
          <p className="mt-1 text-slate-500">{member.degree}</p>

          {member.studyYear && (
            <p className="mt-1 text-xs text-slate-500">
              {member.studyYear}
            </p>
          )}
        </div>

        {member.interests.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {member.interests.map((interest) => (
              <span
                key={interest}
                className="rounded-full bg-[#f7f4ed] px-2.5 py-1 text-xs text-slate-600"
              >
                {interest}
              </span>
            ))}
          </div>
        )}

        {(member.email || member.phone) && (
          <div className="mt-1 space-y-2 border-t border-slate-200 pt-3">
            {member.email && (
              <div className="flex items-start gap-2">
                <span className="font-semibold text-[#702216]">Email:</span>
                <a
                  href={`mailto:${member.email}`}
                  className="break-all text-slate-600 hover:text-[#702216] hover:underline"
                >
                  {member.email}
                </a>
              </div>
            )}

            {member.phone && (
              <div className="flex items-start gap-2">
                <span className="font-semibold text-[#702216]">Phone:</span>
                <a
                  href={`tel:${member.phone}`}
                  className="text-slate-600 hover:text-[#702216] hover:underline"
                >
                  {member.phone}
                </a>
              </div>
            )}
          </div>
        )}
      </div>
    </article>
  );
}



