const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "../../../pos-frontend/andgateBOSWeb/node_modules/playwright");
const assert = require("node:assert/strict");
const base = process.env.UX_BASE_URL || "http://127.0.0.1:3041";
const { hostname } = new URL(base);
assert(["localhost", "127.0.0.1"].includes(hostname), "This test needs a local app.");

(async () => {
  const browser = await chromium.launch();
  try {
    const context = await browser.newContext({viewport:{width:390,height:844},serviceWorkers:"block"});
    await context.addCookies([{name:"hawkeri-language",value:"bn",url:base}]);
    let codFails = false, receiptBased = false, writes = 0;
    const order = {id:1,order_number:"FIX-001",status:"delivered",allowed_next_statuses:["returned"],total:1060,payment_status:"partial"};
    await context.route("**/*", async route => {
      const request = route.request(), url = new URL(request.url()), path = url.pathname;
      if (!["localhost","127.0.0.1"].includes(url.hostname)) return route.abort();
      if (!path.startsWith("/api/ecommerce/")) return route.continue({headers:{...request.headers(),"x-forwarded-host":"merchant.hawkeri.com"}});
      let data = {items:[]};
      if (path.endsWith("/auth/me")) data = {user:{id:7,name:"Fixture",email:"fixture@example.test"},expires_at:"2099-01-01T00:00:00Z"};
      else if (path.endsWith("/merchant/stores")) data = {items:[{id:441,store_name:"Fixture",slug:"fixture"}]};
      else if (path.endsWith("/cod-reconciliation")) {
        if (codFails) return route.fulfill({status:403,json:{message:"Denied"}});
        data = {period:{from:"2026-12-01",to:"2026-12-31",basis:"order_created_at"},settlement_data_available:false,summary:{shipment_count:1,delivered_cod:1060,store_receipts_total:200,unmatched_receipts:0,unsettled_cod:null}};
      } else if (path.endsWith("/accounting-preview")) {
        data = receiptBased ? {sales_total:1060,paid_total:200,outstanding_total:860,reconciliation_review_count:0} : {sales_total:1060,paid_total:0,outstanding_total:1060};
      } else if (path.endsWith("/orders/1/status") && request.method()==="PATCH") {
        assert.deepEqual(request.postDataJSON(),{status:"returned"});
        writes++;
        return route.fulfill({status:403,json:{message:"Denied"}});
      } else if (path.endsWith("/orders")) data = {items:[order,{...order,id:2,order_number:"FIX-002",status:"pending",allowed_next_statuses:["confirmed"]}],pagination:{last_page:1}};
      return route.fulfill({json:{success:true,data}});
    });
    const page = await context.newPage();
    page.setDefaultTimeout(20000);
    const go = name => page.goto(base+"/merchant/stores/441/"+name,{waitUntil:"domcontentloaded"});
    await go("courier/cod-reconciliation");
    await page.getByText("যাচাই হয়নি",{exact:true}).waitFor();
    assert.deepEqual(await page.locator("dd").allTextContents(),["১","৳১,০৬০.০০","৳২০০.০০","৳০.০০","যাচাই হয়নি"]);
    if (process.env.QA_ARTIFACT_DIR) {
      await page.screenshot({path:process.env.QA_ARTIFACT_DIR+"/cod-after.png",fullPage:true});
      await page.getByText("যাচাই হয়নি",{exact:true}).scrollIntoViewIfNeeded();
      await page.screenshot({path:process.env.QA_ARTIFACT_DIR+"/cod-settlement-viewport.png"});
    }
    await page.setViewportSize({width:320,height:640});
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "COD at 320px");
    await page.setViewportSize({width:390,height:844});
    codFails=true;
    await page.reload({waitUntil:"domcontentloaded"});
    await page.getByRole("alert").filter({hasText:"সিওডির হিসাব আনা যায়নি"}).waitFor();
    assert.equal(await page.locator("dd").count(),0);
    codFails=false;await page.getByRole("button",{name:"আবার চেষ্টা করুন"}).click();
    await page.getByText("যাচাই হয়নি",{exact:true}).waitFor();
    await go("accounting-preview");
    await page.getByText("অন্য অর্ডারের মূল্য",{exact:true}).waitFor();
    assert.deepEqual(await page.locator("dd").allTextContents(),["৳১,০৬০.০০","৳০.০০","৳১,০৬০.০০"]);
    receiptBased=true;await page.reload({waitUntil:"domcontentloaded"});
    await page.getByText("আদায়",{exact:true}).waitFor();
    assert.deepEqual(await page.locator("dd").allTextContents(),["৳১,০৬০.০০","৳২০০.০০","৳৮৬০.০০"]);
    await go("orders");
    const select=page.getByRole("combobox",{name:"অর্ডারের অবস্থা FIX-001"});
    await select.waitFor();
    assert.deepEqual(await select.locator("option").evaluateAll(nodes=>nodes.map(n=>n.value)),["delivered","returned"]);
    await select.selectOption("returned");
    await page.getByRole("alert").filter({hasText:"অনুমতি"}).waitFor();
    assert.equal(await select.inputValue(),"delivered");
    assert.equal(writes,1);
    await page.getByRole("checkbox",{name:"অর্ডার বাছাই করুন FIX-001"}).check();
    await page.getByRole("checkbox",{name:"অর্ডার বাছাই করুন FIX-002"}).check();
    assert.equal(await page.getByRole("button",{name:"বাছাই করা অর্ডার আপডেট করুন"}).isDisabled(),true);
    console.log("PASS 390px Bangla COD unknown/zero, 403/retry, legacy and receipt-based totals, scoped transitions, rejected updates, disjoint bulk selection");
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1});
