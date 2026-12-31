"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useDispatch } from "react-redux";
import { baseApi } from "@/features/api/baseApi";
import { setCredentials } from "@/features/auth/authSlice";
import { clearStoredAuth } from "@/features/auth/authStorage";
import { useMerchantLocale } from "@/lib/merchantLocale";

const destinations: Record<string, string> = {
  dashboard: "", orders: "/orders", delivery: "/orders?status=shipped", courier: "/courier",
  returns: "/orders?status=returned", products: "/products", cod: "/courier/cod-reconciliation",
};

export default function MerchantSsoPage() {
  const router = useRouter();
  const params = useSearchParams();
  const token = useRef(params.get("token")).current;
  const dispatch = useDispatch();
  const { t } = useMerchantLocale();
  const started = useRef<string | null>(null);
  const [failure, setFailure] = useState<"denied" | "expired" | "unavailable" | null>(null);

  useEffect(() => {
    if (!token || started.current === token) return;
    started.current = token;
    // Keep the one-time exchange code out of browser history during session setup.
    const clean = new URL(window.location.href);
    clean.searchParams.delete("token");
    window.history.replaceState(window.history.state, "", clean.pathname + clean.search + clean.hash);
    async function exchange() {
      try {
        const base = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "");
        if (!base) throw new Error("Missing API configuration");
        const response = await fetch(base + "/auth/merchant-sso", {
          method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" },
          credentials: "include", cache: "no-store", referrerPolicy: "no-referrer", body: JSON.stringify({ token }),
        });
        if (!response.ok) {
          setFailure(response.status === 403 ? "denied" : response.status === 401 ? "expired" : "unavailable");
          return;
        }
        const { data } = await response.json();
        if (!data?.token || !data?.user || !data?.expires_at) throw new Error("Invalid session");
        clearStoredAuth();
        dispatch(baseApi.util.resetApiState());
        dispatch(setCredentials({ user: data.user, token: data.token, expires_at: data.expires_at }));
        const suffix = Object.hasOwn(destinations, data.destination) ? destinations[data.destination] : "";
        router.replace(Number.isSafeInteger(data.store_id) && data.store_id > 0
          ? `/merchant/stores/${data.store_id}${suffix}` : "/merchant");
      } catch {
        setFailure("unavailable");
      }
    }
    void exchange();
  }, [dispatch, router, token]);

  let message = t("Signing you into Merchant Center…", "মার্চেন্ট সেন্টারে প্রবেশ করছেন…");
  if (!token || failure === "expired") message = t("This sign-in link is missing or has expired. Open Merchant Center again from AndgateBOS.", "প্রবেশের লিংকটি নেই অথবা মেয়াদ শেষ। অ্যান্ডগেটবিওএস থেকে মার্চেন্ট সেন্টার আবার খুলুন।");
  if (failure === "denied") message = t("Your account does not have merchant access to this store.", "এই দোকানের মার্চেন্ট সেন্টারে প্রবেশের অনুমতি আপনার নেই।");
  if (failure === "unavailable") message = t("Could not confirm your session. Open a fresh link from AndgateBOS.", "সেশন নিশ্চিত করা যায়নি। অ্যান্ডগেটবিওএস থেকে নতুন লিংক খুলুন।");
  return <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-(--color-bg) px-5">
    <p role={failure || !token ? "alert" : "status"}>{message}</p>
    {(failure || !token) && <Link className="underline" href="/login">{t("Sign in", "প্রবেশ করুন")}</Link>}
  </main>;
}
