/** Human-readable API errors; do not turn failed requests into empty business data. */
export function merchantErrorMessage(error: unknown, fallback: string, t: (en: string, bn: string) => string = (en) => en): string {
  if (!error || typeof error !== "object") return fallback;
  const response = error as { status?: unknown; data?: { message?: unknown; errors?: Record<string, unknown> } };
  if (response.status === 403) return t("You do not have permission for this action. Ask the store owner to review your access.", "এই কাজের অনুমতি আপনার নেই। দোকানের মালিককে আপনার অনুমতি দেখতে বলুন।");
  if (response.status === 401) return t("Your session has expired. Sign in again to continue.", "আপনার সেশনের মেয়াদ শেষ হয়েছে। আবার সাইন ইন করুন।");
  const errors = response.data?.errors;
  if (errors && typeof errors === "object") {
    for (const value of Object.values(errors)) {
      const message = Array.isArray(value) ? value.find((item) => typeof item === "string") : value;
      if (typeof message === "string" && message.trim()) return message;
    }
  }
  if (typeof response.data?.message === "string" && response.data.message.trim()) return response.data.message;
  if (response.status === "TIMEOUT_ERROR" || response.status === "FETCH_ERROR") {
    return t("We could not reach the server. Your input is still here. Check your connection and try again.", "সার্ভারের সঙ্গে সংযোগ করা যায়নি। আপনার লেখা রাখা হয়েছে। সংযোগ দেখে আবার চেষ্টা করুন।");
  }
  return fallback;
}

export function merchantLogoError(file?: Pick<File, "type" | "size">, t: (en: string, bn: string) => string = (en) => en): string | null {
  if (!file) return null;
  if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) return t("Choose a JPG, PNG or WebP image.", "JPG, PNG বা WebP ছবি নির্বাচন করুন।");
  if (file.size > 5 * 1024 * 1024) return t("Choose an image smaller than 5 MB.", "৫ MB-এর ছোট ছবি নির্বাচন করুন।");
  return null;
}

const takaNumber = {
  bn: new Intl.NumberFormat("bn-BD", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
  en: new Intl.NumberFormat("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 }),
};

export function merchantCurrency(value: number | string | null | undefined, locale: "bn" | "en" = "en"): string {
  if (value == null || (typeof value === "string" && !value.trim())) return "—";
  const amount = Number(value);
  if (!Number.isFinite(amount)) return "—";
  return "৳" + takaNumber[locale].format(amount === 0 ? 0 : amount);
}
