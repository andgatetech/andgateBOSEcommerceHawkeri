const MERCHANT_HOST = "merchant.hawkeri.com";

/** Returns true when a request is being served on the dedicated merchant host. */
export function isMerchantHost(hostname: string | null | undefined): boolean {
  return (hostname ?? "").trim().toLowerCase().replace(/:\d+$/, "").replace(/\.$/, "") === MERCHANT_HOST;
}

