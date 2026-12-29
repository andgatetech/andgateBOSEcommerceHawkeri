"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import Container from "@/components/shared/Container";
import CatalogPagination from "@/components/merchant/CatalogPagination";
import MerchantPageHeader from "@/components/merchant/MerchantPageHeader";
import { useCreateMerchantCustomerMutation, useGetMerchantCustomersQuery } from "@/features/merchant/merchantApi";

export default function MerchantCustomersPage() {
  const storeId = Number(useParams<{ storeId: string }>().storeId);
  const params = useSearchParams();
  const search = params.get("search") || "";
  const page = Math.max(1, Number(params.get("page") || 1));
  const { data, isLoading, isError } = useGetMerchantCustomersQuery({ storeId, search: search || undefined, page });
  const customers = data?.data.items ?? [];
  const last = data?.data.pagination.last_page ?? 1;
  const [create, createState] = useCreateMerchantCustomerMutation();
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [notes, setNotes] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = contact.includes("@") ? contact.trim() : undefined;
    const mobile_number = email ? undefined : contact.trim();
    try {
      await create({ storeId, name: name.trim(), email, mobile_number, notes: notes.trim() || undefined }).unwrap();
      setName("");
      setContact("");
      setNotes("");
    } catch { /* mutation state communicates the validation error */ }
  }

  return (
    <section className="min-h-[calc(100vh-220px)] bg-(--color-bg) py-10">
      <Container>
        <MerchantPageHeader eyebrow="Workspace" title="Customers" description="View and manage shoppers for this store." backHref="/merchant" />
        <form onSubmit={submit} className="mt-7 grid gap-3 rounded-2xl border border-(--color-border) bg-white p-5 shadow-sm md:grid-cols-4">
          <label htmlFor="customer-name" className="text-sm font-semibold">Name<input id="customer-name" required value={name} onChange={(event) => setName(event.target.value)} className="mt-1 h-11 w-full rounded-xl border px-3 font-normal" /></label>
          <label htmlFor="customer-contact" className="text-sm font-semibold">Email or phone<input id="customer-contact" required value={contact} onChange={(event) => setContact(event.target.value)} placeholder="Required contact" className="mt-1 h-11 w-full rounded-xl border px-3 font-normal" /></label>
          <label htmlFor="customer-note" className="text-sm font-semibold">Note<input id="customer-note" value={notes} onChange={(event) => setNotes(event.target.value)} className="mt-1 h-11 w-full rounded-xl border px-3 font-normal" /></label>
          <button disabled={createState.isLoading} className="h-11 self-end rounded-xl bg-(--color-primary) px-4 text-sm font-bold text-white disabled:opacity-50">{createState.isLoading ? "Adding…" : "Add customer"}</button>
          {createState.isSuccess ? <p className="text-sm text-emerald-700 md:col-span-4" role="status">Customer added.</p> : null}
          {createState.isError ? <p className="text-sm text-red-700 md:col-span-4" role="alert">Could not add customer. Use a valid email or phone.</p> : null}
        </form>
        <form className="mt-6 flex max-w-xl gap-2"><label htmlFor="customer-search" className="sr-only">Search customers</label><input id="customer-search" name="search" defaultValue={search} placeholder="Search name, email or phone" className="h-11 min-w-0 flex-1 rounded-xl border bg-white px-3 text-sm" /><button className="rounded-xl bg-(--color-primary) px-4 text-sm font-bold text-white">Search</button></form>
        {isLoading ? <div className="mt-6 rounded-2xl bg-white p-8" aria-live="polite">Loading customers…</div> : null}
        {isError ? <div className="mt-6 rounded-2xl bg-red-50 p-5 text-sm text-red-700" role="alert">Could not load customers.</div> : null}
        {!isLoading && !isError ? <div className="mt-6 overflow-hidden rounded-2xl border border-(--color-border) bg-white"><div className="hidden overflow-x-auto md:block"><table className="min-w-full text-left text-sm"><caption className="sr-only">Customers for this store</caption><thead className="bg-(--color-bg)"><tr><th scope="col" className="px-5 py-3">Customer</th><th scope="col" className="px-5 py-3">Contact</th><th scope="col" className="px-5 py-3">Orders</th><th scope="col" className="px-5 py-3 text-right">Action</th></tr></thead><tbody className="divide-y">{customers.map((customer) => <tr key={customer.id}><td className="px-5 py-4 font-semibold">{customer.name || "Unnamed customer"}</td><td className="px-5 py-4 text-(--color-text-muted)">{customer.email || customer.mobile_number || "—"}</td><td className="px-5 py-4">{customer.orders_count ?? 0}</td><td className="px-5 py-4 text-right"><Link href={`/merchant/stores/${storeId}/customers/${encodeURIComponent(customer.id)}`} className="font-semibold text-(--color-primary)">View profile</Link></td></tr>)}</tbody></table></div><div className="divide-y md:hidden">{customers.map((customer) => <article key={customer.id} className="flex items-center justify-between gap-3 p-4"><div className="min-w-0"><p className="truncate font-semibold">{customer.name || "Unnamed customer"}</p><p className="mt-1 truncate text-xs text-(--color-text-muted)">{customer.email || customer.mobile_number || "No contact"} · {customer.orders_count ?? 0} orders</p></div><Link href={`/merchant/stores/${storeId}/customers/${encodeURIComponent(customer.id)}`} className="shrink-0 text-sm font-semibold text-(--color-primary)">View</Link></article>)}</div>{!customers.length ? <p className="p-8 text-center text-sm text-(--color-text-muted)">{search ? "No customers match this search." : "No customers yet."}</p> : null}<CatalogPagination page={page} lastPage={last} buildHref={(next) => `?search=${encodeURIComponent(search)}&page=${next}`} /></div> : null}
      </Container>
    </section>
  );
}
