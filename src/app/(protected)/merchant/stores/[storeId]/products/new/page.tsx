"use client";

import { FormEvent, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Container from "@/components/shared/Container";
import MerchantPageHeader from "@/components/merchant/MerchantPageHeader";
import { useCreateMerchantProductMutation, useGetMerchantBrandsQuery, useGetMerchantCategoriesQuery } from "@/features/merchant/merchantApi";

export default function NewMerchantProductPage() {
  const { storeId: rawId } = useParams<{ storeId: string }>();
  const storeId = Number(rawId);
  const router = useRouter();
  const { data: categories } = useGetMerchantCategoriesQuery(storeId);
  const { data: brands } = useGetMerchantBrandsQuery(storeId);
  const [createProduct, { isLoading, error }] = useCreateMerchantProductMutation();
  const [name, setName] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [brandId, setBrandId] = useState("");
  const [price, setPrice] = useState("");
  const [quantity, setQuantity] = useState("0");
  const [sku, setSku] = useState("");
  const [description, setDescription] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = await createProduct({
      storeId,
      product_name: name.trim(),
      category_id: Number(categoryId),
      brand_id: brandId ? Number(brandId) : undefined,
      price: Number(price),
      quantity: Number(quantity),
      sku: sku.trim() || undefined,
      description: description.trim() || undefined,
    });
    if ("data" in result && result.data?.data?.id) {
      router.replace(`/merchant/stores/${storeId}/products/${result.data.data.id}/edit`);
    }
  }

  return (
    <section className="min-h-[calc(100vh-220px)] bg-(--color-bg) py-10">
      <Container>
        <MerchantPageHeader
          eyebrow="Catalog"
          title="Add product"
          description="Create the product basics first, then add photos and storefront visibility from the edit page."
          backHref={`/merchant/stores/${storeId}/products`}
          backLabel="Products"
        />
        <div className="mx-auto mt-7 max-w-2xl rounded-3xl border border-(--color-border) bg-white p-7 shadow-sm md:p-10">
          <form onSubmit={submit} className="space-y-5">
            <div>
              <label htmlFor="product-name" className="mb-1.5 block text-sm font-semibold">Product name</label>
              <input id="product-name" required value={name} onChange={(event) => setName(event.target.value)} className="h-12 w-full rounded-xl border border-(--color-border) px-4" />
            </div>
            <div>
              <label htmlFor="product-category" className="mb-1.5 block text-sm font-semibold">Category</label>
              <select id="product-category" required value={categoryId} onChange={(event) => setCategoryId(event.target.value)} className="h-12 w-full rounded-xl border border-(--color-border) bg-white px-4">
                <option value="">Select category</option>
                {categories?.data.items.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="product-brand" className="mb-1.5 block text-sm font-semibold">Brand <span className="font-normal text-(--color-text-muted)">(optional)</span></label>
              <select id="product-brand" value={brandId} onChange={(event) => setBrandId(event.target.value)} className="h-12 w-full rounded-xl border border-(--color-border) bg-white px-4">
                <option value="">No brand</option>
                {brands?.data.items.map((brand) => <option key={brand.id} value={brand.id}>{brand.name}</option>)}
              </select>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="product-price" className="mb-1.5 block text-sm font-semibold">Selling price (৳)</label>
                <input id="product-price" required min="0" step="0.01" type="number" value={price} onChange={(event) => setPrice(event.target.value)} className="h-12 w-full rounded-xl border border-(--color-border) px-4" />
              </div>
              <div>
                <label htmlFor="product-quantity" className="mb-1.5 block text-sm font-semibold">Opening stock</label>
                <input id="product-quantity" min="0" step="0.01" type="number" value={quantity} onChange={(event) => setQuantity(event.target.value)} className="h-12 w-full rounded-xl border border-(--color-border) px-4" />
              </div>
            </div>
            <div>
              <label htmlFor="product-sku" className="mb-1.5 block text-sm font-semibold">SKU <span className="font-normal text-(--color-text-muted)">(optional)</span></label>
              <input id="product-sku" value={sku} onChange={(event) => setSku(event.target.value)} className="h-12 w-full rounded-xl border border-(--color-border) px-4" />
            </div>
            <div>
              <label htmlFor="product-description" className="mb-1.5 block text-sm font-semibold">Description <span className="font-normal text-(--color-text-muted)">(optional)</span></label>
              <textarea id="product-description" value={description} onChange={(event) => setDescription(event.target.value)} rows={4} className="w-full rounded-xl border border-(--color-border) px-4 py-3" />
            </div>
            {error ? <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">Could not create this product. Check the category and brand.</p> : null}
            <button disabled={isLoading || !categoryId} className="w-full rounded-xl bg-(--color-primary) py-3.5 text-sm font-bold text-white disabled:opacity-50">{isLoading ? "Creating product…" : "Create product"}</button>
          </form>
        </div>
      </Container>
    </section>
  );
}
