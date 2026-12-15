"use client";

import Image from "next/image";
import { useState } from "react";
import { useMerchantLocale } from "@/lib/merchantLocale";
import { useDeleteMerchantProductImageMutation, useGetMerchantProductDetailsQuery, useUploadMerchantProductImageMutation } from "@/features/merchant/merchantApi";

export default function ProductImageUpload({ storeId, productId }: { storeId: number; productId: number }) {
  const { t } = useMerchantLocale();
  const [file, setFile] = useState<File | null>(null);
  const { data: details, refetch } = useGetMerchantProductDetailsQuery({ storeId, productId });
  const [upload, uploadState] = useUploadMerchantProductImageMutation();
  const [deleteImage] = useDeleteMerchantProductImageMutation();

  async function handleUpload() {
    if (!file) return;
    try { await upload({ storeId, productId, image: file }).unwrap(); setFile(null); await refetch(); } catch { /* mutation state shows the error */ }
  }

  async function handleDelete(imageId: number) {
    try { await deleteImage({ storeId, productId, imageId }).unwrap(); await refetch(); } catch { /* keep the gallery visible */ }
  }

  const images = details?.data.images ?? [];
  return <div className="mt-5 border-t border-(--color-border) pt-5">
    <p className="text-sm font-semibold">Product images</p>
    {images.length ? <div className="mt-3 flex flex-wrap gap-3">{images.map((image) => <div key={image.id} className="relative"><Image src={image.url} alt="Product" width={80} height={80} unoptimized className="h-20 w-20 rounded-lg border border-(--color-border) object-cover" /><button type="button" aria-label="Delete image" onClick={() => void handleDelete(image.id)} className="absolute -right-2 -top-2 rounded-full bg-red-600 px-1.5 py-0.5 text-xs font-bold text-white">×</button></div>)}</div> : <p className="mt-1 text-xs text-(--color-text-muted)">No images uploaded yet.</p>}
    <div id="product-image-guidance" className="mt-3 space-y-1 text-sm leading-6 text-(--color-text-muted)">
      <p>{t("JPG, PNG, or WebP up to 5 MB.", "JPG, PNG বা WebP ফাইল দিন। সর্বোচ্চ আকার ৫ MB।")}</p>
      <p>{t("Use a clear photo of the actual item on a plain background. A square photo around 1200 × 1200 pixels is recommended, with the whole product visible and a little space around it.", "সাদামাটা পটভূমিতে আসল পণ্যের পরিষ্কার ছবি দিন। প্রায় ১২০০ × ১২০০ পিক্সেলের বর্গাকার ছবি ভালো দেখায়। পুরো পণ্যটি যেন দেখা যায় এবং চারপাশে একটু ফাঁকা জায়গা থাকে।")}</p>
      <p>{t("Show the correct colour or variant. Avoid blurry screenshots, stretched images and large text overlays. After uploading, check the storefront preview before publishing.", "সঠিক রং বা ভ্যারিয়েন্টের ছবি দিন। ঝাপসা স্ক্রিনশট, টেনে বড় করা ছবি বা ছবির ওপর বড় লেখা এড়িয়ে চলুন। আপলোডের পর প্রকাশ করার আগে দোকানের পাতায় ছবিটি দেখে নিন।")}</p>
    </div>
    <div className="mt-3 flex flex-wrap items-center gap-3"><input type="file" accept="image/jpeg,image/png,image/webp" aria-label="Choose product image" aria-describedby="product-image-guidance" onChange={(event) => setFile(event.target.files?.[0] ?? null)} className="text-sm" /><button type="button" disabled={!file || uploadState.isLoading} onClick={() => void handleUpload()} className="rounded-lg bg-(--color-primary) px-3 py-2 text-xs font-bold text-white disabled:opacity-50">{uploadState.isLoading ? "Uploading…" : "Upload image"}</button></div>
    {uploadState.isSuccess ? <p className="mt-2 text-xs text-emerald-700">Image uploaded successfully.</p> : null}{uploadState.isError ? <p className="mt-2 text-xs text-red-700">Upload failed. Check the file and try again.</p> : null}
  </div>;
}
