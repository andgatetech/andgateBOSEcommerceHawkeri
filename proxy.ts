import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { storeSlugFromHostname } from "@/lib/storeHostname";

export const runtime = "edge";

const isDev = process.env.NODE_ENV === "development";

function originFromEnv(value: string | undefined): string | null {
  if (!value) return null;

  try {
    return new URL(value).origin;
  } catch {
    return null;
  }
}

const apiOrigin = originFromEnv(process.env.NEXT_PUBLIC_API_URL);
const imageOrigin = originFromEnv(process.env.NEXT_PUBLIC_IMAGE_BASE_URL);

function cspSources(...sources: Array<string | null | undefined>) {
  return Array.from(new Set(sources.filter(Boolean))).join(" ");
}

export default function proxy(request: NextRequest) {
  const nonce = btoa(crypto.randomUUID());

  // React requires 'unsafe-eval' in dev mode for stack trace reconstruction.
  // It is never used in production — safe to gate on NODE_ENV.
  const scriptSrc = isDev
    ? `script-src 'self' 'nonce-${nonce}' 'unsafe-eval' https://accounts.google.com https://connect.facebook.net`
    : `script-src 'self' 'nonce-${nonce}' https://accounts.google.com https://connect.facebook.net`;

  const imageSources = cspSources("'self'", "data:", "blob:", "https://api.andgatepos.com", "https://www.facebook.com", imageOrigin);
  const connectSources = cspSources(
    "'self'",
    "https://api.andgatepos.com",
    "https://accounts.google.com",
    "https://www.facebook.com",
    apiOrigin,
    imageOrigin,
  );

  const csp = [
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

  // x-nonce on the REQUEST lets Next.js App Router apply the nonce to its
  // own generated inline scripts (RSC payloads, chunk bootstrap, etc.)
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  const response = NextResponse.next({
    request: { headers: requestHeaders },
  });

  // A platform subdomain is a storefront alias, not a separate deployment.
  // Rewrite only the root document so existing marketplace routes and direct
  // /store/{slug} URLs remain unchanged while `slug.hawkeri.com` opens that
  // store's existing storefront page.
  // Prefer the forwarded host because the production Nginx proxy preserves
  // the original hostname there; local Next requests may only expose Host.
  const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  const requestHost = forwardedHost || request.headers.get("host") || request.nextUrl.hostname;
  const storeSlug = storeSlugFromHostname(requestHost.split(":")[0]);
  if (storeSlug && request.nextUrl.pathname === "/") {
    const storefrontUrl = request.nextUrl.clone();
    storefrontUrl.pathname = `/store/${encodeURIComponent(storeSlug)}`;
    const storefrontResponse = NextResponse.rewrite(storefrontUrl, {
      request: { headers: requestHeaders },
    });
    storefrontResponse.headers.set("Content-Security-Policy", csp);
    storefrontResponse.headers.set("X-Hawkeri-Store", storeSlug);
    return storefrontResponse;
  }

  response.headers.set("Content-Security-Policy", csp);

  return response;
}

// Run on all page routes. Skip Next.js internals, static assets, and prefetch
// requests — those don't need a per-request nonce.
export const config = {
  matcher: [
    {
      source:
        "/((?!_next/static|_next/image|favicon\\.ico|images|svg|data).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
