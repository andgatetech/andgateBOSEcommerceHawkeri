"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import Container from "@/components/shared/Container";
import MerchantPageHeader from "@/components/merchant/MerchantPageHeader";
import ProductImageUpload from "@/features/merchant/ProductImageUpload";
import { useGetMerchantBrandsQuery, useGetMerchantCategoriesQuery, useGetMerchantProductsQuery, useUpdateMerchantProductMutation } from "@/features/merchant/merchantApi";

export default function EditMerchantProductPage() {
  const params = useParams<{ storeId: string; productId: string }>();
  const router = useRouter();
  const storeId = Number(params.storeId);
  const productId = Number(params.productId);
  const { data, isLoading } = useGetMerchantProductsQuery({ storeId, page: 1 });
  const { data: brands } = useGetMerchantBrandsQuery(storeId);
  const { data: categories } = useGetMerchantCategoriesQuery(storeId);
  const product = data?.data.items.find((item) => item.id === productId);
  const [update, { isLoading: saving, isError }] = useUpdateMerchantProductMutation();

  if (isLoading) return <section className="py-14"><Container>Loading product…</Container></section>;
  if (!product) return <section className="py-14"><Container><p>Product not found.</p><Link className="text-(--color-primary)" href={`/merchant/stores/${storeId}/products`}>Back to products</Link></Container></section>;

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    await update({
      storeId,
      productId,
      product_name: String(form.get("product_name") || ""),
      category_id: Number(form.get("category_id")),
      brand_id: form.get("brand_id") ? Number(form.get("brand_id")) : undefined,
      price: Number(form.get("price") || 0),
      quantity: Number(form.get("quantity") || 0),
      is_active: form.get("is_active") === "on",
      ecommerce_visible: form.get("ecommerce_visible") === "on",
    }).unwrap();
    router.push(`/merchant/stores/${storeId}/products`);
  }

  return (
    <section className="min-h-[calc(100vh-220px)] bg-(--color-bg) py-10">
      <Container>
        <MerchantPageHeader eyebrow="Catalog" title="Edit product" description="Keep product details, visibility, stock and images in one place." backHref={`/merchant/stores/${storeId}/products`} backLabel="Products" />
        <div className="mt-7 max-w-2xl rounded-3xl border border-(--color-border) bg-white p-6 shadow-sm md:p-8">
          <form onSubmit={submit} className="space-y-4">
            <label htmlFor="edit-product-name" className="block text-sm font-semibold">Product name<input id="edit-product-name" name="product_name" defaultValue={product.product_name} required className="mt-1 h-11 w-full rounded-xl border border-(--color-border) px-3 font-normal" /></label>
            <label htmlFor="edit-product-category" className="block text-sm font-semibold">Category<select id="edit-product-category" name="category_id" defaultValue={product.category_id ?? ""} required className="mt-1 h-11 w-full rounded-xl border border-(--color-border) bg-white px-3 font-normal"><option value="">Select category</option>{categories?.data.items.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
            <label htmlFor="edit-product-brand" className="block text-sm font-semibold">Brand <span className="font-normal text-(--color-text-muted)">(optional)</span><select id="edit-product-brand" name="brand_id" defaultValue={product.brand_id ?? ""} className="mt-1 h-11 w-full rounded-xl border border-(--color-border) bg-white px-3 font-normal"><option value="">No brand</option>{brands?.data.items.map((brand) => <option key={brand.id} value={brand.id}>{brand.name}</option>)}</select></label>
            <label htmlFor="edit-product-price" className="block text-sm font-semibold">Price<input id="edit-product-price" name="price" type="number" min="0" step="0.01" defaultValue={product.price} required className="mt-1 h-11 w-full rounded-xl border border-(--color-border) px-3 font-normal" /></label>
            <label htmlFor="edit-product-quantity" className="block text-sm font-semibold">Quantity<input id="edit-product-quantity" name="quantity" type="number" min="0" step="1" defaultValue={product.stock_quantity} required className="mt-1 h-11 w-full rounded-xl border border-(--color-border) px-3 font-normal" /></label>
            <div className="flex flex-wrap gap-5 text-sm"><label><input name="is_active" type="checkbox" defaultChecked={product.is_active} className="mr-2" />Active</label><label><input name="ecommerce_visible" type="checkbox" defaultChecked={product.ecommerce_visible} className="mr-2" />Visible in storefront</label></div>
            {isError ? <p role="alert" className="text-sm text-red-700">Could not update this product.</p> : null}
            <button disabled={saving} className="rounded-xl bg-(--color-primary) px-5 py-3 text-sm font-bold text-white disabled:opacity-60">{saving ? "Saving…" : "Save changes"}</button>
          </form>
          <ProductImageUpload storeId={storeId} productId={productId} />
        </div>
      </Container>
    </section>
  );
}
