import Link from "next/link";
export default function CatalogPagination({ page, lastPage, buildHref }: { page: number; lastPage: number; buildHref: (page: number) => string }) {
  return <div className="mt-4 flex items-center justify-between border-t pt-4 text-sm"><Link className={page <= 1 ? "pointer-events-none text-gray-300" : "font-semibold text-(--color-primary)"} href={buildHref(Math.max(1, page - 1))}>Previous</Link><span>Page {page} of {lastPage}</span><Link className={page >= lastPage ? "pointer-events-none text-gray-300" : "font-semibold text-(--color-primary)"} href={buildHref(Math.min(lastPage, page + 1))}>Next</Link></div>;
}
