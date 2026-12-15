"use client";
import Image from "next/image";
import Link from "next/link";
import { MerchantLanguageSwitch, useMerchantLocale } from "@/lib/merchantLocale";
import LoginForm from "./LoginForm";

export default function MerchantLoginPanel() {
  const { t, locale } = useMerchantLocale();
  return <main lang={locale === "bn" ? "bn-BD" : "en-BD"} className="merchant-entry flex min-h-screen items-center justify-center bg-slate-50 px-4 py-8 sm:px-6">
    <div className="grid w-full max-w-5xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-lg lg:grid-cols-2">
      <section className="hidden flex-col justify-between bg-(--color-primary-900) p-10 text-white lg:flex">
        <div><p className="font-semibold text-orange-200">Hawkeri Merchant Center</p><h1 className="mt-8 text-4xl font-bold leading-tight">{t("Your online store. Easier to manage.", "আপনার অনলাইন দোকান, পরিচালনা আরও সহজ।")}</h1><p className="mt-5 text-lg leading-relaxed text-blue-100">{t("Products, orders, stock and customers in one focused workspace. Use the same business account in AndgateBOS when you need more tools.", "পণ্য, অর্ডার, মজুত ও ক্রেতার তথ্য এক জায়গায়। ব্যবসার অন্য কাজের জন্য একই অ্যাকাউন্টে AndgateBOS ব্যবহার করুন।")}</p></div>
        <Link href="/become-partner#partner-application" className="mt-10 inline-flex min-h-11 items-center font-semibold text-orange-200 underline">{t("Apply to sell on Hawkeri", "Hawkeri-তে বিক্রির আবেদন করুন")}</Link>
      </section>
      <section className="min-w-0 px-6 py-8 sm:px-10"><div className="mb-7 flex flex-wrap items-center justify-between gap-3"><Link href="/" aria-label="Hawkeri Merchant Center"><Image src="/images/hawkeri-logo.webp" alt="Hawkeri" width={124} height={44} className="h-auto max-h-11 w-28 object-contain" /></Link><MerchantLanguageSwitch /></div><p className="text-sm font-semibold text-(--color-primary)">{t("Merchant sign in", "ব্যবসার অ্যাকাউন্টে সাইন ইন")}</p><h2 className="mt-2 text-3xl font-bold text-slate-950">{t("Welcome back", "স্বাগতম")}</h2><p className="mb-7 mt-3 text-base text-slate-700">{t("Use your AndgateBOS business account to manage your approved Hawkeri store. Shopper accounts are separate.", "অনুমোদিত Hawkeri দোকান পরিচালনায় আপনার AndgateBOS ব্যবসার অ্যাকাউন্ট ব্যবহার করুন। কেনাকাটার অ্যাকাউন্ট আলাদা।")}</p><LoginForm merchantMode /></section>
    </div>
  </main>;
}
