"use client";
import { useState } from "react";
import { useUploadMerchantProductImageMutation } from "@/features/merchant/merchantApi";

export default function ProductImageUpload({ storeId, productId }: { storeId: number; productId: number }) {
  const [file, setFile] = useState<File | null>(null);
  const [upload, { isLoading, isSuccess, isError }] = useUploadMerchantProductImageMutation();
  return <div className="mt-5 border-t border-(--color-border) pt-5"><p className="text-sm font-semibold">Product image</p><p className="mt-1 text-xs text-(--color-text-muted)">JPG, PNG, or WebP up to 5 MB.</p><div className="mt-3 flex flex-wrap items-center gap-3"><input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => setFile(event.target.files?.[0] ?? null)} className="text-sm" /><button type="button" disabled={!file || isLoading} onClick={() => file && upload({ storeId, productId, image: file })} className="rounded-lg bg-(--color-primary) px-3 py-2 text-xs font-bold text-white disabled:opacity-50">{isLoading ? "Uploading…" : "Upload image"}</button></div>{isSuccess ? <p className="mt-2 text-xs text-emerald-700">Image uploaded.</p> : null}{isError ? <p className="mt-2 text-xs text-red-700">Upload failed. Check the file and try again.</p> : null}</div>;
}
