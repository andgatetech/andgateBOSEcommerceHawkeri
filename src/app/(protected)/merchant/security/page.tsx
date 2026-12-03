"use client";

import { useCallback, useEffect, useState } from "react";
import Container from "@/components/shared/Container";
import { useAppSelector } from "@/lib/hooks";

type Session = { id: number; name: string; created_at?: string | null; last_used_at?: string | null; expires_at?: string | null; current: boolean };

export default function MerchantSecurityPage() {
  const token = useAppSelector((state) => state.auth.token);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/sessions`, { headers: { Accept: "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) }, credentials: "include" });
      if (!response.ok) throw new Error("Unable to load sessions");
      const result = await response.json();
      setSessions(result?.data?.items ?? []);
      setError("");
    } catch {
      setError("Could not load active sessions.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { void load(); }, [load]);

  const revoke = async (id: number) => {
    if (!window.confirm("Sign out this session?")) return;
    await fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/sessions/${id}`, { method: "DELETE", headers: { Accept: "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) }, credentials: "include" });
    void load();
  };

  return <section className="min-h-[calc(100vh-220px)] bg-(--color-bg) py-10"><Container><div className="max-w-3xl"><p className="text-xs font-bold uppercase tracking-[0.16em] text-(--color-primary)">Account</p><h1 className="mt-2 text-3xl font-bold text-(--color-primary-900)">Security & sessions</h1><p className="mt-2 text-sm text-(--color-text-muted)">Review where your merchant account is signed in and revoke any session you do not recognize.</p><div className="mt-6 divide-y rounded-2xl border border-(--color-border) bg-white">{loading ? <p className="p-5 text-sm">Loading active sessions…</p> : error ? <p className="p-5 text-sm text-red-700">{error}</p> : sessions.length ? sessions.map((session) => <div key={session.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4"><div><p className="font-semibold">{session.name}{session.current ? <span className="ml-2 rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-bold uppercase text-emerald-700">This device</span> : null}</p><p className="mt-1 text-xs text-(--color-text-muted)">Created {session.created_at ? new Date(session.created_at).toLocaleString("en-BD") : "—"} · Expires {session.expires_at ? new Date(session.expires_at).toLocaleString("en-BD") : "—"}</p></div><button onClick={() => void revoke(session.id)} className="rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-50">Revoke</button></div>) : <p className="p-5 text-sm text-(--color-text-muted)">No active sessions found.</p>}</div></div></Container></section>;
}
