import { randomBytes } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { isMerchantHost } from "@/lib/merchantHost";
import { storeSlugFromHostname } from "@/lib/storeHostname";

const isDev = process.env.NODE_ENV === "development";

function originFromEnv(value: string | undefined): string | null {
  if (!value) return null;

  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.origin : null;
  } catch {
    return null;
  }
}

const apiOrigin = originFromEnv(process.env.NEXT_PUBLIC_API_URL);
const imageOrigin = originFromEnv(process.env.NEXT_PUBLIC_IMAGE_BASE_URL);

function cspSources(...sources: Array<string | null | undefined>) {
  return Array.from(new Set(sources.filter(Boolean))).join(" ");
}

function checkoutPolicy(nonce: string) {
  // React requires 'unsafe-eval' in dev mode for stack trace reconstruction.
  // It is never used in production — safe to gate on NODE_ENV.
  const scriptSrc = isDev
    ? `script-src 'self' 'nonce-${nonce}' 'unsafe-eval' https://accounts.google.com https://connect.facebook.net`
    : `script-src 'self' 'nonce-${nonce}' https://accounts.google.com https://connect.facebook.net`;

  const imageSources = cspSources("'self'", "data:", "blob:", "https://api.andgatebos.com", "https://www.facebook.com", imageOrigin);
  const connectSources = cspSources(
    "'self'",
    "https://api.andgatebos.com",
    "https://accounts.google.com",
    "https://www.facebook.com",
    apiOrigin,
    imageOrigin,
  );

  return [
    "default-src 'self'",
    "base-uri 'self'",
    "frame-ancestors 'none'",
    "frame-src https://accounts.google.com",
    "object-src 'none'",
    scriptSrc,
    // 'unsafe-inline' kept — React style={{}} props produce HTML style="" attributes which cannot be nonced
    "style-src 'self' 'unsafe-inline'",
    `img-src ${imageSources}`,
    "font-src 'self' data:",
    `connect-src ${connectSources}`,
    "worker-src 'self'",
    "manifest-src 'self'",
    "media-src 'self'",
  ].join("; ");
}

export function proxy(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.delete("x-hawkeri-surface");
  headers.delete("x-nonce");
  headers.delete("content-security-policy");
  const forwardedHost = headers.get("x-forwarded-host")?.split(",", 1)[0].trim();
  const host = headers.get("host") ?? request.nextUrl.hostname;
  const merchant = isMerchantHost(host) || isMerchantHost(forwardedHost);
  if (merchant) headers.set("x-hawkeri-surface", "merchant");

  if (request.nextUrl.pathname.toLowerCase() === "/checkout") {
    const nonce = randomBytes(16).toString("base64");
    const policy = checkoutPolicy(nonce);
    headers.set("x-nonce", nonce);
    headers.set("content-security-policy", policy);
    const response = NextResponse.next({ request: { headers } });
    response.headers.set("Content-Security-Policy", policy);
    response.headers.set("Cache-Control", "private, no-store");
    return response;
  }

  if (request.nextUrl.pathname === "/") {
    const slug = storeSlugFromHostname((forwardedHost || host).split(":")[0]);
    const pathname = merchant ? "/merchant" : slug ? `/store/${encodeURIComponent(slug)}` : null;
    if (pathname) {
      const target = request.nextUrl.clone();
      target.pathname = pathname;
      const response = NextResponse.rewrite(target, { request: { headers } });
      if (!merchant && slug) response.headers.set("X-Hawkeri-Store", slug);
      return response;
    }
  }
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: [
    "/((?!api/|_next/|images/|fonts/|svg/|favicon\\.ico|sitemap\\.xml|sitemaps/|robots\\.txt|manifest\\.webmanifest|sw\\.js).*)",
  ],
};
