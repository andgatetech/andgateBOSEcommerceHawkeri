"use client";
import Image from "next/image";
import type { MerchantBrand } from "@/features/merchant/merchantApi";
import { useMerchantLocale } from "@/lib/merchantLocale";
import MerchantLogoInput from "./MerchantLogoInput";
export default function BrandTable({ items, loading, editing, editName, setEditName, editImage, setEditImage, onEdit, onSave, onCancel, onArchive, busy, error, searching }: { items: MerchantBrand[]; loading: boolean; editing: number | null; editName: string; setEditName: (v: string) => void; editImage?: File; setEditImage: (file?: File) => void; onEdit: (item: MerchantBrand) => void; onSave: (id: number, form: HTMLFormElement) => void; onCancel: () => void; onArchive: (id: number) => void; busy?: boolean; error?: string; searching?: boolean }) {
  const { t } = useMerchantLocale();
  if (loading) return <p role="status" className="py-8 text-sm text-slate-600">{t("Loading brands…", "ব্র্যান্ড লোড হচ্ছে…")}</p>;
  if (!items.length) return <p className="py-8 text-sm text-slate-600">{searching ? t("No brands match this search. Try another name or clear the search.", "এই নামে কোনো ব্র্যান্ড পাওয়া যায়নি। অন্য নাম দিয়ে খুঁজুন অথবা খোঁজ মুছে দিন।") : t("No brands yet. Add your first brand using the form.", "এখনো কোনো ব্র্যান্ড নেই। ফর্ম থেকে প্রথম ব্র্যান্ড যোগ করুন।")}</p>;
  return <ul className="mt-4 divide-y divide-slate-200">{items.map((item) => <li key={item.id} className="py-4">
    {editing === item.id ? <form onSubmit={(event) => { event.preventDefault(); onSave(item.id, event.currentTarget); }} aria-busy={busy} className="rounded-xl bg-slate-50 p-4">
      <label htmlFor={`brand-${item.id}-name`} className="mb-2 block text-sm font-semibold">{t("Brand name (required)", "ব্র্যান্ডের নাম (আবশ্যক)")}</label>
      <input id={`brand-${item.id}-name`} required maxLength={255} disabled={busy} value={editName} onChange={(e) => setEditName(e.target.value)} aria-invalid={!!error} aria-describedby={error ? `brand-${item.id}-error` : undefined} className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3" />
      <MerchantLogoInput file={editImage} onChange={setEditImage} currentUrl={item.image_url} disabled={busy} label={t("Replace logo (optional)", "লোগো পরিবর্তন (ঐচ্ছিক)")} />
      {error ? <p id={`brand-${item.id}-error`} role="alert" className="mt-3 text-sm text-red-700">{error}</p> : null}
      <div className="mt-4 flex flex-wrap gap-2"><button disabled={busy} className="min-h-11 rounded-lg bg-(--color-primary) px-4 font-semibold text-white disabled:opacity-60">{busy ? t("Saving…", "সেভ হচ্ছে…") : t("Save changes", "পরিবর্তন সেভ করুন")}</button><button type="button" disabled={busy} onClick={onCancel} className="min-h-11 rounded-lg border border-slate-300 bg-white px-4 font-semibold">{t("Cancel", "বাতিল")}</button></div>
    </form> : <div className="flex flex-wrap items-center justify-between gap-3"><div className="flex min-w-0 items-center gap-3">{item.image_url ? <Image unoptimized width={48} height={48} src={item.image_url} alt="" className="h-12 w-12 shrink-0 rounded-lg border object-contain" /> : null}<span className="min-w-0 break-words font-semibold text-slate-900">{item.name}</span></div><div className="flex flex-wrap gap-2"><button type="button" disabled={busy || editing !== null} className="min-h-11 rounded-lg border border-slate-300 px-3 font-semibold text-(--color-primary) disabled:opacity-50" onClick={() => onEdit(item)}>{t("Edit", "সম্পাদনা")}</button><button type="button" disabled={busy || editing !== null} className="min-h-11 rounded-lg border border-red-200 px-3 font-semibold text-red-700 disabled:opacity-50" onClick={() => onArchive(item.id)}>{t("Archive", "আর্কাইভ")}</button></div></div>}
  </li>)}</ul>;
}
