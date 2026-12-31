import { baseApi } from "@/features/api/baseApi";
import { API_ROUTES } from "@/config/apiRoutes";

export interface MerchantStore {
  id: number;
  store_name: string;
  slug: string;
  subdomain: string;
  status: "draft" | "active" | string;
  is_published: boolean;
  district?: string | null;
  store_contact?: string | null; store_email?: string | null; store_location?: string | null; store_address?: string | null; seo_title?: string | null; seo_description?: string | null;
  logo_path?: string | null;
  banner_path?: string | null; delivery_policy?: string | null; return_policy?: string | null; payment_settings?: Record<string, boolean | string> | null; payment_settings_legacy_conflict?: boolean;
}
export interface MerchantProduct {
  id: number;
  product_name: string;
  brand_id?: number | null;
  category_id?: number | null;
  is_active: boolean;
  ecommerce_visible: boolean;
  stock_quantity: number;
  price: number;
}
export interface CreateMerchantProductRequest { storeId: number; product_name: string; category_id: number; brand_id?: number; description?: string; price: number; quantity?: number; low_stock_quantity?: number; sku?: string; }
export interface UpdateMerchantProductRequest extends Partial<Omit<CreateMerchantProductRequest, "storeId">> { storeId: number; productId: number; is_active?: boolean; ecommerce_visible?: boolean; }
export interface MerchantOrder { allowed_next_statuses?: string[]; id: number; order_number: string; status: string; total: number; payment_status?: string | null; created_at?: string | null; }
export interface MerchantOrderDetail extends MerchantOrder {
  paid_amount?: number | null;
  due_amount?: number | null;
  receipts?: { id: number; amount: number | string; payment_method: string; collected_at: string }[];
  subtotal: number; shipping_fee: number; customer?: { name?: string; email?: string; mobile_number?: string }; shipping_address?: { address_line?: string; area?: string; zone?: string; city?: string }; items: Array<{ product_name: string; sku?: string; quantity: number; unit_price: number; subtotal: number }>; }
export interface MerchantCategory { id: number; name: string; }
export interface MerchantBrand { id: number; name: string; image_url?: string | null; }
export interface MerchantPagination { current_page: number; last_page: number; total: number; has_more_pages: boolean; }
export interface MerchantProductDetails { id: number; product_name: string; stock_quantity?: number; images: Array<{ id: number; url: string }> }
export interface MerchantDomain { id: number; domain: string; status: string; is_primary: boolean; verified_at?: string | null; verification?: { type: "TXT"; host: string; value: string } | null }
export interface MerchantApplication { status: string; package?: string; applied_at?: string | null; approved_at?: string | null; rejection_reason?: string | null }
export interface MerchantCustomer { id: string | number; name?: string | null; email?: string | null; mobile_number?: string | null; orders_count?: number; notes?: string | null; tags?: string[]; status?: string }

interface MerchantStoresResponse {
  data: { items: MerchantStore[] };
  message?: string;
}

interface CreateMerchantStoreRequest {
  store_name: string;
  store_type?: string;
  district?: string;
  store_contact?: string;
  locale?: string;
  store_email?: string; store_location?: string; store_address?: string; seo_title?: string; seo_description?: string; delivery_policy?: string; return_policy?: string;
}
type UpdateMerchantStoreRequest = CreateMerchantStoreRequest & { id: number };

interface MerchantStoreResponse {
  data: MerchantStore;
  message?: string;
}
interface MerchantProductsResponse {
  data: { items: MerchantProduct[]; pagination: { current_page: number; last_page: number; total: number; has_more_pages: boolean } };
}
interface MerchantOrdersResponse { data: { items: MerchantOrder[]; pagination: { current_page: number; last_page: number; total: number; has_more_pages: boolean } }; }

