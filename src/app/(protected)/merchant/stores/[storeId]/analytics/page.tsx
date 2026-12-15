"use client";
import { FormEvent, useRef, useState } from "react";
import { useParams } from "next/navigation";
import Container from "@/components/shared/Container";
import MerchantPageHeader from "@/components/merchant/MerchantPageHeader";
import MerchantFeedback from "@/components/merchant/MerchantFeedback";
import { useCreateMerchantReorderDraftMutation, useGetMerchantAnalyticsQuery } from "@/features/merchant/merchantApi";
import { useAppSelector } from "@/lib/hooks";
import { useMerchantLocale } from "@/lib/merchantLocale";
import { merchantCurrency, merchantErrorMessage } from "@/lib/merchantFeedback";

export default function AnalyticsPage() {
  const storeId = Number(useParams<{ storeId: string }>().storeId);
  return <AnalyticsContent key={storeId} storeId={storeId} />;
}

function AnalyticsContent({ storeId }: { storeId: number }) {
  const { t, locale } = useMerchantLocale();
  const errorText = (error: unknown, fallback: string) => merchantErrorMessage(error, fallback, t);
  const token = useAppSelector((state) => state.auth.token);
  const [period, setPeriod] = useState<{ from?: string; to?: string }>({});
  const [dateError, setDateError] = useState<string>();
  const { currentData, isLoading, isFetching, isError, error, refetch, fulfilledTimeStamp } = useGetMerchantAnalyticsQuery({ storeId, ...period });
  const [createDraft] = useCreateMerchantReorderDraftMutation();
  const [confirmDraft, setConfirmDraft] = useState(false);
  const [pending, setPending] = useState<"draft" | "download" | null>(null);
  const lock = useRef(false);
  const [actionError, setActionError] = useState<string>();
  const [draftReference, setDraftReference] = useState<string>();
  const analytics = currentData?.data;
  // The server returns the resolved date range, including its default last 30 days.
  const resolvedPeriod = (analytics as { period?: { from: string; to: string } } | undefined)?.period;
  const summary = analytics?.summary;
  const candidates = analytics?.reorder_candidates ?? [];
  const count = (value: number) => value.toLocaleString(locale === "bn" ? "bn-BD" : "en-BD");
  const applyDates = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const from = String(form.get("from") ?? ""); const to = String(form.get("to") ?? "");
    if (from && to && from > to) { setDateError(t("End date must be on or after the start date.", "শেষ তারিখ শুরুর তারিখের আগে হতে পারবে না।")); return; }
    setDateError(undefined); setPeriod({ from: from || undefined, to: to || undefined }); setConfirmDraft(false);
  };
  const makeDraft = async () => {
    if (lock.current || isError || isFetching || !candidates.length || draftReference) return;
    lock.current = true; setPending("draft"); setActionError(undefined);
    try {
      const result = await createDraft({ storeId, product_ids: candidates.map((product) => product.id) }).unwrap();
      setDraftReference(result.data.draft_reference); setConfirmDraft(false);
    } catch (failure) { setActionError(errorText(failure, t("Could not confirm the reorder draft. Check your purchase drafts before trying again.", "পুনরায় ক্রয়ের খসড়া নিশ্চিত করা যায়নি। আবার চেষ্টা করার আগে ক্রয়ের খসড়াগুলো দেখুন।"))); }
    finally { lock.current = false; setPending(null); }
  };
  const download = async () => {
    if (lock.current || !summary || isError || isFetching) return;
    lock.current = true; setPending("download"); setActionError(undefined);
    try {
      const api = process.env.NEXT_PUBLIC_API_URL;
      if (!api) throw new Error("API is not configured");
      const query = new URLSearchParams();
      if (period.from) query.set("from", period.from);
      if (period.to) query.set("to", period.to);
      const response = await fetch(`${api.replace(/\/$/, "")}/merchant/stores/${storeId}/analytics/export?${query}`, { credentials: "include", headers: { Accept: "text/csv", ...(token ? { Authorization: `Bearer ${token}` } : {}) }, signal: AbortSignal.timeout(30000) });
      if (!response.ok) throw { status: response.status, data: await response.json().catch(() => null) };
      if (!response.headers.get("content-type")?.includes("text/csv")) throw new Error("Expected a CSV report");
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a"); link.href = url; link.download = `store-${storeId}-orders.csv`; document.body.appendChild(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (failure) { setActionError(errorText(failure, t("Could not download the report. Please try again.", "রিপোর্ট ডাউনলোড করা যায়নি। আবার চেষ্টা করুন।"))); }
    finally { lock.current = false; setPending(null); }
  };
  return <section className="min-h-screen bg-slate-50 py-6 sm:py-10"><Container>
    <MerchantPageHeader eyebrow={t("Reports", "রিপোর্ট")} title={t("Store analytics", "দোকানের বিশ্লেষণ")} description={t("Review ecommerce orders for this store and period. Order value is not money collected or profit.", "এই দোকানের নির্দিষ্ট সময়ের অনলাইন অর্ডার দেখুন। অর্ডারের মূল্য আদায় করা টাকা বা লাভ নয়।")} backHref="/merchant" backLabel={t("Merchant Center", "মার্চেন্ট সেন্টার")} actions={<button type="button" disabled={!summary || isError || isFetching || !!pending} onClick={() => void download()} className="min-h-11 rounded-xl border border-slate-300 bg-white px-4 font-semibold text-slate-800 disabled:opacity-50">{pending === "download" ? t("Downloading…", "ডাউনলোড হচ্ছে…") : t("Download orders CSV", "অর্ডারের CSV ডাউনলোড")}</button>} />
    <form data-merchant-filter onSubmit={applyDates} className="mt-6 flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-white p-4">
      <div className="min-w-40 flex-1"><label htmlFor="analytics-from" className="mb-2 block text-sm font-semibold">{t("From (optional)", "শুরু (ঐচ্ছিক)")}</label><input id="analytics-from" name="from" type="date" className="min-h-11 w-full rounded-lg border border-slate-300 px-3" /></div>
      <div className="min-w-40 flex-1"><label htmlFor="analytics-to" className="mb-2 block text-sm font-semibold">{t("To (optional)", "শেষ (ঐচ্ছিক)")}</label><input id="analytics-to" name="to" type="date" className="min-h-11 w-full rounded-lg border border-slate-300 px-3" /></div>
      <button disabled={!!pending} className="min-h-11 rounded-lg bg-(--color-primary) px-4 font-semibold text-white disabled:opacity-50">{t("Apply dates", "তারিখ প্রয়োগ করুন")}</button>
      {dateError ? <p role="alert" className="w-full text-sm text-red-700">{dateError}</p> : null}
    </form>
    {isError ? <MerchantFeedback error onRetry={() => void refetch()} retrying={isFetching}>{errorText(error, t("Analytics could not be loaded. We cannot confirm sales totals right now.", "বিশ্লেষণ লোড করা যায়নি। এখন বিক্রির মোট হিসাব নিশ্চিত করা যাচ্ছে না।"))}</MerchantFeedback> : null}
    {!summary && (isLoading || isFetching) ? <p role="status" className="mt-6 rounded-xl border bg-white p-6 text-slate-600">{t("Loading store analytics…", "দোকানের বিশ্লেষণ লোড হচ্ছে…")}</p> : null}
    {actionError ? <MerchantFeedback error>{actionError}</MerchantFeedback> : null}
    {draftReference ? <MerchantFeedback>{t("Reorder draft created", "পুনরায় ক্রয়ের খসড়া তৈরি হয়েছে")}: <strong>{draftReference}</strong>. {t("Review it in AndgateBOS purchasing before placing an order. Stock has not been received.", "অর্ডার দেওয়ার আগে AndgateBOS-এর ক্রয় বিভাগে খসড়াটি দেখুন। এখনো পণ্য গ্রহণ করা হয়নি।")}</MerchantFeedback> : null}
    {summary ? <>
      <div className="mt-5 text-sm leading-6 text-slate-600"><p>{t("Store", "দোকান")}: #{storeId} · {resolvedPeriod ? `${resolvedPeriod.from} — ${resolvedPeriod.to}` : t("Selected period; default is the last 30 days.", "নির্বাচিত সময়; ডিফল্ট গত ৩০ দিন।")}</p>{fulfilledTimeStamp ? <p>{t("Last received", "সর্বশেষ তথ্য এসেছে")}: {new Date(fulfilledTimeStamp).toLocaleString(locale === "bn" ? "bn-BD" : "en-BD", { timeZone: "Asia/Dhaka" })} ({t("Bangladesh time", "বাংলাদেশ সময়")})</p> : null}{isFetching ? <p role="status">{t("Refreshing; showing the last available results.", "হালনাগাদ হচ্ছে; সর্বশেষ পাওয়া ফল দেখানো হচ্ছে।")}</p> : null}{isError ? <p className="font-semibold text-amber-800">{t("These are previously loaded results and may be out of date.", "এগুলো আগে লোড করা ফল; বর্তমান তথ্যের সঙ্গে অমিল থাকতে পারে।")}</p> : null}</div>
      <dl className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[
        [t("Order value", "অর্ডারের মূল্য"), merchantCurrency(summary.revenue, locale), t("Cancelled and returned orders excluded. Not collected cash or profit.", "বাতিল ও ফেরত অর্ডার বাদ। এটি আদায় করা নগদ টাকা বা লাভ নয়।")],
        [t("Orders", "অর্ডার"), count(summary.orders), t("Orders included in this period’s value.", "এই সময়ের অর্ডারের মূল্যে অন্তর্ভুক্ত অর্ডার।")],
        [t("Average order value", "অর্ডারের গড় মূল্য"), merchantCurrency(summary.average_order_value, locale), t("Average of included order totals, with paisa retained.", "অন্তর্ভুক্ত অর্ডারের গড় মূল্য, পয়সাসহ।")],
        [t("Repeat customers", "পুনরায় কেনা ক্রেতা"), count(summary.repeat_customers), t("Linked customers with more than one order in the period; its status rules differ from order value.", "এই সময়ে একাধিক অর্ডার করা যুক্ত ক্রেতা; অর্ডারের মূল্যের চেয়ে এখানে অর্ডারের অবস্থা গণনার নিয়ম আলাদা।")],
      ].map(([label, value, help]) => <div key={label} className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5"><dt className="text-sm font-semibold text-slate-700">{label}</dt><dd className="mt-2 break-words text-2xl font-bold text-slate-900">{value}</dd><p className="mt-2 text-sm leading-6 text-slate-600">{help}</p></div>)}</dl>
      <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-bold">{t("Stock to review", "যেসব মজুত দেখা দরকার")}</h2><p className="mt-1 text-sm text-slate-600">{t("Up to 20 current low-stock products; independent of the report dates.", "বর্তমানে কম মজুতের সর্বোচ্চ ২০টি পণ্য; রিপোর্টের তারিখের সঙ্গে সম্পর্কিত নয়।")}</p></div><button type="button" disabled={!candidates.length || !!pending || isFetching || isError || !!draftReference} onClick={() => { setConfirmDraft(true); setActionError(undefined); }} className="min-h-11 rounded-lg bg-(--color-primary) px-4 font-semibold text-white disabled:opacity-50">{t("Create reorder draft", "পুনরায় ক্রয়ের খসড়া করুন")}</button></div>
        {confirmDraft ? <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50 p-4"><p className="text-sm leading-6">{t(`Create a purchase draft for the ${candidates.length} products listed below? This does not receive stock or place a supplier order.`, `নিচের ${count(candidates.length)}টি পণ্যের ক্রয়ের খসড়া তৈরি করবেন? এতে পণ্য গ্রহণ বা সরবরাহকারীকে অর্ডার দেওয়া হবে না।`)}</p><div className="mt-3 flex flex-wrap gap-2"><button type="button" disabled={!!pending || isFetching || isError} onClick={() => void makeDraft()} className="min-h-11 rounded-lg bg-(--color-primary) px-4 font-semibold text-white disabled:opacity-50">{pending === "draft" ? t("Creating…", "তৈরি হচ্ছে…") : t("Confirm draft", "খসড়া নিশ্চিত করুন")}</button><button type="button" disabled={!!pending} onClick={() => setConfirmDraft(false)} className="min-h-11 rounded-lg border border-slate-300 bg-white px-4 font-semibold">{t("Cancel", "বাতিল")}</button></div></div> : null}
        {candidates.length ? <ul className="mt-4 divide-y divide-slate-200">{candidates.map((product) => <li key={product.id} className="flex flex-wrap justify-between gap-2 py-3 text-sm"><span className="min-w-0 break-words font-semibold">{product.product_name}</span><span className="text-slate-600">{t("Stock", "মজুত")}: {count(product.quantity)} · {t("Alert at", "সতর্কতার সীমা")}: {count(product.threshold)}</span></li>)}</ul> : <p className="mt-4 text-sm text-slate-600">{t("No low-stock products were returned by the server.", "সার্ভার থেকে কম মজুতের কোনো পণ্য পাওয়া যায়নি।")}</p>}
      </section>
    </> : null}
  </Container></section>;
}
