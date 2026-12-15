"use client";
import { useMerchantLocale } from "@/lib/merchantLocale";
import { FiCheckCircle } from "react-icons/fi";

type MerchantContextBarProps = {
  section: string;
  storeName?: string;
};

export default function MerchantContextBar({ section, storeName }: MerchantContextBarProps) {
  const { t } = useMerchantLocale();
  return (
    <div className="border-b border-slate-200 bg-white">
      <div className="mx-auto flex min-h-12 max-w-[1600px] flex-wrap items-center justify-between gap-x-5 gap-y-2 px-4 py-2 text-xs sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-2 font-semibold text-slate-600">
          <span className="shrink-0 text-slate-600">{t("Merchant workspace", "দোকান পরিচালনা")}</span>
          <span className="text-slate-300" aria-hidden="true">/</span>
          <span className="truncate text-slate-900">{section}</span>
          {storeName ? <><span className="text-slate-300" aria-hidden="true">·</span><span className="max-w-[12rem] truncate text-(--color-primary)" title={storeName}>{storeName}</span></> : null}
        </div>
        <div className="flex items-center gap-1.5 font-semibold text-slate-500">
          <FiCheckCircle className="text-emerald-600" aria-hidden="true" />
          <span>{t("Ecommerce workspace", "অনলাইন ব্যবসা")}</span>
          <span className="hidden text-slate-300 sm:inline" aria-hidden="true">·</span>
          <span className="hidden sm:inline">{t("Same account as AndgateBOS", "AndgateBOS-এর একই অ্যাকাউন্ট")}</span>
        </div>
      </div>
    </div>
  );
}