export const merchantApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getMerchantDashboard: builder.query<{ data: { orders: number; pending_orders: number; revenue: number; products: number; recent_orders: Array<{ id: number; order_number: string; status: string; total: number; created_at?: string }>; low_stock_products: Array<{ id: number; product_name: string; stock_quantity: number; low_stock_quantity: number }>; sales_trend: Array<{ date: string; revenue: number; orders: number }> } }, { storeId: number; from?: string; to?: string }>({ query: ({ storeId, from, to }) => ({ url: `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${storeId}/dashboard`, params: { from, to } }) }),
    getMerchantSyncStatus: builder.query<{ data: { status: string; source: string; counts: { products: number; orders: number; customers: number }; last_data_change_at?: string } }, number>({ query: (storeId) => `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${storeId}/sync-status` }),
    getMerchantAccountingPreview: builder.query<{ data: { status: string; journal_posting: boolean; currency: string; sales_total: number; paid_total: number; outstanding_total: number; reconciliation_review_count?: number; order_count: number } }, number>({ query: (storeId) => `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${storeId}/accounting-preview` }),
    getMerchantActivity: builder.query<{ data: { items: Array<{ id: number; actor_name?: string; action: string; entity_type?: string; entity_label?: string; created_at?: string }>; pagination: { total: number } } }, number>({ query: (storeId) => `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${storeId}/activity` }),
    getMerchantAnalytics: builder.query<{ data: { summary: { revenue: number; orders: number; average_order_value: number; repeat_customers: number }; retention: { unique_customers: number; new_customers: number; returning_customers: number; returning_rate: number }; top_products: Array<{ product_name: string; quantity: number; revenue: number }>; reorder_candidates: Array<{ id: number; product_name: string; quantity: number; threshold: number }> } }, { storeId: number; from?: string; to?: string }>({ query: ({ storeId, from, to }) => ({ url: `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${storeId}/analytics`, params: { from, to } }) }),
    getMerchantScheduledReports: builder.query<{ data: { scheduled_reports: Array<{ id: number; name: string; frequency: string; time: string; is_active: boolean }> } }, number>({ query: (storeId) => ({ url: `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${storeId}/analytics/scheduled-reports`, params: { store_id: storeId } }) }),
    getMerchantNotifications: builder.query<{ data: { items: Array<{ id: number; title: string; message: string; is_read: boolean; created_at?: string }>; pagination: unknown } }, number>({ query: (storeId) => ({ url: `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${storeId}/notifications`, params: { store_id: storeId, per_page: 30 } }) }),
    createMerchantReorderDraft: builder.mutation<{ data: { draft_id: number; draft_reference: string; item_count: number } }, { storeId: number; product_ids: number[] }>({ query: ({ storeId, product_ids }) => ({ url: `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${storeId}/analytics/reorder-draft`, method: "POST", body: { store_id: storeId, product_ids } }) }),
    createMerchantScheduledReport: builder.mutation<{ data: unknown }, { storeId: number; name: string; frequency: "daily" | "weekly" | "monthly"; time: string; recipients: string[] }>({ query: ({ storeId, ...body }) => ({ url: `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${storeId}/analytics/scheduled-reports`, method: "POST", body: { ...body, store_id: storeId } }) }),
    getMerchantStores: builder.query<MerchantStoresResponse, void>({
      query: () => API_ROUTES.ECOMMERCE_MERCHANT.STORES,
      providesTags: ["Store"],
    }),
    createMerchantStore: builder.mutation<MerchantStoreResponse, CreateMerchantStoreRequest>({
      query: (body) => ({
        url: API_ROUTES.ECOMMERCE_MERCHANT.STORES,
        method: "POST",
        body,
      }),
      invalidatesTags: ["Store"],
    }),
    publishMerchantStore: builder.mutation<MerchantStoreResponse, number>({
      query: (id) => ({ url: `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${id}/publish`, method: "PATCH" }),
      invalidatesTags: ["Store"],
    }),
    unpublishMerchantStore: builder.mutation<MerchantStoreResponse, number>({
      query: (id) => ({ url: `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${id}/unpublish`, method: "PATCH" }),
      invalidatesTags: ["Store"],
    }),
    updateMerchantStore: builder.mutation<MerchantStoreResponse, UpdateMerchantStoreRequest>({
      query: ({ id, ...body }) => ({ url: `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${id}`, method: "PATCH", body }),
      invalidatesTags: ["Store"],
    }),
    uploadMerchantStoreLogo: builder.mutation<{ data: { logo_path: string } }, { storeId: number; image: File }>({ query: ({ storeId, image }) => { const body = new FormData(); body.append("image", image); return { url: `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${storeId}/logo`, method: "POST", body }; }, invalidatesTags: ["Store"] }),
    getMerchantProducts: builder.query<MerchantProductsResponse, { storeId: number; search?: string; active?: string; page?: number }>({
      query: ({ storeId, search, active, page = 1 }) => ({ url: `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${storeId}/products`, params: { search, active, page, per_page: 20 } }),
      providesTags: ["Product"],
    }),
    getMerchantCategories: builder.query<{ data: { items: MerchantCategory[]; pagination?: MerchantPagination } }, number | { storeId: number; search?: string; page?: number }>({
      query: (arg) => { const storeId = typeof arg === "number" ? arg : arg.storeId; return { url: `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${storeId}/categories`, params: typeof arg === "number" ? undefined : { search: arg.search, page: arg.page, per_page: 50 } }; },
      providesTags: ["Store"],
    }),
    getMerchantProductDetails: builder.query<{ data: MerchantProductDetails }, { storeId: number; productId: number }>({
      query: ({ storeId, productId }) => `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${storeId}/products/${productId}`,
      providesTags: ["Product"],
    }),
    createMerchantCategory: builder.mutation<{ data: MerchantCategory }, { storeId: number; name: string }>({
      query: ({ storeId, name }) => ({ url: `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${storeId}/categories`, method: "POST", body: { name } }),
      invalidatesTags: ["Store"],
    }),
    updateMerchantCategory: builder.mutation<{ data: MerchantCategory }, { storeId: number; categoryId: number; name: string }>({ query: ({ storeId, categoryId, name }) => ({ url: `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${storeId}/categories/${categoryId}`, method: "PATCH", body: { name } }), invalidatesTags: ["Store"] }),
    archiveMerchantCategory: builder.mutation<void, { storeId: number; categoryId: number }>({ query: ({ storeId, categoryId }) => ({ url: `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${storeId}/categories/${categoryId}`, method: "DELETE" }), invalidatesTags: ["Store"] }),
    getMerchantBrands: builder.query<{ data: { items: MerchantBrand[]; pagination?: MerchantPagination } }, number | { storeId: number; search?: string; page?: number }>({
      query: (arg) => { const storeId = typeof arg === "number" ? arg : arg.storeId; return { url: `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${storeId}/brands`, params: typeof arg === "number" ? undefined : { search: arg.search, page: arg.page, per_page: 50 } }; },
      providesTags: ["Store"],
    }),
    createMerchantBrand: builder.mutation<{ data: MerchantBrand }, { storeId: number; name: string; description?: string; image?: File }>({ query: ({ storeId, name, description, image }) => { const body = new FormData(); body.append("name", name); if (description) body.append("description", description); if (image) body.append("image", image); return { url: `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${storeId}/brands`, method: "POST", body }; }, invalidatesTags: ["Store"] }),
    updateMerchantBrand: builder.mutation<{ data: MerchantBrand }, { storeId: number; brandId: number; name: string; description?: string; image?: File }>({ query: ({ storeId, brandId, name, description, image }) => { const body = new FormData(); body.append("name", name); if (description) body.append("description", description); if (image) body.append("image", image); return { url: `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${storeId}/brands/${brandId}`, method: "POST", body, params: { _method: "PATCH" } }; }, invalidatesTags: ["Store"] }),
    archiveMerchantBrand: builder.mutation<void, { storeId: number; brandId: number }>({ query: ({ storeId, brandId }) => ({ url: `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${storeId}/brands/${brandId}`, method: "DELETE" }), invalidatesTags: ["Store"] }),
    getMerchantDomains: builder.query<{ data: { items: MerchantDomain[] } }, number>({
      query: (storeId) => `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${storeId}/domains`,
      providesTags: ["Store"],
    }),
    createMerchantDomain: builder.mutation<{ data: MerchantDomain }, { storeId: number; domain: string }>({
      query: ({ storeId, domain }) => ({ url: `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${storeId}/domains`, method: "POST", body: { domain } }),
      invalidatesTags: ["Store"],
    }),
    verifyMerchantDomain: builder.mutation<{ data: MerchantDomain }, { storeId: number; domainId: number }>({
      query: ({ storeId, domainId }) => ({ url: `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${storeId}/domains/${domainId}/verify`, method: "POST" }),
      invalidatesTags: ["Store"],
    }),
    getMerchantApplication: builder.query<{ data: MerchantApplication }, void>({ query: () => "/merchant/application" }),
    applyForMerchant: builder.mutation<{ data: MerchantApplication }, { store_name: string; store_type?: string; district?: string; store_contact?: string }>({ query: (body) => ({ url: "/merchant/application", method: "POST", body }) }),
    createMerchantProduct: builder.mutation<{ data: MerchantProduct }, CreateMerchantProductRequest>({
      query: ({ storeId, ...body }) => ({ url: `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${storeId}/products`, method: "POST", body }),
      invalidatesTags: ["Store", "Product"],
    }),
    updateMerchantProduct: builder.mutation<{ data: MerchantProduct }, UpdateMerchantProductRequest>({
      query: ({ storeId, productId, ...body }) => ({ url: `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${storeId}/products/${productId}`, method: "PATCH", body }),
      invalidatesTags: ["Store", "Product"],
    }),
    adjustMerchantProductStock: builder.mutation<{ data: { product_id: number; stock_quantity: number } }, { storeId: number; productId: number; quantity: number; direction: "increase" | "decrease"; reason_id?: number; notes?: string }>({
      query: ({ storeId, productId, ...body }) => ({ url: `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${storeId}/products/${productId}/stock-adjustment`, method: "POST", body }),
      invalidatesTags: ["Store", "Product"],
    }),
    bulkAdjustMerchantProductStock: builder.mutation<{ data: { updated: Array<{ product_id: number; stock_quantity: number }>; count: number } }, { storeId: number; product_ids: number[]; quantity: number; direction: "increase" | "decrease"; notes?: string }>({
      query: ({ storeId, ...body }) => ({ url: `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${storeId}/products/bulk-stock-adjustment`, method: "POST", body }),
      invalidatesTags: ["Store", "Product"],
    }),
    getMerchantStockAdjustments: builder.query<{ data: { data: Array<{ id: number; direction: string; quantity: number; previous_stock: number; adjusted_stock: number; notes?: string; reference_no?: string; adjusted_at?: string }>; current_page: number; last_page: number } }, { storeId: number; productId: number; page?: number }>({
      query: ({ storeId, productId, page = 1 }) => ({ url: `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${storeId}/products/${productId}/stock-adjustments`, params: { page, per_page: 20 } }),
      providesTags: ["Product"],
    }),
    archiveMerchantProduct: builder.mutation<void, { storeId: number; productId: number }>({ query: ({ storeId, productId }) => ({ url: `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${storeId}/products/${productId}`, method: "DELETE" }), invalidatesTags: ["Store", "Product"] }),
    bulkArchiveMerchantProducts: builder.mutation<{ data: { archived: number } }, { storeId: number; product_ids: number[] }>({ query: ({ storeId, product_ids }) => ({ url: `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${storeId}/products/bulk-archive`, method: "PATCH", body: { product_ids } }), invalidatesTags: ["Store", "Product"] }),
    previewMerchantProductImport: builder.mutation<{ data: { valid_rows: Array<Record<string, string | number | null>>; errors: Array<{ line: number; message: string }>; total_valid: number; total_errors: number } }, { storeId: number; file: File }>({ query: ({ storeId, file }) => { const body = new FormData(); body.append("file", file); return { url: `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${storeId}/products/import/preview`, method: "POST", body }; } }),
    importMerchantProducts: builder.mutation<{ data: { created: number; product_ids: number[] } }, { storeId: number; rows: Array<Record<string, string | number | null>> }>({ query: ({ storeId, rows }) => ({ url: `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${storeId}/products/import`, method: "POST", body: { rows } }), invalidatesTags: ["Store", "Product"] }),
    uploadMerchantProductImage: builder.mutation<{ data: { id: number; url: string } }, { storeId: number; productId: number; image: File }>({
      query: ({ storeId, productId, image }) => { const body = new FormData(); body.append("image", image); return { url: `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${storeId}/products/${productId}/images`, method: "POST", body }; },
      invalidatesTags: ["Product"],
    }),
    deleteMerchantProductImage: builder.mutation<void, { storeId: number; productId: number; imageId: number }>({
      query: ({ storeId, productId, imageId }) => ({ url: `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${storeId}/products/${productId}/images/${imageId}`, method: "DELETE" }),
      invalidatesTags: ["Product"],
    }),
    getMerchantOrders: builder.query<MerchantOrdersResponse, { storeId: number; search?: string; status?: string; from?: string; to?: string; page?: number }>({
      query: ({ storeId, search, status, from, to, page = 1 }) => ({ url: `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${storeId}/orders`, params: { search, status, from, to, page, per_page: 20 } }),
      providesTags: ["Store"],
    }),
    getMerchantCustomers: builder.query<{ data: { items: MerchantCustomer[]; pagination: MerchantPagination } }, { storeId: number; search?: string; page?: number }>({ query: ({ storeId, search, page = 1 }) => ({ url: `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${storeId}/customers`, params: { search, page, per_page: 20 } }), providesTags: ["Store"] }),
    createMerchantCustomer: builder.mutation<{ data: Pick<MerchantCustomer, "id"> }, { storeId: number; name: string; email?: string; mobile_number?: string; notes?: string; tags?: string[] }>({ query: ({ storeId, ...body }) => ({ url: `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${storeId}/customers`, method: "POST", body }), invalidatesTags: ["Store"] }),
    getMerchantCustomer: builder.query<{ data: MerchantCustomer & { orders: MerchantOrder[] } }, { storeId: number; customerId: MerchantCustomer["id"] }>({ query: ({ storeId, customerId }) => `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${storeId}/customers/${encodeURIComponent(customerId)}`, providesTags: ["Store"] }),
    updateMerchantCustomer: builder.mutation<void, { storeId: number; customerId: MerchantCustomer["id"]; name?: string; email?: string; mobile_number?: string; notes?: string; tags?: string[]; status?: "active" | "blocked" }>({ query: ({ storeId, customerId, ...body }) => ({ url: `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${storeId}/customers/${encodeURIComponent(customerId)}`, method: "PATCH", body }), invalidatesTags: ["Store"] }),
    updateMerchantOrderStatus: builder.mutation<{ data: MerchantOrder }, { storeId: number; orderId: number; status: string }>({
      query: ({ storeId, orderId, status }) => ({ url: `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${storeId}/orders/${orderId}/status`, method: "PATCH", body: { status } }),
      invalidatesTags: ["Store"],
    }),
    bulkUpdateMerchantOrderStatus: builder.mutation<{ data: { updated: number; status: string } }, { storeId: number; order_ids: number[]; status: string }>({ query: ({ storeId, ...body }) => ({ url: `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${storeId}/orders/bulk-status`, method: "PATCH", body }), invalidatesTags: ["Store"] }),
    getMerchantOrder: builder.query<{ data: MerchantOrderDetail }, { storeId: number; orderId: number }>({
      query: ({ storeId, orderId }) => `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${storeId}/orders/${orderId}`,
      providesTags: ["Store"],
    }),
    createMerchantCourierShipment: builder.mutation<{ data: unknown }, { storeId: number; orderId: number; provider: "pathao" | "steadfast" | "redx"; [key: string]: unknown }>({ query: ({ storeId, orderId, ...body }) => ({ url: `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${storeId}/orders/${orderId}/courier/create`, method: "POST", body }) }),
    getMerchantCourierStatus: builder.query<{ data: unknown }, { storeId: number; orderId: number; provider?: string }>({ query: ({ storeId, orderId, provider }) => ({ url: `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${storeId}/orders/${orderId}/courier/status`, params: { provider } }) }),
    getMerchantCourierCredentials: builder.query<{ data: { items: Array<{ provider: string; is_active: boolean }> } }, number>({ query: (storeId) => `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${storeId}/courier/credentials` }),
    getMerchantIntegrationTokens: builder.query<{ data: { items: Array<{ id: number; name: string; abilities: string[]; created_at?: string; last_used_at?: string; expires_at?: string }> } }, void>({ query: () => "/merchant/integration-tokens" }),
    createMerchantIntegrationToken: builder.mutation<{ data: { token: string; name: string; abilities: string[]; expires_at: string } }, { name: string; abilities: string[] }>({ query: (body) => ({ url: "/merchant/integration-tokens", method: "POST", body }) }),
    revokeMerchantIntegrationToken: builder.mutation<void, number>({ query: (token) => ({ url: `/merchant/integration-tokens/${token}`, method: "DELETE" }), invalidatesTags: ["Store"] }),
    saveMerchantCourierCredential: builder.mutation<{ data: unknown }, { storeId: number; provider: string; credentials: Record<string, unknown>; provider_store_id?: string }>({ query: ({ storeId, ...body }) => ({ url: `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${storeId}/courier/credentials`, method: "POST", body }) }),
    getMerchantCodReconciliation: builder.query<{ data: { summary: Partial<Record<"shipment_count" | "delivered_cod" | "paid_cod_order_total" | "unmatched_receipts" | "store_receipts_total" | "unsettled_cod", number | null>>; settlement_data_available?: boolean; period?: { from: string; to: string; basis: string }; items: Array<Record<string, unknown>> } }, { storeId: number; date_from?: string; date_to?: string }>({ query: ({ storeId, date_from, date_to }) => ({ url: `${API_ROUTES.ECOMMERCE_MERCHANT.STORES}/${storeId}/courier/cod-reconciliation`, params: { store_id: storeId, date_from, date_to } }) }),
  }),
});

