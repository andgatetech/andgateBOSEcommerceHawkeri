"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import Container from "@/components/shared/Container";
import {
  useGetMerchantAccountingPreviewQuery,
  useGetMerchantCourierCredentialsQuery,
  useGetMerchantStoresQuery,
  useGetMerchantSyncStatusQuery,
} from "@/features/merchant/merchantApi";

type State = "ready" | "attention" | "preview" | "not-configured";

function Status({ state }: { state: State }) {
  const copy: Record<State, string> = {
    ready: "Ready",
    attention: "Needs attention",
    preview: "Preview only",
    "not-configured": "Not configured",
  };
  const styles: Record<State, string> = {
    ready: "bg-emerald-50 text-emerald-700",
    attention: "bg-amber-50 text-amber-800",
    preview: "bg-blue-50 text-blue-700",
    "not-configured": "bg-slate-100 text-slate-600",
  };
  return <span className={`rounded-full px-3 py-1 text-xs font-bold ${styles[state]}`}>{copy[state]}</span>;
}

export default function MerchantIntegrationsPage() {
  const storeId = Number(useParams<{ storeId: string }>().storeId);
  const { data: stores } = useGetMerchantStoresQuery();
  const { data: sync, isLoading: syncLoading } = useGetMerchantSyncStatusQuery(storeId);
  const { data: accounting, isLoading: accountingLoading } = useGetMerchantAccountingPreviewQuery(storeId);
  const { data: couriers, isLoading: courierLoading } = useGetMerchantCourierCredentialsQuery(storeId);
  const store = stores?.data.items.find((item) => item.id === storeId);
  const activeCouriers = couriers?.data.items.filter((item) => item.is_active) ?? [];
  const payments = store?.payment_settings ?? {};
  const paymentReady = payments.cash_on_delivery === true || payments.digital_payment === true;

  const cards = [
    {
      title: "AndgateBOS / POS",
      description: "Products, orders, and customers use the shared store data source.",
      state: syncLoading ? "attention" as State : sync?.data.status === "synchronized" ? "ready" as State : "attention" as State,
      value: sync?.data.counts ? `${sync.data.counts.products} products · ${sync.data.counts.orders} orders` : "Checking status…",
      href: `/merchant/stores/${storeId}/sync`,
      action: "View sync status",
    },
    {
      title: "Accounting",
      description: "Review sales and outstanding balances before journal mapping is enabled.",
      state: "preview" as State,
      value: accountingLoading ? "Loading preview…" : accounting?.data ? `৳${accounting.data.sales_total.toLocaleString("en-BD")} sales` : "Preview unavailable",
      href: `/merchant/stores/${storeId}/accounting-preview`,
      action: "Open accounting preview",
    },
    {
      title: "Courier delivery",
      description: "Credentials are stored per store and used when creating shipments.",
      state: courierLoading ? "attention" as State : activeCouriers.length ? "ready" as State : "not-configured" as State,
      value: courierLoading ? "Checking providers…" : activeCouriers.length ? activeCouriers.map((item) => item.provider).join(", ") : "No courier provider connected",
      href: `/merchant/stores/${storeId}/courier`,
      action: "Manage couriers",
    },
    {
      title: "Store payments",
      description: "Choose the payment methods shown to shoppers at checkout.",
      state: paymentReady ? "ready" as State : "attention" as State,
      value: paymentReady ? "At least one payment method enabled" : "Enable a payment method",
      href: `/merchant/stores/${storeId}/settings`,
      action: "Open payment settings",
    },
    {
      title: "Data exports",
      description: "Download store-scoped product, order, and customer CSV files.",
      state: "ready" as State,
      value: "Available on demand",
      href: `/merchant/stores/${storeId}/exports`,
      action: "Open exports",
    },
    {
      title: "Catalog import",
      description: "Preview and create products from a validated CSV file.",
      state: "ready" as State,
      value: "Creates new products only",
      href: `/merchant/stores/${storeId}/products/import`,
      action: "Import products",
    },
    {
      title: "API access",
      description: "Create and revoke read-only tokens for approved integrations.",
      state: "ready" as State,
      value: "One-year token expiry",
      href: "/merchant/integrations",
      action: "Manage API access",
    },
    {
      title: "Store activity",
      description: "Review a read-only history of operational changes in this store.",
      state: "ready" as State,
      value: "Audited activity",
      href: `/merchant/stores/${storeId}/activity`,
      action: "View activity",
    },
  ];

  return (
    <section className="min-h-screen bg-(--color-bg) py-10">
      <Container>
        <div className="max-w-4xl">
          <Link href="/merchant" className="text-sm font-semibold text-(--color-primary)">← Merchant Center</Link>
          <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-(--color-primary)">Store operations</p>
              <h1 className="mt-2 text-3xl font-bold text-(--color-primary-900)">Integrations</h1>
              <p className="mt-2 text-sm text-(--color-text-muted)">{store?.store_name ?? "Your store"} · Check connected services from one place.</p>
            </div>
            <span className="rounded-xl border bg-white px-3 py-2 text-xs font-semibold text-(--color-text-muted)">Safe checks only · no journal entries are posted</span>
          </div>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            {cards.map((card) => (
              <article key={card.title} className="rounded-2xl border border-(--color-border) bg-white p-6 shadow-sm">
                <div className="flex items-start justify-between gap-3"><h2 className="text-lg font-bold text-(--color-primary-900)">{card.title}</h2><Status state={card.state} /></div>
                <p className="mt-2 text-sm leading-6 text-(--color-text-muted)">{card.description}</p>
                <p className="mt-5 text-sm font-semibold text-(--color-primary-900)">{card.value}</p>
                <Link href={card.href} className="mt-5 inline-flex rounded-lg border border-(--color-primary-200) px-3 py-2 text-sm font-bold text-(--color-primary) hover:bg-(--color-primary-50)">{card.action} →</Link>
              </article>
            ))}
          </div>
          <div className="mt-6 rounded-2xl border border-blue-200 bg-blue-50 p-5 text-sm leading-6 text-blue-900">
            <p className="font-bold">What this page does</p>
            <p className="mt-1">It gives you a single health check for the store’s existing integrations. Accounting remains read-only until your account mappings are approved; this prevents accidental or incorrect journal postings.</p>
          </div>
        </div>
      </Container>
    </section>
  );
}
