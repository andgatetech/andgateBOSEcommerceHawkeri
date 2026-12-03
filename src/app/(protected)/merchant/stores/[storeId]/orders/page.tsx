"use client";

import { useParams, useSearchParams } from "next/navigation";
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
  const search = params.get("search") || "";
  const status = params.get("status") || "";
  const from = params.get("from") || "";
  const to = params.get("to") || "";
  const page = Math.max(1, Number(params.get("page") || 1));
  const { data, isLoading, isError } = useGetMerchantOrdersQuery({ storeId, search: search || undefined, status: status || undefined, from: from || undefined, to: to || undefined, page });
  const orders = data?.data.items ?? [];
  const [selected, setSelected] = useState<number[]>([]);
  const [bulkStatus, setBulkStatus] = useState("confirmed");
  const [bulkUpdate, { isLoading: bulkSaving }] = useBulkUpdateMerchantOrderStatusMutation();
  const [updateStatus] = useUpdateMerchantOrderStatusMutation();
  const allSelected = orders.length > 0 && orders.every((order) => selected.includes(order.id));
  const last = Math.max(page, data?.data.pagination.last_page ?? 1);

  const toggle = (id: number) => setSelected((current) => current.includes(id) ? current.filter((item) => item !== id) : [...current, id]);
  const applyBulk = async () => {
    if (!selected.length || !window.confirm(`Update ${selected.length} order(s)?`)) return;
    await bulkUpdate({ storeId, order_ids: selected, status: bulkStatus }).unwrap();
    setSelected([]);
  };
  const pageHref = (next: number) => `?search=${encodeURIComponent(search)}&status=${encodeURIComponent(status)}&from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}&page=${next}`;

  return (
    <section className="min-h-[calc(100vh-220px)] bg-(--color-bg) py-10">
      <Container>
        <MerchantPageHeader eyebrow="Workspace" title="Orders" description="Search, filter, and process orders for this store." backHref="/merchant" />
        <form className="mt-7 flex flex-wrap items-end gap-3 rounded-2xl border border-(--color-border) bg-white p-4 shadow-sm">
          <label htmlFor="order-search" className="text-xs font-semibold text-(--color-text-muted)">Search<input id="order-search" name="search" defaultValue={search} placeholder="Order, email, phone" className="mt-1 h-11 w-48 rounded-xl border bg-white px-3 text-sm" /></label>
          <label htmlFor="order-status" className="text-xs font-semibold text-(--color-text-muted)">Status<select id="order-status" name="status" defaultValue={status} className="mt-1 h-11 rounded-xl border bg-white px-3 text-sm"><option value="">All statuses</option>{STATUSES.map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
          <label htmlFor="order-from" className="text-xs font-semibold text-(--color-text-muted)">From<input id="order-from" name="from" type="date" defaultValue={from} className="mt-1 h-11 rounded-xl border bg-white px-3 text-sm" /></label>
          <label htmlFor="order-to" className="text-xs font-semibold text-(--color-text-muted)">To<input id="order-to" name="to" type="date" defaultValue={to} className="mt-1 h-11 rounded-xl border bg-white px-3 text-sm" /></label>
          <button className="h-11 rounded-xl bg-(--color-primary) px-4 text-sm font-bold text-white">Apply filters</button>
        </form>
        {selected.length ? <div className="mt-4 flex flex-wrap items-center gap-2 rounded-xl border border-(--color-primary-200) bg-(--color-primary-50) p-3"><b className="text-sm">{selected.length} selected</b><label htmlFor="bulk-status" className="sr-only">New status</label><select id="bulk-status" value={bulkStatus} onChange={(event) => setBulkStatus(event.target.value)} className="h-9 rounded-lg border bg-white px-2 text-sm">{STATUSES.map((item) => <option key={item} value={item}>{item}</option>)}</select><button disabled={bulkSaving} onClick={() => void applyBulk()} className="rounded-lg bg-(--color-primary) px-3 py-2 text-xs font-bold text-white">{bulkSaving ? "Updating…" : "Update selected"}</button></div> : null}
        {isLoading ? <div className="mt-6 rounded-2xl bg-white p-8" aria-live="polite">Loading orders…</div> : null}
        {isError ? <div className="mt-6 rounded-2xl bg-red-50 p-5 text-red-700" role="alert">Could not load orders.</div> : null}
        {!isLoading && !isError ? <div className="mt-6 overflow-hidden rounded-2xl border border-(--color-border) bg-white"><div className="hidden border-b px-4 py-3 text-xs md:block"><label><input type="checkbox" checked={allSelected} onChange={() => setSelected(allSelected ? [] : orders.map((order) => order.id))} aria-label="Select all orders on this page" className="mr-2" />Select all on this page</label></div><OrderList orders={orders} storeId={storeId} statuses={STATUSES} selected={selected} onToggle={toggle} onStatus={(orderId, nextStatus) => void updateStatus({ storeId, orderId, status: nextStatus })} />{!orders.length ? <p className="p-8 text-center text-sm text-(--color-text-muted)">No orders match these filters.</p> : null}<CatalogPagination page={page} lastPage={last} buildHref={pageHref} /></div> : null}
      </Container>
    </section>
  );
}
