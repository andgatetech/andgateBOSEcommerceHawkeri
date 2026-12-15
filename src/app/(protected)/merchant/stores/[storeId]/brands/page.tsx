"use client";

import { useRef, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Container from "@/components/shared/Container";
import CatalogPagination from "@/components/merchant/CatalogPagination";
import BrandForm from "@/components/merchant/BrandForm";
import BrandTable from "@/components/merchant/BrandTable";
import MerchantPageHeader from "@/components/merchant/MerchantPageHeader";
import MerchantFeedback from "@/components/merchant/MerchantFeedback";
import { merchantErrorMessage } from "@/lib/merchantFeedback";
import { useMerchantLocale } from "@/lib/merchantLocale";
import { useArchiveMerchantBrandMutation, useCreateMerchantBrandMutation, useGetMerchantBrandsQuery, useUpdateMerchantBrandMutation, type MerchantBrand } from "@/features/merchant/merchantApi";

export default function MerchantBrandsPage() {
  const storeId = Number(useParams<{ storeId: string }>().storeId);
  return <MerchantBrandsContent key={storeId} storeId={storeId} />;
}

function MerchantBrandsContent({ storeId }: { storeId: number }) {
  const { t } = useMerchantLocale();
  const errorText = (error: unknown, fallback: string) => merchantErrorMessage(error, fallback, t);
  const router = useRouter();
  const params = useSearchParams();
  const page = Math.max(1, Number(params.get("page") || 1));
  const search = params.get("search") || "";
  const { currentData, isLoading, isFetching, isError, error: queryError, refetch } = useGetMerchantBrandsQuery({ storeId, search, page });
  const [create] = useCreateMerchantBrandMutation();
  const [update] = useUpdateMerchantBrandMutation();
  const [archive] = useArchiveMerchantBrandMutation();
  const [name, setName] = useState("");
  const [editing, setEditing] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [image, setImage] = useState<File>();
  const [editImage, setEditImage] = useState<File>();
  const [archiveTarget, setArchiveTarget] = useState<MerchantBrand | null>(null);
  const [pending, setPending] = useState<"create" | "edit" | "archive" | null>(null);
  const lock = useRef(false);
  const [createError, setCreateError] = useState<string>();
  const [editError, setEditError] = useState<string>();
  const [actionError, setActionError] = useState<string>();
  const [success, setSuccess] = useState<string>();
  const items = currentData?.data.items ?? [];
  const pagination = currentData?.data.pagination;
  const current = pagination?.current_page || page;
  const last = Math.max(current, pagination?.last_page || 1);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    if (lock.current) return;
    if (!name.trim()) { setCreateError(t("Enter a brand name.", "ব্র্যান্ডের নাম লিখুন।")); return; }
    lock.current = true; setPending("create"); setCreateError(undefined); setSuccess(undefined);
    try {
      await create({ storeId, name: name.trim(), image }).unwrap();
      form.dispatchEvent(new Event("hawkeri:form-saved", { bubbles: true }));
      setName(""); setImage(undefined);
      setSuccess(t("Brand added. Your list is updating.", "ব্র্যান্ড যোগ হয়েছে। তালিকা হালনাগাদ হচ্ছে।"));
    } catch (error) { setCreateError(errorText(error, t("Could not add the brand. Your input has been kept. Please try again.", "ব্র্যান্ড যোগ করা যায়নি। আপনার লেখা রাখা হয়েছে। আবার চেষ্টা করুন।"))); }
    finally { lock.current = false; setPending(null); }
  };

  const save = async (brandId: number, form: HTMLFormElement) => {
    if (lock.current) return;
    if (!editName.trim()) { setEditError(t("Enter a brand name.", "ব্র্যান্ডের নাম লিখুন।")); return; }
    lock.current = true; setPending("edit"); setEditError(undefined); setSuccess(undefined);
    try {
      await update({ storeId, brandId, name: editName.trim(), image: editImage }).unwrap();
      form.dispatchEvent(new Event("hawkeri:form-saved", { bubbles: true }));
      setEditing(null); setEditImage(undefined);
      setSuccess(t("Brand updated.", "ব্র্যান্ড হালনাগাদ হয়েছে।"));
    } catch (error) { setEditError(errorText(error, t("Could not save changes. Your input has been kept. Please try again.", "পরিবর্তন সেভ করা যায়নি। আপনার লেখা রাখা হয়েছে। আবার চেষ্টা করুন।"))); }
    finally { lock.current = false; setPending(null); }
  };

  const confirmArchive = async () => {
    if (!archiveTarget || lock.current) return;
    lock.current = true; setPending("archive"); setActionError(undefined); setSuccess(undefined);
    try {
      await archive({ storeId, brandId: archiveTarget.id }).unwrap();
      setArchiveTarget(null); setSuccess(t("Brand archived.", "ব্র্যান্ড আর্কাইভ করা হয়েছে।"));
    } catch (error) { setActionError(errorText(error, t("Could not archive this brand. Please try again.", "ব্র্যান্ড আর্কাইভ করা যায়নি। আবার চেষ্টা করুন।"))); }
    finally { lock.current = false; setPending(null); }
  };

  return <section className="min-h-screen bg-slate-50 py-6 sm:py-10"><Container>
    <MerchantPageHeader eyebrow={t("Catalog", "পণ্যের তালিকা")} title={t("Brands", "ব্র্যান্ড")} description={t("Manage the brand names used in your store’s product catalog.", "আপনার দোকানের পণ্যে ব্যবহৃত ব্র্যান্ডের নাম পরিচালনা করুন।")} backHref="/merchant" backLabel={t("Merchant Center", "মার্চেন্ট সেন্টার")} />
    {success ? <MerchantFeedback>{success}</MerchantFeedback> : null}
    <div className="mt-6 grid gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
      <BrandForm name={name} setName={setName} image={image} setImage={setImage} onSubmit={submit} loading={!!pending} error={createError} />
      <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
        <form onSubmit={(event) => { event.preventDefault(); const value = new FormData(event.currentTarget).get("search"); router.replace(`?search=${encodeURIComponent(String(value ?? "").trim())}&page=1`, { scroll: false }); }} className="flex flex-wrap items-end gap-2">
          <div className="min-w-40 flex-1"><label htmlFor="catalog-search" className="mb-2 block text-sm font-semibold text-slate-800">{t("Search brands", "ব্র্যান্ড খুঁজুন")}</label><input key={search} id="catalog-search" name="search" defaultValue={search} className="min-h-11 w-full rounded-xl border border-slate-300 px-3" /></div>
          <button className="min-h-11 rounded-xl border border-slate-300 px-4 font-semibold">{t("Search", "খুঁজুন")}</button>
          {search ? <button type="button" onClick={() => router.replace("?page=1", { scroll: false })} className="min-h-11 rounded-xl px-3 font-semibold text-(--color-primary)">{t("Clear", "মুছুন")}</button> : null}
        </form>
        {isError ? <MerchantFeedback error onRetry={() => void refetch()} retrying={isFetching}>{errorText(queryError, t("Could not load brands. This does not mean your catalog is empty.", "ব্র্যান্ড লোড করা যায়নি। এর মানে তালিকা খালি নয়।"))}</MerchantFeedback> : null}
        {isFetching && currentData ? <p role="status" className="mt-3 text-sm text-slate-600">{t("Updating list…", "তালিকা হালনাগাদ হচ্ছে…")}</p> : null}
        {archiveTarget ? <section aria-label={t("Confirm archive", "আর্কাইভ নিশ্চিত করুন")} className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4">
          <p className="font-semibold text-slate-900">{t("Archive", "আর্কাইভ করবেন")}: {archiveTarget.name}?</p>
          <p className="mt-2 text-sm text-slate-700">{t("The server will check whether this brand can be archived. Review the name before continuing.", "এই ব্র্যান্ড আর্কাইভ করা যাবে কি না সার্ভার যাচাই করবে। এগোনোর আগে নামটি দেখে নিন।")}</p>
          {actionError ? <p role="alert" className="mt-2 text-sm text-red-700">{actionError}</p> : null}
          <div className="mt-3 flex flex-wrap gap-2"><button type="button" disabled={!!pending} onClick={() => void confirmArchive()} className="min-h-11 rounded-lg bg-red-700 px-4 font-semibold text-white disabled:opacity-60">{pending === "archive" ? t("Archiving…", "আর্কাইভ হচ্ছে…") : t("Confirm archive", "আর্কাইভ নিশ্চিত করুন")}</button><button type="button" disabled={!!pending} onClick={() => { setArchiveTarget(null); setActionError(undefined); }} className="min-h-11 rounded-lg border border-slate-300 bg-white px-4 font-semibold">{t("Cancel", "বাতিল")}</button></div>
        </section> : null}
        {!isError || !!currentData ? <BrandTable items={items} loading={!currentData && (isLoading || isFetching)} searching={!!search} editing={editing} editName={editName} setEditName={setEditName} editImage={editImage} setEditImage={setEditImage} busy={!!pending || !!archiveTarget} error={editError} onEdit={(item) => { setEditing(item.id); setEditName(item.name); setEditError(undefined); setEditImage(undefined); }} onCancel={() => { setEditing(null); setEditError(undefined); setEditImage(undefined); }} onSave={(id, form) => void save(id, form)} onArchive={(id) => { setArchiveTarget(items.find((item) => item.id === id) ?? null); setActionError(undefined); }} /> : null}
        {currentData && items.length > 0 ? <CatalogPagination page={current} lastPage={last} buildHref={(next) => `?search=${encodeURIComponent(search)}&page=${next}`} /> : null}
      </div>
    </div>
  </Container></section>;
}
