"use client";

import { MerchantLocaleProvider } from "./merchantLocale";
import { Provider } from "react-redux";
import { Toaster } from "react-hot-toast";
import { store } from "./store";
import AuthHydrator from "@/features/auth/AuthHydrator";
import GuestCartHydrator from "@/features/cart/GuestCartHydrator";
import GuestCartMerger from "@/features/cart/GuestCartMerger";

export default function ReduxProvider({
  children, initialLocale, merchantSurface,
}: {
  children: React.ReactNode;
  initialLocale?: "bn" | "en";
  merchantSurface?: boolean;
}) {
  return (
    <Provider store={store}>
      <MerchantLocaleProvider initialLocale={initialLocale} merchantSurface={merchantSurface}>
      <AuthHydrator />
      <GuestCartHydrator />
      <GuestCartMerger />
      {children}
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            borderRadius: "12px",
            fontSize: "14px",
            fontWeight: 500,
          },
        }}
      />
    </MerchantLocaleProvider>
    </Provider>
  );
}
