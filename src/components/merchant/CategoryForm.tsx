"use client";
export default function CategoryForm({ name, setName, onSubmit, loading }: { name: string; setName: (v: string) => void; onSubmit: (e: React.FormEvent<HTMLFormElement>) => void; loading: boolean }) {
  return <form onSubmit={onSubmit} className="rounded-2xl border bg-white p-5"><h2 className="font-bold">Add category</h2><input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Category name" className="mt-4 h-11 w-full rounded-xl border px-3"/><button disabled={loading} className="mt-4 w-full rounded-xl bg-(--color-primary) px-4 py-2.5 font-bold text-white">{loading ? "Adding…" : "Add category"}</button></form>;
}
