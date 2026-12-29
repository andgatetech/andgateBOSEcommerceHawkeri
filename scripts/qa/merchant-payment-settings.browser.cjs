const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "../../../pos-frontend/andgateBOSWeb/node_modules/playwright");
const assert = require("node:assert/strict");
const base = process.env.UX_BASE_URL || "http://127.0.0.1:3041";
(async () => {
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext({viewport:{width:390,height:800},serviceWorkers:"block"});
    await ctx.addCookies([{name:"hawkeri-language",value:"en",url:base}]);
    const store = {id:441,store_name:"Fixture",slug:"fixture",payment_settings_legacy_conflict:true,payment_settings:{cash_on_delivery:true,digital_payment:false}};
    let saved;
    await ctx.route("**/api/ecommerce/**",async route => {
      const req = route.request();
      const path = new URL(req.url()).pathname;
      let data = {items:[]};
      if (path.endsWith("/auth/me")) data = {user:{id:7,name:"Merchant",email:"fixture@example.test"},expires_at:"2099-01-01T00:00:00Z"};
      else if (path.endsWith("/merchant/stores")) data = {items:[store]};
      else if (req.method()==="PATCH" && path.endsWith("/merchant/stores/441")) {
        saved = req.postDataJSON();
        data = store;
      }
      await route.fulfill({json:{success:true,data}});
    });
    const page = await ctx.newPage();
    await page.goto(base+"/merchant/stores/441/settings");
    await page.getByText("Customers pay cash on delivery.").waitFor();
    await page.getByText("Older payment preferences do not apply to checkout.").waitFor();
    assert.equal(await page.locator('input[name="digital_payment"],input[name="cash_on_delivery"]').count(),0);
    await page.getByLabel("District",{exact:true}).fill("Dhaka");
    await page.getByRole("button",{name:"Save settings"}).click();
    await page.getByText("Settings saved.").waitFor();
    assert.equal(saved.district,"Dhaka");
    assert.equal("payment_settings" in saved,false);
    console.log("PASS merchant sees actual COD checkout and legacy warning; unrelated edit sends no payment settings");
  } finally {
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1});
