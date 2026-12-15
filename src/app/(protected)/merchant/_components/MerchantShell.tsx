"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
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
import { MerchantLanguageSwitch, useMerchantLocale } from "@/lib/merchantLocale";
import { hasUnsavedMerchantForm, useMerchantFormGuard } from "@/hooks/useMerchantFormGuard";
import { useModalDrawer } from "@/hooks/useModalDrawer";
import MerchantContextBar from "./MerchantContextBar";

type MerchantNavItem = {
  key: string;
  label: string;
  bangla: string;
  icon: typeof FiGrid;
  href: (id?: number) => string;
};

const groups: { label: string; items: MerchantNavItem[] }[] = [
  {
    label: "Workspace",
    items: [
      { key: "overview", label: "Overview", bangla: "আজকের কাজ", icon: FiGrid, href: () => "/merchant" },
      { key: "orders", label: "Orders", bangla: "অর্ডার", icon: FiShoppingBag, href: (id) => id ? `/merchant/stores/${id}/orders` : "/merchant" },
      { key: "customers", label: "Customers", bangla: "ক্রেতা", icon: FiUsers, href: (id) => id ? `/merchant/stores/${id}/customers` : "/merchant" },
      { key: "analytics", label: "Analytics", bangla: "বিক্রির হিসাব", icon: FiBarChart2, href: (id) => id ? `/merchant/stores/${id}/analytics` : "/merchant" },
    ],
  },
  {
    label: "Catalog",
    items: [
      { key: "products", label: "Products", bangla: "পণ্য", icon: FiBox, href: (id) => id ? `/merchant/stores/${id}/products` : "/merchant" },
      { key: "categories", label: "Categories", bangla: "ক্যাটাগরি", icon: FiLayers, href: (id) => id ? `/merchant/stores/${id}/categories` : "/merchant" },
      { key: "brands", label: "Brands", bangla: "ব্র্যান্ড", icon: FiTag, href: (id) => id ? `/merchant/stores/${id}/brands` : "/merchant" },
    ],
  },
  {
    label: "Store",
    items: [
      { key: "domains", label: "Domains", bangla: "ওয়েব ঠিকানা", icon: FiExternalLink, href: (id) => id ? `/merchant/stores/${id}/domains` : "/merchant" },
      { key: "integrations", label: "Integrations", bangla: "সংযুক্ত সেবা", icon: FiLayers, href: (id) => id ? `/merchant/stores/${id}/integrations` : "/merchant" },
      { key: "settings", label: "Settings", bangla: "সেটিংস", icon: FiSettings, href: (id) => id ? `/merchant/stores/${id}/settings` : "/merchant" },
    ],
  },
  {
    label: "Account",
    items: [
      { key: "security", label: "Security & sessions", bangla: "নিরাপত্তা ও সেশন", icon: FiShield, href: () => "/merchant/security" },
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
  const router = useRouter();
  const { t, locale } = useMerchantLocale();
  useMerchantFormGuard();
  const dispatch = useAppDispatch();
  const authUser = useAppSelector((state) => state.auth.user) as { name?: string; email?: string } | null;
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const authToken = useAppSelector((state) => state.auth.token);
  const { data, isLoading, isError, refetch } = useGetMerchantStoresQuery();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [switching, setSwitching] = useState(false);
  const [switchError, setSwitchError] = useState("");
  const drawerRef = useModalDrawer(mobileOpen, () => setMobileOpen(false));
  const allowLeaving = () => !hasUnsavedMerchantForm() || window.confirm(t("You have unsaved changes. Leave this page and discard them?", "কিছু পরিবর্তন সেভ করা হয়নি। সেগুলো বাদ দিয়ে এই পৃষ্ঠা ছাড়বেন?"));
  const match = pathname.match(/\/merchant\/stores\/(\d+)/);
  const storeId = match ? Number(match[1]) : data?.data.items[0]?.id;
  const store = data?.data.items.find((item) => item.id === storeId);
  const current = allItems.find((item) => isActive(pathname, item))?.key ?? "overview";
  const currentItem = allItems.find((item) => item.key === current);
  const currentLabel = currentItem ? t(currentItem.label, currentItem.bangla) : t("Overview", "আজকের কাজ");
  const initials = (authUser?.name || authUser?.email || "Merchant").slice(0, 1).toUpperCase();

  const signOut = () => {
    if (!allowLeaving()) return;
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
    if (switching || !allowLeaving()) return;
    if (!isAuthenticated) { router.push("/login"); return; }
    setSwitching(true);setSwitchError("");
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/pos-sso`, {
        method: "POST", headers: { Accept: "application/json", ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}) }, credentials: "include", signal: AbortSignal.timeout(15000),
      });
      const result = await response.json();
      if (!response.ok || !result?.data?.redirect_url) throw new Error("SSO unavailable");
      const target = new URL(result.data.redirect_url);
      if (target.protocol !== "https:" || !["andgatebos.com", "www.andgatebos.com"].includes(target.hostname)) throw new Error("Invalid destination");
      window.location.assign(target.href);
    } catch {
      setSwitchError(t("AndgateBOS could not be opened. Your store is unchanged. Please try again.", "AndgateBOS খোলা যায়নি। আপনার দোকানে কোনো পরিবর্তন হয়নি। আবার চেষ্টা করুন।"));
    } finally { setSwitching(false); }
  };
  const changeStore = (id: string) => {
    if (!allowLeaving()) return;
    // Stay in the same safe collection, never carry a product/order ID across stores.
    const section = ["orders", "customers", "analytics", "products", "categories", "brands", "domains", "integrations", "settings"].includes(current) ? current : "products";
    router.push(`/merchant/stores/${id}/${section}`);
  };
  const workspaceActions = <div className="space-y-2 border-t border-slate-200 pt-4">
    {switchError ? <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{switchError}</p> : null}
    <button type="button" disabled={switching} onClick={() => void openAndgateBOS()} className="flex min-h-11 w-full items-center gap-2 rounded-xl border border-slate-300 px-3 text-sm font-semibold text-(--color-primary) disabled:opacity-60"><FiGrid aria-hidden="true" />{switching ? t("Opening…", "খোলা হচ্ছে…") : t("Open AndgateBOS", "AndgateBOS খুলুন")}</button>
    {store ? <a href={`https://${store.subdomain}`} target="_blank" rel="noreferrer" className="flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 px-3 text-sm font-semibold text-slate-700"><FiExternalLink aria-hidden="true" />{t("View storefront", "অনলাইন দোকান দেখুন")}</a> : null}
    <button type="button" onClick={signOut} className="flex min-h-11 w-full items-center gap-2 rounded-xl px-3 text-sm font-semibold text-red-700 hover:bg-red-50"><FiLogOut aria-hidden="true" />{t("Sign out", "লগআউট")}</button>
  </div>;

  const navigation = (
    <nav aria-label="Merchant navigation" className="space-y-6">
      {groups.map((group) => (
        <div key={group.label}>
          <p className="mb-2 px-3 text-xs font-bold text-slate-600">{t(group.label, ({ Workspace: "দোকানের কাজ", Catalog: "পণ্যের তালিকা", Store: "দোকান", Account: "অ্যাকাউন্ট" } as Record<string, string>)[group.label])}</p>
          <div className="space-y-1">
            {group.items.map((item) => {
              const Icon = item.icon;
              const active = current === item.key;
              return (
                <Link key={item.key} href={item.href(storeId)} onClick={(event) => { if (!allowLeaving()) {event.preventDefault();return;} setMobileOpen(false); }} aria-current={active ? "page" : undefined} className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition ${active ? "bg-orange-50 text-(--color-primary) shadow-sm ring-1 ring-orange-100" : "text-slate-600 hover:bg-slate-50 hover:text-slate-950"}`}>
                  <Icon size={17} aria-hidden="true" />
                  <span>{t(item.label, item.bangla)}</span>
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  return (
    <div lang={locale === "bn" ? "bn-BD" : "en-BD"} className="merchant-shell min-h-screen bg-slate-50 text-slate-900">
      <header data-merchant-background className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="grid min-h-16 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 px-4 pt-2 sm:flex sm:justify-between sm:py-2 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button type="button" className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 lg:hidden" aria-label={t("Open merchant navigation", "দোকানের মেনু খুলুন")} aria-expanded={mobileOpen} aria-controls="merchant-navigation-drawer" onClick={() => setMobileOpen(true)}><FiMenu size={21} /></button>
            <Link href="/merchant" className="flex min-w-0 items-center gap-3" aria-label={t("Merchant Center home", "মার্চেন্ট সেন্টারের শুরু")} onClick={event=>{if(!allowLeaving())event.preventDefault();}}>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-50 p-1.5 ring-1 ring-orange-100"><Image src="/images/hawkeri-logo.webp" alt="Hawkeri" width={36} height={36} className="max-h-full max-w-full object-contain" /></span>
              <span className="min-w-0"><span className="block truncate text-[10px] font-bold uppercase tracking-[0.18em] text-(--color-primary)">Hawkeri Merchant Center</span><span className="hidden truncate text-xs text-slate-500 sm:block">{t("Focused ecommerce workspace", "অনলাইন ব্যবসার সহজ ব্যবস্থাপনা")}</span></span>
            </Link>
          </div>
          <div className="contents sm:flex sm:flex-wrap sm:items-center sm:justify-end sm:gap-3"><MerchantLanguageSwitch />
            {store ? <label className="relative col-span-2 mb-3 flex items-center sm:mb-0"><span className="sr-only">{t("Active store", "বর্তমান দোকান")}</span><select value={storeId} onChange={(e) => changeStore(e.target.value)} className="min-h-11 w-full appearance-none rounded-xl border border-slate-200 bg-white py-2 pl-3 pr-8 text-xs font-bold text-slate-800 outline-none focus:border-(--color-primary) focus:ring-2 focus:ring-orange-100 sm:max-w-[14rem] sm:text-sm"><option value={store.id}>{store.store_name}</option>{(data?.data.items ?? []).filter((item) => item.id !== store.id).map((item) => <option key={item.id} value={item.id}>{item.store_name}</option>)}</select><FiChevronDown className="pointer-events-none absolute right-2 text-slate-400" size={15} /></label> : null}
            <button type="button" disabled={switching} onClick={() => void openAndgateBOS()} className="hidden h-10 items-center gap-2 rounded-xl border border-orange-200 bg-orange-50 px-3 text-sm font-semibold text-(--color-primary) transition hover:bg-orange-100 sm:inline-flex"><FiGrid size={15} />{switching ? t("Opening…", "খোলা হচ্ছে…") : t("Open AndgateBOS", "AndgateBOS খুলুন")}</button>
            {store ? <a href={`https://${store.subdomain}`} target="_blank" rel="noreferrer" className="hidden h-10 items-center gap-2 rounded-xl border border-slate-200 px-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 md:inline-flex"><FiExternalLink size={15} />{t("View store", "দোকান দেখুন")}</a> : null}
            <div className="hidden items-center gap-2 border-l border-slate-200 pl-3 sm:flex"><span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-900 text-sm font-bold text-white">{initials}</span><span className="hidden max-w-32 truncate text-xs font-semibold text-slate-700 xl:block">{authUser?.name || authUser?.email || "Merchant"}</span></div>
            <button type="button" onClick={signOut} aria-label={t("Sign out", "লগআউট")} className="hidden h-11 w-11 items-center justify-center rounded-lg text-slate-500 transition hover:bg-red-50 hover:text-red-600 sm:flex"><FiLogOut size={18} /></button>
          </div>
        </div>
      </header>

      <div className="flex">
        <aside data-merchant-background className="hidden w-64 shrink-0 border-r border-slate-200 bg-white px-4 py-7 lg:block"><div className="sticky top-24">{navigation}<div className="mt-6">{workspaceActions}</div></div></aside>
        {mobileOpen ? <div className="fixed inset-0 z-50 lg:hidden"><div className="absolute inset-0 bg-slate-950/40" onClick={() => setMobileOpen(false)} aria-hidden="true" /><aside id="merchant-navigation-drawer" ref={drawerRef} role="dialog" aria-modal="true" aria-label={t("Merchant menu", "দোকানের মেনু")} className="relative h-full w-[min(21rem,90vw)] overflow-y-auto bg-white px-4 py-5 shadow-2xl"><div className="mb-5 flex items-center justify-between"><h2 className="text-base font-bold">{t("Merchant menu", "দোকানের মেনু")}</h2><button type="button" className="flex h-11 w-11 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100" aria-label={t("Close merchant navigation", "মেনু বন্ধ করুন")} onClick={() => setMobileOpen(false)}><FiX size={20} /></button></div>{navigation}<div className="mt-6">{workspaceActions}</div></aside></div> : null}
        <main data-merchant-background className="min-w-0 flex-1 pb-24 lg:pb-10">
          <MerchantContextBar section={currentLabel} storeName={store?.store_name} />
          {isLoading ? <div className="sr-only" aria-live="polite">Loading stores</div> : null}
          {switchError ? <div role="alert" className="mx-4 mt-4 rounded-xl border border-red-200 bg-red-50 p-4 text-red-800">{switchError}</div> : null}
          {isError ? <div role="alert" className="mx-4 mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-950">{t("Stores could not be loaded. Please retry before switching stores.", "দোকানের তালিকা আনা যায়নি। দোকান বদলানোর আগে আবার চেষ্টা করুন।")} <button type="button" onClick={() => void refetch()} className="min-h-11 px-3 font-bold underline">{t("Try again", "আবার চেষ্টা করুন")}</button></div> : null}
          {children}
        </main>
      </div>

      <nav data-merchant-background aria-label={t("Quick merchant navigation", "দোকানের প্রধান কাজ")} className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white px-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 lg:hidden"><div className="mx-auto grid max-w-lg grid-cols-4 gap-1">{["overview", "orders", "products"].map(key => allItems.find(item => item.key === key)!).map(item => { const Icon=item.icon;return <Link key={item.key} href={item.href(storeId)} onClick={event => {if(!allowLeaving())event.preventDefault();}} aria-current={current===item.key ? "page" : undefined} className={`flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl px-1 text-xs font-semibold ${current===item.key ? "bg-blue-50 text-(--color-primary)" : "text-slate-600"}`}><Icon size={19} aria-hidden="true" /><span>{t(item.label,item.bangla)}</span></Link>;})}<button type="button" onClick={()=>setMobileOpen(true)} aria-expanded={mobileOpen} aria-controls="merchant-navigation-drawer" className="flex min-h-12 flex-col items-center justify-center gap-1 rounded-xl px-1 text-xs font-semibold text-slate-600"><FiMenu size={19} aria-hidden="true" /><span>{t("More", "আরও")}</span></button></div></nav>
    </div>
  );
}
