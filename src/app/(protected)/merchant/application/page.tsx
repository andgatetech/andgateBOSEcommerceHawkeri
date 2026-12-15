"use client";
import Link from "next/link";
import { FormEvent, useRef, useState } from "react";
import { useApplyForMerchantMutation, useGetMerchantApplicationQuery, merchantApi, type MerchantApplication } from "@/features/merchant/merchantApi";
import { useAppDispatch } from "@/lib/hooks";
import { useMerchantLocale } from "@/lib/merchantLocale";
import { merchantErrorMessage } from "@/lib/merchantFeedback";
import MerchantFeedback from "@/components/merchant/MerchantFeedback";

export default function MerchantApplicationPage() {
  const { t } = useMerchantLocale();
  const errorText = (error: unknown, fallback: string) => merchantErrorMessage(error, fallback, t);
  const dispatch = useAppDispatch();
  const { currentData, isLoading, isFetching, isError, error, refetch } = useGetMerchantApplicationQuery();
  const [apply, { isLoading: submitting }] = useApplyForMerchantMutation();
  const lock = useRef(false);
  const [storeName, setStoreName] = useState("");
  const [district, setDistrict] = useState("");
  const [submitError, setSubmitError] = useState<string>();
  const [success, setSuccess] = useState<string>();
  const application = currentData?.data as (MerchantApplication & { reference?: string; email_verification_required?: boolean }) | undefined;
  const status = application?.status;
  const approved = status === "approved";
  const canApply = !isError && (status === "none" || status === "rejected");
  const statusLabels: Record<string, string> = { none: t("Not submitted", "জমা দেওয়া হয়নি"), pending: t("Waiting for review", "পর্যালোচনার অপেক্ষায়"), approved: t("Approved", "অনুমোদিত"), rejected: t("Changes needed", "পরিবর্তন প্রয়োজন") };
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    if (lock.current || !canApply) return;
    if (!storeName.trim()) { setSubmitError(t("Enter your store name.", "দোকানের নাম লিখুন।")); return; }
    lock.current = true; setSubmitError(undefined); setSuccess(undefined);
    try {
      const result = await apply({ store_name: storeName.trim(), district: district.trim() || undefined }).unwrap();
      form.dispatchEvent(new Event("hawkeri:form-saved", { bubbles: true }));
      dispatch(merchantApi.util.upsertQueryData("getMerchantApplication", undefined, result));
      setSuccess(t("Your application was submitted. Check this page for the review outcome.", "আপনার আবেদন জমা হয়েছে। পর্যালোচনার ফল জানতে এই পৃষ্ঠা দেখুন।"));
      void refetch();
    } catch (failure) { setSubmitError(errorText(failure, t("Could not submit your application. Your details are still here. Please try again.", "আবেদন জমা দেওয়া যায়নি। আপনার তথ্য রাখা হয়েছে। আবার চেষ্টা করুন।"))); }
    finally { lock.current = false; }
  }
  return <main className="mx-auto max-w-2xl px-5 py-8 sm:py-12">
    <h1 className="text-3xl font-bold text-(--color-primary-900)">{t("Merchant application", "মার্চেন্ট আবেদন")}</h1>
    <p className="mt-3 text-sm leading-6 text-slate-600">{t("Track your request to manage a Hawkeri store. Verify your email before approval. Your application and customer shopping account are separate roles.", "হকারিতে দোকান পরিচালনার আবেদনের অবস্থা দেখুন। অনুমোদনের আগে ইমেইল যাচাই করুন। মার্চেন্ট আবেদন ও কেনাকাটার ক্রেতা অ্যাকাউন্টের ভূমিকা আলাদা।")}</p>
    {success ? <MerchantFeedback>{success}</MerchantFeedback> : null}
    {isError ? <MerchantFeedback error onRetry={() => void refetch()} retrying={isFetching}>{errorText(error, t("We could not check your application status. Please retry before submitting another request.", "আবেদনের অবস্থা জানা যায়নি। নতুন আবেদন করার আগে আবার চেষ্টা করুন।"))}</MerchantFeedback> : null}
    {!application && (isLoading || isFetching) ? <p role="status" className="mt-6 rounded-xl border p-5 text-slate-600">{t("Checking your application…", "আপনার আবেদন যাচাই হচ্ছে…")}</p> : null}
    {application ? <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <h2 className="font-semibold text-slate-900">{t("Status", "অবস্থা")}: {statusLabels[status ?? ""] ?? t("Under review", "পর্যালোচনাধীন")}</h2>
      {application.reference ? <p className="mt-3 text-sm text-slate-700">{t("Application reference", "আবেদনের নম্বর")}: <strong>{application.reference}</strong></p> : null}
      {application.email_verification_required ? <p role="status" className="mt-3 rounded-lg bg-amber-50 p-3 text-sm leading-6 text-amber-900">{t("Verify your email using the link sent to your inbox before your application can be approved. Check Spam too. If the link has expired, return to the merchant application page to request a new email.", "অনুমোদনের আগে ইনবক্সে পাঠানো লিংক থেকে ইমেইল যাচাই করুন। স্প্যাম ফোল্ডারও দেখুন। লিংকের মেয়াদ শেষ হলে নতুন ইমেইলের জন্য মার্চেন্ট আবেদন পৃষ্ঠায় ফিরে যান।")} <Link href="/become-partner" className="font-semibold underline">{t("Open application page", "আবেদন পৃষ্ঠায় যান")}</Link></p> : null}
      {isFetching ? <p role="status" className="mt-2 text-sm text-slate-600">{t("Refreshing status…", "অবস্থা হালনাগাদ হচ্ছে…")}</p> : null}
      {status === "pending" ? <p className="mt-3 text-sm leading-6 text-slate-700">{t("Your application is waiting for platform review. You do not need to apply again. Approval and store access will be shown here.", "আপনার আবেদন প্ল্যাটফর্মের পর্যালোচনার অপেক্ষায় আছে। আবার আবেদন করার প্রয়োজন নেই। অনুমোদন ও দোকানে প্রবেশের তথ্য এখানে দেখানো হবে।")}</p> : null}
      {approved ? <><p className="mt-3 text-sm leading-6 text-slate-700">{t("Your application is approved. Open Merchant Center to view the stores available to your account and finish setup.", "আপনার আবেদন অনুমোদিত। মার্চেন্ট সেন্টারে আপনার অ্যাকাউন্টের দোকানগুলো দেখুন এবং সেটআপ সম্পন্ন করুন।")}</p>{application.package ? <p className="mt-3 text-sm text-slate-700">{t("Package", "প্যাকেজ")}: <strong>{application.package === "hawkeri_merchant_starter" ? "Hawkeri Merchant Starter" : application.package}</strong></p> : null}<Link href="/merchant" className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-(--color-primary) px-4 py-3 font-semibold text-white">{t("Open Merchant Center", "মার্চেন্ট সেন্টারে যান")}</Link></> : null}
      {application.rejection_reason ? <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm leading-6 text-amber-900">{t("Review note", "পর্যালোচনার মন্তব্য")}: {application.rejection_reason}</p> : null}
      {canApply ? <form onSubmit={submit} aria-busy={submitting} className="mt-5 space-y-4">
        <div><label htmlFor="application-store-name" className="mb-2 block text-sm font-semibold">{t("First store name (required)", "প্রথম দোকানের নাম (আবশ্যক)")}</label><input id="application-store-name" required maxLength={255} disabled={submitting} value={storeName} onChange={(event) => setStoreName(event.target.value)} className="min-h-11 w-full rounded-xl border border-slate-300 px-3" /></div>
        <div><label htmlFor="application-district" className="mb-2 block text-sm font-semibold">{t("District (optional)", "জেলা (ঐচ্ছিক)")}</label><input id="application-district" maxLength={120} disabled={submitting} value={district} onChange={(event) => setDistrict(event.target.value)} className="min-h-11 w-full rounded-xl border border-slate-300 px-3" /></div>
        {submitError ? <p role="alert" className="text-sm leading-6 text-red-700">{submitError}</p> : null}
        <button disabled={submitting} className="min-h-11 rounded-xl bg-(--color-primary) px-4 py-3 font-semibold text-white disabled:opacity-60">{submitting ? t("Submitting…", "জমা হচ্ছে…") : t("Submit application", "আবেদন জমা দিন")}</button>
      </form> : null}
    </section> : null}
  </main>;
}
