import { childSitemap } from "@/lib/sitemap";

export const revalidate = 3600;
export async function GET(_request: Request, context: { params: Promise<{file: string}> }) {
  return childSitemap((await context.params).file);
}
