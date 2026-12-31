"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import Container from "@/components/shared/Container";
import { useGetMerchantOrderQuery } from "@/features/merchant/merchantApi";
import { merchantCurrency } from "@/lib/merchantFeedback";
import { useMerchantLocale } from "@/lib/merchantLocale";
import { merchantStatus } from "@/lib/merchantOrderStatus";

export default function MerchantOrderDetailsPage() {
  const { storeId, orderId } = useParams<{ storeId: string; orderId: string }>();
  const { currentData, isFetching, isError, refetch } = useGetMerchantOrderQuery({ storeId: Number(storeId), orderId: Number(orderId) });
  const order = currentData?.data;
  const { t, locale } = useMerchantLocale();
  return <section className="min-h-[calc(100vh-220px)] bg-(--color-bg) py-10"><Container>
    <Link href={`/merchant/stores/${storeId}/orders`} className="text-sm font-semibold text-(--color-primary)">← {t("Orders", "অর্ডার")}</Link>
    {isFetching && !order && <p role="status" className="mt-6">{t("Loading order…", "অর্ডার আসছে…")}</p>}
    {isError && <div role="alert" className="mt-6 text-red-700">{t("Order could not be loaded.", "অর্ডার আনা যায়নি।")} <button className="underline" onClick={() => void refetch()}>{t("Try again","আবার চেষ্টা করুন")}</button></div>}
    {order && !isError && <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_320px]">
      <div className="min-w-0 rounded-2xl border border-(--color-border) bg-white p-6">
        <p className="text-sm text-(--color-primary)">{t("Order details", "অর্ডারের বিবরণ")}</p><h1 className="mt-2 break-words text-2xl font-bold">{order.order_number}</h1>
        <p className="mt-1 text-sm">{merchantStatus(order.status,t)} · {order.payment_status ? merchantStatus(order.payment_status,t) : t("Payment status unavailable","পেমেন্টের অবস্থা জানা যায়নি")}</p>
        <ul className="mt-6 divide-y divide-(--color-border)">{order.items.map((item, index) => <li key={index} className="flex flex-wrap justify-between gap-4 py-4">
          <div className="min-w-0 break-words"><p className="font-semibold">{item.product_name}</p><p className="text-sm">{t("Quantity","পরিমাণ")} {item.quantity.toLocaleString(locale === "bn" ? "bn-BD" : "en-IN")}{item.sku && <span> · SKU {item.sku}</span>}</p></div>
          <p className="font-semibold">{merchantCurrency(item.subtotal,locale)}</p>
        </li>)}</ul>
      </div>
      <aside className="min-w-0 rounded-2xl border border-(--color-border) bg-white p-6"><h2 className="font-bold">{t("Customer","ক্রেতা")}</h2>
        <p className="mt-3 text-sm">{order.customer?.name || t("Name unavailable","ক্রেতার নাম পাওয়া যায়নি")}</p>
        <p className="text-sm">{order.customer?.mobile_number || t("No phone provided","ফোন নম্বর দেওয়া হয়নি")}</p>
        <p className="break-all text-sm">{order.customer?.email || t("No email provided","ইমেইল দেওয়া হয়নি")}</p>
        <dl className="mt-6 space-y-2 border-t pt-4 text-sm">
          <div className="flex justify-between"><dt>{t("Items","পণ্যের মূল্য")}</dt><dd>{merchantCurrency(order.subtotal,locale)}</dd></div>
          <div className="flex justify-between"><dt>{t("Delivery fee","ডেলিভারি খরচ")}</dt><dd>{merchantCurrency(order.shipping_fee,locale)}</dd></div>
          <div className="flex justify-between font-bold"><dt>{t("Total bill","মোট বিল")}</dt><dd>{merchantCurrency(order.total,locale)}</dd></div>
          <div className="flex justify-between"><dt>{t("Recorded payments", "নথিভুক্ত আদায়")}</dt><dd>{merchantCurrency(order.paid_amount,locale)}</dd></div>
          <div className="flex justify-between"><dt>{t("Amount due", "বাকি টাকা")}</dt><dd>{merchantCurrency(order.due_amount,locale)}</dd></div>
        </dl>
        <h2 className="mt-6 font-bold">{t("Collection receipts", "আদায়ের রসিদ")}</h2>
        {order.receipts?.length ? <ul className="mt-2 divide-y">{order.receipts.map(receipt =>
          <li className="flex justify-between gap-2 py-2 text-sm" key={receipt.id}>
            <span>{t("Receipt", "রসিদ")} #{receipt.id.toLocaleString(locale === "bn" ? "bn-BD" : "en-BD")}</span>
            <span>{merchantCurrency(receipt.amount, locale)}</span>
          </li>)}</ul> : <p className="mt-2 text-sm">{Array.isArray(order.receipts)
            ? t("No collection receipts recorded.", "আদায়ের কোনো রসিদ নেই।")
            : t("Receipt details unavailable.", "রসিদের বিবরণ পাওয়া যায়নি।")}</p>}
      </aside>
    </div>}
  </Container></section>;
}
