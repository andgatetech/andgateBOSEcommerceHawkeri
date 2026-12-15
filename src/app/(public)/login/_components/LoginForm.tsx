"use client";

import { useMerchantLocale } from "@/lib/merchantLocale";
import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FiMail, FiLock, FiEye, FiEyeOff } from "react-icons/fi";
import { ROUTES } from "@/config/routes";
import { useLoginMutation } from "@/features/api/authApi";
import { useAppDispatch, useAppSelector } from "@/lib/hooks";
import { setCredentials } from "@/features/auth/authSlice";
import { isTokenExpired } from "@/features/auth/authStorage";
import { FetchBaseQueryError } from "@reduxjs/toolkit/query";
import { ApiResponse, AuthData } from "@/types";
import GoogleSignInButton from "@/features/auth/GoogleSignInButton";

type FormErrors = Record<string, string[]>;

function getApiErrors(error: unknown): FormErrors {
  const apiError = error as FetchBaseQueryError & {
    data?: ApiResponse<null>;
  };

  if (apiError?.data?.errors) {
    return apiError.data.errors;
  }

  if (apiError?.data?.message) {
    return {
      login: [apiError.data.message],
    };
  }

  return {
    login: ["Unable to sign in right now."],
  };
}

export default function LoginForm({ merchantMode = false }: { merchantMode?: boolean }) {
  const { t } = useMerchantLocale();
  const showGoogle = Boolean(process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID);
  const [googleAvailable, setGoogleAvailable] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [login, setLogin] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<FormErrors>({});
  const router = useRouter();
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();
  const { isAuthenticated, isHydrated, expiresAt } = useAppSelector((state) => state.auth);
  const [loginUser, { isLoading }] = useLoginMutation();

  const redirectAfterAuth = () => {
    const callbackUrl = searchParams.get("callbackUrl");
    router.replace(callbackUrl?.startsWith("/") && !callbackUrl.startsWith("//") && !callbackUrl.includes("\\") ? callbackUrl : (merchantMode ? ROUTES.MERCHANT : ROUTES.HOME));
  };

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    if (isAuthenticated && !isTokenExpired(expiresAt)) {
      const callbackUrl = searchParams.get("callbackUrl");
      router.replace(callbackUrl?.startsWith("/") && !callbackUrl.startsWith("//") && !callbackUrl.includes("\\") ? callbackUrl : (merchantMode ? ROUTES.MERCHANT : ROUTES.HOME));
    }
  }, [expiresAt, isAuthenticated, isHydrated, merchantMode, router, searchParams]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isLoading) return;

    const trimmedLogin = login.trim();
    const nextErrors: FormErrors = {};

    if (!trimmedLogin) {
      nextErrors.login = [t("Email or mobile number is required.", "ইমেইল বা মোবাইল নম্বর দিন।")];
    }

    if (!password) {
      nextErrors.password = [t("Password is required.", "পাসওয়ার্ড দিন।")];
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    try {
      const response = await loginUser({
        login: trimmedLogin,
        password,
      }).unwrap();
      const authData: AuthData = response.data;

      dispatch(setCredentials(authData));
      redirectAfterAuth();
    } catch (error) {
      setErrors(getApiErrors(error));
    }
  };

  return (
    <form className="space-y-5" onSubmit={handleSubmit}>
      {merchantMode && searchParams.get("application") === "verified" ? <p role="status" className="rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-900">{t("Email verified. Your application will be reviewed. Store access begins after approval.", "ইমেইল যাচাই হয়েছে। আপনার আবেদন পর্যালোচনা করা হবে। অনুমোদনের পর দোকান পরিচালনা করতে পারবেন।")}</p> : null}
      {/* Email or Mobile */}
      <div>
          <label htmlFor="login" className="block text-sm font-medium text-[var(--color-text)] mb-1.5">
          {merchantMode ? t("Business email or mobile", "ব্যবসার ইমেইল বা মোবাইল") : t("Email or mobile", "ইমেইল বা মোবাইল")}
        </label>
        <div className="relative">
          <FiMail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" size={18} />
          <input
            id="login"
            type="text"
            autoComplete="username"
            name="login"
            aria-invalid={Boolean(errors.login)}
            aria-describedby={errors.login ? "login-error" : undefined}
            value={login}
            onChange={(event) => setLogin(event.target.value)}
            placeholder={merchantMode ? "merchant@example.com" : "you@example.com or 01700000000"}
            className="w-full pl-11 pr-4 py-3 rounded-lg border border-[var(--color-border)] bg-white text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary-100)] outline-none transition"
          />
        </div>
        {errors.login?.[0] ? (
          <p id="login-error" role="alert" className="mt-1.5 text-sm text-red-700">{errors.login[0]}</p>
        ) : null}
      </div>

      {/* Password */}
      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label htmlFor="password" className="block text-sm font-medium text-[var(--color-text)]">
            {t("Password", "পাসওয়ার্ড")}
          </label>
        <Link
            href="/forgot-password"
            className="text-xs text-[var(--color-primary)] hover:text-[var(--color-primary-dark)] font-medium transition"
          >
            {t("Forgot password?", "পাসওয়ার্ড ভুলে গেছেন?")}
          </Link>
        </div>
        <div className="relative">
          <FiLock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--color-text-muted)]" size={18} />
          <input
            id="password"
            name="password"
            autoComplete="current-password"
            aria-invalid={Boolean(errors.password)}
            aria-describedby={errors.password ? "password-error" : undefined}
            type={showPassword ? "text" : "password"}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            placeholder={t("Enter your password", "আপনার পাসওয়ার্ড দিন")}
            className="w-full pl-11 pr-11 py-3 rounded-lg border border-[var(--color-border)] bg-white text-[var(--color-text)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary-100)] outline-none transition"
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            aria-label={showPassword ? t("Hide password", "পাসওয়ার্ড আড়াল করুন") : t("Show password", "পাসওয়ার্ড দেখুন")} aria-pressed={showPassword}
            className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-primary)"
          >
            {showPassword ? <FiEyeOff size={18} /> : <FiEye size={18} />}
          </button>
        </div>
        {errors.password?.[0] ? (
          <p id="password-error" role="alert" className="mt-1.5 text-sm text-red-700">{errors.password[0]}</p>
        ) : null}
      </div>

      {/* Submit */}
      <button
        type="submit"
        disabled={isLoading}
        className="w-full py-3 rounded-lg bg-[var(--color-primary)] text-white font-semibold hover:bg-[var(--color-primary-dark)] active:bg-[var(--color-primary-900)] transition cursor-pointer"
      >
        {isLoading ? t("Signing in…", "সাইন ইন হচ্ছে…") : t("Sign in", "সাইন ইন করুন")}
      </button>

      {showGoogle ? <>
      {/* Divider */}
      {googleAvailable ? <div className="flex items-center gap-3 my-2">
        <div className="flex-1 h-px bg-[var(--color-border)]" />
        <span className="text-xs text-[var(--color-text-muted)]">OR</span>
        <div className="flex-1 h-px bg-[var(--color-border)]" />
      </div> : null}

      <GoogleSignInButton
        intent="login"
        onAvailabilityChange={setGoogleAvailable}
        text="signin_with"
        onAuthenticated={redirectAfterAuth}
        onError={(message) => setErrors({ login: [message] })}
      />

      </> : null}
      {/* Register link */}
      <p className="text-center text-sm text-[var(--color-text-muted)]">
        {merchantMode ? t("Want to sell on Hawkeri?", "Hawkeri-তে বিক্রি করতে চান?") : t("Don’t have an account?", "অ্যাকাউন্ট নেই?")}{" "}
        <Link
          href={merchantMode ? ROUTES.BECOME_PARTNER : ROUTES.REGISTER}
          className="text-[var(--color-primary)] hover:text-[var(--color-primary-dark)] font-semibold transition"
        >
          {merchantMode ? t("Apply as a merchant", "বিক্রেতা হিসেবে আবেদন করুন") : t("Create account", "অ্যাকাউন্ট খুলুন")}
        </Link>
      </p>
    </form>
  );
}
