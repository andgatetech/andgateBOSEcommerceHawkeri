"use client";

import { useParams, useSearchParams } from "next/navigation";
import { merchantStatus } from "@/lib/merchantOrderStatus";
import { useMerchantLocale } from "@/lib/merchantLocale";
import { merchantErrorMessage } from "@/lib/merchantFeedback";
import { useState } from "react";
import Container from "@/components/shared/Container";
import CatalogPagination from "@/components/merchant/CatalogPagination";
import MerchantPageHeader from "@/components/merchant/MerchantPageHeader";
import OrderList from "@/components/merchant/OrderList";
import { useBulkUpdateMerchantOrderStatusMutation, useGetMerchantOrdersQuery, useUpdateMerchantOrderStatusMutation } from "@/features/merchant/merchantApi";

const STATUSES = ["pending", "confirmed", "packed", "shipped", "delivered", "cancelled", "returned"];

export default function MerchantOrdersPage() {
  const storeId = Number(useParams<{ storeId: string }>().storeId);
  const params = useSearchParams();
  return <OrderWorkspace key={storeId + ":" + params.toString()} storeId={storeId} params={params} />;
}

function OrderWorkspace({ storeId, params }: { storeId: number; params: Pick<URLSearchParams, "get"> }) {
  const { t } = useMerchantLocale();
  const [failure, setFailure] = useState("");
  const search = params.get("search") || "";
  const status = params.get("status") || "";
  const from = params.get("from") || "";
  const to = params.get("to") || "";
  const page = Math.max(1, Number(params.get("page") || 1));
  const { currentData: data, isFetching, isError, refetch } = useGetMerchantOrdersQuery({ storeId, search: search || undefined, status: status || undefined, from: from || undefined, to: to || undefined, page });
  const orders = data?.data.items ?? [];
  const [selected, setSelected] = useState<number[]>([]);
  const [chosenStatus, setBulkStatus] = useState("");
  const chosen = orders.filter(order => selected.includes(order.id));
  const common = (chosen[0]?.allowed_next_statuses ?? []).filter(value => chosen.every(order => order.allowed_next_statuses?.includes(value)));
  const bulkStatus = common.includes(chosenStatus) ? chosenStatus : common[0] ?? "";
  const [bulkUpdate, { isLoading: bulkSaving }] = useBulkUpdateMerchantOrderStatusMutation();
  const [updateStatus, { isLoading: saving }] = useUpdateMerchantOrderStatusMutation();
  const allSelected = orders.length > 0 && orders.every((order) => selected.includes(order.id));
  const last = Math.max(page, data?.data.pagination.last_page ?? 1);

  const toggle = (id: number) => setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  const applyBulk = async () => {
    if (!bulkStatus || !chosen.length || !window.confirm(t("Update the selected orders?", "বাছাই করা অর্ডারগুলোর অবস্থা বদলাবেন?"))) return;
    setFailure("");
    try {
      await bulkUpdate({ storeId, order_ids: chosen.map(o => o.id), status: bulkStatus }).unwrap();
      setSelected([]);
    } catch (error) {
      setFailure(merchantErrorMessage(error, t("Order update failed.", "অর্ডার আপডেট করা যায়নি।"), t));
    }
  };
  const changeStatus = async (orderId: number, status: string) => {
    setFailure("");
    try {
      await updateStatus({ storeId, orderId, status }).unwrap();
    } catch (error) {
      setFailure(merchantErrorMessage(error, t("Order update failed.", "অর্ডার আপডেট করা যায়নি।"), t));
    }
  };
  const pageHref = (next: number) => `?search=${encodeURIComponent(search)}&status=${encodeURIComponent(status)}&from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&page=${next}`;

  return (
    <section className="min-h-[calc(100vh-220px)] bg-(--color-bg) py-10">
      <Container>
        <MerchantPageHeader eyebrow={t("Store", "দোকান")} title={t("Orders", "অর্ডার")} description={t("Find orders and update their delivery status.", "অর্ডার খুঁজুন ও ডেলিভারির অবস্থা বদলান।")} backLabel={t("Merchant Center", "মার্চেন্ট সেন্টার")} backHref="/merchant" />
        <form className="mt-7 flex flex-wrap items-end gap-3 rounded-2xl border border-(--color-border) bg-white p-4 shadow-sm">
          <label htmlFor="order-search" className="text-xs font-semibold text-(--color-text-muted)">{t("Search", "খুঁজুন")}<input id="order-search" name="search" defaultValue={search} placeholder={t("Order, email, phone", "অর্ডার, ইমেইল বা ফোন")} className="mt-1 h-11 w-48 rounded-xl border bg-white px-3 text-sm" /></label>
          <label htmlFor="order-status" className="text-xs font-semibold text-(--color-text-muted)">{t("Status", "অবস্থা")}<select id="order-status" name="status" defaultValue={status} className="mt-1 h-11 rounded-xl border bg-white px-3 text-sm"><option value="">{t("All statuses", "সব অবস্থা")}</option>{STATUSES.map((item) => <option key={item} value={item}>{merchantStatus(item,t)}</option>)}</select></label>
          <label htmlFor="order-from" className="text-xs font-semibold text-(--color-text-muted)">{t("From", "শুরুর তারিখ")}<input id="order-from" name="from" type="date" defaultValue={from} className="mt-1 h-11 rounded-xl border bg-white px-3 text-sm" /></label>
          <label htmlFor="order-to" className="text-xs font-semibold text-(--color-text-muted)">{t("To", "শেষ তারিখ")}<input id="order-to" name="to" type="date" defaultValue={to} className="mt-1 h-11 rounded-xl border bg-white px-3 text-sm" /></label>
          <button className="h-11 rounded-xl bg-(--color-primary) px-4 text-sm font-bold text-white">{t("Apply filters", "ছেঁকে দেখুন")}</button>
        </form>
        {failure && <p role="alert" className="mt-4 text-red-700">{failure}</p>}
        {chosen.length ? <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-(--color-primary-200) bg-(--color-primary-50) p-3"><b className="text-sm">{chosen.length} {t("selected", "বাছাই করা হয়েছে")}</b><label htmlFor="bulk-status" className="sr-only">{t("New status", "নতুন অবস্থা")}</label><select id="bulk-status" value={bulkStatus} onChange={(event) => setBulkStatus(event.target.value)} className="h-9 rounded-lg border bg-white px-2 text-sm">{common.map(item => <option key={item} value={item}>{merchantStatus(item,t)}</option>)}</select><button disabled={!bulkStatus || saving || bulkSaving} onClick={() => void applyBulk()} className="rounded-lg bg-(--color-primary) px-3 py-2 text-xs font-bold text-white">{bulkSaving ? t("Updating…", "আপডেট হচ্ছে…") : t("Update selected", "বাছাই করা অর্ডার আপডেট করুন")}</button>{!common.length && <span>{t("No shared next status.", "এই অর্ডারগুলোর জন্য একই পরবর্তী অবস্থা নেই।")}</span>}</div> : null}
        {isFetching && !data ? <div className="mt-6 rounded-2xl bg-white p-8" aria-live="polite">{t("Loading orders…", "অর্ডার আসছে…")}</div> : null}
        {isError ? <div className="mt-6 rounded-2xl bg-red-50 p-5 text-red-700" role="alert">{t("Could not load orders.", "অর্ডার আনা যায়নি।")} <button className="underline" onClick={() => void refetch()}>{t("Try again", "আবার চেষ্টা করুন")}</button></div> : null}
        {data && !isError ? <div className="mt-6 overflow-hidden rounded-2xl border border-(--color-border) bg-white"><div className="hidden border-b px-4 py-3 text-xs md:block"><label><input type="checkbox" checked={allSelected} onChange={() => setSelected(allSelected ? [] : orders.map((order) => order.id))} aria-label={t("Select all orders on this page", "এই পাতার সব অর্ডার বাছাই করুন")} className="mr-2" />{t("Select all on this page", "এই পাতার সব অর্ডার বাছাই করুন")}</label></div><OrderList orders={orders} storeId={storeId} busy={saving || bulkSaving || isFetching} selected={selected} onToggle={toggle} onStatus={changeStatus} />{!orders.length ? <p className="p-8 text-center text-sm text-(--color-text-muted)">{t("No orders match these filters.", "এই শর্তে কোনো অর্ডার পাওয়া যায়নি।")}</p> : null}<CatalogPagination page={page} lastPage={last} buildHref={pageHref} /></div> : null}
      </Container>
    </section>
  );
}
