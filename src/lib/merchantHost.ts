const MERCHANT_HOST = "merchant.hawkeri.com";

/** Returns true when a request is being served on the dedicated merchant host. */
export function isMerchantHost(hostname: string | null | undefined): boolean {
  return (hostname ?? "").trim().toLowerCase().replace(/:\d+$/, "").replace(/\.$/, "") === MERCHANT_HOST;
}

export function isMerchantRequest(requestHeaders: Headers): boolean {
  return isMerchantHost(requestHeaders.get("host")) ||
    isMerchantHost(requestHeaders.get("x-forwarded-host")) ||
    requestHeaders.get("x-hawkeri-surface") === "merchant";
}

