"use client";

import { useEffect } from "react";
import { useAppDispatch } from "@/lib/hooks";
import { setCredentials, logout, setHydrated } from "@/features/auth/authSlice";
import { loadStoredAuth } from "@/features/auth/authStorage";

export default function AuthHydrator() {
  const dispatch = useAppDispatch();

  useEffect(() => {
    const storedAuth = loadStoredAuth();

    if (storedAuth) {
      dispatch(setCredentials(storedAuth));
      dispatch(setHydrated(true));
      return;
    }

    // New browser sessions use the HttpOnly cookie issued by the API. This
    // keeps the bearer token out of localStorage while preserving the legacy
    // localStorage fallback for older sessions.
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/me`, {
      headers: { Accept: "application/json" },
      credentials: "include",
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("No active session");
        const result = await response.json();
        const session = result?.data;
        if (!session?.user) throw new Error("Invalid session response");
        dispatch(setCredentials({
          user: session.user,
          token: "",
          expires_at: session.expires_at ?? new Date(Date.now() + 60 * 60 * 1000).toISOString(),
        }));
      })
      .catch(() => dispatch(logout()))
      .finally(() => dispatch(setHydrated(true)));
  }, [dispatch]);

  return null;
}
