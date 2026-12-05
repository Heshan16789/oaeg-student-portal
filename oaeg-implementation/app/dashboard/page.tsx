"use client";

import { useEffect, useState, type ChangeEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../lib/supabase/client";
import Image from "next/image";
import MemberDirectory from "../../components/MemberDirectory";

type Section =
  | "Dashboard"
  | "My profile"
  | "Member directory"
  | "My contributions";

const profile = {
  fullName: "Heshan Warnasiri",
  initialsName: "Not provided",
  preferredName: "Heshan",
  mobile: "Not provided",
  schoolAdmissionNumber: "Not provided",
  alYear: "Not provided",
  membershipId: "OAEG-ST-001",
  university: "University of Ruhuna",
  degree: "Computer Engineering",
  studyYear: "Not provided",
  specializations: "Not provided",
  email: "heshan@example.com",
  membershipStatus: "Active",
};

const navigation: { label: Section; icon: string }[] = [
  { label: "Dashboard", icon: "home" },
  { label: "My profile", icon: "user" },
  { label: "Member directory", icon: "users" },
  { label: "My contributions", icon: "file" },
];

const announcements = [
  {
    category: "MEMBERSHIP",
    title: "Welcome to the OAEG Student Portal",
    message:
      "Use the portal to keep your profile up to date and stay connected with OAEG members.",
    date: "17 Oct 2026",
  },
  {
    category: "EVENT",
    title: "Student Chapter Meetup",
    message: "More details about the meetup will be shared soon.",
    date: "Date to be announced",
  },
  {
    category: "ANNOUNCEMENT",
    title: "Call for Student Contributors",
    message:
      "Share articles, project highlights, or experiences for an upcoming newsletter.",
    date: "Coming soon",
  },
];

const contributions = [
  {
    event: "Career Guidance Session",
    role: "Participant",
    date: "June 2026",
  },
];

export default function DashboardPage() {
  const [section, setSection] = useState<Section>("Dashboard");
  const [profilePicture, setProfilePicture] = useState<string | null>(null);
  const [accessChecked, setAccessChecked] = useState(false);
  const router = useRouter();

  useEffect(() => {
    let active = true;
    async function verifyPortalAccess() {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        router.replace("/");
        return;
      }
      const { data: memberProfile, error } = await supabase
        .from("profiles")
        .select("approval_status")
        .eq("id", user.id)
        .single();
      if (error || memberProfile?.approval_status !== "approved") {
        await supabase.auth.signOut();
        router.replace("/");
        return;
      }
      if (active) setAccessChecked(true);
    }
    void verifyPortalAccess();
    return () => { active = false; };
  }, [router]);

  if (!accessChecked) {
    return <main className="flex min-h-dvh items-center justify-center bg-[#f7f6f3] text-slate-600">Checking membership access...</main>;
  }

  function handleProfilePictureChange(
    event: ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      alert("Please choose an image file.");
      event.target.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      alert("Please choose an image smaller than 2 MB.");
      event.target.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result === "string") {
        setProfilePicture(reader.result);
      }
    };

    reader.readAsDataURL(file);
  }

  return (
    <div className="min-h-screen bg-[#f7f6f3] text-slate-900">
      <div className="flex min-h-screen">
        {/* Sidebar */}
        <aside
          className="hidden w-60 shrink-0 flex-col bg-gradient-to-b from-[#67231a] to-[#421711] text-white md:flex"
        >
          <div
            className="flex h-24 items-center gap-3 border-b border-white/10 px-6"
          >
            <Image
              src="/images/oaeg-logo.png"
              alt="OAEG logo"
              width={60}
              height={60}
              className="h-14 w-14 shrink-0 rounded-full object-contain"
            />

            <div>
              <p className="font-serif text-2xl font-bold">OAEG</p>
              <p className="text-sm text-white/70">Student Portal</p>
            </div>
          </div>

          <nav className="flex-1 space-y-2 px-3 py-5">
            {navigation.map((item) => (
              <button
                key={item.label}
                onClick={() => setSection(item.label)}
                className={`flex w-full items-center gap-4 rounded-xl px-4 py-3.5 text-left transition ${
                  section === item.label
                    ? "bg-[#ead19a] font-semibold text-[#5c2118]"
                    : "text-white/90 hover:bg-white/10"
                }`}
              >
                <Icon name={item.icon} className="h-5 w-5 shrink-0" />
                <span>{item.label}</span>
              </button>
            ))}
          </nav>

          <div className="border-t border-white/10 p-5 text-sm text-white/65">
            OAEG Student Chapter
          </div>
        </aside>

        {/* Right side */}
        <div className="min-w-0 flex-1">
          {/* Top bar */}
          <header className="sticky top-0 z-20 flex min-h-20 items-center gap-4 border-b border-slate-200 bg-white px-5 md:px-8">

            <div className="flex min-w-0 items-center gap-3">

              <Icon name="chevronRight" className="h-6 w-6 text-slate-400" />
              <h1 className="truncate text-2xl font-semibold">{section}</h1>
            </div>

            <div className="ml-auto flex shrink-0 items-center gap-4">
              <button
                className="relative rounded-full p-2 text-slate-600 hover:bg-slate-100"
                aria-label="Notifications"
                title="Notifications"
              >
                <Icon name="bell" className="h-5 w-5" />
                <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-red-700" />
              </button>

              <div className="flex shrink-0 items-center gap-2">
                <Avatar picture={profilePicture} name={profile.preferredName} />
                <span className="hidden font-semibold sm:block">
                  {profile.preferredName}
                </span>
                <Icon
                  name="chevronDown"
                  className="hidden h-4 w-4 text-slate-500 sm:block"
                />
              </div>
            </div>
          </header>

          {/* Mobile navigation */}
          <nav className="flex gap-2 overflow-x-auto bg-[#5c2118] px-3 py-2 text-white md:hidden">
            {navigation.map((item) => (
              <button
                key={item.label}
                onClick={() => setSection(item.label)}
                className={`flex shrink-0 items-center gap-2 rounded-lg px-3 py-2 text-sm ${
                  section === item.label
                    ? "bg-[#ead19a] font-semibold text-[#5c2118]"
                    : "text-white"
                }`}
              >
                <Icon name={item.icon} className="h-4 w-4" />
                {item.label}
              </button>
            ))}
          </nav>

          <main className="mx-auto max-w-[1600px] space-y-6 p-5 lg:p-8">
            {/* Dashboard: welcome message and all announcements */}
            {section === "Dashboard" && (
              <>
                <section>
                  <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#9a6a13]">
                    OAEG Student Chapter
                  </p>
                  <h2 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">
                    Welcome back, {profile.preferredName} <span>👋</span>
                  </h2>
                  <p className="mt-2 text-slate-600">
                    Stay up to date with the latest OAEG news and announcements.
                  </p>
                </section>

                <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
                  <h2 className="text-xl font-bold">Announcements</h2>
                  <p className="mt-1 text-sm text-slate-500">
                    Latest updates from the OAEG Student Chapter.
                  </p>

                  <div className="mt-5 divide-y divide-slate-100">
                    {announcements.map((item) => (
                      <article
                        key={item.title}
                        className="py-5 first:pt-0 last:pb-0"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <span className="rounded-full bg-[#f8e6e4] px-3 py-1 text-xs font-semibold text-[#8d211b]">
                            {item.category}
                          </span>
                          <span className="text-sm text-slate-500">
                            {item.date}
                          </span>
                        </div>
                        <h3 className="mt-3 text-lg font-semibold">
                          {item.title}
                        </h3>
                        <p className="mt-2 text-sm leading-7 text-slate-600">
                          {item.message}
                        </p>
                      </article>
                    ))}

                    {announcements.length === 0 && (
                      <p className="py-6 text-sm text-slate-500">
                        No announcements yet.
                      </p>
                    )}
                  </div>
                </section>
              </>
            )}

            {/* My profile */}
            {section === "My profile" && (
              <section className="space-y-5">
                <PageHeading
                  title="My profile"
                  description="Your personal, school, membership, and university details."
                />

                <div className="flex flex-wrap items-center gap-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                  <Avatar
                    picture={profilePicture}
                    name={profile.preferredName}
                    large
                  />

                  <div>
                    <p className="font-semibold">Profile picture</p>
                    <p className="mt-1 text-sm text-slate-500">
                      Choose an image file up to 2 MB.
                    </p>
                    <label
                      htmlFor="profile-picture"
                      className="mt-3 inline-block cursor-pointer rounded-lg bg-[#702216] px-4 py-2 text-sm font-medium text-white hover:bg-[#59190f]"
                    >
                      Upload picture
                    </label>
                    <input
                      id="profile-picture"
                      type="file"
                      accept="image/*"
                      onChange={handleProfilePictureChange}
                      className="sr-only"
                    />
                  </div>
                </div>

                <ProfileGroup
                  title="Personal details"
                  fields={[
                    ["Full name", profile.fullName],
                    ["Name with initials", profile.initialsName],
                    ["Preferred name", profile.preferredName],
                    ["Mobile number", profile.mobile],
                    ["Email", profile.email],
                  ]}
                />

                <ProfileGroup
                  title="School & membership"
                  fields={[
                    ["School admission number", profile.schoolAdmissionNumber],
                    ["A/L examination year", profile.alYear],
                    ["OAEG membership ID", profile.membershipId],
                    ["Membership status", profile.membershipStatus],
                  ]}
                />

                <ProfileGroup
                  title="University details"
                  fields={[
                    ["University", profile.university],
                    ["Degree programme", profile.degree],
                    ["Current year / academic status", profile.studyYear],
                    [
                      "Specializations / areas of interest",
                      profile.specializations,
                    ],
                  ]}
                />
              </section>
            )}

            {/* Member directory: executive cards and member search */}
            {section === "Member directory" && <MemberDirectory />}

            {/* Contributions */}
            {section === "My contributions" && (
              <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <PageHeading
                  title="My contributions"
                  description="Your participation and contribution history."
                />

                <div className="mt-5 divide-y divide-slate-100">
                  {contributions.map((item) => (
                    <div
                      key={item.event}
                      className="flex flex-col justify-between gap-1 py-4 sm:flex-row"
                    >
                      <div>
                        <p className="font-semibold">{item.event}</p>
                        <p className="text-sm text-slate-500">{item.role}</p>
                      </div>
                      <p className="text-sm text-slate-500">{item.date}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            <footer className="border-t border-slate-200 pt-4 text-sm text-slate-500">
              OAEG Student Chapter
            </footer>
          </main>
        </div>
      </div>
    </div>
  );
}

function Avatar({
  picture,
  name,
  large = false,
}: {
  picture: string | null;
  name: string;
  large?: boolean;
}) {
  const size = large ? 112 : 40;

  return (
    <div
      className={`grid shrink-0 place-items-center overflow-hidden rounded-full bg-[#f2e8d7] font-semibold text-[#702216] ${
        large ? "h-28 w-28 text-3xl" : "h-10 w-10"
      }`}
    >
      {picture ? (
        <Image
          src={picture}
          alt={`${name}'s profile picture`}
          width={size}
          height={size}
          unoptimized
          className="h-full w-full object-cover"
        />
      ) : (
        name.charAt(0).toUpperCase()
      )}
    </div>
  );
}

function ProfileGroup({
  title,
  fields,
}: {
  title: string;
  fields: [string, string][];
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h3 className="text-lg font-bold text-[#702216]">{title}</h3>
      <dl className="mt-5 grid gap-5 sm:grid-cols-2">
        {fields.map(([label, value]) => (
          <div key={label}>
            <dt className="text-sm text-slate-500">{label}</dt>
            <dd className="mt-1 font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

function PageHeading({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div>
      <h2 className="text-3xl font-bold text-[#681b18]">{title}</h2>
      <p className="mt-2 text-slate-600">{description}</p>
    </div>
  );
}

function Icon({
  name,
  className = "h-5 w-5",
}: {
  name: string;
  className?: string;
}) {
  const common = {
    className,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true as const,
  };

  switch (name) {
    case "home":
      return (
        <svg {...common}>
          <path d="m3 10 9-7 9 7" />
          <path d="M5 9v11h14V9" />
          <path d="M9 20v-6h6v6" />
        </svg>
      );
    case "user":
      return (
        <svg {...common}>
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21a8 8 0 0 1 16 0" />
        </svg>
      );
    case "users":
      return (
        <svg {...common}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
          <circle cx="10" cy="7" r="4" />
          <path d="M20 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case "file":
      return (
        <svg {...common}>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <path d="M14 2v6h6M8 13h8M8 17h8" />
        </svg>
      );
    case "bell":
      return (
        <svg {...common}>
          <path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" />
          <path d="M10 21h4" />
        </svg>
      );
    case "chevronRight":
      return (
        <svg {...common}>
          <path d="m9 18 6-6-6-6" />
        </svg>
      );
    case "chevronDown":
      return (
        <svg {...common}>
          <path d="m6 9 6 6 6-6" />
        </svg>
      );
    default:
      return null;
  }
}