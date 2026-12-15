"use client";

import Link from "next/link";
import { FormEvent, useRef, useState } from "react";
import { MerchantLanguageSwitch, useMerchantLocale } from "@/lib/merchantLocale";

type Receipt = { status: string; reference: string; email_verification_required: boolean; verification_email_sent?: boolean };
const inputClass = "mt-2 min-h-12 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-base text-slate-950 focus:border-(--color-primary) focus:outline-2 focus:outline-offset-2 focus:outline-(--color-primary)";

export default function PartnerApplicationForm({ partnerTypes }: { partnerTypes: string[] }) {
  const { t, locale } = useMerchantLocale();
  const [pending, setPending] = useState(false);
  const inFlight = useRef(false);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [message, setMessage] = useState("");
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const text = (key: string) => String(fields.get(key) ?? "").trim();
    const password = String(fields.get("password") ?? "");
    const confirmation = String(fields.get("password_confirmation") ?? "");
    if (password !== confirmation) {setErrors({password_confirmation:[t("Passwords do not match.", "দুটি পাসওয়ার্ড এক হয়নি।")]});return;}
    inFlight.current = true;setPending(true);setMessage("");setErrors({});
    try {
      const base = (process.env.NEXT_PUBLIC_API_URL || "/api/ecommerce").replace(/\/$/, "");
      const response = await fetch(`${base}/merchant-applications`, { method:"POST", headers:{ Accept:"application/json", "Content-Type":"application/json" }, signal:AbortSignal.timeout(25000), body:JSON.stringify({ name:text("name"),email:text("email"),mobile_number:text("mobile_number").replace(/[০-৯]/g, digit=>String("০১২৩৪৫৬৭৮৯".indexOf(digit))),store_name:text("store_name"),district:text("district") || undefined,store_type:text("store_type") || undefined,password,password_confirmation:confirmation,accepted_terms:fields.get("accepted_terms")==="on" }) });
      const result = await response.json();
      if (!response.ok) {setErrors(result.errors ?? {});throw new Error(result.message || t("The application could not be submitted. Please review your details.", "আবেদন পাঠানো যায়নি। দেওয়া তথ্য যাচাই করুন।"));}
      if (!result.data?.reference) throw new Error(t("We could not confirm the application. Please retry with the same details.", "আবেদনের অবস্থা নিশ্চিত করা যায়নি। একই তথ্য দিয়ে আবার চেষ্টা করুন।"));
      setReceipt(result.data);
      for (const key of ["password", "password_confirmation"]) { const input = form.elements.namedItem(key); if(input instanceof HTMLInputElement) input.value=""; }
    } catch(error) {
      setMessage(error instanceof Error && error.name !== "TimeoutError" && error.name !== "AbortError" ? error.message : t("The response took too long. Your application may have been saved. Retry with the same details to check its status; do not create another account.", "উত্তর পেতে সময় লাগছে। আবেদন সংরক্ষিত হয়ে থাকতে পারে। একই তথ্য দিয়ে আবার চেষ্টা করুন; নতুন অ্যাকাউন্ট খুলবেন না।"));
    } finally {inFlight.current=false;setPending(false);}
  }
  const field = (name: string, label: string, type="text", required=true, autocomplete?: string) => <div><label htmlFor={`merchant-${name}`} className="font-semibold text-slate-900">{label}{!required ? <span className="ml-1 font-normal text-slate-600">{t("(optional)", "(ঐচ্ছিক)")}</span> : null}</label><input id={`merchant-${name}`} name={name} type={type} required={required} autoComplete={autocomplete} aria-invalid={Boolean(errors[name])} aria-describedby={errors[name] ? `merchant-${name}-error` : undefined} className={inputClass} />{errors[name] ? <p id={`merchant-${name}-error`} className="mt-1 text-sm text-red-800">{errors[name][0]}</p> : null}</div>;

  return <section lang={locale === "bn" ? "bn-BD" : "en-BD"} className="merchant-entry rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7"><div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-bold">{t("Merchant application", "বিক্রেতা হওয়ার আবেদন")}</h2><MerchantLanguageSwitch /></div>
    <p className="mb-5 text-slate-700">{t("This is a business application, separate from a shopping account. Verify your email; our team then reviews your store. Store access starts only after approval.", "এটি ব্যবসার আবেদন, কেনাকাটার অ্যাকাউন্ট থেকে আলাদা। ইমেইল যাচাইয়ের পর আমাদের টিম দোকানের তথ্য পর্যালোচনা করবে। অনুমোদনের পর দোকান পরিচালনা করতে পারবেন।")}</p>
    <p className="mb-6 rounded-xl bg-blue-50 p-4 text-sm text-blue-950">{t("Already use AndgateBOS or Hawkeri with this email? Enter that account’s current password to verify ownership. Your existing password will not change.", "এই ইমেইলে AndgateBOS বা Hawkeri অ্যাকাউন্ট আছে? মালিকানা যাচাই করতে সেই অ্যাকাউন্টের বর্তমান পাসওয়ার্ড দিন। আগের পাসওয়ার্ড বদলাবে না।")} <Link href="https://merchant.hawkeri.com/forgot-password" className="inline-flex min-h-11 items-center font-semibold underline">{t("Forgot password?", "পাসওয়ার্ড ভুলে গেছেন?")}</Link></p>
    {receipt ? <div role="status" tabIndex={-1} className="rounded-xl border border-green-300 bg-green-50 p-5 text-green-950"><h3 className="text-lg font-bold">{t("Application received", "আবেদন পাওয়া গেছে")}</h3><p className="mt-2">{t("Reference", "আবেদন নম্বর")}: <strong>{receipt.reference}</strong></p><p className="mt-3">{receipt.email_verification_required ? receipt.verification_email_sent === false ? t("Your application is saved, but the verification email could not be sent. Retry with the same details below to resend it.", "আবেদন সংরক্ষিত হয়েছে, তবে যাচাইয়ের ইমেইল পাঠানো যায়নি। নিচে একই তথ্য দিয়ে আবার চেষ্টা করুন।") : t("Check your inbox and spam folder. Open the email verification link before your application can be approved.", "ইনবক্স ও স্প্যাম ফোল্ডার দেখুন। অনুমোদনের আগে ইমেইলের লিংক দিয়ে যাচাই সম্পন্ন করুন।") : receipt.status === "approved" ? t("Your application is approved. Sign in with your business account.", "আপনার আবেদন অনুমোদিত। ব্যবসার অ্যাকাউন্টে সাইন ইন করুন।") : t("Your email is verified. The platform team will review your application. You do not need to submit another application.", "আপনার ইমেইল যাচাই করা আছে। টিম আবেদন পর্যালোচনা করবে। নতুন আবেদন করার প্রয়োজন নেই।")}</p><div className="mt-4 flex flex-wrap gap-3"><Link href="https://merchant.hawkeri.com/login" className="inline-flex min-h-11 items-center rounded-xl bg-(--color-primary) px-4 font-semibold text-white">{t("Merchant sign in", "বিক্রেতা সাইন ইন")}</Link>{receipt.email_verification_required ? <button type="button" onClick={()=>setReceipt(null)} className="min-h-11 rounded-xl border border-green-700 px-4 font-semibold">{t("Resend verification", "যাচাইয়ের ইমেইল আবার পাঠান")}</button> : null}</div></div> : null}
    <form ref={formRef} onSubmit={submit} hidden={Boolean(receipt)} aria-busy={pending}>
      {message ? <p role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-red-900">{message}</p> : null}
      <fieldset disabled={pending} className="grid gap-5 sm:grid-cols-2">
        {field("name",t("Your name", "আপনার নাম"),"text",true,"name")}
        {field("store_name",t("Store name", "দোকানের নাম"),"text",true,"organization")}
        {field("email",t("Business email", "ব্যবসার ইমেইল"),"email",true,"email")}
        {field("mobile_number",t("Mobile number", "মোবাইল নম্বর"),"tel",true,"tel")}
        {field("district",t("District", "জেলা"),"text",false,"address-level2")}
        <div><label htmlFor="merchant-store_type" className="font-semibold">{t("Business type (optional)", "ব্যবসার ধরন (ঐচ্ছিক)")}</label><select id="merchant-store_type" name="store_type" className={inputClass}><option value="">{t("Choose a type", "ধরন বাছুন")}</option>{partnerTypes.map(type=><option key={type} value={type}>{type}</option>)}</select>{errors.store_type ? <p role="alert" className="text-sm text-red-800">{errors.store_type[0]}</p> : null}</div>
        {field("password",t("Password (current account or new account)", "পাসওয়ার্ড (আগের বা নতুন অ্যাকাউন্টের)"),"password",true,"current-password")}
        {field("password_confirmation",t("Confirm password", "পাসওয়ার্ড আবার দিন"),"password",true,"current-password")}
        <p className="text-sm text-slate-700 sm:col-span-2">{t("For a new account, use at least 8 characters. For an existing account, use its current password.", "নতুন অ্যাকাউন্টে কমপক্ষে ৮ অক্ষরের পাসওয়ার্ড দিন। আগে অ্যাকাউন্ট থাকলে বর্তমান পাসওয়ার্ড দিন।")}</p>
        <label className="flex min-h-11 items-start gap-3 text-sm sm:col-span-2"><input type="checkbox" name="accepted_terms" required className="mt-1 h-5 w-5 shrink-0 accent-(--color-primary)" /><span>{t("I agree to the", "আমি সম্মত হচ্ছি")}{" "}<Link href="/terms" target="_blank" className="font-semibold underline">{t("terms", "শর্তাবলি")}</Link>{" "}{t("and", "এবং")}{" "}<Link href="/privacy-policy" target="_blank" className="font-semibold underline">{t("privacy policy", "গোপনীয়তা নীতিতে")}</Link>.</span></label>
        {errors.accepted_terms ? <p role="alert" className="text-sm text-red-800 sm:col-span-2">{errors.accepted_terms[0]}</p> : null}
        <button type="submit" className="min-h-12 rounded-xl bg-(--color-primary) px-5 py-3 font-semibold text-white disabled:opacity-60 sm:col-span-2">{pending ? t("Submitting…", "আবেদন পাঠানো হচ্ছে…") : t("Submit merchant application", "বিক্রেতা হওয়ার আবেদন পাঠান")}</button>
      </fieldset>
    </form>
  </section>;
}
