"use client";

import { useState } from "react";

export type DirectoryMember = {
  id: string;
  name: string;
  role: string;
  isExecutive: boolean;
  university: string;
  degree: string;
  interests: string[];
  email: string;
  phone: string;
  photoUrl: string | null;
  linkedinUrl?: string;
};

// SAMPLE profiles and positions only: replace with your actual approved members.
// Example photoUrl: "/images/members/amaya.jpg"
// Put that photo in public/images/members/amaya.jpg.
const sampleMembers: DirectoryMember[] = [
  { id: "demo-1", name: "Amaya Perera", role: "President", isExecutive: true,
    university: "University of Moratuwa", degree: "Civil Engineering", interests: ["Structures"],
    email: "amaya@example.com", phone: "", photoUrl: null },
  { id: "demo-2", name: "Kavindu Silva", role: "Secretary", isExecutive: true,
    university: "University of Ruhuna", degree: "Electrical Engineering", interests: ["Power systems"],
    email: "kavindu@example.com", phone: "", photoUrl: null },
  { id: "demo-3", name: "Nethmi Fernando", role: "Treasurer", isExecutive: true,
    university: "University of Colombo", degree: "Information Technology", interests: ["Data analytics"],
    email: "nethmi@example.com", phone: "", photoUrl: null },
  { id: "demo-4", name: "Dinuka Jayasinghe", role: "Chief Organiser", isExecutive: true,
    university: "University of Peradeniya", degree: "Mechanical Engineering", interests: ["Manufacturing"],
    email: "dinuka@example.com", phone: "", photoUrl: null },
  { id: "demo-5", name: "Sachini Wijesinghe", role: "Director of IT", isExecutive: true,
    university: "University of Ruhuna", degree: "Computer Engineering", interests: ["Web development"],
    email: "sachini@example.com", phone: "", photoUrl: null },
  { id: "demo-6", name: "Pasindu Fernando", role: "Student member", isExecutive: false,
    university: "University of Ruhuna", degree: "Computer Engineering", interests: ["AI", "Cybersecurity"],
    email: "pasindu@example.com", phone: "", photoUrl: null },
  { id: "demo-7", name: "Tharuka Perera", role: "Student member", isExecutive: false,
    university: "University of Moratuwa", degree: "Mechanical Engineering", interests: ["Robotics"],
    email: "tharuka@example.com", phone: "", photoUrl: null },
  { id: "demo-8", name: "Isuru Senanayake", role: "Student member", isExecutive: false,
    university: "University of Peradeniya", degree: "Civil Engineering", interests: ["Structures"],
    email: "isuru@example.com", phone: "", photoUrl: null },
];

export type DirectoryFilters = {
  name: string;
  university: string;
  degree: string;
  specialization: string;
};

const emptyFilters: DirectoryFilters = {
  name: "", university: "", degree: "", specialization: "",
};

const filterFields = [
  { key: "name", label: "Name", placeholder: "Enter member name…" },
  { key: "university", label: "University", placeholder: "Enter university…" },
  { key: "degree", label: "Degree", placeholder: "Enter degree…" },
  { key: "specialization", label: "Specialization", placeholder: "e.g. AI or Robotics…" },
] as const;

export function filterDirectory(members: DirectoryMember[], filters: DirectoryFilters) {
  if (!Object.values(filters).some((value) => value.trim())) {
    return members.filter((member) => member.isExecutive);
  }
  const matches = (value: string, query: string) =>
    query.trim().toLowerCase().split(/\s+/).filter(Boolean)
      .every((word) => value.toLowerCase().includes(word));
  return members.filter((member) =>
    matches(member.name, filters.name) &&
    matches(member.university, filters.university) &&
    matches(member.degree, filters.degree) &&
    matches(member.interests.join(" "), filters.specialization)
  );
}

