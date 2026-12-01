"use client";
import Link from "next/link";
import type { MerchantProduct } from "@/features/merchant/merchantApi";
export default function ProductTable({ items, storeId, archiving, onArchive }: { items: MerchantProduct[]; storeId: number; archiving: boolean; onArchive: (id: number) => void }) {
  if (!items.length) return <p className="p-8 text-center text-sm text-gray-500">No products found.</p>;
  return <div className="overflow-x-auto"><table className="min-w-full text-left text-sm"><thead className="bg-gray-50"><tr><th className="px-5 py-3">Product</th><th className="px-5 py-3">Stock</th><th className="px-5 py-3">Status</th><th className="px-5 py-3 text-right">Actions</th></tr></thead><tbody className="divide-y">{items.map((product) => <tr key={product.id}><td className="px-5 py-4 font-semibold">{product.product_name}</td><td className="px-5 py-4">{product.stock_quantity}</td><td className="px-5 py-4">{product.is_active ? "Active" : "Archived"}</td><td className="px-5 py-4 text-right"><Link className="font-semibold text-(--color-primary)" href={`/merchant/stores/${storeId}/products/${product.id}/edit`}>Edit</Link>{product.is_active ? <button disabled={archiving} className="ml-4 font-semibold text-red-700" onClick={() => onArchive(product.id)}>Archive</button> : null}</td></tr>)}</tbody></table></div>;
}
