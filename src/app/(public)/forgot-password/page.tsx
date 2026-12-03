"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import Container from "@/components/shared/Container";
import { useForgotPasswordMutation } from "@/features/api/authApi";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [forgotPassword, { isLoading, isError }] = useForgotPasswordMutation();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      await forgotPassword({ email: email.trim() }).unwrap();
      setSent(true);
    } catch { /* mutation state displays a generic error */ }
  }

  return (
    <main className="min-h-[calc(100vh-180px)] bg-(--color-bg) py-14">
      <Container>
        <div className="mx-auto max-w-md rounded-3xl border border-(--color-border) bg-white p-7 shadow-sm md:p-9">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-(--color-primary)">Account security</p>
          <h1 className="mt-3 text-3xl font-bold text-(--color-primary-900)">Reset your password</h1>
          <p className="mt-3 text-sm leading-6 text-(--color-text-muted)">Enter the email used for your Hawkeri or Merchant Center account. We’ll send a secure reset link if the account exists.</p>
          {!sent ? <form onSubmit={submit} className="mt-7 space-y-4"><label htmlFor="reset-email" className="block text-sm font-semibold">Email address<input id="reset-email" type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1.5 h-12 w-full rounded-xl border border-(--color-border) px-4" /></label>{isError ? <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">We could not send the request. Please check the email and try again.</p> : null}<button disabled={isLoading} className="w-full rounded-xl bg-(--color-primary) py-3.5 text-sm font-bold text-white disabled:opacity-50">{isLoading ? "Sending…" : "Send reset link"}</button></form> : <div className="mt-7 rounded-2xl bg-emerald-50 p-4 text-sm leading-6 text-emerald-800" role="status">If that email is registered, a reset link has been sent. Check your inbox and spam folder.</div>}
          <p className="mt-7 text-center text-sm text-(--color-text-muted)"><Link href="/login" className="font-semibold text-(--color-primary) hover:underline">← Back to sign in</Link></p>
        </div>
      </Container>
    </main>
  );
}
