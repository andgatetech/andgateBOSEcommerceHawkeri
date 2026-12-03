const MERCHANT_HOST = "merchant.hawkeri.com";

/** Returns true when a request is being served on the dedicated merchant host. */
export function isMerchantHost(hostname: string | null | undefined): boolean {
  const normalized = (hostname ?? "").split(",", 1)[0].trim().toLowerCase().replace(/:\d+$/, "").replace(/\.$/, "");
  return normalized === MERCHANT_HOST || normalized.startsWith(`${MERCHANT_HOST}:`);
}

export function isMerchantRequest(requestHeaders: Headers): boolean {
  return isMerchantHost(requestHeaders.get("host")) ||
    isMerchantHost(requestHeaders.get("x-forwarded-host")) ||
    isMerchantHost(requestHeaders.get("x-original-host")) ||
    isMerchantHost(requestHeaders.get("x-forwarded-server")) ||
    requestHeaders.get("x-hawkeri-surface") === "merchant";
}

