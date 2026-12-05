"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "../../../lib/supabase/client";

export default function AuthCallbackPage() {
  const router = useRouter();
  const [message, setMessage] = useState("Verifying your email...");

  useEffect(() => {
    let active = true;
    async function completeVerification() {
      const supabase = createClient();
      const code = new URLSearchParams(window.location.search).get("code");
      if (code) {
        const { error } = await supabase.auth.exchangeCodeForSession(code);
        if (error) {
          if (active) setMessage(error.message);
          return;
        }
      }
      if (active) {
        setMessage("Email verified. Your application is now awaiting administrator approval.");
        window.setTimeout(() => router.replace("/"), 3500);
      }
    }
    void completeVerification();
    return () => { active = false; };
  }, [router]);

  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#f6f6f8] px-6">
      <section className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center">
        <h1 className="text-2xl font-semibold text-oaeg-red">OAEG account verification</h1>
        <p className="mt-4 text-slate-600" role="status">{message}</p>
        <Link href="/" className="mt-6 inline-flex font-semibold text-oaeg-red underline">Return to login</Link>
      </section>
    </main>
  );
}
