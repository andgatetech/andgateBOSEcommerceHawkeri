"use client";

import Link from "next/link";
import { useMerchantLocale } from "@/lib/merchantLocale";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAppDispatch, useAppSelector } from "@/lib/hooks";
import { logout } from "@/features/auth/authSlice";
import { ROUTES } from "@/config/routes";
import { clearStoredAuth, isTokenExpired } from "@/features/auth/authStorage";

export default function ProtectedLayoutClient({
  children,
}: {
  children: React.ReactNode;
}) {
  const { t } = useMerchantLocale();
  const [mounted, setMounted] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const dispatch = useAppDispatch();
  const { isAuthenticated, isHydrated, expiresAt, hydrationError } = useAppSelector((state) => state.auth);
  const allowsGuestAccess =
    pathname === ROUTES.CART ||
    pathname === ROUTES.CHECKOUT ||
    (pathname.startsWith(`${ROUTES.ORDERS}/`) && pathname.endsWith("/order-success"));

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || !isHydrated || hydrationError) {
      return;
    }

    const sessionExpired = isTokenExpired(expiresAt);

    if (isAuthenticated && sessionExpired) {
      clearStoredAuth();
      dispatch(logout());
    }

    if ((!isAuthenticated || sessionExpired) && !allowsGuestAccess) {
      const loginUrl = new URL(ROUTES.LOGIN, window.location.origin);
      loginUrl.searchParams.set("callbackUrl", pathname);
      router.replace(`${loginUrl.pathname}${loginUrl.search}`);
    }
  }, [allowsGuestAccess, mounted, dispatch, expiresAt, isAuthenticated, isHydrated, hydrationError, pathname, router]);

  const isReady =
    mounted &&
    isHydrated &&
    (allowsGuestAccess || (isAuthenticated && !isTokenExpired(expiresAt)));

  if (mounted && hydrationError && !allowsGuestAccess) {
    return <main className="mx-auto max-w-lg px-5 py-16"><div role="alert" className="rounded-2xl border border-slate-200 bg-white p-6"><h1 className="text-xl font-bold">{t("We could not check your session", "আপনার সাইন-ইন অবস্থা যাচাই করা যায়নি")}</h1><p className="mt-3 text-slate-700">{t("Check your connection and try again. Your account and store have not been changed.", "ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন। আপনার অ্যাকাউন্ট বা দোকানে কোনো পরিবর্তন হয়নি।")}</p><div className="mt-5 flex flex-wrap gap-3"><button type="button" onClick={() => window.dispatchEvent(new Event("hawkeri:retry-session"))} className="min-h-11 rounded-xl bg-(--color-primary) px-4 font-semibold text-white">{t("Try again", "আবার চেষ্টা করুন")}</button><Link href={`/login?callbackUrl=${encodeURIComponent(pathname)}`} className="inline-flex min-h-11 items-center rounded-xl border px-4">{t("Go to sign in", "সাইন ইন করুন")}</Link></div></div></main>;
  }
  if (!isReady) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center px-4 py-16">
        <div role="status" className="flex flex-col items-center gap-4 text-center">
          <div className="h-14 w-14 animate-spin rounded-full border-4 border-(--color-primary-100) border-t-(--color-primary)" />
          <p className="text-sm font-medium tracking-[0.12em] text-(--color-text-muted) uppercase">
            {t("Checking your session…", "আপনার সাইন-ইন অবস্থা যাচাই হচ্ছে…")}
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
