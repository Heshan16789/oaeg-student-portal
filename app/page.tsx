"use client";

import { useState, type FormEvent } from "react";
import PublicHeader from "../components/layout/PublicHeader";
import Image from "next/image";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function Home() {
  const router = useRouter();
  const [message, setMessage] = useState("");

  function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    router.push("/dashboard");
  }

  return (
    <div className="flex min-h-dvh flex-col bg-white text-slate-900">
      {/* Top navigation */}
      <PublicHeader />

      <main className="grid flex-1 lg:grid-cols-2">
        {/* Left welcome panel */}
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

            {/*two flex logos*/} 
            <div className="mt-5 flex items-center justify-center gap-6">

              {/*ac logo*/}
              <Image
                src="/images/logo_ac.png"
                alt="OAEG Student Chapter logo"
                width={100}
                height={100}
                className="h-[100px] w-[100px] object-contain"
              />

              {/*oaeg logo*/}
              <Image
                src="/images/oaeg-logo.png"
                alt="OAEG logo"
                width={100}
                height={100}
                className="h-[100px] w-[100px] object-contain"
              />

            </div>

            <p className="mt-6 text-base leading-8 text-white/85">
              Stay connected with fellow members, grow together, and make a lasting impact as one OAEG community
            </p>

            <div className="mt-8 border-t border-white/20 pt-6">
              <p className="text-sm font-medium text-oaeg-gold">
                Your membership. Your community.
              </p>
            </div>
          </div>
        </section>

        {/* Right login panel */}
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
                <label
                  htmlFor="email"
                  className="mb-2 block text-sm font-medium"
                >
                  Email address
                </label>

                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="username"
                  placeholder="Enter your email address"
                  required
                  className="w-full rounded-lg border border-slate-300 bg-slate-50 px-4 py-3 text-base outline-none transition focus:border-oaeg-red focus:ring-2 focus:ring-oaeg-red/20"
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
                  className="w-full rounded-lg border border-slate-300 bg-slate-50 px-4 py-3 text-base outline-none transition focus:border-oaeg-red focus:ring-2 focus:ring-oaeg-red/20"
                />
              </div>

              <div className="text-right">
                <button
                  type="button"
                  onClick={() =>
                    setMessage(
                      "Password reset is not connected in this frontend preview."
                    )
                  }
                  className="cursor-pointer text-sm font-medium text-oaeg-red underline-offset-4 hover:underline"
                >
                  Forgot password?
                </button>
              </div>

              <button
                type="submit"
                className="w-full cursor-pointer rounded-lg bg-oaeg-red px-4 py-3 font-semibold text-white transition hover:bg-oaeg-red-dark focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-oaeg-red"
              >
                Log in
              </button>

              {message && (
                <p role="status" className="text-sm leading-6 text-slate-600">
                  {message}
                </p>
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

            <div className="mt-8 border-t border-slate-200 pt-6">
               <a
                href="https://oaeg.lk"
                className="text-sm font-medium underline-offset-4 hover:underline"
              ><center>Visit OAEG.lk</center>
              </a>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
