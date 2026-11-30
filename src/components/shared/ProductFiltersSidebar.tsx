"use client";

import { useState } from "react";
import { FaChevronDown } from "react-icons/fa";
import type { Brand, Category, FacetGroup } from "@/types";
import type { SelectedFacets } from "@/lib/productFacets";

interface ProductFiltersSidebarProps {
  categories: Category[];
  brands: Brand[];
  selectedCategory?: string;
  selectedBrand?: string;
  minPrice?: number;
  maxPrice?: number;
  selectedStockStatus?: "in_stock" | "out_of_stock";
  selectedHasOptions?: "yes" | "no";
  facetGroups?: FacetGroup[];
  selectedFacets?: SelectedFacets;
  activeFilterCount: number;
  onCategoryChange: (value?: string) => void;
  onBrandChange: (value?: string) => void;
  onMinPriceChange: (value?: number) => void;
  onMaxPriceChange: (value?: number) => void;
  onStockStatusChange: (value?: "in_stock" | "out_of_stock") => void;
  onHasOptionsChange: (value?: "yes" | "no") => void;
  onFacetToggle?: (name: string, value: string) => void;
  onClear: () => void;
  className?: string;
  hideHeader?: boolean;
}

function readNumber(value: string): number | undefined {
  if (!value.trim()) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function FilterSection({
  title,
  defaultOpen = true,
  children,
}: {
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border-b border-(--color-border) last:border-0 py-4">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between"
        aria-expanded={open}
      >
        <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-(--color-text-muted)">
          {title}
        </h3>
        <FaChevronDown
          className={`text-[10px] text-(--color-text-muted) transition-transform duration-200 ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && <div className="mt-3">{children}</div>}
    </div>
  );
}

export default function ProductFiltersSidebar({
  categories,
  brands,
  selectedCategory,
  selectedBrand,
  minPrice,
  maxPrice,
  selectedStockStatus,
  selectedHasOptions,
  facetGroups = [],
  selectedFacets = {},
  activeFilterCount,
  onCategoryChange,
  onBrandChange,
  onMinPriceChange,
  onMaxPriceChange,
  onStockStatusChange,
  onHasOptionsChange,
  onFacetToggle,
  onClear,
  className = "",
  hideHeader = false,
}: ProductFiltersSidebarProps) {
  const visibleBrands = brands.filter(b => !/^(\(?not provided\)?|unknown|n\/a)$/i.test(b.name.trim()));
  return (
    <aside
      className={`shop-filter-sidebar filter-scrollbar-none rounded-[14px] border border-(--color-border) bg-white p-5 shadow-[0_18px_50px_rgba(19,45,69,0.06)] ${className}`}
    >
      {!hideHeader && (
        <div className="mb-1 flex items-center justify-between gap-3">
          <h2 className="text-[17px] font-bold text-(--color-primary-900)">Filters</h2>
          <button
            type="button"
            onClick={onClear}
            disabled={activeFilterCount === 0}
            className="rounded-full border border-(--color-border) px-3 py-1.5 text-xs font-semibold text-(--color-primary-900) transition hover:border-(--color-primary-200) hover:text-(--color-primary) disabled:cursor-not-allowed disabled:opacity-40"
          >
            Clear all
          </button>
        </div>
      )}

      <FilterSection title="Category" defaultOpen>
        <div className="filter-scrollbar-none max-h-[220px] space-y-0.5 overflow-y-auto">
          {categories.length === 0 ? (
            <p className="px-3 py-2 text-xs text-(--color-text-muted)">No categories available</p>
          ) : (
            categories.map((category) => {
              const checked = selectedCategory === category.slug;
              return (
                <label
                  key={category.id}
                  className={`flex cursor-pointer items-center gap-3 rounded-[10px] px-3 py-2 transition-colors ${
                    checked
                      ? "bg-(--color-primary-100)"
                      : "hover:bg-(--color-primary-50)"
                  }`}
                >
                  <input
                    type="radio"
                    name="product-category"
                    checked={checked}
                    onChange={() => onCategoryChange(category.slug)}
                    onClick={() => { if (checked) onCategoryChange(undefined); }}
                    className="h-4 w-4 flex-shrink-0 accent-(--color-primary)"
                  />
                  <span
                    className={`text-sm leading-tight ${
                      checked
                        ? "font-semibold text-(--color-primary)"
                        : "text-(--color-dark)"
                    }`}
                  >
                    {category.name}
                    {category.store?.store_name && categories.filter(other => other.name.trim().toLowerCase() === category.name.trim().toLowerCase()).length > 1 && <small className="mt-1 block text-[10px] font-normal text-(--color-text-muted)">{category.store.store_name}</small>}
                  </span>
                </label>
              );
            })
          )}
        </div>
      </FilterSection>

      <FilterSection title="Brand" defaultOpen>
        <div className="filter-scrollbar-none max-h-[220px] space-y-0.5 overflow-y-auto">
          {visibleBrands.length === 0 ? (
            <p className="px-3 py-2 text-xs text-(--color-text-muted)">No brands available</p>
          ) : (
            visibleBrands.map((brand) => {
              const checked = selectedBrand === brand.slug;
              return (
                <label
                  key={brand.id}
                  className={`flex cursor-pointer items-center gap-3 rounded-[10px] px-3 py-2 transition-colors ${
                    checked
                      ? "bg-(--color-primary-100)"
                      : "hover:bg-(--color-primary-50)"
                  }`}
                >
                  <input
                    type="radio"
                    name="product-brand"
                    checked={checked}
                    onChange={() => onBrandChange(brand.slug)}
                    onClick={() => { if (checked) onBrandChange(undefined); }}
                    className="h-4 w-4 flex-shrink-0 accent-(--color-primary)"
                  />
                  <span
                    className={`text-sm leading-tight ${
                      checked
                        ? "font-semibold text-(--color-primary)"
                        : "text-(--color-dark)"
                    }`}
                  >
                    {brand.name}
                  </span>
                </label>
              );
            })
          )}
        </div>
      </FilterSection>

      {facetGroups.map((facet) => (
        <FilterSection key={facet.name} title={facet.name} defaultOpen={false}>
          <div className="filter-scrollbar-none max-h-[220px] space-y-0.5 overflow-y-auto">
            {facet.values.map((option) => {
              const checked = selectedFacets[facet.name]?.includes(option.value) ?? false;
              return (
                <label
                  key={`${facet.name}-${option.value}`}
                  className={`flex cursor-pointer items-center gap-3 rounded-[10px] px-3 py-2 transition-colors ${
                    checked ? "bg-(--color-primary-100)" : "hover:bg-(--color-primary-50)"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onFacetToggle?.(facet.name, option.value)}
                    className="h-4 w-4 flex-shrink-0 rounded accent-(--color-primary)"
                  />
                  <span className={`min-w-0 flex-1 text-sm leading-tight ${checked ? "font-semibold text-(--color-primary)" : "text-(--color-dark)"}`}>
                    {option.value}
                  </span>
                  <span className="rounded-full bg-(--color-neutral-100) px-2 py-0.5 text-[11px] font-semibold text-(--color-text-muted)">
                    {option.count}
                  </span>
                </label>
              );
            })}
          </div>
        </FilterSection>
      ))}

      <FilterSection title="Price" defaultOpen>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <span className="mb-1.5 block text-xs font-medium text-(--color-text-muted)">
              Min (৳)
            </span>
            <input
              type="number"
              min="0"
              value={minPrice ?? ""}
              onChange={(e) => onMinPriceChange(readNumber(e.target.value))}
              placeholder="0"
              className="h-10 w-full rounded-[12px] border border-(--color-border) bg-(--color-bg-subtle) px-3 text-sm text-(--color-dark) outline-none transition focus:border-(--color-primary) focus:bg-white"
            />
          </div>
          <div>
            <span className="mb-1.5 block text-xs font-medium text-(--color-text-muted)">
              Max (৳)
            </span>
            <input
              type="number"
              min="0"
              value={maxPrice ?? ""}
              onChange={(e) => onMaxPriceChange(readNumber(e.target.value))}
              placeholder="No limit"
              className="h-10 w-full rounded-[12px] border border-(--color-border) bg-(--color-bg-subtle) px-3 text-sm text-(--color-dark) outline-none transition focus:border-(--color-primary) focus:bg-white"
            />
          </div>
        </div>
      </FilterSection>

      <FilterSection title="Availability" defaultOpen>
        <div className="space-y-0.5">
          {[
            { label: "In stock", value: "in_stock" as const },
            { label: "Out of stock", value: "out_of_stock" as const },
          ].map((option) => {
            const checked = selectedStockStatus === option.value;
            return (
              <label
                key={option.value}
                className={`flex cursor-pointer items-center gap-3 rounded-[10px] px-3 py-2 transition-colors ${
                  checked ? "bg-(--color-primary-100)" : "hover:bg-(--color-primary-50)"
                }`}
              >
                <input
                  type="radio"
                  name="product-stock-status"
                  checked={checked}
                  onChange={() => onStockStatusChange(option.value)}
                  onClick={() => { if (checked) onStockStatusChange(undefined); }}
                  className="h-4 w-4 flex-shrink-0 accent-(--color-primary)"
                />
                <span className={`text-sm leading-tight ${checked ? "font-semibold text-(--color-primary)" : "text-(--color-dark)"}`}>
                  {option.label}
                </span>
              </label>
            );
          })}
        </div>
      </FilterSection>

      <FilterSection title="Options" defaultOpen={false}>
        <div className="space-y-0.5">
          {[
            { label: "Available in multiple options", value: "yes" as const },
            { label: "One standard option", value: "no" as const },
          ].map((option) => {
            const checked = selectedHasOptions === option.value;
            return (
              <label
                key={option.value}
                className={`flex cursor-pointer items-center gap-3 rounded-[10px] px-3 py-2 transition-colors ${
                  checked ? "bg-(--color-primary-100)" : "hover:bg-(--color-primary-50)"
                }`}
              >
                <input
                  type="radio"
                  name="product-options"
                  checked={checked}
                  onChange={() => onHasOptionsChange(option.value)}
                  onClick={() => { if (checked) onHasOptionsChange(undefined); }}
                  className="h-4 w-4 flex-shrink-0 accent-(--color-primary)"
                />
                <span className={`text-sm leading-tight ${checked ? "font-semibold text-(--color-primary)" : "text-(--color-dark)"}`}>
                  {option.label}
                </span>
              </label>
            );
          })}
        </div>
      </FilterSection>
    </aside>
  );
}
