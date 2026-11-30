"use client";
import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useDispatch } from "react-redux";
import { setCredentials } from "@/features/auth/authSlice";
import { saveStoredAuth } from "@/features/auth/authStorage";

export default function MerchantSsoPage() { const router = useRouter(); const params = useSearchParams(); const dispatch = useDispatch(); useEffect(() => { const token = params.get("token"); if (!token) { router.replace("/login"); return; } fetch("https://api.andgatebos.com/api/ecommerce/auth/merchant-sso", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify({ token }) }).then(async (response) => { if (!response.ok) throw new Error("SSO failed"); const result = await response.json(); const auth = { user: result.data.user, token: result.data.token, expires_at: result.data.expires_at }; saveStoredAuth(auth); dispatch(setCredentials(auth)); router.replace("/merchant"); }).catch(() => router.replace("/login?error=merchant_sso")); }, [dispatch, params, router]); return <main className="flex min-h-screen items-center justify-center bg-(--color-bg) px-5"><p className="text-sm text-(--color-text-muted)">Signing you into Merchant Center…</p></main>; }
