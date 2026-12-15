"use client";
import { useMerchantLocale } from "@/lib/merchantLocale";
export default function CategoryForm({ name, setName, onSubmit, loading, error }: { name: string; setName: (v: string) => void; onSubmit: (e: React.FormEvent<HTMLFormElement>) => void; loading: boolean; error?: string }) {
  const { t } = useMerchantLocale();
  return <form onSubmit={onSubmit} aria-busy={loading} className="self-start rounded-2xl border border-slate-200 bg-white p-5">
    <h2 className="text-lg font-bold text-slate-900">{t("Add category", "ক্যাটাগরি যোগ করুন")}</h2>
    <label htmlFor="new-category-name" className="mb-2 mt-4 block text-sm font-semibold text-slate-800">{t("Category name (required)", "ক্যাটাগরির নাম (আবশ্যক)")}</label>
    <input id="new-category-name" required maxLength={255} disabled={loading} value={name} onChange={(e) => setName(e.target.value)} aria-invalid={!!error} aria-describedby={error ? "new-category-error" : undefined} className="min-h-11 w-full rounded-xl border border-slate-300 px-3" />
    {error ? <p id="new-category-error" role="alert" className="mt-3 text-sm leading-6 text-red-700">{error}</p> : null}
    <button disabled={loading} className="mt-4 min-h-11 w-full rounded-xl bg-(--color-primary) px-4 py-2.5 font-bold text-white disabled:opacity-60">{loading ? t("Adding…", "যোগ হচ্ছে…") : t("Add category", "ক্যাটাগরি যোগ করুন")}</button>
  </form>;
}
