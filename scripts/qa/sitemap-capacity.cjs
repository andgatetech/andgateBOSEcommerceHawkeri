// Run from the project root. Uses the actual sitemap generator with an in-memory catalog.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const ts = require("typescript");
const paths = { CATEGORIES: "/categories", BRANDS: "/brands", STORES: "/stores", PRODUCTS: "/products" };
const origin = "https://fixture.example";
async function exercise(counts, expectIndex = false, suffix = "") {
  const requests = new Map();
  const dependencies = {
    "@/config/apiRoutes": {API_ROUTES:{ECOMMERCE_CATALOG:paths}},
    "@/config/routes": {PUBLIC_ROUTES:["/", "/login", "/register", "/product"]},
    "@/lib/seo-pages": {seoPages:[{slug:"guide"}]},
    "@/lib/site": {SITE_URL:origin},
    "@/lib/serverFetch": {serverFetchJson: async (path, {page, per_page}) => {
      assert.equal(per_page,100);
      const total = counts[path] || 0;
      const pages = requests.get(path) || [];
      assert(!pages.includes(page));
      pages.push(page);
      requests.set(path,pages);
      const items = Array.from({length:Math.min(per_page, Math.max(0,total-(page-1)*per_page))},
        (_,i) => ({slug:String(i+(page-1)*per_page)+suffix}));
      return {data:{items,pagination:{last_page:Math.max(1,Math.ceil(total/per_page))}}};
    }},
  };
  const source = fs.readFileSync("src/lib/sitemap.ts","utf8");
  const js = ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  const exports = {};
  vm.runInNewContext(js,{exports, require:id=>dependencies[id],Date,Map,Response,Buffer});
  const locations = xml => [...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map(match => match[1]);
  const root = await (await exports.rootSitemap()).text();
  assert.equal(root.includes("<sitemapindex "), expectIndex);
  for (const [path, pages] of requests) assert.equal(pages.length, Math.max(1, Math.ceil((counts[path] || 0)/100)));
  const documents = [];
  if (expectIndex) {
    for (const child of locations(root)) {
      const link = new URL(child);
      assert.equal(link.origin, origin);
      assert(link.pathname.startsWith("/sitemaps/"));
      requests.clear();
      const response = await exports.childSitemap(link.pathname.split("/").at(-1));
      assert.equal(response.status, 200);
      documents.push(await response.text());
      assert(requests.size <= 1);
    }
    assert.equal((await exports.childSitemap("bad.xml")).status, 404);
    requests.clear();
    assert.equal((await exports.childSitemap("product-999.xml")).status, 404);
  } else documents.push(root);
  const urls = new Set();
  for (const xml of documents) {
    assert(Buffer.byteLength(xml) <= 50 * 1024 * 1024);
    const entries = locations(xml);
    assert(entries.length <= 50000);
    for (const url of entries) {
      assert(!urls.has(url));
      assert(url.startsWith(origin + "/") || url === origin);
      urls.add(url);
    }
  }
  for (const path of ["", "/product", "/shopping-guides-bangladesh", "/guide"]) assert(urls.delete(origin + path));
  const families = {"/categories":"category", "/brands":"brand", "/stores":"store", "/products":"product"};
  for (const [path, count] of Object.entries(counts)) {
    for (let i = 0; i < count; i++) assert(urls.delete(origin + "/" + families[path] + "/" + i + suffix));
  }
  assert.equal(urls.size, 0);
  const total = Object.values(counts).reduce((sum,count)=>sum+count,4);
  console.log("PASS", total, "eligible URLs retrieved exactly once across", documents.length, "bounded documents");
}
(async () => {
  await exercise({});
  await exercise({"/categories":101,"/brands":100,"/stores":201,"/products":12050});
  await exercise({"/products":49996});
  await exercise({"/categories":750,"/brands":2000,"/stores":1500,"/products":50100}, true);
  await exercise({"/products":29000}, true, "x".repeat(1750));
})().catch(error=>{console.error(error);process.exitCode=1;});
