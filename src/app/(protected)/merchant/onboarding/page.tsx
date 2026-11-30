"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { FiCheck, FiExternalLink, FiShoppingBag } from "react-icons/fi";
import Container from "@/components/shared/Container";
import { useCreateMerchantStoreMutation } from "@/features/merchant/merchantApi";
import { ROUTES } from "@/config/routes";

const STORE_TYPES = [
  ["retail", "Retail shop"],
  ["fashion", "Fashion & clothing"],
  ["electronics", "Electronics"],
  ["grocery", "Grocery & food"],
  ["cosmetics", "Beauty & cosmetics"],
  ["other", "Other business"],
] as const;

export default function MerchantOnboardingPage() {
  const [storeName, setStoreName] = useState("");
  const [storeType, setStoreType] = useState("retail");
  const [district, setDistrict] = useState("");
  const [createdStore, setCreatedStore] = useState<{ subdomain: string } | null>(null);
  const [createStore, { isLoading, error }] = useCreateMerchantStoreMutation();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const response = await createStore({
      store_name: storeName.trim(),
      store_type: storeType,
      district: district.trim() || undefined,
      locale: "en-BD",
    });
    if ("data" in response && response.data?.data) setCreatedStore(response.data.data);
  }

  if (createdStore) {
    return (
      <section className="min-h-[calc(100vh-220px)] bg-(--color-bg) py-12">
        <Container>
          <div className="mx-auto max-w-xl rounded-3xl border border-(--color-border) bg-white p-8 text-center shadow-sm md:p-12">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-600"><FiCheck size={30} /></div>
            <p className="mt-6 text-xs font-bold uppercase tracking-[0.16em] text-(--color-primary)">Draft store created</p>
            <h1 className="mt-2 text-3xl font-bold text-(--color-primary-900)">Your store is ready to set up</h1>
            <p className="mt-3 text-sm leading-6 text-(--color-text-muted)">Complete your catalog and delivery settings before publishing your storefront.</p>
            <div className="mt-6 rounded-2xl bg-(--color-primary-50) p-4 text-sm font-semibold text-(--color-primary)">{createdStore.subdomain}</div>
            <Link href={ROUTES.HOME} className="mt-7 inline-flex items-center gap-2 rounded-xl bg-(--color-primary) px-5 py-3 text-sm font-bold text-white">Continue setup <FiExternalLink /></Link>
          </div>
        </Container>
      </section>
    );
  }

  return (
    <section className="min-h-[calc(100vh-220px)] bg-(--color-bg) py-10 md:py-14">
      <Container>
        <div className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl border border-(--color-border) bg-white shadow-sm md:grid-cols-[0.8fr_1.2fr]">
          <div className="bg-(--color-primary-900) p-8 text-white md:p-10">
            <FiShoppingBag size={30} className="text-(--color-cta)" />
            <p className="mt-8 text-xs font-bold uppercase tracking-[0.16em] text-(--color-primary-200)">Start selling</p>
            <h1 className="mt-3 text-3xl font-bold leading-tight">Open your Hawkeri store</h1>
            <p className="mt-4 text-sm leading-7 text-white/70">Create your free storefront in a few minutes. You can add products and publish it when you are ready.</p>
            <ul className="mt-8 space-y-4 text-sm text-white/85">
              {['Automatic hawkeri.com subdomain', 'Manage products and orders in one place', 'Connect AndgateBOS later if you need POS and accounting'].map((item) => <li key={item} className="flex gap-3"><FiCheck className="mt-0.5 shrink-0 text-(--color-cta)" />{item}</li>)}
            </ul>
          </div>
          <form onSubmit={handleSubmit} className="space-y-5 p-7 md:p-10">
            <div><h2 className="text-2xl font-bold text-(--color-primary-900)">Store details</h2><p className="mt-1 text-sm text-(--color-text-muted)">You can change these details later.</p></div>
            <div><label htmlFor="store-name" className="mb-1.5 block text-sm font-semibold text-(--color-dark)">Store name</label><input id="store-name" required value={storeName} onChange={(e) => setStoreName(e.target.value)} placeholder="Example: Arovia Fashion" className="h-12 w-full rounded-xl border border-(--color-border) px-4 outline-none focus:border-(--color-primary)" /></div>
            <div><label htmlFor="store-type" className="mb-1.5 block text-sm font-semibold text-(--color-dark)">Business type</label><select id="store-type" value={storeType} onChange={(e) => setStoreType(e.target.value)} className="h-12 w-full rounded-xl border border-(--color-border) bg-white px-4 outline-none focus:border-(--color-primary)">{STORE_TYPES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div>
            <div><label htmlFor="district" className="mb-1.5 block text-sm font-semibold text-(--color-dark)">District <span className="font-normal text-(--color-text-muted)">(optional)</span></label><input id="district" value={district} onChange={(e) => setDistrict(e.target.value)} placeholder="Example: Dhaka" className="h-12 w-full rounded-xl border border-(--color-border) px-4 outline-none focus:border-(--color-primary)" /></div>
            {error ? <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">We could not create your store. Please try again.</p> : null}
            <button type="submit" disabled={isLoading || !storeName.trim()} className="w-full rounded-xl bg-(--color-primary) py-3.5 text-sm font-bold text-white transition hover:bg-(--color-primary-dark) disabled:cursor-not-allowed disabled:opacity-50">{isLoading ? "Creating your store…" : "Create draft store"}</button>
          </form>
        </div>
      </Container>
    </section>
  );
}
