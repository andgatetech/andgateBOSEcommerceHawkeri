"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import Container from "@/components/shared/Container";
import { useGetMerchantOrdersQuery } from "@/features/merchant/merchantApi";

export default function MerchantOrdersPage() {
  const { storeId } = useParams<{ storeId: string }>();
  const numericStoreId = Number(storeId);
  const { data, isLoading, isError } = useGetMerchantOrdersQuery({ storeId: numericStoreId });
  const orders = data?.data.items ?? [];
  return <section className="min-h-[calc(100vh-220px)] bg-(--color-bg) py-10"><Container><Link href="/merchant" className="text-sm font-semibold text-(--color-primary)">← Merchant Center</Link><div className="mt-5"><p className="text-xs font-bold uppercase tracking-[0.16em] text-(--color-primary)">Sales</p><h1 className="mt-2 text-3xl font-bold text-(--color-primary-900)">Orders</h1><p className="mt-2 text-sm text-(--color-text-muted)">Track orders received by this store.</p></div>{isLoading ? <div className="mt-6 rounded-2xl bg-white p-8 text-sm">Loading orders…</div> : null}{isError ? <div role="alert" className="mt-6 rounded-2xl bg-red-50 p-5 text-sm text-red-700">We could not load orders for this store.</div> : null}{!isLoading && !isError ? <div className="mt-6 overflow-hidden rounded-2xl border border-(--color-border) bg-white shadow-sm"><div className="overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-(--color-bg)"><tr><th className="px-5 py-3 font-semibold">Order</th><th className="px-5 py-3 font-semibold">Status</th><th className="px-5 py-3 font-semibold">Payment</th><th className="px-5 py-3 font-semibold">Total</th><th className="px-5 py-3 font-semibold">Date</th></tr></thead><tbody className="divide-y divide-(--color-border)">{orders.map((order) => <tr key={order.id}><td className="px-5 py-4 font-semibold text-(--color-primary-900)">{order.order_number}</td><td className="px-5 py-4 capitalize">{order.status}</td><td className="px-5 py-4 capitalize text-(--color-text-muted)">{order.payment_status ?? "—"}</td><td className="px-5 py-4 font-semibold">৳{order.total.toLocaleString("en-BD")}</td><td className="px-5 py-4 text-(--color-text-muted)">{order.created_at ? new Date(order.created_at).toLocaleDateString("en-BD") : "—"}</td></tr>)}</tbody></table></div>{orders.length === 0 ? <p className="p-8 text-center text-sm text-(--color-text-muted)">No orders yet.</p> : null}</div> : null}</Container></section>;
}
