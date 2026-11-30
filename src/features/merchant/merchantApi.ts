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
}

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
}
type UpdateMerchantStoreRequest = CreateMerchantStoreRequest & { id: number };

interface MerchantStoreResponse {
  data: MerchantStore;
  message?: string;
}

export const merchantApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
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
  }),
});

export const { useGetMerchantStoresQuery, useCreateMerchantStoreMutation, usePublishMerchantStoreMutation, useUnpublishMerchantStoreMutation, useUpdateMerchantStoreMutation } = merchantApi;
