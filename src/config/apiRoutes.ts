export const API_ROUTES = {
  ECOMMERCE_AUTH: {
    LOGIN: "/login",
    REGISTER: "/register",
    GOOGLE: "/auth/google",
    ME: "/auth/me",
    LOGOUT: "/auth/logout",
    FORGOT_PASSWORD: "/forgot-password",
    RESET_PASSWORD: "/reset-password",
  },
  ECOMMERCE_CATALOG: {
    CATEGORIES: "/categories",
    FEATURED_CATEGORIES: "/categories/featured",
    BRANDS: "/brands",
    STORES: "/stores",
    PRODUCTS: "/products",
    POPULAR_PRODUCTS: "/products/popular",
    DEALS_OF_DAY: "/products/deals-of-day",
    STORE_DETAIL: (slug: string) => `/stores/${slug}` as const,
  },
  ECOMMERCE_CART: {
    CART: "/cart",
    CART_CLEAR: "/cart/clear",
    CART_ITEM: (id: number) => `/cart/${id}` as const,
    STOCK_CHECK: "/stock-check",
  },
  ECOMMERCE_ORDERS: {
    ORDERS: "/orders",
    ORDER_DETAIL: (orderNumber: string) => `/orders/${orderNumber}` as const,
    ORDER_CANCEL: (orderNumber: string) => `/orders/${orderNumber}/cancel` as const,
    ORDER_TRACKING: (orderNumber: string) => `/order-tracking/${orderNumber}` as const,
  },
  ECOMMERCE_ACCOUNT: {
    MY_ADDRESS: "/my-address",
    MY_ACCOUNT: "/my-account",
  },
  ECOMMERCE_LOCATIONS: {
    CITIES: "/locations/cities",
    ZONES: (cityId: string | number) => `/locations/cities/${cityId}/zones` as const,
    AREAS: (zoneId: string | number) => `/locations/zones/${zoneId}/areas` as const,
  },
  ECOMMERCE_WISHLIST: {
    WISHLIST: "/wishlist",
    WISHLIST_TOGGLE: "/wishlist/toggle",
    WISHLIST_ITEM: (id: number) => `/wishlist/${id}` as const,
  },
  ECOMMERCE_MERCHANT: {
    STORES: "/merchant/stores",
  },
} as const;
