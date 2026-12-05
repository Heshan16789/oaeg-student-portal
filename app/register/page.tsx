"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import PublicHeader from "../../components/layout/PublicHeader";
import { createClient } from "../../lib/supabase/client";

type FormValues = {
  fullName: string;
  initialsName: string;
  preferredName: string;
  mobile: string;
  schoolAdmissionNumber: string;
  alYear: string;
  membershipId: string;
  university: string;
  degree: string;
  studyYear: string;
  specializations: string;
  email: string;
  password: string;
  confirmPassword: string;
};

type FieldName = keyof FormValues;

type FieldDefinition = {
  name: FieldName;
  label: string;
  placeholder?: string;
  type?: "text" | "email" | "tel" | "password";
  required?: boolean;
  autoComplete?: string;
  hint?: string;
  wide?: boolean;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
};

const steps = [
  {
    title: "Personal Details",
    description: "Tell us about yourself.",
  },
  {
    title: "School & Membership",
    description: "Provide details to help us verify your membership.",
  },
  {
    title: "University Details",
    description: "Share your academic background and interests.",
  },
  {
    title: "Account Security",
    description: "Choose your login email and password.",
  },
  {
    title: "Review Application",
    description: "Check your details before submitting.",
  },
];

const fieldsByStep: FieldDefinition[][] = [
  [
    {
      name: "fullName",
      label: "Full name",
      placeholder: "Enter your full name",
      required: true,
      autoComplete: "name",
    },
    {
      name: "initialsName",
      label: "Name with initials",
      placeholder: "Example: A. B. C. Perera",
      required: true,
    },
    {
      name: "preferredName",
      label: "Preferred name",
      placeholder: "What should we call you?",
      autoComplete: "nickname",
    },
    {
      name: "mobile",
      label: "Mobile number",
      placeholder: "+94 77 123 4567",
      type: "tel",
      required: true,
      autoComplete: "tel",
      hint: "Include your country code.",
    },
  ],
  [
    {
      name: "schoolAdmissionNumber",
      label: "School admission number",
      placeholder: "Enter if available",
      hint: "Used by administrators for membership verification.",
    },
    {
      name: "alYear",
      label: "A/L examination year",
      placeholder: "Example: 2023",
      required: true,
      pattern: "[0-9]{4}",
      maxLength: 4,
      hint: "Enter a four-digit year.",
    },
    {
      name: "membershipId",
      label: "Existing OAEG membership ID",
      placeholder: "Enter if already issued",
      hint: "Leave blank if you have not received an ID.",
      wide: true,
    },
  ],
  [
    {
      name: "university",
      label: "University",
      placeholder: "Example: University of Moratuwa",
      required: true,
    },
    {
      name: "degree",
      label: "Degree programme",
      placeholder: "Example: BSc Computer Engineering",
      required: true,
    },
    {
      name: "studyYear",
      label: "Current year / academic status",
      placeholder: "Example: Second year",
      required: true,
    },
    {
      name: "specializations",
      label: "Specializations / areas of interest",
      placeholder: "Example: Computer Engineering, AI, Cybersecurity",
      required: true,
      hint: "Separate multiple areas with commas.",
    },
  ],
  [
    {
      name: "email",
      label: "Email address",
      placeholder: "you@example.com",
      type: "email",
      required: true,
      autoComplete: "email",
      wide: true,
      hint: "Use an email address you can access.",
    },
    {
      name: "password",
      label: "Password",
      placeholder: "Create a password",
      type: "password",
      required: true,
      autoComplete: "new-password",
      minLength: 12,
      hint: "Use at least 12 characters.",
    },
    {
      name: "confirmPassword",
      label: "Confirm password",
      placeholder: "Re-enter your password",
      type: "password",
      required: true,
      autoComplete: "new-password",
      minLength: 12,
    },
  ],
];

const initialValues: FormValues = {
  fullName: "",
  initialsName: "",
  preferredName: "",
  mobile: "",
  schoolAdmissionNumber: "",
  alYear: "",
  membershipId: "",
  university: "",
  degree: "",
  studyYear: "",
  specializations: "",
  email: "",
  password: "",
  confirmPassword: "",
};

