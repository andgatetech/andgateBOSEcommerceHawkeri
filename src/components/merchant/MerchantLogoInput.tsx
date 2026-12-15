"use client";
import { useMerchantLocale } from "@/lib/merchantLocale";
import Image from "next/image";
import { useEffect, useId, useRef, useState } from "react";
import { merchantLogoError } from "@/lib/merchantFeedback";

export default function MerchantLogoInput({ file, onChange, currentUrl, disabled = false, label }: { file?: File; onChange: (file?: File) => void; currentUrl?: string | null; disabled?: boolean; label?: string }) {
  const { t } = useMerchantLocale();
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<{ file: File; url: string }>();
  const [error, setError] = useState<string>();
  useEffect(() => {
    if (!file) { if (input.current) input.current.value = ""; return; }
    const reader = new FileReader();
    reader.onload = () => { if (typeof reader.result === "string") setPreview({ file, url: reader.result }); };
    reader.readAsDataURL(file);
    return () => { reader.onload = null; if (reader.readyState === FileReader.LOADING) reader.abort(); };
  }, [file]);
  const imageUrl = file && preview?.file === file ? preview.url : currentUrl;
  return <div className="mt-4 min-w-0">
    <label htmlFor={id} className="mb-2 block text-sm font-semibold text-slate-800">{label ?? t("Logo (optional)", "লোগো (ঐচ্ছিক)")}</label>
    {imageUrl ? <Image unoptimized width={80} height={80} src={imageUrl} alt={t("Brand logo preview", "ব্র্যান্ড লোগোর প্রিভিউ")} className="mb-3 h-20 w-20 rounded-lg border bg-white object-contain p-2" /> : null}
    <input ref={input} id={id} type="file" disabled={disabled} accept="image/png,image/jpeg,image/webp" aria-invalid={!!error} aria-describedby={`${id}-help${error ? ` ${id}-error` : ""}`} className="block min-h-11 w-full min-w-0 text-sm file:mr-3 file:rounded-lg file:border file:border-slate-300 file:bg-white file:px-3 file:py-2 file:font-semibold" onChange={(event) => {
      const next = event.target.files?.[0]; const problem = merchantLogoError(next, t);
      setError(problem ?? undefined);
      if (problem) { event.target.value = ""; return; }
      onChange(next);
    }} />
    <p id={`${id}-help`} className="mt-2 text-sm text-slate-600">{t("JPG, PNG or WebP, up to 5 MB. Changes are uploaded when you save.", "JPG, PNG বা WebP, সর্বোচ্চ ৫ MB। সেভ করলে ছবি আপলোড হবে।")}</p>
    {error ? <p id={`${id}-error`} role="alert" className="mt-2 text-sm text-red-700">{error}</p> : null}
    {file ? <button type="button" disabled={disabled} onClick={() => { onChange(undefined); setError(undefined); }} className="mt-2 min-h-11 rounded-lg border px-3 text-sm font-semibold text-slate-700">{t("Remove selected image", "নির্বাচিত ছবি সরান")}</button> : null}
  </div>;
}
