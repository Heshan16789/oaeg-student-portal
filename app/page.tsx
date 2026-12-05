"use client";

import { useState, type FormEvent } from "react";
import PublicHeader from "../components/layout/PublicHeader";
import Image from "next/image";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "../lib/supabase/client";

export default function Home() {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [messageType, setMessageType] = useState<"error" | "success">("error");
  const [loading, setLoading] = useState(false);

  function showMessage(text: string, type: "error" | "success" = "error") {
    setMessage(text);
    setMessageType(type);
  }

  function getFriendlyError(error: unknown): string {
    const errorMessage =
      error instanceof Error ? error.message.toLowerCase() : "";

    if (
      errorMessage.includes("failed to fetch") ||
      errorMessage.includes("network") ||
      errorMessage.includes("fetch")
    ) {
      return "Unable to connect to the OAEG server. Please check your internet connection and try again.";
    }

    if (errorMessage.includes("invalid login credentials")) {
      return "Incorrect email address or password. Please check your details and try again.";
    }

    if (errorMessage.includes("email not confirmed")) {
      return "Your email address has not been verified yet. Please check your inbox.";
    }

    if (
      errorMessage.includes("too many requests") ||
      errorMessage.includes("rate limit")
    ) {
      return "Too many attempts. Please wait a few minutes before trying again.";
    }

    return "Something went wrong while logging in. Please try again later.";
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setLoading(true);

    try {
      const formData = new FormData(event.currentTarget);
      const email = String(formData.get("email") ?? "").trim().toLowerCase();
      const password = String(formData.get("password") ?? "");
      const supabase = createClient();

      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        showMessage(getFriendlyError(error));
        return;
      }

      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        await supabase.auth.signOut();
        showMessage("Unable to verify your login session. Please try again.");
        return;
      }

      const { data: isAdmin, error: adminError } = await supabase.rpc(
        "is_current_user_admin"
      );

      if (adminError) {
        await supabase.auth.signOut();
        showMessage(
          "Unable to verify your account permissions. Please try again."
        );
        return;
      }

      if (isAdmin) {
        router.push("/dashboard");
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from("profiles")
        .select("approval_status")
        .eq("id", user.id)
        .single();

      if (profileError || !profile) {
        await supabase.auth.signOut();
        showMessage(
          "Your member profile could not be found. Please contact OAEG support."
        );
        return;
      }

      if (profile.approval_status === "rejected") {
        // Keep the student signed in so they can submit a corrected application.
        router.push("/resubmit");
        return;
      }

      if (profile.approval_status !== "approved") {
        await supabase.auth.signOut();
        showMessage(
          "Your email is verified, but your application is still awaiting administrator approval."
        );
        return;
      }

      router.push("/dashboard");
    } catch (error) {
      console.error("Login error:", error);
      showMessage(getFriendlyError(error));
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotPassword() {
    const email = window.prompt("Enter your account email address:");
    if (!email?.trim()) return;

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim().toLowerCase(),
        {
          redirectTo: `${window.location.origin}/auth/reset-password`,
        }
      );

      if (error) {
        showMessage(getFriendlyError(error));
        return;
      }

      showMessage(
        "If an account exists for that email, a password reset link has been sent.",
        "success"
      );
    } catch (error) {
      console.error("Password reset error:", error);
      showMessage(getFriendlyError(error));
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-white text-slate-900">
      <PublicHeader />

      <main className="grid flex-1 lg:grid-cols-2">
        <section
          className="flex items-center justify-center bg-cover bg-center bg-no-repeat px-6 py-12 sm:px-12 lg:py-20"
          style={{
            backgroundImage:
              "linear-gradient(rgba(119, 22, 14, 0.3), rgba(119, 22, 14, 0.3)), url('/images/login-bg.png')",
          }}
        >
          <div className="w-full max-w-lg rounded-2xl bg-oaeg-red-dark/70 p-8 text-center sm:p-12">
            <p className="text-sm font-semibold uppercase tracking-widest text-oaeg-gold">
              OAEG Student Chapter
            </p>

            <div className="mt-5 flex items-center justify-center gap-6">
              <Image
                src="/images/logo_ac.png"
                alt="OAEG Student Chapter logo"
                width={100}
                height={100}
                className="h-[100px] w-[100px] object-contain"
              />
              <Image
                src="/images/oaeg-logo.png"
                alt="OAEG logo"
                width={100}
                height={100}
                className="h-[100px] w-[100px] object-contain"
              />
            </div>

            <p className="mt-6 text-base leading-8 text-white/85">
              Stay connected with fellow members, grow together, and make a
              lasting impact as one OAEG community
            </p>

            <div className="mt-8 border-t border-white/20 pt-6">
              <p className="text-sm font-medium text-oaeg-gold">
                Your membership. Your community.
              </p>
            </div>
          </div>
        </section>

        <section
          aria-labelledby="login-heading"
          className="flex items-center justify-center px-6 py-12 sm:px-12 lg:py-20"
        >
          <div className="w-full max-w-md">
            <h2
              id="login-heading"
              className="text-3xl font-semibold text-oaeg-red sm:text-4xl"
            >
              Welcome back
            </h2>

            <p className="mt-3 leading-7 text-slate-600">
              Log in to your OAEG student account.
            </p>

            <form onSubmit={handleLogin} className="mt-9 space-y-6">
              <div>
                <label htmlFor="email" className="mb-2 block text-sm font-medium">
                  Email address
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  placeholder="Enter your email address"
                  required
                  disabled={loading}
                  className="w-full rounded-lg border border-slate-300 bg-slate-50 px-4 py-3 text-base outline-none transition focus:border-oaeg-red focus:ring-2 focus:ring-oaeg-red/20 disabled:opacity-60"
                />
              </div>

              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-sm font-medium"
                >
                  Password
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  required
                  disabled={loading}
                  className="w-full rounded-lg border border-slate-300 bg-slate-50 px-4 py-3 text-base outline-none transition focus:border-oaeg-red focus:ring-2 focus:ring-oaeg-red/20 disabled:opacity-60"
                />
              </div>

              <div className="text-right">
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  disabled={loading}
                  className="cursor-pointer text-sm font-medium text-oaeg-red underline-offset-4 hover:underline disabled:opacity-60"
                >
                  Forgot password?
                </button>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full cursor-pointer rounded-lg bg-oaeg-red px-4 py-3 font-semibold text-white transition hover:bg-oaeg-red-dark focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-oaeg-red disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Logging in..." : "Log in"}
              </button>

              {message && (
                <div
                  role="alert"
                  aria-live="polite"
                  className={`rounded-lg border px-4 py-3 text-sm leading-6 ${
                    messageType === "error"
                      ? "border-red-200 bg-red-50 text-red-700"
                      : "border-green-200 bg-green-50 text-green-700"
                  }`}
                >
                  {message}
                </div>
              )}
            </form>

            <div className="mt-6 text-center">
              <p className="text-sm text-slate-600">
                Don&apos;t have an account?{" "}
                <Link
                  href="/register"
                  className="font-semibold text-oaeg-red underline-offset-4 hover:underline"
                >
                  Create an account
                </Link>
              </p>
            </div>

            <div className="mt-8 border-t border-slate-200 pt-6 text-center">
              <a
                href="https://oaeg.lk"
                className="text-sm font-medium underline-offset-4 hover:underline"
              >
                Visit OAEG.lk
              </a>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}