function FormField({
  field,
  value,
  onChange,
}: {
  field: FieldDefinition;
  value: string;
  onChange: (name: FieldName, value: string) => void;
}) {
  return (
    <div className={field.wide ? "sm:col-span-2" : ""}>
      <label
        htmlFor={field.name}
        className="mb-2 block text-sm font-medium text-slate-700"
      >
        {field.label}
        {field.required && (
          <span aria-hidden="true" className="ml-1 text-oaeg-red">
            *
          </span>
        )}
      </label>

      <input
        id={field.name}
        name={field.name}
        type={field.type ?? "text"}
        value={value}
        onChange={(event) => onChange(field.name, event.target.value)}
        placeholder={field.placeholder}
        required={field.required}
        autoComplete={field.autoComplete}
        minLength={field.minLength}
        maxLength={field.maxLength}
        pattern={field.pattern}
        aria-describedby={field.hint ? `${field.name}-hint` : undefined}
        className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 text-base text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-oaeg-red focus:ring-2 focus:ring-oaeg-red/15"
      />

      {field.hint && (
        <p
          id={`${field.name}-hint`}
          className="mt-2 text-xs leading-5 text-slate-500"
        >
          {field.hint}
        </p>
      )}
    </div>
  );
}

export default function RegisterPage() {
  const [step, setStep] = useState(0);
  const [values, setValues] = useState<FormValues>(initialValues);
  const [error, setError] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const isReview = step === steps.length - 1;
  const progress = Math.round(((step + 1) / steps.length) * 100);

  function updateField(name: FieldName, value: string) {
    setValues((previous) => ({
      ...previous,
      [name]: value,
    }));
    setError("");
    setConfirmed(false);
  }

  function changeStep(nextStep: number) {
    setStep(nextStep);
    setError("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (!isReview) {
      const missingField = fieldsByStep[step].find(
        (field) => field.required && !values[field.name].trim()
      );

      if (missingField) {
        setError(`Please enter your ${missingField.label.toLowerCase()}.`);
        return;
      }

      if (step === 3 && values.password !== values.confirmPassword) {
        setError("Your passwords do not match.");
        return;
      }

      setStep((previous) => previous + 1);
      return;
    }

    if (!confirmed) {
      setError("Please confirm that your details are accurate.");
      return;
    }

    setSubmitting(true);
    try {
      const supabase = createClient();

      const { data, error: signUpError } = await supabase.auth.signUp({
        email: values.email.trim().toLowerCase(),
        password: values.password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          data: {
            full_name: values.fullName.trim(),
            name_with_initials: values.initialsName.trim(),
            preferred_name: values.preferredName.trim() || null,
            mobile_number: values.mobile.trim(),
            school_admission_number:
              values.schoolAdmissionNumber.trim() || null,
            al_year: values.alYear.trim(),
            membership_id: values.membershipId.trim() || null,
            university: values.university.trim(),
            degree: values.degree.trim(),
            study_year: values.studyYear.trim(),
            specializations: values.specializations.trim(),
          },
        },
      });

      if (signUpError) {
        throw signUpError;
      }

      if (!data.user) {
        throw new Error(
          "Supabase did not return a user. Please try again."
        );
      }

      // With email-enumeration protection, an existing email can
      // produce a user response with no identities. Do not show success.
      if (data.user.identities?.length === 0) {
        throw new Error(
          "An account may already exist with this email address. Please sign in or use Forgot password."
        );
      }

      setValues((previous) => ({
        ...previous,
        password: "",
        confirmPassword: "",
      }));
      setShowPreview(true);
    } catch (submissionError) {
      console.error("Registration failed:", submissionError);
      setError(
        submissionError instanceof Error
          ? submissionError.message
          : "Registration failed. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (showPreview) {
    return (
      <div className="flex min-h-dvh flex-col bg-[#f6f6f8] text-slate-900">
        <PublicHeader />

        <main className="flex flex-1 items-center justify-center px-6 py-12">
          <section className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center sm:p-10">
            <span className="inline-block rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-900">
              Registration submitted
            </span>

            <div
              aria-hidden="true"
              className="mx-auto mt-6 flex h-16 w-16 items-center justify-center rounded-full bg-oaeg-gold/25 text-3xl text-oaeg-red"
            >
              ◷
            </div>

            <h1 className="mt-5 text-2xl font-semibold text-oaeg-red">
              Check your email
            </h1>

            <p className="mt-4 leading-7 text-slate-600">
              Your account has been created. Please verify your email using the link we sent. Your OAEG application will remain pending until an administrator reviews it.
            </p>

            <p className="mt-4 rounded-lg bg-slate-50 p-4 text-sm leading-6 text-slate-600">
              You can sign in after verifying your email. Portal access will be available after an administrator approves your application.
            </p>

            <Link
              href="/"
              className="mt-7 inline-flex rounded-lg bg-oaeg-red px-6 py-3 text-sm font-semibold text-white hover:bg-oaeg-red-dark"
            >
              Back to login
            </Link>
          </section>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col bg-[#f6f6f8] text-slate-900">
      <PublicHeader />

      <div className="flex flex-1 flex-col lg:flex-row">
        {/* Step sidebar */}
        <aside className="border-b border-slate-200 bg-white lg:w-64 lg:shrink-0 lg:border-r lg:border-b-0">
          <div className="border-b border-slate-100 p-6">
            <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">
              Application progress
            </p>

            <div className="mt-4 flex items-center gap-3">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-oaeg-gold transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>

              <span className="text-xs font-semibold text-oaeg-red">
                {progress}%
              </span>
            </div>
          </div>

          <nav aria-label="Registration steps" className="p-3">
            <ol className="flex gap-2 overflow-x-auto lg:flex-col">
              {steps.map((item, index) => {
                const current = index === step;
                const completed = index < step;

                return (
                  <li key={item.title} className="shrink-0">
                    <button
                      type="button"
                      disabled={index > step}
                      onClick={() => changeStep(index)}
                      aria-current={current ? "step" : undefined}
                      className={`flex w-full items-center gap-3 rounded-lg border px-3 py-3 text-left text-sm transition ${
                        current
                          ? "border-oaeg-gold/50 bg-oaeg-gold/15 text-slate-900"
                          : "border-transparent text-slate-500"
                      } ${
                        index > step
                          ? "cursor-not-allowed opacity-50"
                          : "cursor-pointer hover:bg-oaeg-gold/10"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                          current
                            ? "bg-oaeg-red text-white"
                            : completed
                              ? "bg-oaeg-gold text-oaeg-red"
                              : "border border-slate-200 text-slate-400"
                        }`}
                      >
                        {completed
                          ? "✓"
                          : String(index + 1).padStart(2, "0")}
                      </span>

                      {item.title}
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>

          <div className="hidden px-6 py-5 lg:block">
            <Link
              href="/"
              className="text-sm font-medium text-oaeg-red hover:underline"
            >
               Back to login
            </Link>
          </div>
        </aside>

        {/* Main form */}
        <main className="min-w-0 flex-1">
          <div className="border-b border-slate-200 bg-white px-6 py-5 lg:px-10">
            <p className="font-semibold text-oaeg-red">
              Student membership registration
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Member access becomes available after admin approval.
            </p>
          </div>

          <div className="mx-auto max-w-5xl px-6 py-8 lg:px-10 lg:py-10">
            <div className="flex items-start gap-4">
              <div
                aria-hidden="true"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-oaeg-gold font-semibold text-oaeg-red shadow-sm"
              >
                {String(step + 1).padStart(2, "0")}
              </div>

              <div aria-live="polite">
                <p className="text-xs font-semibold uppercase tracking-widest text-oaeg-red">
                  Step {step + 1} of {steps.length}
                </p>
                <h1 className="mt-1 text-2xl font-semibold sm:text-3xl">
                  {steps[step].title}
                </h1>
                <p className="mt-2 text-sm text-slate-500">
                  {steps[step].description}
                </p>
              </div>
            </div>

            <div
              role="progressbar"
              aria-label="Registration progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={progress}
              className="mt-7 h-1.5 overflow-hidden rounded-full bg-slate-200"
            >
              <div
                className="h-full rounded-full bg-oaeg-gold transition-all"
                style={{ width: `${progress}%` }}
              />
            </div>

            <form onSubmit={handleSubmit} className="mt-8">
              {!isReview ? (
                <>
                  <p className="mb-6 text-xs text-slate-500">
                    Fields marked * are required.
                  </p>

                  <div className="grid gap-x-6 gap-y-6 sm:grid-cols-2">
                    {fieldsByStep[step].map((field) => (
                      <FormField
                        key={field.name}
                        field={field}
                        value={values[field.name]}
                        onChange={updateField}
                      />
                    ))}
                  </div>

                  {step === 2 && (
                    <p className="mt-6 rounded-lg border border-oaeg-gold/40 bg-oaeg-gold/10 p-4 text-sm leading-6 text-slate-700">
                      Your name, university, degree programme, and
                      specializations will appear in the directory for
                      approved members. Your mobile number is for
                      administrative use.
                    </p>
                  )}
                </>
              ) : (
                <div className="space-y-5">
                  {fieldsByStep.map((fields, index) => (
                    <section
                      key={steps[index].title}
                      className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <h2 className="font-semibold">
                          {steps[index].title}
                        </h2>

                        <button
                          type="button"
                          onClick={() => changeStep(index)}
                          className="text-sm font-medium text-oaeg-red hover:underline"
                        >
                          Edit
                        </button>
                      </div>

                      <dl className="mt-5 grid gap-5 sm:grid-cols-2">
                        {fields
                          .filter((field) => field.type !== "password")
                          .map((field) => (
                            <div key={field.name}>
                              <dt className="text-xs text-slate-500">
                                {field.label}
                              </dt>
                              <dd className="mt-1 break-words text-sm font-medium">
                                {values[field.name].trim() || "Not provided"}
                              </dd>
                            </div>
                          ))}

                        {index === 3 && (
                          <div>
                            <dt className="text-xs text-slate-500">
                              Password
                            </dt>
                            <dd className="mt-1 text-sm font-medium">
                              Entered — hidden for privacy
                            </dd>
                          </div>
                        )}
                      </dl>
                    </section>
                  ))}

                  <label className="flex items-start gap-3 text-sm leading-6 text-slate-700">
                    <input
                      type="checkbox"
                      checked={confirmed}
                      onChange={(event) => {
                        setConfirmed(event.target.checked);
                        setError("");
                      }}
                      required
                      className="mt-1 h-4 w-4 shrink-0 accent-oaeg-red"
                    />

                    <span>
                      I confirm that my details are accurate and understand
                      that member access requires admin approval.
                    </span>
                  </label>

                  <p className="rounded-lg bg-slate-50 p-4 text-sm leading-6 text-slate-600">
                    Your password is sent securely to Supabase Auth and is never stored in the application table. Your membership application will be submitted with pending status.
                  </p>
                </div>
              )}

              {error && (
                <p
                  role="alert"
                  className="mt-6 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"
                >
                  {error}
                </p>
              )}

              <div className="mt-10 flex items-center justify-between gap-4 border-t border-slate-200 pt-6">
                {step === 0 ? (
                  <Link
                    href="/"
                    className="rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
                  >
                    Login
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => changeStep(step - 1)}
                    className="cursor-pointer rounded-full border border-slate-200 bg-white px-5 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50"
                  >
                    Back
                  </button>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="cursor-pointer rounded-full bg-oaeg-gold px-6 py-3 text-sm font-semibold text-oaeg-red shadow-sm transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-oaeg-red"
                >
                  {isReview ? (submitting ? "Submitting..." : "Submit application →") : "Next →"}
                </button>
              </div>
            </form>
          </div>
        </main>
      </div>
    </div>
  );
}