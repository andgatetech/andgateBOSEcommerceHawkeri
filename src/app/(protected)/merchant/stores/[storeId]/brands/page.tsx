"use client";

import { useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Container from "@/components/shared/Container";
import CatalogPagination from "@/components/merchant/CatalogPagination";
import BrandForm from "@/components/merchant/BrandForm";
import BrandTable from "@/components/merchant/BrandTable";
import MerchantPageHeader from "@/components/merchant/MerchantPageHeader";
import { useArchiveMerchantBrandMutation, useCreateMerchantBrandMutation, useGetMerchantBrandsQuery, useUpdateMerchantBrandMutation, type MerchantBrand } from "@/features/merchant/merchantApi";

export default function MerchantBrandsPage() {
  const storeId = Number(useParams<{ storeId: string }>().storeId);
  const params = useSearchParams();
  const page = Math.max(1, Number(params.get("page") || 1));
  const search = params.get("search") || "";
  const { data, isLoading } = useGetMerchantBrandsQuery({ storeId, search, page });
  const [create, { isLoading: creating }] = useCreateMerchantBrandMutation();
  const [update] = useUpdateMerchantBrandMutation();
  const [archive] = useArchiveMerchantBrandMutation();
  const [name, setName] = useState("");
  const [image, setImage] = useState<File>();
  const [editing, setEditing] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const pagination = data?.data.pagination;
  const current = pagination?.current_page || page;
  const last = Math.max(current, pagination?.last_page || 1);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim()) return;
    await create({ storeId, name: name.trim(), image }).unwrap();
    setName("");
    setImage(undefined);
  };

  const save = async (brandId: number, replacement?: File) => {
    if (editName.trim()) await update({ storeId, brandId, name: editName.trim(), image: replacement }).unwrap();
    setEditing(null);
  };

  return (
    <section className="min-h-screen bg-(--color-bg) py-10">
      <Container>
        <MerchantPageHeader eyebrow="Catalog" title="Brands" description="Keep brand names and logos consistent across your storefront catalog." backHref="/merchant" />
        <div className="mt-7 grid gap-5 md:grid-cols-[320px_1fr]">
          <BrandForm name={name} setName={setName} setImage={setImage} onSubmit={submit} loading={creating} />
          <div className="rounded-2xl border bg-white p-5">
            <form className="flex gap-2">
              <input name="search" defaultValue={search} placeholder="Search brands" className="h-11 w-full rounded-xl border px-3" />
              <button className="rounded-xl border px-4 font-semibold">Search</button>
            </form>
            <BrandTable items={data?.data.items ?? []} loading={isLoading} editing={editing} editName={editName} setEditName={setEditName} onEdit={(item: MerchantBrand) => { setEditing(item.id); setEditName(item.name); }} onSave={save} onArchive={(brandId) => { if (window.confirm("Archive this brand?")) void archive({ storeId, brandId }); }} />
            <CatalogPagination page={current} lastPage={last} buildHref={(next) => `?search=${encodeURIComponent(search)}&page=${next}`} />
          </div>
        </div>
      </Container>
    </section>
  );
}
