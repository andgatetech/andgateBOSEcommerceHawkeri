"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  FiBarChart2,
  FiBox,
  FiChevronDown,
  FiExternalLink,
  FiGrid,
  FiLayers,
  FiLogOut,
  FiMenu,
  FiSettings,
  FiShield,
  FiShoppingBag,
  FiTag,
  FiUsers,
  FiX,
} from "react-icons/fi";
import { useState } from "react";
import { useGetMerchantStoresQuery } from "@/features/merchant/merchantApi";
import { useAppDispatch, useAppSelector } from "@/lib/hooks";
import { logout } from "@/features/auth/authSlice";
import { clearStoredAuth } from "@/features/auth/authStorage";
import MerchantContextBar from "./MerchantContextBar";

type MerchantNavItem = {
  key: string;
  label: string;
  icon: typeof FiGrid;
  href: (id?: number) => string;
};

const groups: { label: string; items: MerchantNavItem[] }[] = [
  {
    label: "Workspace",
    items: [
      { key: "overview", label: "Overview", icon: FiGrid, href: () => "/merchant" },
      { key: "orders", label: "Orders", icon: FiShoppingBag, href: (id) => id ? `/merchant/stores/${id}/orders` : "/merchant" },
      { key: "customers", label: "Customers", icon: FiUsers, href: (id) => id ? `/merchant/stores/${id}/customers` : "/merchant" },
      { key: "analytics", label: "Analytics", icon: FiBarChart2, href: (id) => id ? `/merchant/stores/${id}/analytics` : "/merchant" },
    ],
  },
  {
    label: "Catalog",
    items: [
      { key: "products", label: "Products", icon: FiBox, href: (id) => id ? `/merchant/stores/${id}/products` : "/merchant" },
      { key: "categories", label: "Categories", icon: FiLayers, href: (id) => id ? `/merchant/stores/${id}/categories` : "/merchant" },
      { key: "brands", label: "Brands", icon: FiTag, href: (id) => id ? `/merchant/stores/${id}/brands` : "/merchant" },
    ],
  },
  {
    label: "Store",
    items: [
      { key: "domains", label: "Domains", icon: FiExternalLink, href: (id) => id ? `/merchant/stores/${id}/domains` : "/merchant" },
      { key: "integrations", label: "Integrations", icon: FiLayers, href: (id) => id ? `/merchant/stores/${id}/integrations` : "/merchant" },
      { key: "settings", label: "Settings", icon: FiSettings, href: (id) => id ? `/merchant/stores/${id}/settings` : "/merchant" },
    ],
  },
  {
    label: "Account",
    items: [
      { key: "security", label: "Security & sessions", icon: FiShield, href: () => "/merchant/security" },
    ],
  },
];

const allItems = groups.flatMap((group) => group.items);

function isActive(pathname: string, item: MerchantNavItem) {
  if (item.key === "overview") return pathname === "/merchant" || pathname === "/merchant/";
  return pathname.includes(`/${item.key}`);
}

