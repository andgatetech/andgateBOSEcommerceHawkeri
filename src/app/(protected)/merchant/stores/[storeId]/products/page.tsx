"use client";

import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { FiArrowLeft, FiSearch } from "react-icons/fi";
import Container from "@/components/shared/Container";
import { useArchiveMerchantProductMutation, useGetMerchantProductsQuery } from "@/features/merchant/merchantApi";
import { ROUTES } from "@/config/routes";

export default function MerchantProductsPage() {
  const params = useParams<{ storeId: string }>();
  const searchParams = useSearchParams();
  const storeId = Number(params.storeId);
  const search = searchParams.get("search") ?? "";
  const { data, isLoading, isError } = useGetMerchantProductsQuery({ storeId, search });
  const products = data?.data.items ?? [];
  const [archiveProduct] = useArchiveMerchantProductMutation();

  return (
    <section className="min-h-[calc(100vh-220px)] bg-(--color-bg) py-10 md:py-14">
      <Container>
        <Link href={ROUTES.MERCHANT} className="inline-flex items-center gap-2 text-sm font-semibold text-(--color-primary)"><FiArrowLeft /> Merchant Center</Link>
        <div className="mt-5 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-(--color-primary)">Catalog</p><h1 className="mt-2 text-3xl font-bold text-(--color-primary-900)">Products</h1><p className="mt-2 text-sm text-(--color-text-muted)">{data?.data.pagination.total ?? 0} products in this store</p></div><Link href={`/merchant/stores/${storeId}/products/new`} className="rounded-xl bg-(--color-primary) px-4 py-3 text-sm font-bold text-white">Add product</Link></div>
        <form className="mt-7 flex max-w-xl gap-2" method="get"><label htmlFor="product-search" className="sr-only">Search products</label><div className="relative flex-1"><FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-(--color-text-muted)" /><input id="product-search" name="search" defaultValue={search} placeholder="Search your products" className="h-11 w-full rounded-xl border border-(--color-border) bg-white pl-10 pr-4 text-sm outline-none focus:border-(--color-primary)" /></div><button className="rounded-xl border border-(--color-border) bg-white px-4 text-sm font-semibold text-(--color-dark)">Search</button></form>
        {isLoading ? <div className="mt-6 rounded-2xl border border-(--color-border) bg-white p-8 text-sm text-(--color-text-muted)">Loading products…</div> : null}
        {isError ? <div role="alert" className="mt-6 rounded-2xl bg-red-50 p-5 text-sm text-red-700">We could not load this catalog.</div> : null}
        {!isLoading && !isError ? <div className="mt-6 overflow-hidden rounded-2xl border border-(--color-border) bg-white shadow-sm"><div className="overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-(--color-bg)"><tr><th className="px-5 py-3 font-semibold">Product</th><th className="px-5 py-3 font-semibold">Stock</th><th className="px-5 py-3 font-semibold">Storefront</th><th className="px-5 py-3 font-semibold">Status</th><th className="px-5 py-3 font-semibold">Action</th></tr></thead><tbody className="divide-y divide-(--color-border)">{products.map((product) => <tr key={product.id}><td className="px-5 py-4 font-semibold text-(--color-primary-900)">{product.product_name}</td><td className="px-5 py-4 text-(--color-text-muted)">{product.stock_quantity}</td><td className="px-5 py-4">{product.ecommerce_visible ? <span className="text-emerald-700">Visible</span> : <span className="text-(--color-text-muted)">Hidden</span>}</td><td className="px-5 py-4">{product.is_active ? <span className="text-emerald-700">Active</span> : <span className="text-amber-700">Inactive</span>}</td><td className="px-5 py-4"><Link className="font-semibold text-(--color-primary) hover:underline" href={`/merchant/stores/${storeId}/products/${product.id}/edit`}>Edit</Link></td></tr>)}</tbody></table></div>{products.length === 0 ? <p className="p-8 text-center text-sm text-(--color-text-muted)">No products found.</p> : null}</div> : null}
      </Container>
    </section>
  );
}
