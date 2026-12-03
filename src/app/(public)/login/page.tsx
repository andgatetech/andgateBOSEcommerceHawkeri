import type { Metadata } from "next";
import LoginForm from "./_components/LoginForm";
import { headers } from "next/headers";
import { isMerchantHost } from "@/lib/merchantHost";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Login",
  description: "Sign in to your Hawkeri account.",
};

export default async function LoginPage() {
  const merchantMode = isMerchantHost((await headers()).get("host"));

  if (merchantMode) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-10 sm:px-6">
        <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl bg-white shadow-2xl lg:grid-cols-[1.05fr_0.95fr]">
          <section className="relative hidden overflow-hidden bg-gradient-to-br from-slate-950 via-slate-900 to-orange-950 px-10 py-14 text-white lg:flex lg:flex-col lg:justify-between">
            <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-orange-500/20 blur-2xl" />
            <div className="relative"><div className="mb-10 flex items-center gap-3"><span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-white p-2"><img src="/images/hawkeri-logo.webp" alt="Hawkeri" className="max-h-full max-w-full object-contain" /></span><span><span className="block text-[10px] font-bold uppercase tracking-[0.2em] text-orange-300">Hawkeri</span><span className="block text-sm font-semibold">Merchant Center</span></span></div><p className="mb-4 max-w-md text-sm font-semibold uppercase tracking-[0.16em] text-orange-300">Your store, your way</p><h1 className="max-w-md text-4xl font-bold leading-tight">Run your online business with clarity.</h1><p className="mt-5 max-w-md text-base leading-7 text-slate-300">Manage products, orders, customers and store settings from one focused workspace built for Hawkeri merchants.</p></div>
            <p className="relative text-xs text-slate-400">Need a merchant account? Apply at <Link href="/become-partner" className="font-semibold text-orange-300 hover:text-orange-200">Become a partner</Link>.</p>
          </section>
          <section className="flex min-h-[34rem] flex-col justify-center px-6 py-10 sm:px-12 lg:px-14"><div className="mb-8 lg:hidden"><div className="mb-5 flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-50 p-2"><img src="/images/hawkeri-logo.webp" alt="Hawkeri" className="max-h-full max-w-full object-contain" /></span><span className="text-sm font-bold text-slate-900">Hawkeri Merchant Center</span></div><p className="text-sm text-slate-500">A focused workspace for running your store.</p></div><div className="mb-7"><p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-(--color-primary)">Merchant access</p><h2 className="text-3xl font-bold text-slate-950">Welcome back</h2><p className="mt-2 text-sm leading-6 text-slate-500">Sign in with your AndgateBOS account to manage your approved Hawkeri store. You do not need a second merchant login.</p></div><LoginForm merchantMode /></section>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-[calc(100vh-200px)] flex items-center justify-center py-10 px-6">
      <div className="w-full max-w-5xl grid grid-cols-1 md:grid-cols-5 bg-white rounded-2xl shadow-[0_4px_30px_rgba(0,0,0,0.08)] border border-(--color-border) overflow-hidden min-h-[560px]">

        {/* Left — Branding Panel (3/5) */}
        <div className="hidden md:flex md:col-span-3 flex-col justify-center px-10 lg:px-14 py-14 bg-(--color-primary) text-white relative overflow-hidden">
          {/* Decorative circles */}
          <div className="absolute -top-20 -left-20 w-64 h-64 rounded-full bg-white/10" />
          <div className="absolute -bottom-16 -right-16 w-48 h-48 rounded-full bg-white/10" />
          <div className="absolute top-1/3 right-10 w-36 h-36 rounded-full bg-white/5" />

          <div className="relative z-10">
            <div className="w-12 h-12 rounded-xl bg-white/20 flex items-center justify-center mb-6">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" />
                <line x1="3" y1="6" x2="21" y2="6" />
                <path d="M16 10a4 4 0 0 1-8 0" />
              </svg>
            </div>
            <h2 className="text-3xl font-bold leading-tight mb-3">
              Welcome back to<br />Hawkeri
            </h2>
            <p className="text-white/70 text-sm leading-relaxed mb-8">
              Manage your orders, track deliveries, and enjoy a seamless shopping experience.
            </p>

            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                  </svg>
                </div>
                <span className="text-sm text-white/80">Secure & encrypted checkout</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="1" y="3" width="15" height="13" rx="2" />
                    <path d="M16 8h4l3 3v5a2 2 0 0 1-2 2h-1" />
                    <circle cx="5.5" cy="18.5" r="2.5" />
                    <circle cx="18.5" cy="18.5" r="2.5" />
                  </svg>
                </div>
                <span className="text-sm text-white/80">Fast & reliable delivery</span>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                  </svg>
                </div>
                <span className="text-sm text-white/80">24/7 customer support</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right — Form (2/5) */}
        <div className="md:col-span-2 flex flex-col justify-center px-8 py-10">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-(--color-text)">Sign In</h1>
            <p className="text-(--color-text-muted) mt-1 text-sm">
              Enter your credentials to access your account
            </p>
          </div>
          <LoginForm />
        </div>

      </div>
    </div>
  );
}
