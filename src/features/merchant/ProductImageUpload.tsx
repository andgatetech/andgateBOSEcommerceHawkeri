"use client";

import Image from "next/image";
import { useState } from "react";
import { useDeleteMerchantProductImageMutation, useGetMerchantProductDetailsQuery, useUploadMerchantProductImageMutation } from "@/features/merchant/merchantApi";

export default function ProductImageUpload({ storeId, productId }: { storeId: number; productId: number }) {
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
    <p className="mt-3 text-xs text-(--color-text-muted)">JPG, PNG, or WebP up to 5 MB.</p>
    <div className="mt-3 flex flex-wrap items-center gap-3"><input type="file" accept="image/jpeg,image/png,image/webp" aria-label="Choose product image" onChange={(event) => setFile(event.target.files?.[0] ?? null)} className="text-sm" /><button type="button" disabled={!file || uploadState.isLoading} onClick={() => void handleUpload()} className="rounded-lg bg-(--color-primary) px-3 py-2 text-xs font-bold text-white disabled:opacity-50">{uploadState.isLoading ? "Uploading…" : "Upload image"}</button></div>
    {uploadState.isSuccess ? <p className="mt-2 text-xs text-emerald-700">Image uploaded successfully.</p> : null}{uploadState.isError ? <p className="mt-2 text-xs text-red-700">Upload failed. Check the file and try again.</p> : null}
  </div>;
}
