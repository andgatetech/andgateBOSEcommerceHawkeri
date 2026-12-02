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
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)",
  ],
};
