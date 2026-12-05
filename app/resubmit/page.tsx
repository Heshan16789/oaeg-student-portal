"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import PublicHeader from "../../components/layout/PublicHeader";
import { createClient } from "../../lib/supabase/client";

type ApplicationValues = {
  full_name: string;
  name_with_initials: string;
  preferred_name: string;
  mobile_number: string;
  school_admission_number: string;
  al_year: string;
  membership_id: string;
  university: string;
  degree: string;
  study_year: string;
  specializations: string;
};

const emptyValues: ApplicationValues = {
  full_name: "",
  name_with_initials: "",
  preferred_name: "",
  mobile_number: "",
  school_admission_number: "",
  al_year: "",
  membership_id: "",
  university: "",
  degree: "",
  study_year: "",
  specializations: "",
};

const fields: {
  key: keyof ApplicationValues;
  label: string;
  required?: boolean;
  placeholder: string;
  type?: string;
}[] = [
  { key: "full_name", label: "Full name", required: true, placeholder: "Enter your full name" },
  { key: "name_with_initials", label: "Name with initials", required: true, placeholder: "Example: A. B. C. Perera" },
  { key: "preferred_name", label: "Preferred name", placeholder: "What should we call you?" },
  { key: "mobile_number", label: "Mobile number", required: true, placeholder: "+94 77 123 4567", type: "tel" },
  { key: "school_admission_number", label: "School admission number", placeholder: "Enter if available" },
  { key: "al_year", label: "A/L examination year", required: true, placeholder: "Example: 2023" },
  { key: "membership_id", label: "Existing OAEG membership ID", placeholder: "Enter if already issued" },
  { key: "university", label: "University", required: true, placeholder: "Enter your university" },
  { key: "degree", label: "Degree programme", required: true, placeholder: "Enter your degree" },
  { key: "study_year", label: "Current year / academic status", required: true, placeholder: "Example: Second year" },
  { key: "specializations", label: "Specializations / areas of interest", required: true, placeholder: "Separate areas with commas" },
];

