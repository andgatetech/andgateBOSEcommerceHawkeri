"use client";
import { useMerchantLocale } from "@/lib/merchantLocale";
import type { ReactNode } from "react";

export default function MerchantFeedback({ children, error = false, onRetry, retrying = false }: { children: ReactNode; error?: boolean; onRetry?: () => void; retrying?: boolean }) {
  const { t } = useMerchantLocale();
  return <div role={error ? "alert" : "status"} className={`my-4 rounded-xl border p-4 text-sm leading-6 ${error ? "border-red-200 bg-red-50 text-red-800" : "border-emerald-200 bg-emerald-50 text-emerald-800"}`}>
    <p>{children}</p>
    {onRetry ? <button type="button" disabled={retrying} onClick={onRetry} className="mt-2 min-h-11 rounded-lg border border-current px-4 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60">{retrying ? t("Trying again…", "আবার চেষ্টা হচ্ছে…") : t("Try again", "আবার চেষ্টা করুন")}</button> : null}
  </div>;
}
