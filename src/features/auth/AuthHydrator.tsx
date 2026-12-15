"use client";

import { useEffect, useState } from "react";
import { useAppDispatch } from "@/lib/hooks";
import { store } from "@/lib/store";
import { setCredentials, logout, setHydrated, setHydrationError } from "@/features/auth/authSlice";
import { loadStoredAuth } from "@/features/auth/authStorage";

export default function AuthHydrator() {
  const dispatch = useAppDispatch();
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const retry = () => setAttempt((value) => value + 1);
    window.addEventListener("hawkeri:retry-session", retry);
    return () => window.removeEventListener("hawkeri:retry-session", retry);
  }, []);
  useEffect(() => {
    const storedAuth = loadStoredAuth();
    if (storedAuth) {
      dispatch(setCredentials(storedAuth));
      dispatch(setHydrated(true));
      return;
    }
    const controller = new AbortController();
    let active = true;
    const initialUser = store.getState().auth.user;
    const stillCurrent = () => active && store.getState().auth.user === initialUser;
    dispatch(setHydrated(false));
    dispatch(setHydrationError(false));
    const timeout = window.setTimeout(() => controller.abort(), 12000);
    // Restore HttpOnly cookie sessions without storing their token in JavaScript.
    fetch(`${process.env.NEXT_PUBLIC_API_URL}/auth/me`, {
      headers: { Accept: "application/json" }, credentials: "include", signal: controller.signal,
    }).then(async (response) => {
      if (response.status === 401 || response.status === 419) {
        if (stillCurrent()) dispatch(logout());
        return;
      }
      if (!response.ok) throw new Error("Session service unavailable");
      const result = await response.json();
      const session = result?.data;
      if (!session?.user) throw new Error("Invalid session response");
      if (stillCurrent()) dispatch(setCredentials({ user: session.user, token: "", expires_at: session.expires_at ?? new Date(Date.now() + 60 * 60 * 1000).toISOString() }));
    }).catch(() => {
      // An unavailable server is not proof that the user has signed out.
      if (stillCurrent()) dispatch(setHydrationError(true));
    }).finally(() => {
      window.clearTimeout(timeout);
      if (active) dispatch(setHydrated(true));
    });
    return () => { active = false; window.clearTimeout(timeout); controller.abort(); };
  }, [dispatch, attempt]);
  return null;
}
