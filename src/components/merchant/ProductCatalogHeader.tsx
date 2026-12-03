import Link from "next/link";
import MerchantPageHeader from "@/components/merchant/MerchantPageHeader";

export default function ProductCatalogHeader({ storeId, search, total, active }: { storeId: number; search: string; total: number; active?: string }) {
  const exportHref = `/api/ecommerce/merchant/stores/${storeId}/products/export?search=${encodeURIComponent(search)}&active=${encodeURIComponent(active || "")}`;
  const templateHref = `data:text/csv;charset=utf-8,product_name%2Ccategory_id%2Cprice%2Cquantity%2Cbrand_id%2Csku%2Clow_stock_quantity%0AExample%20product%2C1%2C500%2C10%2C%2CSKU-001%2C2`;
  return <>
    <MerchantPageHeader eyebrow="Catalog" title="Products" description={`${total} products in this store catalog.`} backHref="/merchant" actions={<><a href={templateHref} download="hawkeri-product-import-template.csv" className="rounded-lg border bg-white px-3 py-2 text-xs font-bold text-(--color-text-muted)">Template</a><Link href={`/merchant/stores/${storeId}/products/import`} className="rounded-lg border bg-white px-3 py-2 text-xs font-bold text-(--color-primary)">Import CSV</Link><a href={exportHref} className="rounded-lg border bg-white px-3 py-2 text-xs font-bold text-(--color-primary)">Export CSV</a><Link href={`/merchant/stores/${storeId}/products/new`} className="rounded-lg bg-(--color-primary) px-3 py-2 text-xs font-bold text-white">Add product</Link></>} />
    <form className="mt-7 flex gap-2"><input name="search" defaultValue={search} placeholder="Search products" className="h-11 flex-1 rounded-xl border px-3" /><button className="rounded-xl border bg-white px-4 font-semibold">Search</button></form>
  </>;
}
