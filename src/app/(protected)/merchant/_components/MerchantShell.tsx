"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FiBarChart2, FiBox, FiChevronDown, FiGrid, FiLayers, FiShoppingBag, FiTag, FiUsers, FiExternalLink } from "react-icons/fi";
import Container from "@/components/shared/Container";
import { useGetMerchantStoresQuery } from "@/features/merchant/merchantApi";

const nav = [
  { key: "overview", label: "Overview", icon: FiGrid, href: (id?: number) => id ? `/merchant/stores/${id}` : "/merchant" },
  { key: "products", label: "Products", icon: FiBox, href: (id?: number) => id ? `/merchant/stores/${id}/products` : "/merchant" },
  { key: "orders", label: "Orders", icon: FiShoppingBag, href: (id?: number) => id ? `/merchant/stores/${id}/orders` : "/merchant" },
  { key: "customers", label: "Customers", icon: FiUsers, href: (id?: number) => id ? `/merchant/stores/${id}/customers` : "/merchant" },
  { key: "categories", label: "Categories", icon: FiLayers, href: (id?: number) => id ? `/merchant/stores/${id}/categories` : "/merchant" },
  { key: "brands", label: "Brands", icon: FiTag, href: (id?: number) => id ? `/merchant/stores/${id}/brands` : "/merchant" },
  { key: "domains", label: "Domains", icon: FiBarChart2, href: (id?: number) => id ? `/merchant/stores/${id}/domains` : "/merchant" },
  { key: "integrations", label: "Integrations", icon: FiBarChart2, href: (id?: number) => id ? `/merchant/stores/${id}/integrations` : "/merchant" },
];

export default function MerchantShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data, isLoading } = useGetMerchantStoresQuery();
  const match = pathname.match(/\/merchant\/stores\/(\d+)/);
  const storeId = match ? Number(match[1]) : data?.data.items[0]?.id;
  const current = nav.find((item) => pathname.includes(`/${item.key}`) || (item.key === "overview" && (pathname === "/merchant" || pathname.endsWith("/merchant"))))?.key ?? "overview";
  const store = data?.data.items.find((item) => item.id === storeId);

  return <div className="merchant-shell min-h-screen bg-(--color-bg)">
    <header className="sticky top-0 z-30 border-b border-(--color-border) bg-white/95 backdrop-blur">
      <Container><div className="flex min-h-[4.5rem] items-center justify-between gap-4">
        <Link href="/merchant" className="flex min-w-0 items-center gap-3" aria-label="Merchant Center home">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-orange-100 bg-orange-50 p-2"><img src="/images/hawkeri-logo.webp" alt="Hawkeri" className="max-h-full max-w-full object-contain" /></span>
          <span className="min-w-0"><span className="block truncate text-[11px] font-bold uppercase tracking-[0.16em] text-(--color-primary)">Merchant Center</span><span className="block truncate text-sm font-semibold text-(--color-primary-900)">Run your store with confidence</span></span>
        </Link>
        <div className="flex items-center gap-2">
          {store ? <label className="relative flex items-center gap-2 text-sm font-semibold"><span className="hidden text-xs font-medium text-(--color-text-muted) sm:inline">Active store</span><select value={storeId} onChange={(e) => { window.location.href = `/merchant/stores/${e.target.value}/products`; }} className="h-10 max-w-[11rem] appearance-none rounded-xl border border-(--color-border) bg-white py-2 pl-3 pr-8 text-sm font-semibold text-(--color-primary-900) outline-none focus:border-(--color-primary)"><option value={store.id}>{store.store_name}</option>{(data?.data.items ?? []).filter((item) => item.id !== store.id).map((item) => <option key={item.id} value={item.id}>{item.store_name}</option>)}</select><FiChevronDown className="pointer-events-none absolute right-2" size={15} /></label> : null}
          {store ? <a href={`https://${store.subdomain}`} target="_blank" rel="noreferrer" className="hidden h-10 items-center gap-2 rounded-xl border border-(--color-border) px-3 text-sm font-semibold text-(--color-primary) transition hover:bg-(--color-primary-50) md:inline-flex"><FiExternalLink size={15}/> View store</a> : null}
        </div>
      </div></Container>
    </header>
    <div className="border-b border-(--color-border) bg-white"><Container><nav aria-label="Merchant navigation" className="flex gap-1 overflow-x-auto py-2">{nav.map((item) => { const Icon = item.icon; const active = current === item.key; return <Link key={item.key} href={item.href(storeId)} aria-current={active ? "page" : undefined} className={`inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition ${active ? "bg-(--color-primary) text-white shadow-sm" : "text-(--color-text-muted) hover:bg-(--color-primary-50) hover:text-(--color-primary-900)"}`}><Icon size={16}/>{item.label}</Link>; })}</nav></Container></div>
    {isLoading ? <div className="sr-only" aria-live="polite">Loading stores</div> : null}
    {children}
  </div>;
}