export default function ResubmitPage() {
  const router = useRouter();
  const [values, setValues] = useState<ApplicationValues>(emptyValues);
  const [rejectionReason, setRejectionReason] = useState("");
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadRejectedApplication() {
      const supabase = createClient();
      const { data: authData, error: authError } = await supabase.auth.getUser();
      const user = authData.user;

      if (authError || !user) {
        router.replace("/");
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("approval_status")
        .eq("id", user.id)
        .single();

      if (profileError || !profile) {
        if (active) {
          setError("We could not find your member profile. Please contact OAEG support.");
          setLoading(false);
        }
        return;
      }

      if (profile.approval_status !== "rejected") {
        router.replace(profile.approval_status === "approved" ? "/dashboard" : "/");
        return;
      }

      const { data: application, error: applicationError } = await supabase
        .from("student_applications")
        .select("rejection_reason")
        .eq("user_id", user.id)
        .eq("status", "rejected")
        .order("submitted_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      if (applicationError || !application) {
        if (active) {
          setError("Your rejected application could not be loaded. Please contact OAEG support.");
          setLoading(false);
        }
        return;
      }

      const metadata = user.user_metadata ?? {};
      if (active) {
        setEmail(user.email ?? "");
        setRejectionReason(application.rejection_reason ?? "");
        setValues({
          full_name: String(metadata.full_name ?? ""),
          name_with_initials: String(metadata.name_with_initials ?? ""),
          preferred_name: String(metadata.preferred_name ?? ""),
          mobile_number: String(metadata.mobile_number ?? ""),
          school_admission_number: String(metadata.school_admission_number ?? ""),
          al_year: String(metadata.al_year ?? ""),
          membership_id: String(metadata.membership_id ?? ""),
          university: String(metadata.university ?? ""),
          degree: String(metadata.degree ?? ""),
          study_year: String(metadata.study_year ?? ""),
          specializations: String(metadata.specializations ?? ""),
        });
        setLoading(false);
      }
    }

    void loadRejectedApplication().catch((loadError) => {
      console.error("Unable to load rejected application:", loadError);
      if (active) {
        setError("Unable to load your application. Please refresh and try again.");
        setLoading(false);
      }
    });

    return () => {
      active = false;
    };
  }, [router]);

  function updateField(key: keyof ApplicationValues, value: string) {
    setValues((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const missing = fields.find(
      (field) => field.required && !values[field.key].trim()
    );

    if (missing) {
      setError(`Please enter ${missing.label.toLowerCase()}.`);
      return;
    }

    if (!/^\d{4}$/.test(values.al_year.trim())) {
      setError("Please enter a valid four-digit A/L examination year.");
      return;
    }

    setSubmitting(true);

    try {
      const supabase = createClient();
      const metadata = {
        full_name: values.full_name.trim(),
        name_with_initials: values.name_with_initials.trim(),
        preferred_name: values.preferred_name.trim() || null,
        mobile_number: values.mobile_number.trim(),
        school_admission_number: values.school_admission_number.trim() || null,
        al_year: values.al_year.trim(),
        membership_id: values.membership_id.trim() || null,
        university: values.university.trim(),
        degree: values.degree.trim(),
        study_year: values.study_year.trim(),
        specializations: values.specializations.trim(),
      };

      // Update the existing authenticated user's metadata; this does not create another account.
      const { error: metadataError } = await supabase.auth.updateUser({
        data: metadata,
      });

      if (metadataError) throw metadataError;

      // Keep rpc attached to the Supabase client. Calling a detached rpc function
      // loses its client context and can cause: Cannot read properties of undefined (reading 'rest').
      // The generated Database type may not yet contain this newly-created SQL function.
      const rpcClient = supabase as unknown as {
        rpc: (
          functionName: string,
          args: { p_application: typeof metadata }
        ) => Promise<{
          data: unknown;
          error: { message: string } | null;
        }>;
      };

      const { error: resubmitError } = await rpcClient.rpc(
        "resubmit_rejected_application",
        { p_application: metadata }
      );

      if (resubmitError) {
        throw new Error(resubmitError.message);
      }

      setSuccess(true);
    } catch (submissionError) {
      console.error("Application resubmission failed:", submissionError);
      setError(
        submissionError instanceof Error
          ? submissionError.message
          : "Unable to resubmit your application. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-[#f6f6f8] text-slate-600">
        Loading your application...
      </main>
    );
  }

  if (success) {
    return (
      <div className="flex min-h-dvh flex-col bg-[#f6f6f8] text-slate-900">
        <PublicHeader />
        <main className="flex flex-1 items-center justify-center px-6 py-12">
          <section className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
            <span className="inline-flex rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
              Resubmission received
            </span>
            <h1 className="mt-5 text-2xl font-semibold text-oaeg-red">
              Your application is pending review
            </h1>
            <p className="mt-4 leading-7 text-slate-600">
              Your updated application has been submitted using your existing account. An OAEG administrator will review it again.
            </p>
            <p className="mt-3 text-sm text-slate-500">{email}</p>
            <button
              type="button"
              onClick={async () => {
                const supabase = createClient();
                await supabase.auth.signOut();
                router.replace("/");
              }}
              className="mt-7 rounded-lg bg-oaeg-red px-6 py-3 font-semibold text-white hover:bg-oaeg-red-dark"
            >
              Back to login
            </button>
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[#f6f6f8] text-slate-900">
      <PublicHeader />
      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-10">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9">
          <div className="mb-8">
            <span className="inline-flex rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-800">
              Application rejected
            </span>
            <h1 className="mt-4 text-3xl font-semibold text-oaeg-red">
              Resubmit your application
            </h1>
            <p className="mt-2 text-slate-600">
              Review the feedback, correct your details, and submit your application again.
            </p>
          </div>

          {rejectionReason && (
            <div className="mb-8 rounded-xl border border-red-200 bg-red-50 p-5">
              <h2 className="font-semibold text-red-900">Administrator feedback</h2>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-red-800">
                {rejectionReason}
              </p>
            </div>
          )}

          {error && (
            <div role="alert" className="mb-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="mb-6">
              <label className="mb-2 block text-sm font-medium text-slate-700">
                Account email
              </label>
              <input
                value={email}
                readOnly
                className="w-full rounded-lg border border-slate-200 bg-slate-100 px-4 py-3 text-slate-600"
              />
              <p className="mt-1 text-xs text-slate-500">
                Your existing account and email address will be retained.
              </p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              {fields.map((field) => (
                <div key={field.key}>
                  <label htmlFor={field.key} className="mb-2 block text-sm font-medium text-slate-700">
                    {field.label}
                    {field.required && <span className="ml-1 text-red-600">*</span>}
                  </label>
                  <input
                    id={field.key}
                    name={field.key}
                    type={field.type ?? "text"}
                    required={field.required}
                    value={values[field.key]}
                    onChange={(event) => updateField(field.key, event.target.value)}
                    placeholder={field.placeholder}
                    maxLength={field.key === "al_year" ? 4 : undefined}
                    className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 outline-none transition focus:border-oaeg-red focus:ring-2 focus:ring-oaeg-red/15"
                  />
                </div>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-slate-200 pt-6">
              <Link href="/" className="text-sm font-medium text-oaeg-red hover:underline">
                Back to login
              </Link>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-oaeg-red px-6 py-3 font-semibold text-white transition hover:bg-oaeg-red-dark disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? "Submitting..." : "Resubmit application"}
              </button>
            </div>
          </form>
        </section>
      </main>
    </div>
  );
}

