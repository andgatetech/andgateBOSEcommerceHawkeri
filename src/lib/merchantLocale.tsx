"use client";

import { createContext, useContext, useMemo, useState } from "react";

type Locale = "bn" | "en";
type MerchantLocale = { locale: Locale; setLocale: (locale: Locale) => void; t: (english: string, bangla: string) => string };
const Context = createContext<MerchantLocale>({ locale: "en", setLocale: () => {}, t: (english) => english });

/** Display preference only. Identity, permissions and business data stay server-owned. */
export function MerchantLocaleProvider({ children, initialLocale = "en", merchantSurface = false }: { children: React.ReactNode; initialLocale?: Locale; merchantSurface?: boolean }) {
  const [locale, updateLocale] = useState<Locale>(initialLocale);
  const value = useMemo<MerchantLocale>(() => ({ locale, t: (english, bangla) => locale === "bn" ? bangla : english, setLocale: (next) => {
    updateLocale(next);
    document.cookie = `hawkeri-language=${next}; Path=/; Max-Age=31536000; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
    if (merchantSurface) document.documentElement.lang = next === "bn" ? "bn-BD" : "en-BD";
  } }), [locale, merchantSurface]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}

export const useMerchantLocale = () => useContext(Context);

export function MerchantLanguageSwitch() {
  const { locale, setLocale, t } = useMerchantLocale();
  return <button type="button" onClick={() => setLocale(locale === "bn" ? "en" : "bn")} lang={locale === "bn" ? "en" : "bn-BD"} aria-label={t("Use Bangla", "Switch to English")} className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-xl border border-slate-300 bg-white px-3 text-sm font-semibold text-slate-800 hover:bg-slate-50">{locale === "bn" ? "English" : "বাংলা"}</button>;
}
