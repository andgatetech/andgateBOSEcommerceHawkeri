const PLATFORM_DOMAIN = "hawkeri.com";

const RESERVED_SUBDOMAINS = new Set([
  "www",
  "merchant",
  "api",
  "admin",
  "mail",
  "support",
  "help",
  "cdn",
  "status",
]);

/**
 * Returns the normalized store slug for a first-level Hawkeri subdomain.
 * Hostnames are input-controlled, so this deliberately rejects nested hosts,
 * reserved platform names and invalid slug characters.
 */
export function storeSlugFromHostname(hostname: string | null | undefined): string | null {
  const host = hostname?.trim().toLowerCase().replace(/\.$/, "") ?? "";
  const suffix = `.${PLATFORM_DOMAIN}`;

  if (!host.endsWith(suffix)) return null;

  const subdomain = host.slice(0, -suffix.length);
  if (!subdomain || subdomain.includes(".")) return null;
  if (RESERVED_SUBDOMAINS.has(subdomain)) return null;
  if (!/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(subdomain)) return null;

  return subdomain;
}

export function isHawkeriPlatformHostname(hostname: string | null | undefined): boolean {
  const host = hostname?.trim().toLowerCase().replace(/\.$/, "") ?? "";
  return host === PLATFORM_DOMAIN || host === `www.${PLATFORM_DOMAIN}`;
}
