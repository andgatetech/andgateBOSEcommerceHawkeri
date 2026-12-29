import type { MetadataRoute } from "next";
import { API_ROUTES } from "@/config/apiRoutes";
import { PUBLIC_ROUTES } from "@/config/routes";
import { seoPages } from "@/lib/seo-pages";
import { serverFetchJson } from "@/lib/serverFetch";
import { SITE_URL } from "@/lib/site";
import type { PaginatedResponse } from "@/types";

const HEADER = '<?xml version="1.0" encoding="UTF-8"?>';
const NS = 'http://www.sitemaps.org/schemas/sitemap/0.9';
const OPEN = HEADER + '<urlset xmlns="' + NS + '">';
const CLOSE = '</urlset>';
const MAX_URLS = 50000;
const MAX_BYTES = 50 * 1024 * 1024;

const staticRoutes = PUBLIC_ROUTES.filter((route) => !["/login", "/register"].includes(route));

function absoluteUrl(path: string) {
  return `${SITE_URL}${path === "/" ? "" : path}`;
}

async function getItems<T>(path: string, perPage: number): Promise<T[]> {
  const first = await serverFetchJson<PaginatedResponse<T>>(path, { page: 1, per_page: Math.min(perPage, 100) }, { revalidate: 3600, timeout: 20000 });
  const items = [...first.data.items];
  const pages = first.data.pagination.last_page;
  for (let start = 2; start <= pages; start += 4) {
    const batch = await Promise.all(Array.from({ length: Math.min(4, pages - start + 1) }, (_, index) =>
      serverFetchJson<PaginatedResponse<T>>(path, { page: start + index, per_page: Math.min(perPage, 100) }, { revalidate: 3600, timeout: 20000 })));
    for (const response of batch) items.push(...response.data.items);
  }
  return items;
}

type Entry = MetadataRoute.Sitemap[number];
const families = ["static", "category", "brand", "store", "product"] as const;
type Family = typeof families[number];

async function entriesFor(family: Family): Promise<Entry[]> {
  if (family === "static") {
    const now = new Date();
    return [
      ...staticRoutes.map(route => ({
        url: absoluteUrl(route), lastModified: now, changeFrequency: route === "/" ? "daily" as const : "weekly" as const,
        priority: route === "/" ? 1 : 0.7,
      })),
      { url: absoluteUrl("/shopping-guides-bangladesh"), lastModified: now, changeFrequency: "weekly", priority: 0.84 },
      ...seoPages.map(page => ({url: absoluteUrl(`/${page.slug}`), lastModified: now, changeFrequency: "weekly" as const, priority: 0.82})),
    ];
  }
  const catalog = API_ROUTES.ECOMMERCE_CATALOG;
  const paths = { category: catalog.CATEGORIES, brand: catalog.BRANDS, store: catalog.STORES, product: catalog.PRODUCTS };
  const items = await getItems<{slug: string; updated_at?: string}>(paths[family], 100);
  return items.map(item => ({
    url: absoluteUrl(`/${family}/${item.slug}`),
    lastModified: (family === "category" || family === "brand") && item.updated_at ? new Date(item.updated_at) : undefined,
    changeFrequency: family === "product" ? "daily" : "weekly",
    priority: family === "product" ? 0.8 : family === "category" ? 0.7 : 0.6,
  }));
}

function escapeXml(text: string) {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

async function chunksFor(family: Family) {
  const rows = new Map((await entriesFor(family)).map(entry => [entry.url, entry]));
  const chunks: {body: string; count: number; bytes: number}[] = [];
  const overhead = Buffer.byteLength(OPEN + CLOSE);
  for (const url of [...rows.keys()].sort()) {
    const entry = rows.get(url)!;
    const modified = entry.lastModified ? `<lastmod>${new Date(entry.lastModified).toISOString()}</lastmod>` : "";
    const xml = `<url><loc>${escapeXml(url)}</loc>${modified}<changefreq>${entry.changeFrequency}</changefreq><priority>${entry.priority}</priority></url>`;
    const size = Buffer.byteLength(xml);
    if (overhead + size > MAX_BYTES) throw new Error("Sitemap entry exceeds XML size limit");
    let chunk = chunks.at(-1);
    if (!chunk || chunk.count >= MAX_URLS || overhead + chunk.bytes + size > MAX_BYTES) {
      chunk = {body: "", count: 0, bytes: 0};
      chunks.push(chunk);
    }
    chunk.body += xml;
    chunk.count++;
    chunk.bytes += size;
  }
  return chunks;
}

function xmlResponse(body: string) {
  return new Response(body, {headers: {"Content-Type": "application/xml; charset=utf-8"}});
}

export async function rootSitemap() {
  const groups = await Promise.all(families.map(chunksFor));
  const chunks = groups.flat();
  const count = chunks.reduce((total, chunk) => total + chunk.count, 0);
  const size = chunks.reduce((total, chunk) => total + chunk.bytes, Buffer.byteLength(OPEN + CLOSE));
  if (count <= MAX_URLS && size <= MAX_BYTES) {
    return xmlResponse(OPEN + chunks.map(chunk => chunk.body).join("") + CLOSE);
  }
  const children = groups.flatMap((group, i) => group.map((_, j) =>
    `<sitemap><loc>${escapeXml(absoluteUrl(`/sitemaps/${families[i]}-${j + 1}.xml`))}</loc></sitemap>`));
  return xmlResponse(HEADER + `<sitemapindex xmlns="${NS}">` + children.join("") + "</sitemapindex>");
}

export async function childSitemap(file: string) {
  const match = /^(static|category|brand|store|product)-([1-9][0-9]*)\.xml$/.exec(file);
  const chunk = match && (await chunksFor(match[1] as Family))[Number(match[2]) - 1];
  return chunk ? xmlResponse(OPEN + chunk.body + CLOSE) : new Response(null, {status: 404});
}
