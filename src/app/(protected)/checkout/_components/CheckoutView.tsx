"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { skipToken } from "@reduxjs/toolkit/query";
import { useEffect, useMemo, useState, useRef } from "react";
import toast from "react-hot-toast";

import {
  FiChevronRight,
  FiHome,
  FiShoppingBag,
  FiCheckCircle,
  FiLock,
  FiUser,
  FiLogIn,
  FiMail,
} from "react-icons/fi";
import ServiceHighlights from "@/components/home/ServiceHighlights";
import AddressDetailsForm, { addressSchema, type AddressFormValue } from "@/components/shared/AddressDetailsForm";
import { SkeletonBlock } from "@/components/shared/Skeletons";
import { ROUTE_BUILDERS, ROUTES } from "@/config/routes";
import { useGetMyAddressesQuery } from "@/features/account/myAddressApi";
import { resolveImageUrl } from "@/lib/imageUrl";
import { useGetPathaoCitiesQuery } from "@/features/locations/locationApi";
import {
  emptyAddressFormValue,
  formValueToAddressPayload,
  getAddressDisplayLines,
  shippingAddressToFormValue,
} from "@/lib/address";
import { useCheckStockQuery, useGetCartQuery, useLazyCheckStockQuery } from "@/features/cart/cartApi";
import { clearGuestCart, syncGuestCartQuote } from "@/features/cart/guestCartSlice";
import { getStockQuantityMap, getStockIssues } from "@/lib/stockCheck";
import { isTokenExpired } from "@/features/auth/authStorage";
import { useCreateOrderMutation, useGetCheckoutQuoteQuery } from "@/features/orders/ordersApi";
import { getBackendMessage } from "@/lib/apiMessage";
import { recoverCheckout, prepareCheckout, clearPendingCheckout, saveCheckoutSuccess } from "@/lib/checkoutSuccessStorage";
import { useAppDispatch, useAppSelector } from "@/lib/hooks";
import { claimPixelEvent, trackMetaPixel } from "@/lib/metaPixel";
import { useMerchantLocale } from "@/lib/merchantLocale";
import type { CartItemData, CreateOrderRequest } from "@/types";

type PaymentOption = {
  id: string;
  label: string;
  logo: string;
  logoAlt: string;
  logoClassName?: string;
};

type OrderSubmitStatus = "idle" | "loading" | "success" | "failure";

