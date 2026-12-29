// Run from the project root. Uses the actual sitemap generator with an in-memory catalog.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const ts = require("typescript");
const paths = { CATEGORIES: "/categories", BRANDS: "/brands", STORES: "/stores", PRODUCTS: "/products" };
const origin = "https://fixture.example";
async function exercise(counts) {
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
        (_,i) => ({slug:String(i+(page-1)*per_page)}));
      return {data:{items,pagination:{last_page:Math.max(1,Math.ceil(total/per_page))}}};
    }},
  };
  const source = fs.readFileSync("src/app/sitemap.ts","utf8");
  const js = ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  const exports = {};
  vm.runInNewContext(js,{exports, require:id=>dependencies[id],Date,Map});
  const result = await exports.default();
  const urls = result.map(entry=>entry.url);
  assert.equal(new Set(urls).size,urls.length);
  assert(urls.every(url=>new URL(url).origin===origin));
  assert(!urls.includes(origin+"/login") && !urls.includes(origin+"/register"));
  for (const [path, pages] of requests) assert.equal(pages.length, Math.max(1, Math.ceil((counts[path] || 0)/100)));
  const expected = Object.values(counts).reduce((sum,count)=>sum+count,4);
  assert.equal(urls.length,expected);
  console.log("PASS",urls.length,"eligible URLs;", [...requests].map(([key,pages])=>key+"="+pages.length).join(" "), "pages fetched");
}
(async () => {
  await exercise({});
  await exercise({"/categories":101,"/brands":100,"/stores":201,"/products":12050});
  await exercise({"/categories":750,"/brands":2000,"/stores":1500,"/products":40000});
  await assert.rejects(exercise({"/products":45100}), /requires splitting/);
  console.log("PASS existing per-family pagination limit");
})().catch(error=>{console.error(error);process.exitCode=1;});
