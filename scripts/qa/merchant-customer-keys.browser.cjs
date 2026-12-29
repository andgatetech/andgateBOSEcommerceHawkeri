const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "../../../pos-frontend/andgateBOSWeb/node_modules/playwright");
const assert = require("node:assert/strict");
const base = process.env.UX_BASE_URL || "http://127.0.0.1:3041";

(async () => {
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({serviceWorkers:"block"});
    const ids = ["100","shopper-100","contact-153b52bc-f51f-46ad-b6de-69e702affc15"];
    const writes = [];
    await ctx.route("**/api/ecommerce/**",async route => {
      const req = route.request();
      const path = new URL(req.url()).pathname;
      let data = {items:[]};
      if (path.endsWith("/auth/me")) data = {user:{id:7,name:"Merchant"},expires_at:"2099-01-01T00:00:00Z"};
      if (path.endsWith("/merchant/stores")) data={items:[{id:441,store_name:"Fixture",slug:"fixture"}]};
      if (path.includes("/customers/")) {
        const id = path.split("/").pop();
        if (!ids.includes(id)) return route.fulfill({status:404,json:{message:"Unknown customer"}});
        if (req.method()==="PATCH") writes.push(id);
        data = {id,name:"Customer "+id,orders:[]};
      }
      await route.fulfill({json:{success:true,data}});
    });
    const page = await ctx.newPage();
    for (const id of ids) {
      await page.goto(base+"/merchant/stores/441/customers/"+id,{waitUntil:"domcontentloaded",timeout:120000});
      await page.getByRole("heading",{name:"Customer "+id,exact:true}).waitFor({timeout:12000});
      await page.getByLabel("Private notes").fill("Fixture note");
      await page.getByRole("button",{name:"Save customer"}).click();
      await page.getByText("Customer updated.").waitFor();
    }
    assert.deepEqual(writes,ids);
    console.log("PASS legacy POS, shopper and local contact keys open and save through the same store path");
  } finally {
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1});
