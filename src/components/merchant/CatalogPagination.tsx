"use client";
import Link from "next/link";
import { useMerchantLocale } from "@/lib/merchantLocale";
export default function CatalogPagination({ page, lastPage, buildHref }: { page: number; lastPage: number; buildHref: (page: number) => string }) {
  const { t, locale } = useMerchantLocale();
  const format = (value: number) => value.toLocaleString(locale === "bn" ? "bn-BD" : "en-BD");
  const disabled = "inline-flex min-h-11 items-center px-2 text-slate-500";
  const active = "inline-flex min-h-11 items-center rounded-lg px-2 font-semibold text-(--color-primary) hover:bg-slate-50";
  return <nav aria-label={t("Catalog pages", "তালিকার পৃষ্ঠা")} className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4 text-sm">
    {page <= 1 ? <span aria-disabled="true" className={disabled}>{t("Previous", "আগের")}</span> : <Link className={active} href={buildHref(page - 1)} scroll={false}>{t("Previous", "আগের")}</Link>}
    <span>{t(`Page ${format(page)} of ${format(lastPage)}`, `${format(lastPage)} পৃষ্ঠার মধ্যে ${format(page)}`)}</span>
    {page >= lastPage ? <span aria-disabled="true" className={disabled}>{t("Next", "পরের")}</span> : <Link className={active} href={buildHref(page + 1)} scroll={false}>{t("Next", "পরের")}</Link>}
  </nav>;
}