export const { useGetMerchantStoresQuery, useCreateMerchantStoreMutation, usePublishMerchantStoreMutation, useUnpublishMerchantStoreMutation, useUpdateMerchantStoreMutation, useGetMerchantDashboardQuery, useGetMerchantProductsQuery, useGetMerchantCategoriesQuery, useGetMerchantProductDetailsQuery, useCreateMerchantCategoryMutation, useUpdateMerchantCategoryMutation, useArchiveMerchantCategoryMutation, useGetMerchantBrandsQuery, useCreateMerchantBrandMutation, useUpdateMerchantBrandMutation, useArchiveMerchantBrandMutation, useGetMerchantDomainsQuery, useCreateMerchantCourierShipmentMutation, useGetMerchantCourierStatusQuery, useGetMerchantCourierCredentialsQuery, useSaveMerchantCourierCredentialMutation, useGetMerchantCodReconciliationQuery, useGetMerchantApplicationQuery, useApplyForMerchantMutation, useCreateMerchantProductMutation, useUpdateMerchantProductMutation, useAdjustMerchantProductStockMutation, useBulkAdjustMerchantProductStockMutation, useGetMerchantStockAdjustmentsQuery, useArchiveMerchantProductMutation, useBulkArchiveMerchantProductsMutation, useUploadMerchantProductImageMutation, useDeleteMerchantProductImageMutation, useGetMerchantOrdersQuery, useUpdateMerchantOrderStatusMutation, useBulkUpdateMerchantOrderStatusMutation, useGetMerchantOrderQuery, useGetMerchantCustomersQuery, useCreateMerchantCustomerMutation, useGetMerchantCustomerQuery, useUpdateMerchantCustomerMutation, usePreviewMerchantProductImportMutation, useImportMerchantProductsMutation } = merchantApi;
export const useGetMerchantIntegrationTokensQuery = merchantApi.useGetMerchantIntegrationTokensQuery;
export const useCreateMerchantIntegrationTokenMutation = merchantApi.useCreateMerchantIntegrationTokenMutation;
export const useRevokeMerchantIntegrationTokenMutation = merchantApi.useRevokeMerchantIntegrationTokenMutation;
export const useGetMerchantAnalyticsQuery = merchantApi.useGetMerchantAnalyticsQuery;
export const useCreateMerchantDomainMutation = merchantApi.useCreateMerchantDomainMutation;
export const useVerifyMerchantDomainMutation = merchantApi.useVerifyMerchantDomainMutation;
export const useGetMerchantSyncStatusQuery = merchantApi.useGetMerchantSyncStatusQuery;
export const useGetMerchantAccountingPreviewQuery = merchantApi.useGetMerchantAccountingPreviewQuery;
export const useGetMerchantActivityQuery = merchantApi.useGetMerchantActivityQuery;
export const useGetMerchantScheduledReportsQuery = merchantApi.useGetMerchantScheduledReportsQuery;
export const useCreateMerchantScheduledReportMutation = merchantApi.useCreateMerchantScheduledReportMutation;
export const useGetMerchantNotificationsQuery = merchantApi.useGetMerchantNotificationsQuery;
export const useCreateMerchantReorderDraftMutation = merchantApi.useCreateMerchantReorderDraftMutation;
