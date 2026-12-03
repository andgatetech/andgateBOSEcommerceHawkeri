"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import Container from "@/components/shared/Container";
import { useCreateMerchantDomainMutation, useGetMerchantDomainsQuery, useVerifyMerchantDomainMutation } from "@/features/merchant/merchantApi";

export default function MerchantDomainsPage() {
  const { storeId } = useParams<{ storeId: string }>();
  const id = Number(storeId);
  const { data, isLoading, isError } = useGetMerchantDomainsQuery(id);
  const [createDomain, createState] = useCreateMerchantDomainMutation();
  const [verifyDomain, verifyState] = useVerifyMerchantDomainMutation();
  const [domain, setDomain] = useState("");
  const [verifyError, setVerifyError] = useState("");
  const domains = data?.data.items ?? [];

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!domain.trim()) return;
    try {
      await createDomain({ storeId: id, domain: domain.trim() }).unwrap();
      setDomain("");
    } catch {
      // RTK state shows the inline error below.
    }
  };

  const verify = async (domainId: number) => {
    setVerifyError("");
    try {
      await verifyDomain({ storeId: id, domainId }).unwrap();
    } catch {
      setVerifyError("DNS verification was not found yet. Confirm the TXT record and try again after propagation.");
    }
  };

  return (
    <section className="min-h-[calc(100vh-220px)] bg-(--color-bg) py-10">
      <Container>
        <Link href="/merchant" className="text-sm font-semibold text-(--color-primary)">← Merchant Center</Link>
        <h1 className="mt-5 text-3xl font-bold text-(--color-primary-900)">Custom domains</h1>
        <p className="mt-2 max-w-2xl text-sm text-(--color-text-muted)">Connect a domain you own. Verify DNS ownership first; the platform team will then configure HTTPS and activate it.</p>

        <form onSubmit={submit} className="mt-6 flex flex-col gap-3 rounded-2xl border border-(--color-border) bg-white p-5 shadow-sm sm:flex-row">
          <input value={domain} onChange={(event) => setDomain(event.target.value)} placeholder="example.com" className="min-h-11 flex-1 rounded-xl border border-(--color-border) px-4 text-sm outline-none focus:border-(--color-primary)" aria-label="Custom domain" />
          <button disabled={createState.isLoading || !domain.trim()} className="min-h-11 rounded-xl bg-(--color-primary) px-5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50">{createState.isLoading ? "Submitting…" : "Request domain"}</button>
        </form>
        {createState.isSuccess ? <p className="mt-3 text-sm text-emerald-700">Request submitted. Add the DNS record shown below, then click Verify.</p> : null}
        {createState.isError ? <p className="mt-3 text-sm text-red-700">Could not submit this domain. Check the domain and try again.</p> : null}
        {verifyError ? <p className="mt-3 text-sm text-red-700">{verifyError}</p> : null}

        <div className="mt-6 rounded-2xl border border-(--color-border) bg-white p-5 shadow-sm">
          {isLoading ? <p className="text-sm">Loading domains…</p> : null}
          {isError ? <p className="text-sm text-red-700">Could not load domains.</p> : null}
          {!isLoading && !isError && domains.length === 0 ? <p className="text-sm text-(--color-text-muted)">No custom domain requests yet.</p> : null}
          {domains.map((item) => (
            <div key={item.id} className="border-b border-(--color-border) py-5 last:border-0">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold">{item.domain}</p>
                  <p className="text-xs text-(--color-text-muted)">{item.is_primary ? "Primary domain · " : ""}{item.verified_at ? `Verified ${new Date(item.verified_at).toLocaleDateString("en-BD")}` : "Awaiting DNS verification"}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`rounded-full px-3 py-1 text-xs font-bold ${item.status === "active" || item.status === "verified" ? "bg-emerald-50 text-emerald-700" : item.status === "rejected" ? "bg-red-50 text-red-700" : "bg-amber-50 text-amber-700"}`}>{item.status}</span>
                  {item.status === "pending" ? <button onClick={() => void verify(item.id)} disabled={verifyState.isLoading} className="rounded-lg border border-(--color-primary) px-3 py-1.5 text-xs font-bold text-(--color-primary) disabled:opacity-50">{verifyState.isLoading ? "Checking…" : "Verify DNS"}</button> : null}
                </div>
              </div>
              {item.verification && item.status === "pending" ? (
                <div className="mt-4 rounded-xl bg-slate-50 p-4 text-xs text-slate-700">
                  <p className="font-bold text-slate-900">Add this TXT record at your DNS provider</p>
                  <p className="mt-2"><span className="font-semibold">Host:</span> {item.verification.host}</p>
                  <p className="mt-1 break-all"><span className="font-semibold">Value:</span> {item.verification.value}</p>
                </div>
              ) : null}
            </div>
          ))}
        </div>
      </Container>
    </section>
  );
}
