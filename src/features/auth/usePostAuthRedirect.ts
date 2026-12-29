"use client";

import { useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ROUTES } from "@/config/routes";

export function usePostAuthRedirect(fallback: string) {
  const router = useRouter();
  const callback = useSearchParams().get("callbackUrl");
  return useCallback(() => {
    const path = callback && callback.startsWith("/") && !callback.startsWith("//") && !callback.includes("\\") ? callback : fallback;
    const target = new URL(path, window.location.origin);
    if (target.origin !== window.location.origin) {
      router.replace(fallback);
      return;
    }
    if (target.pathname.replace(/\/$/, "").toLowerCase() === ROUTES.CHECKOUT) {
      // CSP applies to a document. Client-side RSC navigation cannot install it.
      window.location.replace(target.href);
      return;
    }
    router.replace(target.pathname + target.search + target.hash);
  }, [callback, fallback, router]);
}
