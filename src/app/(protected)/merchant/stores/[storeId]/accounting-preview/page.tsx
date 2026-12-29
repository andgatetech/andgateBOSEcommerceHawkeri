"use client";

import { useParams } from "next/navigation";
import Container from "@/components/shared/Container";
import { useGetMerchantAccountingPreviewQuery } from "@/features/merchant/merchantApi";
import { merchantCurrency } from "@/lib/merchantFeedback";
import { useMerchantLocale } from "@/lib/merchantLocale";

export default function AccountingPreviewPage() {
  const storeId = Number(useParams<{ storeId: string }>().storeId);
  const { currentData, isLoading, isError, refetch } = useGetMerchantAccountingPreviewQuery(storeId);
  const { t, locale } = useMerchantLocale();
  const preview = currentData?.data;
  const reviewCount = preview?.reconciliation_review_count ?? 0;
  return (
    <section className="min-h-screen bg-(--color-bg) py-10">
      <Container>
        <div className="max-w-3xl">
          <h1 className="text-2xl font-bold text-(--color-primary-900)">{t("Accounting preview", "হিসাবের সারাংশ")}</h1>
          <p className="mt-1 text-sm text-(--color-text-muted)">{t("Sales, amounts received and outstanding balances for this store’s Hawkeri orders.", "হাওকেরিতে এই দোকানের অর্ডার থেকে মোট বিক্রি, আদায় আর বাকি টাকার হিসাব।")}</p>
          {isLoading && <p role="status" className="mt-6">{t("Loading…", "হিসাব আসছে…")}</p>}
          {isError && <div role="alert" className="mt-5">
            {t("Could not load this store’s totals.", "এই দোকানের হিসাব আনা যায়নি।")}
            <button type="button" onClick={() => void refetch()} className="ml-2 underline">{t("Try again", "আবার চেষ্টা করুন")}</button>
          </div>}
          {preview && !isError && <>
            <dl className="mt-6 grid gap-4 sm:grid-cols-3">
              {[
                { label: t("Sales", "বিক্রি"), value: preview.sales_total },
                { label: t("Amount received", "আদায়"), value: preview.paid_total },
                { label: t("Outstanding", "বাকি"), value: preview.outstanding_total },
              ].map(({label,value}) => <div key={label} className="rounded-2xl border bg-white p-5">
                <dt className="text-sm text-(--color-text-muted)">{label}</dt>
                <dd className="mt-2 text-2xl font-bold">{merchantCurrency(value,locale)}</dd>
              </div>)}
            </dl>
            {reviewCount > 0 && <p className="mt-5 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
              {t(`Orders requiring finance review: ${reviewCount}. These are excluded from the totals above.`,
                `${reviewCount.toLocaleString("bn-BD")}টি অর্ডারের হিসাব যাচাই বাকি। ওপরের মোট হিসাবে এগুলো ধরা হয়নি।`)}
            </p>}
            <p className="mt-4 text-sm text-(--color-text-muted)">{t("Viewing this summary does not post a journal entry.", "এই সারাংশ দেখলে হিসাবের খাতায় কোনো নতুন এন্ট্রি যোগ হয় না।")}</p>
          </>}
        </div>
      </Container>
    </section>
  );
}
