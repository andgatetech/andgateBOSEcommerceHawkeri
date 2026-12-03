"use client";

import Link from "next/link";
import { useState } from "react";
import { FiArrowRight, FiCheck, FiEdit2, FiPlus, FiShoppingBag } from "react-icons/fi";
import Container from "@/components/shared/Container";
import { useGetMerchantApplicationQuery, useGetMerchantStoresQuery, usePublishMerchantStoreMutation, useUnpublishMerchantStoreMutation, useUpdateMerchantStoreMutation, type MerchantStore } from "@/features/merchant/merchantApi";
import { ROUTES } from "@/config/routes";
import StoreMetrics from "./_components/StoreMetrics";
import PlatformBoundaryCard from "./_components/PlatformBoundaryCard";

export default function MerchantCenterPage() {
  const { data, isLoading, isError } = useGetMerchantStoresQuery();
  const { data: application } = useGetMerchantApplicationQuery();
  const [publishStore, { isLoading: isPublishing }] = usePublishMerchantStoreMutation();
  const [unpublishStore, { isLoading: isUnpublishing }] = useUnpublishMerchantStoreMutation();
  const [updateStore, { isLoading: isUpdating }] = useUpdateMerchantStoreMutation();
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [editDistrict, setEditDistrict] = useState("");

  function beginEdit(store: MerchantStore) {
    setEditingId(store.id);
    setEditName(store.store_name);
    setEditDistrict(store.district ?? "");
  }

  async function saveEdit(store: MerchantStore) {
    await updateStore({ id: store.id, store_name: editName.trim(), district: editDistrict.trim() || undefined });
    setEditingId(null);
  }
  const stores = data?.data.items ?? [];
  const approved = application?.data.status === "approved";

  return (
    <section className="min-h-[calc(100vh-220px)] bg-(--color-bg) py-10 md:py-14">
      <Container>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-(--color-primary)">Hawkeri Merchant Center</p>
            <h1 className="mt-2 text-3xl font-bold text-(--color-primary-900) md:text-4xl">Run your online store</h1>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-(--color-text-muted)">Products, orders, customers and storefront settings in one focused ecommerce workspace—using the same account you use for AndgateBOS.</p>
          </div>
          {approved ? <Link href={ROUTES.MERCHANT_ONBOARDING} className="inline-flex items-center gap-2 rounded-xl bg-(--color-primary) px-4 py-3 text-sm font-bold text-white hover:bg-(--color-primary-dark)"><FiPlus /> Create store</Link> : <Link href="/merchant/application" className="inline-flex items-center gap-2 rounded-xl border border-(--color-primary) px-4 py-3 text-sm font-bold text-(--color-primary)">{application?.data.status === "pending" ? "Application pending" : "Apply to become a merchant"}</Link>}
        </div>

        <PlatformBoundaryCard />

        {isLoading ? <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3" aria-live="polite" aria-label="Loading stores">{[1, 2, 3].map((item) => <div key={item} className="animate-pulse rounded-2xl border border-(--color-border) bg-white p-6"><div className="h-11 w-11 rounded-xl bg-(--color-primary-50)"/><div className="mt-5 h-5 w-2/3 rounded bg-(--color-bg)"/><div className="mt-2 h-4 w-1/2 rounded bg-(--color-bg)"/><div className="mt-6 grid grid-cols-2 gap-3"><div className="h-14 rounded-xl bg-(--color-bg)"/><div className="h-14 rounded-xl bg-(--color-bg)"/></div></div>)}</div> : null}
        {isError ? <div role="alert" className="mt-8 rounded-2xl bg-red-50 p-5 text-sm text-red-700">We could not load your stores. Please refresh and try again.</div> : null}
        {!isLoading && !isError && stores.some((store) => store.status !== "active") ? <div className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-5"><p className="text-sm font-bold text-amber-900">Finish your store setup</p><p className="mt-1 text-sm text-amber-800">Add products, confirm your store details, then publish when customers are ready to shop.</p><div className="mt-3 flex flex-wrap gap-3 text-sm font-bold"><Link href={`/merchant/stores/${stores.find((store) => store.status !== "active")?.id}/products`} className="rounded-lg bg-amber-900 px-3 py-2 text-white">Add products</Link><Link href={`/merchant/stores/${stores.find((store) => store.status !== "active")?.id}/domains`} className="rounded-lg border border-amber-900 px-3 py-2 text-amber-900">Check domain</Link></div></div> : null}
        {!isLoading && !isError && stores.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-dashed border-(--color-primary-200) bg-white p-10 text-center">
            <FiShoppingBag className="mx-auto text-(--color-primary)" size={30} />
            <h2 className="mt-4 text-xl font-bold text-(--color-primary-900)">Create your first store</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-(--color-text-muted)">Start with a free draft storefront, then add products and publish when you are ready.</p>
            <Link href={approved ? ROUTES.MERCHANT_ONBOARDING : "/merchant/application"} className="mt-6 inline-flex items-center gap-2 rounded-xl bg-(--color-primary) px-5 py-3 text-sm font-bold text-white">{approved ? "Open store setup" : "Apply for approval"} <FiArrowRight /></Link>
          </div>
        ) : null}
        {stores.length > 0 ? (
          <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {stores.map((store) => (
              <article key={store.id} className="group rounded-2xl border border-(--color-border) bg-white p-6 shadow-sm transition hover:-translate-y-0.5 hover:border-(--color-primary-200) hover:shadow-md">
                <div className="flex items-start justify-between gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-xl bg-(--color-primary-50) text-(--color-primary)"><FiShoppingBag /></div><span className={`rounded-full px-3 py-1 text-xs font-bold ${store.status === "active" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{store.status === "active" ? "Published" : "Draft"}</span></div>
                {editingId === store.id ? <div className="mt-5 space-y-2"><input value={editName} onChange={(e) => setEditName(e.target.value)} aria-label="Store name" className="h-10 w-full rounded-lg border border-(--color-border) px-3 text-sm" /><input value={editDistrict} onChange={(e) => setEditDistrict(e.target.value)} aria-label="District" placeholder="District" className="h-10 w-full rounded-lg border border-(--color-border) px-3 text-sm" /></div> : <h2 className="mt-5 text-xl font-bold text-(--color-primary-900)">{store.store_name}</h2>}
                <p className="mt-1 text-sm text-(--color-text-muted)">{store.subdomain}</p>
                <StoreMetrics storeId={store.id} />
                <div className="mt-5 flex items-center gap-2 text-xs font-semibold text-(--color-text-muted)"><FiCheck className="text-emerald-600" /> Store identity created</div>
                <div className="mt-6 flex flex-wrap items-center gap-4 border-t border-(--color-border) pt-5">
                  {editingId === store.id ? <button type="button" onClick={() => void saveEdit(store)} disabled={isUpdating || !editName.trim()} className="rounded-lg bg-(--color-primary) px-3 py-2 text-sm font-bold text-white disabled:opacity-50">{isUpdating ? "Saving…" : "Save settings"}</button> : <button type="button" onClick={() => beginEdit(store)} className="inline-flex items-center gap-1 text-sm font-bold text-(--color-primary)"><FiEdit2 /> Settings</button>}
                  {store.status === "active" ? <button type="button" onClick={() => void unpublishStore(store.id)} disabled={isUnpublishing} className="text-sm font-bold text-amber-700">Unpublish</button> : <button type="button" onClick={() => void publishStore(store.id)} disabled={isPublishing} className="rounded-lg bg-(--color-primary) px-3 py-2 text-sm font-bold text-white disabled:opacity-50">{isPublishing ? "Publishing…" : "Publish store"}</button>}
                  <div className="grid w-full grid-cols-2 gap-2 sm:grid-cols-3"><Link href={`/merchant/stores/${store.id}/products`} className="rounded-lg bg-(--color-primary-50) px-3 py-2 text-center text-sm font-bold text-(--color-primary) transition hover:bg-(--color-primary-100)">Products</Link><Link href={`/merchant/stores/${store.id}/categories`} className="rounded-lg bg-(--color-primary-50) px-3 py-2 text-center text-sm font-bold text-(--color-primary) transition hover:bg-(--color-primary-100)">Categories</Link><Link href={`/merchant/stores/${store.id}/brands`} className="rounded-lg bg-(--color-primary-50) px-3 py-2 text-center text-sm font-bold text-(--color-primary) transition hover:bg-(--color-primary-100)">Brands</Link><Link href={`/merchant/stores/${store.id}/orders`} className="rounded-lg bg-(--color-primary-50) px-3 py-2 text-center text-sm font-bold text-(--color-primary) transition hover:bg-(--color-primary-100)">Orders</Link><Link href={`/merchant/stores/${store.id}/domains`} className="rounded-lg bg-(--color-primary-50) px-3 py-2 text-center text-sm font-bold text-(--color-primary) transition hover:bg-(--color-primary-100)">Domains</Link><Link href={`/merchant/stores/${store.id}/integrations`} className="rounded-lg bg-(--color-primary-50) px-3 py-2 text-center text-sm font-bold text-(--color-primary) transition hover:bg-(--color-primary-100)">Integrations</Link><a href={`https://${store.subdomain}`} target="_blank" rel="noreferrer" className="rounded-lg border border-(--color-primary-200) px-3 py-2 text-center text-sm font-bold text-(--color-primary) transition hover:bg-(--color-primary-50)">View store</a></div>
                </div>
              </article>
            ))}
          </div>
        ) : null}
      </Container>
    </section>
  );
}
