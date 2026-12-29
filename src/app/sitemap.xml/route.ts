import { rootSitemap } from "@/lib/sitemap";

export const revalidate = 3600;
export const dynamic = "force-static";
export const GET = rootSitemap;