function CheckoutAddressSkeleton() {
  return (
    <section className="overflow-hidden rounded-[22px] border border-(--color-border) bg-(--color-bg)">
      <div className="flex flex-col gap-3 border-b border-(--color-border) bg-[#f4f6f8] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <SkeletonBlock className="h-5 w-36" />
          <SkeletonBlock className="mt-2 h-4 w-64" />
        </div>
        <SkeletonBlock className="h-[42px] w-40 rounded-full" />
      </div>
      <div className="grid gap-3 px-5 py-5">
        {Array.from({ length: 2 }).map((_, index) => (
          <div key={index} className="flex gap-3 rounded-[18px] border border-(--color-border) p-4">
            <SkeletonBlock className="mt-1 h-5 w-5 rounded-full" />
            <div className="min-w-0 flex-1">
              <SkeletonBlock className="h-5 w-48" />
              <SkeletonBlock className="mt-3 h-4 w-36" />
              <SkeletonBlock className="mt-2 h-4 w-full max-w-[520px]" />
              <SkeletonBlock className="mt-2 h-4 w-full max-w-[420px]" />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

function CheckoutCartItemsSkeleton() {
  return (
    <div className="divide-y divide-(--color-border)">
      {Array.from({ length: 3 }).map((_, index) => (
        <div key={index} className="grid gap-4 px-5 py-4 md:grid-cols-[minmax(0,2fr)_0.6fr_0.5fr_0.6fr] md:items-center">
          <div className="flex gap-3">
            <SkeletonBlock className="h-16 w-16 shrink-0 rounded-[14px]" />
            <div className="min-w-0 flex-1">
              <SkeletonBlock className="h-5 w-4/5" />
              <SkeletonBlock className="mt-2 h-4 w-1/2" />
            </div>
          </div>
          <SkeletonBlock className="h-5 w-20" />
          <SkeletonBlock className="h-5 w-12" />
          <SkeletonBlock className="h-5 w-20" />
        </div>
      ))}
    </div>
  );
}

// bKash/Nagad/Upay/Card used to be listed here with no real payment gateway
// behind any of them — every order settled as manual/COD regardless of what
// the customer picked. Restricted to the one method that's actually real
// until a real gateway integration exists.
const paymentOptions: PaymentOption[] = [
  {
    id: "cash-on-delivery",
    label: "Cash on Delivery",
    logo: "/images/payment/cod.png",
    logoAlt: "Cash on delivery",
  },
];

const paymentMethodMap: Record<string, string> = {
  "cash-on-delivery": "cash_on_delivery",
};

function formatPrice(value: number | string) {
  return `৳${Number(value).toFixed(2)}`;
}

function getOrderErrorMessage(error: unknown) {
  return getBackendMessage(error, "Order could not be placed.");
}

function OrderRecoveryDialog({ message, accountConflict, onClose }: {
  message?: string;
  accountConflict: boolean;
  onClose: () => void;
}) {
  const { t, locale } = useMerchantLocale();
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);
  return (
    <dialog ref={dialog} lang={locale} aria-labelledby="checkout-recovery-title"
      aria-describedby="checkout-recovery-message" onCancel={(event) => { event.preventDefault(); onClose(); }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[min(24rem,90vw)] overflow-auto rounded-2xl bg-white p-5 shadow-xl backdrop:bg-black/40">
      <h2 id="checkout-recovery-title" className="text-lg font-semibold">{t("Order needs attention", "অর্ডারটি যাচাই করুন")}</h2>
      <p id="checkout-recovery-message" className="my-4 break-words text-sm">{message}</p>
      {accountConflict && <Link className="block py-3 underline" href={`${ROUTES.LOGIN}?callbackUrl=${encodeURIComponent(ROUTES.CHECKOUT)}`}>
        {t("Sign in to your account", "আপনার অ্যাকাউন্টে প্রবেশ করুন")}
      </Link>}
      <button type="button" onClick={onClose} className="min-h-11 rounded-full bg-(--color-primary) px-5 text-white">
        {accountConflict ? t("Edit phone or email", "ফোন বা ইমেইল বদলান") : t("Return to checkout", "চেকআউটে ফিরুন")}
      </button>
    </dialog>
  );
}

function CheckoutItemRow({
  item,
  checkedStockQuantity,
}: {
  item: CartItemData;
  checkedStockQuantity?: number;
}) {
  const { t } = useMerchantLocale();
  const imageSrc = resolveImageUrl(item.stock.images[0]?.url);
  const variantLabel = item.stock.variant_data
    ? Object.entries(item.stock.variant_data)
        .map(([k, v]) => `${k}: ${v}`)
        .join(" · ")
    : item.stock.sku;
  const displayStockQuantity = checkedStockQuantity ?? Number(item.stock.available_qty);
  const isOutOfStock = displayStockQuantity <= 0;
  const hasInsufficientStock = checkedStockQuantity !== undefined && item.quantity > checkedStockQuantity;
  const stockText = isOutOfStock
    ? t("Out of stock", "স্টকে নেই")
    : hasInsufficientStock
      ? t(`${displayStockQuantity} available - reduce quantity`, `মজুত ${displayStockQuantity.toLocaleString("bn-BD")}টি। পরিমাণ কমান।`)
      : t(`${displayStockQuantity} available`, `মজুত ${displayStockQuantity.toLocaleString("bn-BD")}টি`);

  return (
    <article className="grid gap-3 px-4 py-4 sm:gap-4 md:grid-cols-[minmax(0,2fr)_0.6fr_0.5fr_0.6fr] md:items-center md:px-5">
      {/* Product */}
      <div className="flex gap-3">
        <div className="relative h-[80px] w-[80px] shrink-0 overflow-hidden rounded-[16px] bg-[#f7f7f9]">
          {imageSrc ? (
            <Image
              src={imageSrc}
              alt={item.stock.product_name}
              fill
              className="object-cover"
              sizes="80px"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-xl font-bold text-(--color-text-muted)">
              {item.stock.product_name.charAt(0).toUpperCase()}
            </div>
          )}
        </div>

        <div className="min-w-0 pt-1">
          <h2 className="truncate text-sm font-semibold tracking-[-0.02em] text-(--color-dark)">
            {item.stock.product_name}
          </h2>
          {variantLabel && (
            <p className="mt-1 text-xs text-(--color-text-muted)">{variantLabel}</p>
          )}
          <p className="mt-1 text-xs text-(--color-text-muted)">{item.store.store_name}</p>
          <p className="mt-1.5 text-xs text-(--color-text-muted)">
            Stock:{" "}
            <span className={isOutOfStock || hasInsufficientStock ? "font-medium text-(--color-danger)" : "font-medium text-green-600"}>
              {stockText}
            </span>
          </p>
        </div>
      </div>

      {/* Unit price */}
      <div className="flex items-center justify-between gap-3 rounded-[16px] bg-[#f8fafc] px-3 py-2.5 md:block md:rounded-none md:bg-transparent md:px-0 md:py-0">
        <span className="text-xs font-medium uppercase tracking-[0.18em] text-(--color-text-muted) md:hidden">
          {t("Price", "দাম")}
        </span>
        <span className="text-sm font-bold text-(--color-dark)">
          {formatPrice(item.stock.price)}
        </span>
      </div>

      {/* Quantity */}
      <div className="flex items-center justify-between gap-3 rounded-[16px] bg-[#f8fafc] px-3 py-2.5 md:block md:rounded-none md:bg-transparent md:px-0 md:py-0">
        <span className="text-xs font-medium uppercase tracking-[0.18em] text-(--color-text-muted) md:hidden">
          {t("Qty", "পরিমাণ")}
        </span>
        <span className="inline-flex h-8 w-10 items-center justify-center rounded-full border border-(--color-border) text-sm font-semibold text-(--color-dark)">
          {item.quantity}
        </span>
      </div>

      {/* Subtotal */}
      <div className="flex items-center justify-between gap-3 rounded-[16px] bg-[#f8fafc] px-3 py-2.5 md:block md:rounded-none md:bg-transparent md:px-0 md:py-0">
        <span className="text-xs font-medium uppercase tracking-[0.18em] text-(--color-text-muted) md:hidden">
          {t("Total", "মোট")}
        </span>
        <span className="text-sm font-bold text-(--color-dark)">
          {formatPrice(item.subtotal)}
        </span>
      </div>
    </article>
  );
}

type CheckoutMode = "gate" | "guest" | "auth";

function CheckoutGate({ onGuest }: { onGuest: () => void }) {
  const { t, locale } = useMerchantLocale();
  return (
    <section lang={locale} className="relative bg-(--color-bg)">
      <div className="mx-auto px-4 py-6 md:px-5 lg:px-7 xl:px-8 xl:py-8">
        <div className="mb-7 flex flex-wrap items-center gap-3 text-sm text-(--color-text-muted)">
          <Link href={ROUTES.HOME} className="inline-flex items-center gap-2 text-(--color-dark) transition hover:text-(--color-primary)">
            <FiHome className="text-[17px]" />
            <span>{t("Home", "হোম")}</span>
          </Link>
          <span>&bull;</span>
          <Link href={ROUTES.CART} className="transition hover:text-(--color-primary)">{t("Cart", "কার্ট")}</Link>
          <span>&bull;</span>
          <span>{t("Checkout", "অর্ডার")}</span>
        </div>

        <div className="mx-auto max-w-2xl">
          <h1 className="mb-2 text-[28px] font-semibold tracking-[-0.03em] text-(--color-dark) max-sm:text-[22px]">
            {t("How would you like to checkout?", "কীভাবে অর্ডার করবেন?")}
          </h1>
          <p className="mb-8 text-sm text-(--color-text-muted)">
            {t("Choose to continue as a guest or sign in for a faster experience.", "অ্যাকাউন্ট ছাড়াই অর্ডার করতে পারেন। আগে থেকে অ্যাকাউন্ট থাকলে লগইন করুন।")}
          </p>

          <div className="grid gap-4 sm:grid-cols-2">
            {/* Guest option */}
            <button
              type="button"
              onClick={onGuest}
              className="group flex flex-col items-start gap-4 rounded-[22px] border-2 border-(--color-border) bg-white p-6 text-left transition hover:border-(--color-primary) hover:shadow-[0_8px_30px_rgba(231,146,55,0.12)]"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-(--color-primary-100) text-(--color-primary) transition group-hover:bg-(--color-primary) group-hover:text-white">
                <FiUser className="text-[22px]" />
              </div>
              <div>
                <p className="text-[17px] font-bold tracking-[-0.02em] text-(--color-dark)">
                  {t("Continue as Guest", "অ্যাকাউন্ট ছাড়াই অর্ডার")}
                </p>
                <p className="mt-1 text-sm leading-6 text-(--color-text-muted)">
                  {t("No account needed. Just fill in your delivery details and place your order.", "শুধু নাম, মোবাইল নম্বর আর ঠিকানা দিয়ে অর্ডার করুন।")}
                </p>
              </div>
              <ul className="mt-1 space-y-1.5 text-sm text-(--color-text-muted)">
                {[t("Quick, one-page checkout", "এক পাতায় অর্ডার"), t("Track order with order number", "অর্ডার নম্বর দিয়ে খোঁজ নিন"), t("No password required", "পাসওয়ার্ড লাগবে না")].map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <FiCheckCircle className="shrink-0 text-[14px] text-(--color-primary)" />
                    {item}
                  </li>
                ))}
              </ul>
              <span className="mt-auto inline-flex min-h-[44px] w-full items-center justify-center rounded-full bg-(--color-primary) px-5 text-sm font-semibold text-white transition group-hover:bg-(--color-primary-dark)">
                {t("Continue as Guest", "অ্যাকাউন্ট ছাড়াই অর্ডার")}
                <FiChevronRight className="ml-1.5" />
              </span>
            </button>

            {/* Sign-in option */}
            <Link
              href={`${ROUTES.LOGIN}?callbackUrl=${encodeURIComponent(ROUTES.CHECKOUT)}`}
              className="group flex flex-col items-start gap-4 rounded-[22px] border-2 border-(--color-border) bg-white p-6 transition hover:border-(--color-primary-900) hover:shadow-[0_8px_30px_rgba(19,45,69,0.10)]"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-(--color-primary-100) text-(--color-primary-900) transition group-hover:bg-(--color-primary-900) group-hover:text-white">
                <FiLogIn className="text-[22px]" />
              </div>
              <div>
                <p className="text-[17px] font-bold tracking-[-0.02em] text-(--color-dark)">
                  {t("Sign In to Account", "অ্যাকাউন্টে লগইন")}
                </p>
                <p className="mt-1 text-sm leading-6 text-(--color-text-muted)">
                  {t("Use your saved addresses and track all your orders from your account.", "আগের ঠিকানা ব্যবহার করুন ও সব অর্ডারের খবর দেখুন।")}
                </p>
              </div>
              <ul className="mt-1 space-y-1.5 text-sm text-(--color-text-muted)">
                {[t("Use saved delivery addresses", "আগের ঠিকানা ব্যবহার করুন"), t("Full order history", "আগের সব অর্ডার দেখুন"), t("Faster future checkouts", "পরের বার দ্রুত অর্ডার করুন")].map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <FiCheckCircle className="shrink-0 text-[14px] text-(--color-primary)" />
                    {item}
                  </li>
                ))}
              </ul>
              <span className="mt-auto inline-flex min-h-[44px] w-full items-center justify-center rounded-full border-2 border-(--color-primary-900) bg-white px-5 text-sm font-semibold text-(--color-primary-900) transition group-hover:bg-(--color-primary-900) group-hover:text-white">
                {t("Sign In", "লগইন করুন")}
                <FiChevronRight className="ml-1.5" />
              </span>
            </Link>
          </div>

          <p className="mt-5 text-center text-sm text-(--color-text-muted)">
            {t("New here?", "নতুন ক্রেতা?")}{" "}
            <Link href={ROUTES.REGISTER} className="font-semibold text-(--color-primary) hover:underline">
              {t("Create a free account", "বিনামূল্যে অ্যাকাউন্ট খুলুন")}
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}

export default function CheckoutView() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { t, locale } = useMerchantLocale();
  const submitButton = useRef<HTMLButtonElement>(null);
  const { isAuthenticated, expiresAt, user } = useAppSelector((state) => state.auth);
  const hasActiveSession = isAuthenticated && !isTokenExpired(expiresAt);
  const checkoutAccount = hasActiveSession ? String(user?.id) : "guest";
  const [recoveryRequest, setRecoveryRequest] = useState<CreateOrderRequest | null>(null);
  useEffect(() => { setRecoveryRequest(recoverCheckout(checkoutAccount)); }, [checkoutAccount]);
  const guestCart = useAppSelector((state) => state.guestCart);
  const { data: cartData, isLoading: isServerCartLoading } = useGetCartQuery(undefined, {
    skip: !hasActiveSession,
  });
  const { data: myAddressData, isFetching: isLoadingMyAddress } = useGetMyAddressesQuery(undefined, {
    skip: !hasActiveSession,
  });
  const [createOrder, { isLoading: isSubmitting }] = useCreateOrderMutation();
  const [triggerStockCheck, { isFetching: isCheckingStockBeforeSubmit }] = useLazyCheckStockQuery();
  useGetPathaoCitiesQuery();

  const [deliveryReady, setDeliveryReady] = useState(false);
  const submitLock = useRef(false);
  const [checkoutMode, setCheckoutMode] = useState<CheckoutMode>("gate");
  const [guestEmail, setGuestEmail] = useState("");
  const [addressValue, setAddressValue] = useState<AddressFormValue>(emptyAddressFormValue);
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);
  const [paymentId, setPaymentId] = useState("cash-on-delivery");
  const [orderSubmitStatus, setOrderSubmitStatus] = useState<OrderSubmitStatus>("idle");
  const [orderSubmitMessage, setOrderSubmitMessage] = useState<string | undefined>();
  const [isAccountConflict, setIsAccountConflict] = useState(false);

  const isLoading = hasActiveSession ? isServerCartLoading : !guestCart.isHydrated;
  const items = hasActiveSession ? (cartData?.items ?? []) : guestCart.items;
  const stockIds = useMemo(
    () => Array.from(new Set(items.map((item) => item.stock.id))).sort((a, b) => a - b),
    [items]
  );
  const {
    data: stockCheckData,
    isError: isStockCheckError,
  } = useCheckStockQuery(stockIds.length > 0 ? { stock_ids: stockIds } : skipToken, {
    refetchOnMountOrArgChange: true,
  });
  const checkedStockQuantityById = useMemo(
    () => getStockQuantityMap(stockCheckData?.stocks),
    [stockCheckData?.stocks]
  );
  const stockIssues = useMemo(
    () => getStockIssues(items, stockCheckData?.stocks),
    [items, stockCheckData?.stocks]
  );
  const hasKnownStockIssues = stockIssues.length > 0;
  const cartTotal = hasActiveSession
    ? (cartData?.cart_total ?? 0)
    : guestCart.items.reduce((sum, item) => sum + item.subtotal, 0);
  const itemCount = hasActiveSession
    ? (cartData?.item_count ?? 0)
    : guestCart.items.reduce((count, item) => count + item.quantity, 0);
  const savedAddresses = hasActiveSession ? (myAddressData?.addresses ?? []) : [];
  const defaultAddress = hasActiveSession ? (myAddressData?.default_address ?? null) : null;
  const selectedAddress =
    savedAddresses.find((address) => address.id === selectedAddressId) ?? defaultAddress;
  const savedAddress = selectedAddress ?? null;
  const activeShippingAddress = !showAddressForm && savedAddress ? savedAddress : null;
  const displayAddress = activeShippingAddress ? getAddressDisplayLines(activeShippingAddress) : null;

  const quoteBody = useMemo<CreateOrderRequest>(() => ({
    items: items.map((item) => ({ stock_id: item.stock.id, quantity: item.quantity })),
    payment_method: "cash_on_delivery",
    ...(activeShippingAddress ? { address_id: activeShippingAddress.id } : {
      shipping_address: { ...formValueToAddressPayload(addressValue), email: guestEmail.trim() || undefined },
    }),
  }), [items, activeShippingAddress, addressValue, guestEmail]);
  const quoteInput = JSON.stringify(quoteBody);
  const [settledQuoteInput, setSettledQuoteInput] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setSettledQuoteInput(quoteInput), 500);
    return () => clearTimeout(timer);
  }, [quoteInput]);
  const canQuote = items.length > 0 && Boolean(activeShippingAddress || deliveryReady)
    && (!guestEmail.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guestEmail.trim()));
  const { currentData: quote, isFetching: quoteLoading, isError: quoteError, refetch: retryQuote } = useGetCheckoutQuoteQuery(
    canQuote && settledQuoteInput === quoteInput ? quoteBody : skipToken,
    { pollingInterval: 240000, refetchOnMountOrArgChange: true },
  );
  const quoteReady = canQuote && settledQuoteInput === quoteInput && Boolean(quote) && !quoteLoading && !quoteError;
  const subtotal = quoteReady ? quote!.subtotal : Number(cartTotal);
  const totalShippingFee = quoteReady ? quote!.shipping_fee : 0;
  const total = quoteReady ? quote!.total : subtotal;
  useEffect(() => {
    if (quote && !hasActiveSession) dispatch(syncGuestCartQuote(quote.items));
  }, [quote, hasActiveSession, dispatch]);
  const quotedItems = items.map((item) => {
    const line = quoteReady ? quote!.items.find((line) => line.stock_id === item.stock.id) : undefined;
    return line ? { ...item, store: { ...item.store, id: line.store_id }, subtotal: line.subtotal, stock: { ...item.stock, price: line.unit_price } } : item;
  });
  const checkoutStoreGroups = useMemo(() => {
    const groups = new Map<
      string,
      {
        storeId: number;
        storeName: string;
        storeSlug: string;
        pixelId?: string | null;
        subtotal: number;
        itemCount: number;
        contentIds: string[];
      }
    >();

    for (const item of items) {
      const current = groups.get(item.store.slug) ?? {
        storeId: item.store.id,
        storeName: item.store.store_name,
        storeSlug: item.store.slug,
        pixelId: item.store.meta_pixel_id,
        subtotal: 0,
        itemCount: 0,
        contentIds: [],
      };

      current.subtotal += Number(item.subtotal);
      current.itemCount += item.quantity;
      current.contentIds.push(String(item.stock.id));
      groups.set(item.store.slug, current);
    }

    return Array.from(groups.values());
  }, [items]);

  useEffect(() => {
    if (hasActiveSession && checkoutMode === "gate") {
      setCheckoutMode("auth");
    }
  }, [hasActiveSession, checkoutMode]);

  useEffect(() => {
    if (isLoading || checkoutMode === "gate" || checkoutStoreGroups.length === 0) {
      return;
    }

    for (const group of checkoutStoreGroups) {
      const dedupeKey = [
        "meta-initiate-checkout",
        group.storeId,
        group.contentIds.join(","),
        group.itemCount,
        group.subtotal.toFixed(2),
      ].join(":");

      if (!claimPixelEvent("sessionStorage", dedupeKey)) {
        continue;
      }

      trackMetaPixel(group.pixelId, "InitiateCheckout", {
        content_type: "product",
        content_ids: group.contentIds,
        num_items: group.itemCount,
        value: Number(group.subtotal.toFixed(2)),
        currency: "BDT",
        store_slug: group.storeSlug,
        content_name: group.storeName,
      });
    }
  }, [checkoutMode, checkoutStoreGroups, isLoading]);

  useEffect(() => {
    if (defaultAddress) {
      setShowAddressForm(false);
      setSelectedAddressId(defaultAddress.id);
      setAddressValue(shippingAddressToFormValue(defaultAddress));
    } else {
      setShowAddressForm(true);
      setAddressValue(emptyAddressFormValue);
    }
  }, [defaultAddress]);

  async function handlePlaceOrder() {
    if (submitLock.current) return;
    if (recoveryRequest) {
      submitLock.current = true;
      setOrderSubmitStatus("loading");
      await submitCheckout(recoveryRequest);
      return;
    }
    if (items.length === 0 || isSubmitting || isCheckingStockBeforeSubmit) {
      return;
    }

    setOrderSubmitStatus("idle");
    setOrderSubmitMessage(undefined);
    setIsAccountConflict(false);

    if (!activeShippingAddress && (!addressSchema.safeParse(addressValue).success || !deliveryReady)) {
      toast.error(t("Please complete a valid delivery address.", "ডেলিভারির ঠিকানা সম্পূর্ণ করুন।"));
      document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      return;
    }
    if (!quoteReady || !quote) {
      toast.error(t("Please wait for a verified checkout total, or retry delivery verification.", "মোট দাম যাচাই হওয়া পর্যন্ত অপেক্ষা করুন বা আবার যাচাই করুন।"));
      return;
    }
    submitLock.current = true;
    let latestStockData: { stocks: { stock_id: number; quantity: number }[] };

    try {
      setOrderSubmitStatus("loading");
      latestStockData = await triggerStockCheck({ stock_ids: stockIds }).unwrap();
    } catch {
      const message = t("Could not verify stock. Please try again.", "স্টক যাচাই করা যায়নি। আবার চেষ্টা করুন।");
      setOrderSubmitStatus("failure");
      setOrderSubmitMessage(message);
      submitLock.current = false;
      return;
    }

    const latestStockIssues = getStockIssues(items, latestStockData.stocks);

    if (latestStockIssues.length > 0) {
      const outOfStockIssue = latestStockIssues.find((issue) => issue.availableQuantity <= 0);
      const message = outOfStockIssue
        ? t(`${outOfStockIssue.item.stock.product_name} is out of stock.`, `${outOfStockIssue.item.stock.product_name} স্টকে নেই।`)
        : t("Some items do not have enough stock. Please update your cart.", "কিছু পণ্যের স্টক অপর্যাপ্ত। কার্ট হালনাগাদ করুন।");
      setOrderSubmitStatus("failure");
      setOrderSubmitMessage(message);
      submitLock.current = false;
      return;
    }

    const notes = addressValue.note.trim() || undefined;
    const intent = JSON.stringify({ ...quoteBody, notes });
    const payload = prepareCheckout(checkoutAccount, intent, {
      ...quoteBody, quote_id: quote.quote_id, notes, idempotency_key: crypto.randomUUID(),
    });

    setRecoveryRequest(payload);
    await submitCheckout(payload);
  }

  async function submitCheckout(payload: CreateOrderRequest) {
    let result;
    try {
      result = await createOrder(payload).unwrap();
      if (result.success !== true || !result.data?.order_number?.trim()) {
        setOrderSubmitStatus("failure");
        setOrderSubmitMessage(t("No order number was confirmed. Retry this checkout to check the same order.", "অর্ডার নম্বর নিশ্চিত হয়নি। একই অর্ডার যাচাই করতে আবার চেষ্টা করুন।"));
        submitLock.current = false;
        return;
      }
    } catch (error) {
      const message = getOrderErrorMessage(error);
      if (error && typeof error === "object" && "status" in error && typeof error.status === "number" && ([400, 422].includes(error.status) || (error.status === 409 && message.includes("quote expired or changed")))) {
        clearPendingCheckout();
        setRecoveryRequest(null);
        if (quote) void retryQuote();
      }
      const conflict = message.toLowerCase().includes("account already exists");
      setIsAccountConflict(conflict);
      setOrderSubmitStatus("failure");
      setOrderSubmitMessage(
        conflict
          ? t("An account with this phone number or email already exists. Please sign in to place your order.", "এই ফোন বা ইমেইলে একটি অ্যাকাউন্ট আছে। অর্ডার করতে সাইন ইন করুন।")
          : t(message, `অর্ডার নিশ্চিত হয়নি। ${message}`)
      );
      submitLock.current = false;
      return;
    }

    const orderNumber = result.data.order_number;
    setOrderSubmitStatus("success");
    setOrderSubmitMessage(t(`Order confirmed. Order number ${orderNumber}.`, `অর্ডার নিশ্চিত হয়েছে। অর্ডার নম্বর ${orderNumber}।`));
    saveCheckoutSuccess(result);
    clearPendingCheckout();
    const sameCart = JSON.stringify(payload.items) === JSON.stringify(quoteBody.items);
    if (!hasActiveSession && sameCart) dispatch(clearGuestCart());
    router.replace(ROUTE_BUILDERS.orderSuccess(encodeURIComponent(orderNumber)));
  }

  if (checkoutMode === "gate") {
    return <CheckoutGate onGuest={() => setCheckoutMode("guest")} />;
  }

  return (
    <section lang={locale} className="relative bg-(--color-bg)">
      {orderSubmitStatus === "failure" && <OrderRecoveryDialog
        message={orderSubmitMessage} accountConflict={isAccountConflict}
        onClose={() => {
          setOrderSubmitStatus("idle");
          requestAnimationFrame(() => submitButton.current?.focus());
        }} />}
      <div className="mx-auto px-4 py-6 md:px-5 lg:px-7 xl:px-8 xl:py-8">
        {/* Breadcrumb */}
        <div className="mb-7 flex flex-wrap items-center gap-3 text-sm text-(--color-text-muted)">
          <Link
            href={ROUTES.HOME}
            className="inline-flex items-center gap-2 text-(--color-dark) transition hover:text-(--color-primary)">
            <FiHome className="text-[17px]" />
            <span>{t("Home", "হোম")}</span>
          </Link>
          <span>&bull;</span>
          <Link
            href={ROUTES.CART}
            className="transition hover:text-(--color-primary)">
            {t("Cart", "কার্ট")}
          </Link>
          <span>&bull;</span>
          <span>{t("Checkout", "অর্ডার")}</span>
        </div>

        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-[28px] font-semibold tracking-[-0.03em] text-(--color-dark) max-sm:text-[24px]">
              {t("Checkout", "অর্ডার")}{" "}
              <span className="text-(--color-text-muted)">
                (
                {isLoading
                  ? "…"
                  : t(`${itemCount} item${itemCount === 1 ? "" : "s"}`, `${itemCount.toLocaleString("bn-BD")}টি পণ্য`)}
                )
              </span>
            </h1>
            <p className="mt-1 text-sm text-(--color-text-muted)">
              {t("Confirm your address and payment details before placing the order.", "অর্ডার করার আগে ঠিকানা ও টাকার পরিমাণ মিলিয়ে নিন।")}
            </p>
          </div>
        </div>

        <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_430px]">
          <div className="space-y-5">
            {/* Guest identity strip */}
            {checkoutMode === "guest" && (
              <section className="overflow-hidden rounded-[22px] border border-(--color-border) bg-(--color-bg)">
                <div className="border-b border-(--color-border) bg-[#f4f6f8] px-5 py-4">
                  <h2 className="text-base font-semibold tracking-[-0.02em] text-(--color-dark)">
                    {t("Guest Checkout", "অ্যাকাউন্ট ছাড়াই অর্ডার")}
                  </h2>
                  <p className="mt-0.5 text-sm text-(--color-text-muted)">
                    {t("Checking out without an account.", "আপনি অ্যাকাউন্ট ছাড়াই অর্ডার করছেন।")}{" "}
                    <Link
                      href={`${ROUTES.LOGIN}?callbackUrl=${encodeURIComponent(ROUTES.CHECKOUT)}`}
                      className="font-semibold text-(--color-primary) hover:underline"
                    >
                      {t("Sign in instead", "লগইন করুন")}
                    </Link>
                  </p>
                </div>
                <div className="px-5 py-5">
                  <label className="block">
                    <span className="mb-1.5 block text-sm font-medium text-(--color-dark)">
                      {t("Email address", "ইমেইল")}{" "}
                      <span className="text-(--color-text-muted) font-normal">{t("(optional — for order confirmation)", "(ইচ্ছা হলে দিন, অর্ডারের খবর পাবেন)")}</span>
                    </span>
                    <div className="relative">
                      <FiMail className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[16px] text-(--color-text-muted)" />
                      <input
                        type="email"
                        value={guestEmail}
                        onChange={(e) => setGuestEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="h-[46px] w-full rounded-[12px] border border-(--color-border) bg-white pl-10 pr-4 text-sm text-(--color-dark) placeholder:text-(--color-text-muted) focus:border-(--color-primary) focus:outline-none"
                      />
                    </div>
                  </label>
                </div>
              </section>
            )}

            {isLoadingMyAddress && !myAddressData ? (
              <CheckoutAddressSkeleton />
            ) : activeShippingAddress && !showAddressForm && displayAddress ? (
              <section className="overflow-hidden rounded-[22px] border border-(--color-border) bg-(--color-bg)">
                <div className="flex flex-col gap-3 border-b border-(--color-border) bg-[#f4f6f8] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
                  <div>
                    <h2 className="text-base font-semibold tracking-[-0.02em] text-(--color-dark)">
                      {t("Delivery Address", "ডেলিভারির ঠিকানা")}
                    </h2>
                    <p className="text-sm text-(--color-text-muted)">
                      {t("Choose a saved address for this order.", "এই অর্ডারের জন্য আগের একটি ঠিকানা বেছে নিন।")}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAddressForm(true)}
                    className="inline-flex min-h-[42px] w-full items-center justify-center rounded-full border border-(--color-primary) bg-(--color-primary-100) px-5 text-sm font-semibold text-(--color-primary) transition hover:bg-(--color-primary) hover:text-white sm:w-auto">
                    {t("Add New Address", "নতুন ঠিকানা দিন")}
                  </button>
                </div>

                <div className="grid gap-3 px-5 py-5">
                  {savedAddresses.map((address) => {
                    const addressLines = getAddressDisplayLines(address);
                    const checked = activeShippingAddress?.id === address.id;

                    return (
                      <label
                        key={address.id}
                        className={`flex cursor-pointer gap-3 rounded-[18px] border p-4 transition ${
                          checked
                            ? "border-(--color-primary) bg-(--color-primary-100)"
                            : "border-(--color-border) bg-(--color-bg) hover:border-(--color-primary)"
                        }`}>
                        <input
                          type="radio"
                          name="savedAddress"
                          checked={checked}
                          onChange={() => {
                            setSelectedAddressId(address.id);
                            setAddressValue(
                              shippingAddressToFormValue(address),
                            );
                          }}
                          className="mt-1 h-5 w-5 accent-(--color-primary)"
                        />
                        <span className="min-w-0 text-[15px] leading-7 text-(--color-dark)">
                          <span className="flex flex-wrap items-center gap-2">
                            <span className="font-semibold">
                              {addressLines.name}
                            </span>
                            {address.is_default ? (
                              <span className="rounded-full bg-[#eef6ef] px-2.5 py-0.5 text-xs font-semibold text-[#0d7a74]">
                                {t("Default", "নিয়মিত ঠিকানা")}
                              </span>
                            ) : null}
                          </span>
                          <span className="block">{addressLines.phone}</span>
                          <span className="block">
                            {addressLines.addressLine}
                          </span>
                          <span className="block text-(--color-text-muted)">
                            {addressLines.locationLine}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </section>
            ) : (
              <div className="space-y-4">
                <AddressDetailsForm
                  onValidityChange={setDeliveryReady}
                  value={addressValue}
                  onChange={setAddressValue}
                />
                {savedAddress ? (
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setShowAddressForm(false);
                        setSelectedAddressId(savedAddress.id);
                        setAddressValue(
                          shippingAddressToFormValue(savedAddress),
                        );
                      }}
                      className="inline-flex min-h-[46px] items-center justify-center rounded-full border border-(--color-border) bg-(--color-bg) px-5 text-sm font-semibold text-(--color-dark) transition hover:border-(--color-primary) hover:text-(--color-primary)">
                      {t("Use saved address instead", "আগের ঠিকানা ব্যবহার করুন")}
                    </button>
                  </div>
                ) : null}
              </div>
            )}

            {/* Cart Items */}
            <section className="overflow-hidden rounded-[22px] border border-(--color-border) bg-(--color-bg)">
              <div className="hidden grid-cols-[minmax(0,2fr)_0.6fr_0.5fr_0.6fr] items-center gap-4 bg-[#f4f6f8] px-5 py-3 text-sm font-semibold text-(--color-dark) md:grid">
                <span>{t("Product", "পণ্য")}</span>
                <span>{t("Price", "দাম")}</span>
                <span>{t("Qty", "পরিমাণ")}</span>
                <span>{t("Total", "মোট")}</span>
              </div>

              {hasKnownStockIssues ? (
                <div className="border-b border-[#f6ccd4] bg-[#fff7f8] px-5 py-4 text-sm text-(--color-danger)">
                  {stockIssues.some((issue) => issue.availableQuantity <= 0)
                    ? t("One or more checkout items are out of stock.", "কার্টের কিছু পণ্য এখন স্টকে নেই।")
                    : t("One or more checkout quantities are higher than current stock.", "কার্টে কিছু পণ্যের পরিমাণ স্টকের চেয়ে বেশি।")}
                </div>
              ) : isStockCheckError ? (
                <div className="border-b border-[#f7e2a7] bg-[#fff9e8] px-5 py-4 text-sm text-[#8a5c00]">
                  {t("Stock will be checked again before placing the order.", "অর্ডারের আগে পণ্যের মজুত আবার যাচাই করা হবে।")}
                </div>
              ) : null}

              {isLoading ? (
                <CheckoutCartItemsSkeleton />
              ) : items.length === 0 ? (
                <div className="flex min-h-[160px] flex-col items-center justify-center gap-3 text-(--color-text-muted)">
                  <p className="text-sm font-medium">{t("Your cart is empty.", "আপনার কার্টে কোনো পণ্য নেই।")}</p>
                  <Link
                    href={ROUTES.SHOP}
                    className="text-sm font-semibold text-(--color-primary) hover:underline">
                    {t("Go shopping →", "কেনাকাটা করুন →")}
                  </Link>
                </div>
              ) : (
                <div className="divide-y divide-(--color-border)">
                  {quotedItems.map((item) => (
                    <CheckoutItemRow
                      key={item.id}
                      item={item}
                      checkedStockQuantity={checkedStockQuantityById.get(
                        item.stock.id,
                      )}
                    />
                  ))}
                </div>
              )}

              <div className="h-3 bg-(--color-bg)" />
            </section>

            {/* Payment Method */}
            <section className="overflow-hidden rounded-[22px] border border-(--color-border) bg-(--color-bg)">
              <div className="border-b border-(--color-border) bg-[#f4f6f8] px-5 py-4">
                <h2 className="text-base font-semibold tracking-[-0.02em] text-(--color-dark)">
                  {t("Payment method", "টাকা পরিশোধের পদ্ধতি")}
                </h2>
              </div>

              <div className="divide-y divide-(--color-border) px-5 py-2">
                {paymentOptions.map((option) => {
                  const checked = option.id === paymentId;
                  return (
                    <label
                      key={option.id}
                      className={`flex flex-wrap items-center gap-3 rounded-[14px] px-3 py-3.5 transition sm:flex-nowrap ${
                        checked
                          ? "bg-(--color-primary-100)"
                          : "hover:bg-[#f8f9fb]"
                      }`}>
                      <input
                        type="radio"
                        name="payment"
                        checked={checked}
                        onChange={() => setPaymentId(option.id)}
                        className="sr-only"
                      />

                      {/* Custom radio circle — LEFT of logo */}
                      <div
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition ${
                          checked
                            ? "border-(--color-primary) bg-(--color-primary)"
                            : "border-(--color-border) bg-white"
                        }`}>
                        {checked && (
                          <div className="h-2 w-2 rounded-full bg-white" />
                        )}
                      </div>

                      {/* Logo box */}
                      <div
                        className={`flex h-13 w-13 shrink-0 items-center justify-center overflow-hidden rounded-[10px] border transition ${
                          checked
                            ? "border-(--color-primary) bg-(--color-primary-100)"
                            : "border-(--color-border) bg-[#f8f9fb]"
                        }`}>
                        <Image
                          src={option.logo}
                          alt=""
                          width={40}
                          height={40}
                          className="h-9 w-9 object-contain"
                        />
                      </div>

                      {/* Label */}
                      <span
                        className={`flex-1 text-[15px] font-medium tracking-[-0.01em] transition ${
                          checked
                            ? "text-(--color-primary)"
                            : "text-(--color-dark)"
                        }`}>
                        {t(option.label, "পণ্য হাতে পেয়ে টাকা দিন")}
                      </span>

                      {/* Chevron */}
                      <FiChevronRight
                        size={18}
                        className={
                          checked
                            ? "text-(--color-primary)"
                            : "text-(--color-text-muted)"
                        }
                      />
                    </label>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Order Summary sidebar */}
          <aside className="h-fit rounded-[22px] border border-(--color-border) bg-(--color-bg) p-4.5 max-sm:p-4 xl:sticky xl:top-16">
            <div className="mb-5 rounded-full bg-[#eef6ef] px-4.5 py-3 text-sm font-semibold text-(--color-dark)">
              <span className="text-(--color-primary)">{t("Delivery Charge:", "ডেলিভারি খরচ:")}</span>{" "}
              <span className="text-[#0d7a74]">
                {quoteReady ? formatPrice(totalShippingFee) : t("Complete delivery details", "ডেলিভারির ঠিকানা দিন")}
              </span>
            </div>

            <div className="rounded-[20px] border border-(--color-border) p-4.5 max-sm:p-4">
              <h2 className="text-base font-semibold tracking-[-0.02em] text-(--color-dark)">
                {t("Order Summary", "অর্ডারের হিসাব")}
              </h2>

              <div className="mt-6 space-y-4 text-sm">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-(--color-text-muted)">{t("Sub-Total", "পণ্যের দাম")}</span>
                  <span className="font-medium text-(--color-dark)">
                    {formatPrice(subtotal)}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-(--color-text-muted)">
                    {t("Delivery Charge", "ডেলিভারি খরচ")}
                  </span>
                  <span className="font-medium text-(--color-dark)">
                    {quoteReady ? formatPrice(totalShippingFee) : t("Pending verification", "যাচাইয়ের অপেক্ষায়")}
                  </span>
                </div>
                <div className="border-t border-(--color-border) pt-5">
                  <div className="flex items-center justify-between gap-4">
                    <span className="text-sm font-semibold text-(--color-dark)">
                      {t("Total", "মোট")}
                    </span>
                    <span className="text-base font-bold text-(--color-dark)">
                      {quoteReady ? formatPrice(total) : t("Pending verification", "যাচাইয়ের অপেক্ষায়")}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-7 space-y-3">
              <p role="status" aria-atomic="true" lang={locale} className="break-words text-sm">
                {orderSubmitStatus === "loading" ? t("Placing your order…", "আপনার অর্ডার পাঠানো হচ্ছে…") : orderSubmitStatus === "success" ? orderSubmitMessage : ""}
              </p>
              {quoteLoading ? <p role="status" className="text-sm">{t("Verifying prices and delivery…", "দাম ও ডেলিভারি যাচাই হচ্ছে…")}</p> : null}
              {quoteError && canQuote ? <div role="alert" className="text-sm text-red-700"><p>{t("We could not verify your checkout total or delivery address.", "মোট দাম বা ডেলিভারির ঠিকানা যাচাই করা যায়নি।")}</p><button type="button" className="mt-2 underline" onClick={() => void retryQuote()}>{t("Retry checkout verification", "আবার যাচাই করুন")}</button></div> : null}
              <button
                type="button"
                ref={submitButton}
                onClick={handlePlaceOrder}
                disabled={
                  orderSubmitStatus === "loading" || orderSubmitStatus === "success" || (!recoveryRequest && (items.length === 0 ||
                  isLoading ||
                  isSubmitting ||
                  isCheckingStockBeforeSubmit ||
                  hasKnownStockIssues || !quoteReady))
                }
                className="flex min-h-[54px] w-full items-center justify-center rounded-full bg-(--color-primary) px-6 text-sm font-semibold text-white transition hover:bg-(--color-primary-dark) disabled:opacity-50 disabled:cursor-not-allowed">
                <FiShoppingBag className="mr-2" />
                {isSubmitting || isCheckingStockBeforeSubmit
                  ? t("Placing order...", "অর্ডার পাঠানো হচ্ছে…")
                  : recoveryRequest ? t("Retry previous order", "আগের অর্ডারটি আবার চেষ্টা করুন") : t("Place order", "অর্ডার করুন")}
              </button>

              <Link
                href={ROUTES.CART}
                className="flex min-h-[54px] items-center justify-center rounded-full border border-(--color-primary) bg-(--color-primary-100) px-6 text-sm font-semibold text-(--color-primary) transition hover:bg-(--color-primary) hover:text-(--color-bg)">
                {t("Back to cart", "কার্টে ফিরুন")}
                <FiChevronRight className="ml-2" />
              </Link>
            </div>

            {/* Trust Signals */}
            <div className="mt-5 rounded-[16px] border border-(--color-border) bg-[#f8fafc] px-4 py-4">
              <div className="flex items-center gap-2 mb-3">
                <FiLock size={14} className="text-(--color-primary) shrink-0" />
                <span className="text-xs font-semibold text-(--color-dark)">{t("Secure Checkout", "নিরাপদ অর্ডার")}</span>
              </div>
              <div className="space-y-2 text-xs text-(--color-text-muted) leading-5">
                <p>{t("Your connection is protected with HTTPS.", "সংযোগটি এইচটিটিপিএস দিয়ে সুরক্ষিত।")}</p>
                <p>{t("Cash on delivery — no card details needed.", "পণ্য হাতে পেয়ে টাকা দিন। কার্ডের তথ্য লাগবে না।")}</p>
                <p>{t("Review the product and store return policy before ordering.", "অর্ডারের আগে পণ্য ও দোকানের ফেরতের শর্ত দেখে নিন।")}</p>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {[
                  "/images/payment/cod.png",
                ].map((logo) => (
                  <div key={logo} className="flex h-7 w-14 items-center justify-center rounded-md border border-(--color-border) bg-white px-1">
                    <Image src={logo} alt="payment method" width={44} height={24} className="h-5 w-auto object-contain" />
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </div>
      <ServiceHighlights />
    </section>
  );
}
