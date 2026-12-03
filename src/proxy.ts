import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { PROTECTED_ROUTES, AUTH_ROUTES } from "@/config/routes";

export function proxy(request: NextRequest) {
  void PROTECTED_ROUTES;
  void AUTH_ROUTES;
  const host = request.headers.get("host")?.split(":")[0].toLowerCase();
  if (host === "merchant.hawkeri.com" && request.nextUrl.pathname === "/") {
    const url = request.nextUrl.clone();
    url.pathname = "/merchant";
    const forwardedHost = request.headers.get("x-forwarded-host")?.split(",", 1)[0].trim() || host;
    const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",", 1)[0].trim();
    if (forwardedHost) {
      url.host = forwardedHost;
      url.port = "";
    }
    if (forwardedProto === "http" || forwardedProto === "https") {
      url.protocol = `${forwardedProto}:`;
    }
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-hawkeri-surface", "merchant");
    return NextResponse.rewrite(url, { request: { headers: requestHeaders } });
  }

  if (host === "merchant.hawkeri.com") {
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set("x-hawkeri-surface", "merchant");
    return NextResponse.next({ request: { headers: requestHeaders } });
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)",
  ],
};
