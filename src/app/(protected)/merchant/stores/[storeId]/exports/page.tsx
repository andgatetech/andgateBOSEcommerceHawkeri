"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import Container from "@/components/shared/Container";

const exportsList = [
  ["Products", "Catalog items, prices, stock, and visibility.", "products/export"],
  ["Orders", "Order status, payment status, totals, and customer contact.", "orders/export"],
  ["Customers", "Customers who have placed an order in this store.", "customers/export"],
] as const;

export default function MerchantExportsPage() {
  const storeId = Number(useParams<{ storeId: string }>().storeId);
  return <section className="min-h-screen bg-(--color-bg) py-10"><Container><div className="max-w-3xl"><Link href={`/merchant/stores/${storeId}/integrations`} className="text-sm font-semibold text-(--color-primary)">← Integrations</Link><h1 className="mt-5 text-3xl font-bold text-(--color-primary-900)">Data exports</h1><p className="mt-2 text-sm leading-6 text-(--color-text-muted)">Download store-scoped CSV files for analysis, backup, or migration. Exports do not modify your store.</p><div className="mt-7 grid gap-4 sm:grid-cols-3">{exportsList.map(([title, description, path]) => <article key={title} className="rounded-2xl border border-(--color-border) bg-white p-5 shadow-sm"><h2 className="font-bold text-(--color-primary-900)">{title}</h2><p className="mt-2 min-h-14 text-sm leading-5 text-(--color-text-muted)">{description}</p><a href={`/api/ecommerce/merchant/stores/${storeId}/${path}`} className="mt-5 inline-flex rounded-lg bg-(--color-primary) px-3 py-2 text-sm font-bold text-white">Download CSV</a></article>)}</div><p className="mt-6 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">For privacy, each export is limited to your own store and requires your merchant login.</p></div></Container></section>;
}
