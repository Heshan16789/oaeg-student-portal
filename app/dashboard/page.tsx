
"use client";

import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../../lib/supabase/client";
import Image from "next/image";
import MemberDirectory from "../../components/MemberDirectory";
import AdminDashboard from "./admin/AdminDashboard";

type Section =
  | "Dashboard"
  | "My profile"
  | "Member directory"
  | "My contributions";

type StudentProfile = {
  fullName: string;
  preferredName: string;
  email: string;
  university: string;
  degree: string;
  studyYear: string;
  specializations: string;
  linkedinUrl: string;
};

const emptyProfile: StudentProfile = {
  fullName: "",
  preferredName: "",
  email: "",
  university: "",
  degree: "",
  studyYear: "",
  specializations: "",
  linkedinUrl: "",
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
  const [profile, setProfile] = useState<StudentProfile>(emptyProfile);
  const [profilePicture, setProfilePicture] = useState<string | null>(null);
  const [accessChecked, setAccessChecked] = useState(false);
  const [isAdministrator, setIsAdministrator] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const router = useRouter();

  useEffect(() => {
    let active = true;
    const supabase = createClient();

    async function verifyPortalAccess() {
      try {
        const {
          data: { user },
          error: userError,
        } = await supabase.auth.getUser();

        if (userError || !user) {
          if (active) router.replace("/");
          return;
        }

        if (active) setUserId(user.id);

        const { data: adminStatus, error: adminError } =
          await supabase.rpc("is_current_user_admin");

        if (adminError) {
          console.error("Admin access check failed:", adminError);
          await supabase.auth.signOut();
          if (active) router.replace("/");
          return;
        }

        if (adminStatus === true) {
          if (active) {
            setIsAdministrator(true);
            setAccessChecked(true);
          }
          return;
        }

        const { data: memberProfile, error: profileError } =
          await supabase
            .from("profiles")
            .select("approval_status")
            .eq("id", user.id)
            .single();

        if (
          profileError ||
          memberProfile?.approval_status !== "approved"
        ) {
          await supabase.auth.signOut();
          if (active) router.replace("/");
          return;
        }

        if (active) {
          setIsAdministrator(false);
          setAccessChecked(true);
        }
      } catch (err) {
        console.error("Portal access verification failed:", err);
        await supabase.auth.signOut();
        if (active) router.replace("/");
      }
    }

    void verifyPortalAccess();

    return () => {
      active = false;
    };
  }, [router]);

  useEffect(() => {
    if (!accessChecked || isAdministrator || !userId) return;

    let active = true;
    const supabase = createClient();

    async function loadProfile() {
      setLoadingProfile(true);
      setError("");

      try {
        const { data: authData } = await supabase.auth.getUser();
        const user = authData.user;

        if (!user) return;

        const { data: profileData, error: profileError } =
          await supabase
            .from("profiles")
            .select("full_name, email")
            .eq("id", user.id)
            .maybeSingle()
            .returns<{ full_name: string | null; email: string | null }>();

        if (profileError) throw profileError;

        const { data: directoryData, error: directoryError } =
          await supabase
            .from("member_directory")
            .select(
              "display_name, university, degree, study_year, specializations, photo_path, linkedin_url"
            )
            .eq("user_id", user.id)
            .maybeSingle()
            .returns<
              {
                display_name: string | null;
                university: string | null;
                degree: string | null;
                study_year: string | null;
                specializations: string[] | null;
                photo_path: string | null;
                linkedin_url: string | null;
              }
            >();

        if (directoryError) throw directoryError;

        if (!active) return;

        const metadata = user.user_metadata || {};
        const fullName =
          profileData?.full_name || metadata.full_name || "";

        setProfile({
          fullName,
          preferredName:
            directoryData?.display_name ||
            metadata.preferred_name ||
            fullName.split(" ")[0] ||
            "",
          email: profileData?.email || user.email || "",
          university:
            directoryData?.university || metadata.university || "",
          degree: directoryData?.degree || metadata.degree || "",
          studyYear:
            directoryData?.study_year || metadata.study_year || "",
          specializations:
            directoryData?.specializations?.join(", ") ||
            metadata.specializations ||
            "",
          linkedinUrl: directoryData?.linkedin_url || "",
        });

        const photoPath = directoryData?.photo_path;

        if (photoPath) {
          const { data: photoData, error: photoError } =
            await supabase.storage
              .from("member-photos")
              .createSignedUrl(photoPath, 3600);

          if (photoError) {
            console.error("Profile picture loading failed:", photoError);
          }

          if (active) setProfilePicture(photoData?.signedUrl ?? null);
        }
      } catch (err) {
        console.error("Profile loading failed:", err);
        if (active) setError("Unable to load your profile information.");
      } finally {
        if (active) setLoadingProfile(false);
      }
    }

    void loadProfile();

    return () => {
      active = false;
    };
  }, [accessChecked, isAdministrator, userId]);

  if (!accessChecked) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-[#f7f6f3] text-slate-600">
        Checking membership access...
      </main>
    );
  }

  if (isAdministrator) {
    return <AdminDashboard />;
  }

  function updateProfile(field: keyof StudentProfile, value: string) {
    setProfile((current) => ({ ...current, [field]: value }));
  }

  async function handleSaveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!userId) return;

    setSaving(true);
    setMessage("");
    setError("");

    const supabase = createClient();

    try {
      const specializations = profile.specializations
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);

      const { error: saveError } = await (supabase as any)
        .from("member_directory")
        .upsert(
          {
            user_id: userId,
            display_name: profile.preferredName.trim(),
            university: profile.university.trim() || null,
            degree: profile.degree.trim() || null,
            study_year: profile.studyYear.trim() || null,
            specializations,
            linkedin_url: profile.linkedinUrl.trim() || null,
          },
          { onConflict: "user_id" }
        );

      if (saveError) throw saveError;

      setMessage("Your profile has been saved successfully.");
    } catch (err) {
      console.error("Profile saving failed:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to save your profile."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleProfilePictureChange(
    event: ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];

    if (!file || !userId) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setError("Please choose a JPEG, PNG, or WebP image.");
      event.target.value = "";
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setError("Please choose an image smaller than 2 MB.");
      event.target.value = "";
      return;
    }

    setUploading(true);
    setError("");
    setMessage("");

    const supabase = createClient();

    try {
      const extension = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const photoPath = `${userId}/profile-${Date.now()}.${extension}`;

      const { error: uploadError } = await supabase.storage
        .from("member-photos")
        .upload(photoPath, file, {
          upsert: true,
          contentType: file.type,
        });

      if (uploadError) throw uploadError;

      const { error: saveError } = await (supabase as any)
        .from("member_directory")
        .upsert(
          {
            user_id: userId,
            display_name: profile.preferredName.trim() || profile.fullName,
            university: profile.university.trim() || null,
            degree: profile.degree.trim() || null,
            study_year: profile.studyYear.trim() || null,
            specializations: profile.specializations
              .split(",")
              .map((item) => item.trim())
              .filter(Boolean),
            linkedin_url: profile.linkedinUrl.trim() || null,
            photo_path: photoPath,
          },
          { onConflict: "user_id" }
        );

      if (saveError) throw saveError;

      const { data: photoData, error: signedUrlError } =
        await supabase.storage
          .from("member-photos")
          .createSignedUrl(photoPath, 3600);

      if (signedUrlError) throw signedUrlError;

      setProfilePicture(photoData.signedUrl);
      setMessage("Profile picture uploaded successfully.");
    } catch (err) {
      console.error("Profile picture upload failed:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to upload your profile picture."
      );
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  return (
    <div className="min-h-screen bg-[#f7f6f3] text-slate-900">
      <div className="flex min-h-screen">
        <aside className="hidden w-60 shrink-0 flex-col bg-gradient-to-b from-[#67231a] to-[#421711] text-white md:flex">
          <div className="flex h-24 items-center gap-3 border-b border-white/10 px-6">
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

        <div className="min-w-0 flex-1">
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
                <Avatar picture={profilePicture} name={profile.preferredName || profile.fullName} />
                <span className="hidden font-semibold sm:block">
                  {profile.preferredName || profile.fullName}
                </span>
                <Icon
                  name="chevronDown"
                  className="hidden h-4 w-4 text-slate-500 sm:block"
                />
              </div>
            </div>
          </header>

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
            {section === "Dashboard" && (
              <>
                <section>
                  <p className="text-xs font-bold uppercase tracking-[0.24em] text-[#9a6a13]">
                    OAEG Student Chapter
                  </p>
                  <h2 className="mt-2 text-3xl font-bold tracking-tight md:text-4xl">
                    Welcome back, {profile.preferredName || "Member"} <span>👋</span>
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
                  </div>
                </section>
              </>
            )}

            {section === "My profile" && (
              <section className="space-y-5">
                <PageHeading
                  title="My profile"
                  description="Your personal, school, membership, and university details."
                />

                {loadingProfile ? (
                  <p className="py-8 text-center text-slate-500">
                    Loading your profile...
                  </p>
                ) : (
                  <>
                    {message && (
                      <p className="rounded-xl bg-green-50 p-4 text-sm text-green-700">
                        {message}
                      </p>
                    )}

                    {error && (
                      <p className="rounded-xl bg-red-50 p-4 text-sm text-red-700">
                        {error}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                      <Avatar
                        picture={profilePicture}
                        name={profile.preferredName || profile.fullName}
                        large
                      />

                      <div>
                        <p className="font-semibold">Profile picture</p>
                        <p className="mt-1 text-sm text-slate-500">
                          Choose a JPEG, PNG, or WebP image up to 2 MB.
                        </p>
                        <label
                          htmlFor="profile-picture"
                          className="mt-3 inline-block cursor-pointer rounded-lg bg-[#702216] px-4 py-2 text-sm font-medium text-white hover:bg-[#59190f]"
                        >
                          {uploading ? "Uploading..." : "Upload picture"}
                        </label>
                        <input
                          id="profile-picture"
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          onChange={handleProfilePictureChange}
                          disabled={uploading}
                          className="sr-only"
                        />
                      </div>
                    </div>

                    <form onSubmit={handleSaveProfile} className="space-y-5">
                      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                        <h3 className="text-lg font-bold text-[#702216]">
                          Personal details
                        </h3>
                        <div className="mt-5 grid gap-5 sm:grid-cols-2">
                          <ProfileInput label="Full name" value={profile.fullName} disabled />
                          <ProfileInput
                            label="Preferred name / Display name"
                            value={profile.preferredName}
                            onChange={(value) => updateProfile("preferredName", value)}
                          />
                          <ProfileInput label="Email" value={profile.email} disabled />
                        </div>
                      </section>

                      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                        <h3 className="text-lg font-bold text-[#702216]">
                          University details
                        </h3>
                        <div className="mt-5 grid gap-5 sm:grid-cols-2">
                          <ProfileInput
                            label="University"
                            value={profile.university}
                            placeholder="Enter your university"
                            onChange={(value) => updateProfile("university", value)}
                          />
                          <ProfileInput
                            label="Degree programme"
                            value={profile.degree}
                            placeholder="Enter your degree"
                            onChange={(value) => updateProfile("degree", value)}
                          />
                          <ProfileInput
                            label="Current year / Academic status"
                            value={profile.studyYear}
                            placeholder="e.g. 3rd year"
                            onChange={(value) => updateProfile("studyYear", value)}
                          />
                          <ProfileInput
                            label="Specializations / Areas of interest"
                            value={profile.specializations}
                            placeholder="Separate interests with commas"
                            onChange={(value) => updateProfile("specializations", value)}
                          />
                          <div className="sm:col-span-2">
                            <ProfileInput
                              label="LinkedIn URL"
                              value={profile.linkedinUrl}
                              placeholder="https://www.linkedin.com/in/..."
                              onChange={(value) => updateProfile("linkedinUrl", value)}
                            />
                          </div>
                        </div>
                      </section>

                      <div className="flex justify-end">
                        <button
                          type="submit"
                          disabled={saving || uploading}
                          className="rounded-lg bg-[#702216] px-6 py-3 text-sm font-semibold text-white hover:bg-[#59190f] disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {saving ? "Saving..." : "Save profile"}
                        </button>
                      </div>
                    </form>
                  </>
                )}
              </section>
            )}

            {section === "Member directory" && <MemberDirectory />}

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

function ProfileInput({
  label,
  value,
  onChange,
  placeholder,
  disabled = false,
}: {
  label: string;
  value: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
}) {
  return (
    <div>
      <label className="mb-2 block text-sm font-medium text-slate-600">
        {label}
      </label>
      <input
        type="text"
        value={value}
        placeholder={placeholder}
        disabled={disabled}
        onChange={(event) => onChange?.(event.target.value)}
        className="w-full rounded-xl border border-slate-300 bg-[#faf9f6] px-4 py-3 text-sm outline-none focus:border-[#702216] focus:ring-2 focus:ring-[#702216]/15 disabled:bg-slate-100 disabled:text-slate-500"
      />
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
        (name || "M").charAt(0).toUpperCase()
      )}
    </div>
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


