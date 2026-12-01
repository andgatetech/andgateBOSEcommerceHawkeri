"use client";
import type { MerchantCategory } from "@/features/merchant/merchantApi";
export default function CategoryTable({ items, loading, editing, editName, setEditName, onEdit, onSave, onArchive }: { items: MerchantCategory[]; loading: boolean; editing: number | null; editName: string; setEditName: (v: string) => void; onEdit: (item: MerchantCategory) => void; onSave: (id: number) => void; onArchive: (id: number) => void }) {
  if (loading) return <p className="mt-4">Loading…</p>;
  if (!items.length) return <p className="mt-4 text-sm text-gray-500">No categories found.</p>;
  return <ul className="mt-4 divide-y">{items.map((item) => <li key={item.id} className="flex items-center justify-between gap-3 py-3"><div>{editing === item.id ? <input value={editName} onChange={(e) => setEditName(e.target.value)} className="h-9 rounded border px-2"/> : <span className="font-semibold">{item.name}</span>}</div><div className="flex gap-3 text-sm font-bold"><button className="text-(--color-primary)" onClick={() => editing === item.id ? onSave(item.id) : onEdit(item)}>{editing === item.id ? "Save" : "Edit"}</button><button className="text-red-700" onClick={() => onArchive(item.id)}>Archive</button></div></li>)}</ul>;
}
