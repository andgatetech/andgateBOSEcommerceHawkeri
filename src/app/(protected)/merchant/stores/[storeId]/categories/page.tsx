"use client";

import { useState } from "react";
import { useParams, useSearchParams } from "next/navigation";
import Container from "@/components/shared/Container";
import CatalogPagination from "@/components/merchant/CatalogPagination";
import CategoryForm from "@/components/merchant/CategoryForm";
import CategoryTable from "@/components/merchant/CategoryTable";
import MerchantPageHeader from "@/components/merchant/MerchantPageHeader";
import { useArchiveMerchantCategoryMutation, useCreateMerchantCategoryMutation, useGetMerchantCategoriesQuery, useUpdateMerchantCategoryMutation, type MerchantCategory } from "@/features/merchant/merchantApi";

export default function MerchantCategoriesPage() {
  const storeId = Number(useParams<{ storeId: string }>().storeId);
  const params = useSearchParams();
  const page = Math.max(1, Number(params.get("page") || 1));
  const search = params.get("search") || "";
  const { data, isLoading } = useGetMerchantCategoriesQuery({ storeId, search, page });
  const [create, { isLoading: creating }] = useCreateMerchantCategoryMutation();
  const [update] = useUpdateMerchantCategoryMutation();
  const [archive] = useArchiveMerchantCategoryMutation();
  const [name, setName] = useState("");
  const [editing, setEditing] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const pagination = data?.data.pagination;
  const current = pagination?.current_page || page;
  const last = Math.max(current, pagination?.last_page || 1);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!name.trim()) return;
    await create({ storeId, name: name.trim() }).unwrap();
    setName("");
  };

  const save = async (categoryId: number) => {
    if (editName.trim()) await update({ storeId, categoryId, name: editName.trim() }).unwrap();
    setEditing(null);
  };

  return (
    <section className="min-h-screen bg-(--color-bg) py-10">
      <Container>
        <MerchantPageHeader eyebrow="Catalog" title="Categories" description="Organize your catalog so shoppers can find the right products quickly." backHref="/merchant" />
        <div className="mt-7 grid gap-5 md:grid-cols-[320px_1fr]">
          <CategoryForm name={name} setName={setName} onSubmit={submit} loading={creating} />
          <div className="rounded-2xl border bg-white p-5">
            <form className="flex gap-2">
              <input name="search" defaultValue={search} placeholder="Search categories" className="h-11 w-full rounded-xl border px-3" />
              <button className="rounded-xl border px-4 font-semibold">Search</button>
            </form>
            <CategoryTable items={data?.data.items ?? []} loading={isLoading} editing={editing} editName={editName} setEditName={setEditName} onEdit={(item: MerchantCategory) => { setEditing(item.id); setEditName(item.name); }} onSave={save} onArchive={(categoryId) => { if (window.confirm("Archive this category?")) void archive({ storeId, categoryId }); }} />
            <CatalogPagination page={current} lastPage={last} buildHref={(next) => `?search=${encodeURIComponent(search)}&page=${next}`} />
          </div>
        </div>
      </Container>
    </section>
  );
}