export default function MerchantShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const dispatch = useAppDispatch();
  const authUser = useAppSelector((state) => state.auth.user) as { name?: string; email?: string } | null;
  const authToken = useAppSelector((state) => state.auth.token);
  const { data, isLoading } = useGetMerchantStoresQuery();
  const [mobileOpen, setMobileOpen] = useState(false);
  const match = pathname.match(/\/merchant\/stores\/(\d+)/);
  const storeId = match ? Number(match[1]) : data?.data.items[0]?.id;
  const store = data?.data.items.find((item) => item.id === storeId);
  const current = allItems.find((item) => isActive(pathname, item))?.key ?? "overview";
  const currentLabel = allItems.find((item) => item.key === current)?.label ?? "Overview";
  const initials = (authUser?.name || authUser?.email || "Merchant").slice(0, 1).toUpperCase();

  const signOut = () => {
    void fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/logout`, {
      method: "POST",
      headers: { Accept: "application/json" },
      credentials: "include",
    });
    clearStoredAuth();
    dispatch(logout());
    window.location.href = "/login";
  };

  const openAndgateBOS = async () => {
    if (!authToken) {
      window.location.href = "/login";
      return;
    }
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/pos-sso`, {
        method: "POST",
        headers: { Accept: "application/json", ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}) },
        credentials: "include",
      });
      const result = await response.json();
      if (!response.ok || !result?.data?.redirect_url) throw new Error("Could not open AndgateBOS");
      window.location.assign(result.data.redirect_url);
    } catch {
      window.alert("Could not open AndgateBOS right now. Please try again.");
    }
  };

  const navigation = (
    <nav aria-label="Merchant navigation" className="space-y-6">
      {groups.map((group) => (
        <div key={group.label}>
          <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">{group.label}</p>
          <div className="space-y-1">
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = current === item.key;
              return (
                <Link key={item.key} href={item.href(storeId)} onClick={() => setMobileOpen(false)} aria-current={active ? "page" : undefined} className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition ${active ? "bg-orange-50 text-(--color-primary) shadow-sm ring-1 ring-orange-100" : "text-slate-600 hover:bg-slate-50 hover:text-slate-950"}`}>
                  <Icon size={17} aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  return (
    <div className="merchant-shell min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="flex min-h-16 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button type="button" className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden" aria-label="Open merchant navigation" onClick={() => setMobileOpen(true)}><FiMenu size={21} /></button>
            <Link href="/merchant" className="flex min-w-0 items-center gap-3" aria-label="Merchant Center home">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-50 p-1.5 ring-1 ring-orange-100"><Image src="/images/hawkeri-logo.webp" alt="Hawkeri" width={36} height={36} className="max-h-full max-w-full object-contain" /></span>
              <span className="min-w-0"><span className="block truncate text-[10px] font-bold uppercase tracking-[0.18em] text-(--color-primary)">Hawkeri Merchant Center</span><span className="hidden truncate text-xs text-slate-500 sm:block">Focused ecommerce workspace</span></span>
            </Link>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            {store ? <label className="relative flex items-center"><span className="sr-only">Active store</span><select value={storeId} onChange={(e) => { window.location.href = `/merchant/stores/${e.target.value}/products`; }} className="h-10 max-w-[10rem] appearance-none rounded-xl border border-slate-200 bg-white py-2 pl-3 pr-8 text-xs font-bold text-slate-800 outline-none focus:border-(--color-primary) focus:ring-2 focus:ring-orange-100 sm:max-w-[14rem] sm:text-sm"><option value={store.id}>{store.store_name}</option>{(data?.data.items ?? []).filter((item) => item.id !== store.id).map((item) => <option key={item.id} value={item.id}>{item.store_name}</option>)}</select><FiChevronDown className="pointer-events-none absolute right-2 text-slate-400" size={15} /></label> : null}
            <button type="button" onClick={() => void openAndgateBOS()} className="hidden h-10 items-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-3 text-sm font-semibold text-(--color-primary) transition hover:bg-orange-100 sm:inline-flex"><FiGrid size={15} /> Open AndgateBOS</button>
            {store ? <a href={`https://${store.subdomain}`} target="_blank" rel="noreferrer" className="hidden h-10 items-center gap-2 rounded-xl border border-slate-200 px-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 md:inline-flex"><FiExternalLink size={15} /> View store</a> : null}
            <div className="hidden items-center gap-2 border-l border-slate-200 pl-3 sm:flex"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-900 text-sm font-bold text-white">{initials}</span><span className="hidden max-w-32 truncate text-xs font-semibold text-slate-700 xl:block">{authUser?.name || authUser?.email || "Merchant"}</span></div>
            <button type="button" onClick={signOut} aria-label="Sign out" className="rounded-lg p-2 text-slate-500 transition hover:bg-red-50 hover:text-red-600"><FiLogOut size={18} /></button>
          </div>
        </div>
      </header>

      <div className="flex">
        <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white px-4 py-7 lg:block"><div className="sticky top-24">{navigation}</div></aside>
        {mobileOpen ? <div className="fixed inset-0 z-50 lg:hidden"><button className="absolute inset-0 bg-slate-950/40" aria-label="Close merchant navigation" onClick={() => setMobileOpen(false)} /><aside className="relative h-full w-[min(19rem,88vw)] overflow-y-auto bg-white px-4 py-6 shadow-2xl"><div className="mb-8 flex items-center justify-between"><span className="text-sm font-bold text-slate-900">Merchant menu</span><button type="button" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" aria-label="Close merchant navigation" onClick={() => setMobileOpen(false)}><FiX size={20} /></button></div>{navigation}</aside></div> : null}
        <main className="min-w-0 flex-1 pb-24 lg:pb-10">
          <MerchantContextBar section={currentLabel} storeName={store?.store_name} />
          {isLoading ? <div className="sr-only" aria-live="polite">Loading stores</div> : null}
          {children}
        </main>
      </div>

      <nav aria-label="Quick merchant navigation" className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-2 py-2 backdrop-blur lg:hidden"><div className="mx-auto grid max-w-lg grid-cols-4 gap-1">{allItems.slice(0, 4).map((item) => { const Icon = item.icon; const active = current === item.key; return <Link key={item.key} href={item.href(storeId)} className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl text-[10px] font-bold ${active ? "bg-orange-50 text-(--color-primary)" : "text-slate-500"}`}><Icon size={17} /><span>{item.label}</span></Link>; })}</div></nav>
    </div>
  );
}
