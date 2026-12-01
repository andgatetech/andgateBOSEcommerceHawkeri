"use client";
import type { MerchantBrand } from "@/features/merchant/merchantApi";
export default function BrandTable({ items, loading, editing, editName, setEditName, onEdit, onSave, onArchive }: { items: MerchantBrand[]; loading: boolean; editing: number | null; editName: string; setEditName: (v: string) => void; onEdit: (item: MerchantBrand) => void; onSave: (id: number) => void; onArchive: (id: number) => void }) {
  if (loading) return <p className="mt-4">Loading…</p>;
  if (!items.length) return <p className="mt-4 text-sm text-gray-500">No brands found.</p>;
  return <ul className="mt-4 divide-y">{items.map((item) => <li key={item.id} className="flex items-center justify-between gap-3 py-3"><div className="flex items-center gap-3">{item.image_url ? <img src={item.image_url} alt="" className="h-9 w-9 rounded-lg object-cover"/> : null}{editing === item.id ? <input value={editName} onChange={(e) => setEditName(e.target.value)} className="h-9 rounded border px-2"/> : <span className="font-semibold">{item.name}</span>}</div><div className="flex gap-3 text-sm font-bold"><button className="text-(--color-primary)" onClick={() => editing === item.id ? onSave(item.id) : onEdit(item)}>{editing === item.id ? "Save" : "Edit"}</button><button className="text-red-700" onClick={() => onArchive(item.id)}>Archive</button></div></li>)}</ul>;
}