export default function MemberDirectory({
  members = sampleMembers,
}: {
  members?: DirectoryMember[];
}) {
  const [filters, setFilters] = useState<DirectoryFilters>(emptyFilters);
  const searching = Object.values(filters).some((value) => value.trim().length > 0);
  const visibleMembers = filterDirectory(members, filters);

  return (
    <section className="space-y-6">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="h-1.5 bg-[#ead19a]" />
        <div className="p-5 md:p-7">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9a6500]">OAEG Student Chapter</p>
          <h2 className="mt-2 text-3xl font-bold text-[#681b18]">Member directory</h2>
          <p className="mt-2 text-slate-600">Meet the executive board or search for a fellow member.</p>

          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {filterFields.map((field) => (
              <div key={field.key}>
                <label htmlFor={`directory-${field.key}`} className="mb-2 block text-sm font-semibold text-slate-700">
                  {field.label}
                </label>
                <input
                  id={`directory-${field.key}`}
                  type="search"
                  value={filters[field.key]}
                  onChange={(event) => setFilters((current) => ({ ...current, [field.key]: event.target.value }))}
                  placeholder={field.placeholder}
                  aria-describedby="directory-search-hint"
                  className="w-full min-w-0 rounded-xl border border-slate-300 bg-[#faf9f6] px-4 py-3.5 text-sm outline-none placeholder:text-slate-400 focus:border-[#702216] focus:ring-2 focus:ring-[#702216]/15"
                />
              </div>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            {searching && (
              <button type="button" onClick={() => setFilters(emptyFilters)} className="rounded-lg px-3 py-2 text-sm font-semibold text-[#702216] hover:bg-[#f2e8d7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#702216]">
                Clear filters
              </button>
            )}
          </div>
        </div>
      </div>

            <div className="w-full text-center">
            <h1 className="text-4xl font-bold text-slate-900">
                {searching ? "Search results" : "Meet the Team"}
            </h1>

            {!searching && (
                <p className="mt-3 text-lg text-slate-600">
                The dedicated executive committee board members leading the guild
                </p>
            )}
            </div>

      {visibleMembers.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {visibleMembers.map((member) => <MemberCard key={`${member.id}-${member.photoUrl ?? "none"}`} member={member} />)}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <p className="font-semibold text-slate-800">{searching ? "No matching members" : "Executive board details are not available yet"}</p>
          <p className="mt-2 text-sm text-slate-500">{searching ? "Try changing or clearing one of your filters." : "You can still search for other members above."}</p>
          {searching && <button type="button" onClick={() => setFilters(emptyFilters)} className="mt-4 rounded-lg border border-[#702216] px-4 py-2 text-sm font-medium text-[#702216] hover:bg-[#fbf5e8]">Back to executive board</button>}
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
      (url.hostname === "linkedin.com" || url.hostname.endsWith(".linkedin.com"))
      ? url.href : null;
  } catch { return null; }
}

function MemberCard({ member }: { member: DirectoryMember }) {
  const [photoFailed, setPhotoFailed] = useState(false);
  const initials = member.name.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase();
  const linkedin = linkedInHref(member.linkedinUrl);
  return (
    <article className="flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-shadow hover:shadow-md">
      <div className="relative aspect-[4/3] overflow-hidden bg-[#eee5d4]">
        {member.photoUrl && !photoFailed ? (
          // Native image loading supports both local photos and storage URLs.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={member.photoUrl} alt={`${member.name}'s profile photo`} loading="lazy" onError={() => setPhotoFailed(true)} className="h-full w-full object-cover object-top" />
        ) : (
          <div className="flex h-full items-center justify-center bg-gradient-to-br from-[#f5eddd] to-[#dfc89c]">
            <span aria-hidden="true" className="grid h-24 w-24 place-items-center rounded-full border border-[#702216]/10 bg-white/60 text-3xl font-semibold text-[#702216]">{initials}</span>
          </div>
        )}
        {linkedin && <a href={linkedin} target="_blank" rel="noopener noreferrer" aria-label={`${member.name} on LinkedIn (opens in new tab)`} className="absolute right-0 top-0 grid h-11 w-11 place-items-center rounded-bl-xl bg-[#ead19a] font-bold text-[#702216] hover:bg-[#e0c182]">in</a>}
      </div>
      <div className="bg-[#702216] px-4 py-4 text-center text-white">
        <h4 className="text-lg font-bold">{member.name}</h4>
        <p className="mt-1 text-sm text-[#f0dcae]">{member.role}</p>
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4 text-sm">
        <div><p className="font-medium text-slate-800">{member.university}</p><p className="mt-1 text-slate-500">{member.degree}</p></div>
        {member.interests.length > 0 && <div className="flex flex-wrap gap-1.5">{member.interests.map((interest) => <span key={interest} className="rounded-full bg-[#f7f4ed] px-2.5 py-1 text-xs text-slate-600">{interest}</span>)}</div>}
        {(member.email || member.phone) && <div className="mt-auto space-y-1 border-t border-slate-100 pt-3">
          {member.email && <a href={`mailto:${member.email}`} className="block break-all text-[#702216] hover:underline">{member.email}</a>}
          {member.phone && <a href={`tel:${member.phone.replace(/[^\d+]/g, "")}`} className="block text-slate-600 hover:underline">{member.phone}</a>}
        </div>}
      </div>
    </article>
  );
}

