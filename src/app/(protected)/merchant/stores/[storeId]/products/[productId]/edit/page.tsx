"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import ProductImageUpload from "@/features/merchant/ProductImageUpload";
import Container from "@/components/shared/Container";
import { useGetMerchantProductsQuery, useUpdateMerchantProductMutation } from "@/features/merchant/merchantApi";

export default function EditMerchantProductPage() {
  const params = useParams<{ storeId: string; productId: string }>();
  const router = useRouter();
  const storeId = Number(params.storeId);
  const productId = Number(params.productId);
  const { data, isLoading } = useGetMerchantProductsQuery({ storeId, page: 1 });
  const product = data?.data.items.find((item) => item.id === productId);
  const [updateProduct, { isLoading: isSaving, isError }] = useUpdateMerchantProductMutation();

  if (isLoading) return <section className="py-14"><Container>Loading product…</Container></section>;
  if (!product) return <section className="py-14"><Container><p>Product not found.</p><Link className="text-(--color-primary)" href={`/merchant/stores/${storeId}/products`}>Back to products</Link></Container></section>;

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await updateProduct({ storeId, productId, product_name: String(form.get("product_name") ?? ""), price: Number(form.get("price") ?? 0), quantity: Number(form.get("quantity") ?? 0), is_active: form.get("is_active") === "on", ecommerce_visible: form.get("ecommerce_visible") === "on" }).unwrap();
    router.push(`/merchant/stores/${storeId}/products`);
  }

  return <section className="min-h-[calc(100vh-220px)] bg-(--color-bg) py-10"><Container><Link href={`/merchant/stores/${storeId}/products`} className="text-sm font-semibold text-(--color-primary)">← Back to products</Link><div className="mt-5 max-w-2xl rounded-2xl border border-(--color-border) bg-white p-6 shadow-sm"><p className="text-xs font-bold uppercase tracking-[0.16em] text-(--color-primary)">Catalog</p><h1 className="mt-2 text-2xl font-bold text-(--color-primary-900)">Edit product</h1><form onSubmit={submit} className="mt-6 space-y-4"><label className="block text-sm font-semibold">Product name<input name="product_name" defaultValue={product.product_name} required className="mt-1 h-11 w-full rounded-xl border border-(--color-border) px-3 font-normal" /></label><label className="block text-sm font-semibold">Price<input name="price" type="number" min="0" step="0.01" defaultValue={product.price} required className="mt-1 h-11 w-full rounded-xl border border-(--color-border) px-3 font-normal" /></label><label className="block text-sm font-semibold">Quantity<input name="quantity" type="number" min="0" step="1" defaultValue={product.stock_quantity} required className="mt-1 h-11 w-full rounded-xl border border-(--color-border) px-3 font-normal" /></label><div className="flex flex-wrap gap-5 text-sm"><label><input name="is_active" type="checkbox" defaultChecked={product.is_active} className="mr-2" /> Active</label><label><input name="ecommerce_visible" type="checkbox" defaultChecked={product.ecommerce_visible} className="mr-2" /> Visible in storefront</label></div>{isError ? <p role="alert" className="text-sm text-red-700">Could not update this product.</p> : null}<button disabled={isSaving} className="rounded-xl bg-(--color-primary) px-5 py-3 text-sm font-bold text-white disabled:opacity-60">{isSaving ? "Saving…" : "Save changes"}</button></form><ProductImageUpload storeId={storeId} productId={productId} /></div></Container></section>;
}
