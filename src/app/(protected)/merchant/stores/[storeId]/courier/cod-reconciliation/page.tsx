"use client";

import { useParams } from "next/navigation";
import Container from "@/components/shared/Container";
import { useGetMerchantCodReconciliationQuery } from "@/features/merchant/merchantApi";
import { merchantCurrency } from "@/lib/merchantFeedback";
import { useMerchantLocale } from "@/lib/merchantLocale";

export default function CodReconciliationPage() {
  const storeId = Number(useParams<{ storeId: string }>().storeId);
  const { currentData, isFetching, isError, refetch } = useGetMerchantCodReconciliationQuery({ storeId });
  const { t, locale } = useMerchantLocale();
  const report = currentData?.data;
  const summary = report?.summary;
  const rows = [
    [t("Shipments", "পার্সেল"), summary?.shipment_count?.toLocaleString(locale === "bn" ? "bn-BD" : "en-IN") ?? "—"],
    [t("Delivered COD order value", "ডেলিভারি হওয়া সিওডি অর্ডারের মূল্য"), merchantCurrency(summary?.delivered_cod, locale)],
    [t("Recorded customer payments", "ক্রেতার কাছ থেকে আদায়"), merchantCurrency(summary?.store_receipts_total, locale)],
    [t("Payments without a matched courier", "কুরিয়ারের সঙ্গে মেলেনি এমন আদায়"), merchantCurrency(summary?.unmatched_receipts, locale)],
    [t("Awaiting courier settlement", "কুরিয়ার থেকে পাওনা"), report?.settlement_data_available === true ? merchantCurrency(summary?.unsettled_cod, locale) : t("Unverified", "যাচাই হয়নি")],
  ];
  return <section className="min-h-screen bg-(--color-bg) py-10"><Container><div className="max-w-4xl">
    <h1 className="text-2xl font-bold text-(--color-primary-900)">{t("COD reconciliation", "ক্যাশ অন ডেলিভারির হিসাব")}</h1>
    <p className="mt-2 text-sm">{t("Compare customer payments with the courier’s settlement statement.", "ক্রেতার কাছ থেকে আদায় আর কুরিয়ারের জমার বিবরণী মিলিয়ে দেখুন।")}</p>
    {isFetching && !report && <p className="mt-6" role="status">{t("Loading…", "হিসাব আসছে…")}</p>}
    {isError && <div className="mt-6" role="alert">{t("Could not load the COD report.", "সিওডির হিসাব আনা যায়নি।")} <button className="underline" onClick={() => void refetch()}>{t("Try again", "আবার চেষ্টা করুন")}</button></div>}
    {!isError && summary && <>
      {report?.period?.basis === "order_created_at" && <p className="mt-4 text-sm">{t("Order creation dates", "অর্ডার করার তারিখ")} · {report.period.from} – {report.period.to}</p>}
      <dl className="mt-6 grid gap-4 sm:grid-cols-2">{rows.map(([label, value]) => <div key={label} className="rounded-2xl border bg-white p-5"><dt className="text-sm">{label}</dt><dd className="mt-2 text-2xl font-bold">{value}</dd></div>)}</dl>
      {report?.settlement_data_available !== true && <p className="mt-4 text-sm">{t("Courier payout evidence is unavailable. A customer payment alone does not confirm a bank deposit.", "কুরিয়ার কত টাকা জমা দিয়েছে, তার তথ্য পাওয়া যায়নি। ক্রেতা টাকা দিলেও ব্যাংকে জমা হয়েছে কি না আলাদা করে মেলাতে হবে।")}</p>}
    </>}
  </div></Container></section>;
}
