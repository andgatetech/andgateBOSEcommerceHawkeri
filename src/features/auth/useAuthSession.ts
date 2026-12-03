"use client";

import { useRouter } from "next/navigation";
import { useAppDispatch } from "@/lib/hooks";
import { logout } from "@/features/auth/authSlice";
import { clearStoredAuth } from "@/features/auth/authStorage";
import { ROUTES } from "@/config/routes";

export function useAuthSession() {
  const dispatch = useAppDispatch();
  const router = useRouter();

  function logoutAndRedirect(pathname = ROUTES.LOGIN) {
    void fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/logout`, {
      method: "POST",
      headers: { Accept: "application/json" },
      credentials: "include",
    });
    clearStoredAuth();
    dispatch(logout());
    router.push(pathname);
  }

  return {
    logoutAndRedirect,
  };
}
