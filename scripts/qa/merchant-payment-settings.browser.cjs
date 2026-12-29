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
    let previewFails = false;
    await ctx.route("**/api/ecommerce/**",async route => {
      const req = route.request();
      const path = new URL(req.url()).pathname;
      let data = {items:[]};
      if (path.endsWith("/auth/me")) data = {user:{id:7,name:"Merchant",email:"fixture@example.test"},expires_at:"2099-01-01T00:00:00Z"};
      else if (path.endsWith("/merchant/stores")) data = {items:[store]};
      else if (path.endsWith("/accounting-preview")) {
        if (previewFails) return route.fulfill({status:503,json:{message:"Unavailable"}});
        data = {sales_total:32.5,paid_total:12.5,outstanding_total:20,reconciliation_review_count:2};
      }
      else if (req.method()==="PATCH" && path.endsWith("/merchant/stores/441")) {
        saved = req.postDataJSON();
        data = store;
      }
      await route.fulfill({json:{success:true,data}});
    });
    const page = await ctx.newPage();
    await page.goto(base+"/merchant/stores/441/settings",{waitUntil:"domcontentloaded",timeout:120000});
    await page.getByText("Customers pay cash on delivery.").waitFor();
    await page.getByText("Older payment preferences do not apply to checkout.").waitFor();
    assert.equal(await page.locator('input[name="digital_payment"],input[name="cash_on_delivery"]').count(),0);
    await page.getByLabel("District",{exact:true}).fill("Dhaka");
    await page.getByRole("button",{name:"Save settings"}).click();
    await page.getByText("Settings saved.").waitFor();
    assert.equal(saved.district,"Dhaka");
    assert.equal("payment_settings" in saved,false);
    await page.goto(base+"/merchant/stores/441/accounting-preview",{waitUntil:"domcontentloaded",timeout:120000});
    await page.getByText(/Orders requiring finance review: 2/).waitFor();
    assert.deepEqual(await page.locator("dd").allTextContents(), [32.5,12.5,20].map(value=>
      new Intl.NumberFormat("en-BD",{style:"currency",currency:"BDT",minimumFractionDigits:2,maximumFractionDigits:2}).format(value)));
    previewFails = true;
    await page.reload({waitUntil:"domcontentloaded"});
    await page.getByRole("alert").filter({hasText:"Could not load this store’s totals."}).waitFor();
    assert.equal(await page.locator("dd").count(),0);
    console.log("PASS accounting preview identifies excluded review orders and avoids zero balances on failure");
    console.log("PASS merchant sees actual COD checkout and legacy warning; unrelated edit sends no payment settings");
  } finally {
    await browser.close();
  }
})().catch(error=>{console.error(error);process.exitCode=1});
