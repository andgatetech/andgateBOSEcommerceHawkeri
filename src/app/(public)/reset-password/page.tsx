"use client";

import { FormEvent, Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import Container from "@/components/shared/Container";
import { useResetPasswordMutation } from "@/features/api/authApi";

function ResetPasswordForm() {
  const params = useSearchParams();
  const router = useRouter();
  const token = params.get("token") || "";
  const email = params.get("email") || "";
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [resetPassword, { isLoading, isSuccess, isError }] = useResetPasswordMutation();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (password !== confirmation) return;
    try {
      await resetPassword({ token, email, password, password_confirmation: confirmation }).unwrap();
      window.setTimeout(() => router.replace("/login"), 1800);
    } catch { /* mutation state displays the generic failure */ }
  }

  if (!token || !email) {
    return <div className="rounded-3xl border border-red-200 bg-red-50 p-7 text-sm text-red-800"><h1 className="text-xl font-bold">Invalid reset link</h1><p className="mt-2">Request a new password reset link and try again.</p><Link href="/forgot-password" className="mt-5 inline-flex font-semibold underline">Request a new link</Link></div>;
  }

  return <div className="rounded-3xl border border-(--color-border) bg-white p-7 shadow-sm md:p-9"><p className="text-xs font-bold uppercase tracking-[0.16em] text-(--color-primary)">Account security</p><h1 className="mt-3 text-3xl font-bold text-(--color-primary-900)">Choose a new password</h1><p className="mt-3 text-sm text-(--color-text-muted)">Updating access for <span className="font-semibold text-(--color-text)">{email}</span>.</p>{isSuccess ? <p className="mt-7 rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-800" role="status">Password reset successfully. Redirecting to sign in…</p> : <form onSubmit={submit} className="mt-7 space-y-4"><label htmlFor="new-password" className="block text-sm font-semibold">New password<input id="new-password" required minLength={8} type="password" autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} className="mt-1.5 h-12 w-full rounded-xl border border-(--color-border) px-4" /></label><label htmlFor="confirm-password" className="block text-sm font-semibold">Confirm new password<input id="confirm-password" required minLength={8} type="password" autoComplete="new-password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} className="mt-1.5 h-12 w-full rounded-xl border border-(--color-border) px-4" /></label>{password && confirmation && password !== confirmation ? <p className="text-sm text-red-700" role="alert">Passwords do not match.</p> : null}{isError ? <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700" role="alert">This reset link is invalid or expired. Request a new one.</p> : null}<button disabled={isLoading || password !== confirmation} className="w-full rounded-xl bg-(--color-primary) py-3.5 text-sm font-bold text-white disabled:opacity-50">{isLoading ? "Updating…" : "Update password"}</button></form>}<p className="mt-7 text-center text-sm text-(--color-text-muted)"><Link href="/login" className="font-semibold text-(--color-primary) hover:underline">← Back to sign in</Link></p></div>;
}

export default function ResetPasswordPage() {
  return <main className="min-h-[calc(100vh-180px)] bg-(--color-bg) py-14"><Container><div className="mx-auto max-w-md"><Suspense fallback={<div className="rounded-3xl border border-(--color-border) bg-white p-9">Loading reset link…</div>}><ResetPasswordForm /></Suspense></div></Container></main>;
}
