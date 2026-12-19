// Run against a local Next server built with NEXT_PUBLIC_API_URL=http://127.0.0.1:8080/api/ecommerce.
const assert = require("node:assert/strict");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "../../../pos-frontend/andgateBOSWeb/node_modules/playwright");
const origin = "http://127.0.0.1:3041";
const api = "http://127.0.0.1:8080";
const address = { id: 11, name: "Fixture Shopper", phone: "01000000000", city: "Dhaka", address_line: "Test lane", is_default: true };
const item = { id: 45, quantity: 1, subtotal: 30, store: {id: 7, slug: "fixture", store_name:"Fixture"}, stock: {id:45, slug:"fixture", product_name:"Test item", images:[], price:30, available_qty:2} };

async function scenario(browser, operation, locale, loseResponse, guest = false) {
  const context = await browser.newContext({viewport:{width:390,height:760}, serviceWorkers:"block"});
  await context.addCookies([{name:"hawkeri-language",value:locale,url:origin}]);
  await context.addInitScript((op) => {
    const original = Storage.prototype[op];
    Storage.prototype[op] = function(key, ...rest) {
      if (this === window.sessionStorage) throw new DOMException("Fixture storage unavailable", op === "setItem" ? "QuotaExceededError" : "SecurityError");
      return original.call(this,key,...rest);
    };
  }, operation);
  if (guest) await context.addInitScript(cartItem => {
    if (!localStorage.getItem("andgate_guest_cart")) localStorage.setItem("andgate_guest_cart", JSON.stringify([cartItem]));
  }, item);
  const page = await context.newPage();
  page.setDefaultTimeout(60000);
  const bodies = [];
  const pageErrors = [];
  page.on("pageerror", error => pageErrors.push(error.message));
  let ack;
  await page.route("**/*", async route => {
    const url = new URL(route.request().url());
    if (url.origin === origin) return route.continue();
    if (url.origin !== api) return route.abort();
    const json = (data, status=200) => route.fulfill({status,json:data});
    const data = (value) => json({success:true,data:value});
    if (url.pathname.endsWith("/cities")) return data({items:[{city_id:1,city_name:"Dhaka"}]});
    if (url.pathname.endsWith("/zones")) return data({items:[{zone_id:2,zone_name:"Fixture zone"}]});
    if (url.pathname.endsWith("/areas")) return data({items:[{area_id:3,area_name:"Fixture area",home_delivery_available:true}]});
    if (url.pathname.endsWith("/auth/me") && guest) return json({message:"Guest"},401);
    if (url.pathname.endsWith("/auth/me")) return data({user:{id:9,name:"Fixture Shopper"},expires_at:"2099-01-01T00:00:00Z"});
    if (url.pathname.endsWith("/my-address")) return data({addresses:[address],default_address:address});
    if (url.pathname.endsWith("/cart")) return data({cart_total:30,item_count:bodies.length ? 0 : 1,items:bodies.length ? [] : [item]});
    if (url.pathname.endsWith("/stock-check")) return json({stocks:[{stock_id:45,quantity:2}]});
    if (url.pathname.endsWith("/quote")) return data({quote_id:"fixture-quote",items:[{stock_id:45,store_id:7,quantity:1,unit_price:30,subtotal:30}], subtotal:30,total:30,shipping_fee:0});
    if (url.pathname.endsWith("/orders") && route.request().method() === "POST") {
      bodies.push(route.request().postDataJSON());
      if (bodies.length === 1) {
        await new Promise(resolve => { ack = resolve; });
        if (loseResponse) return route.abort();
      }
      return data({order_number:"QA-ORDER-123",orders:[],checkout_summary:{total:30,subtotal:30,shipping_fee:0}});
    }
    return data({items:[]});
  });
  try {
    await page.goto(origin + "/checkout", {waitUntil:"domcontentloaded",timeout:120000});
    if (guest) {
      await page.getByRole("button",{name:/Continue as Guest/}).click();
      await page.getByLabel("Full Name",{exact:true}).fill("Fixture Shopper");
      await page.getByLabel("Phone Number",{exact:true}).fill("01700000000");
      await page.getByLabel("District",{exact:true}).selectOption("1");
      await page.getByLabel("Zone",{exact:true}).selectOption("2");
      await page.getByLabel("Area",{exact:true}).selectOption("3");
      await page.getByLabel("Address Line",{exact:true}).fill("Fixture lane");
    }
    const submit = page.getByRole("button",{name:locale === "bn" ? "অর্ডার করুন" : "Place order",exact:true});
    await submit.click({trial:true});
    await submit.focus();
    await page.keyboard.press("Enter");
    await page.getByRole("status").filter({hasText:locale === "bn" ? "আপনার অর্ডার" : "Placing your order"}).waitFor();
    for (let i=0; !ack && i<200; i++) await page.waitForTimeout(50);
    assert(ack, "Expected a create request");
    ack();
    if (loseResponse) {
      const dialog = page.getByRole("dialog");
      await dialog.waitFor();
      await page.addStyleTag({content:"html { zoom: 2; }"});
      assert.equal(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth && el.contains(document.activeElement)),true);
      await page.keyboard.press("Tab");
      await page.keyboard.press("Tab");
      assert.equal(await dialog.evaluate(el => el.contains(document.activeElement)),true);
      await page.keyboard.press("Escape");
      const retryLabel = locale === "bn" ? "আগের অর্ডারটি আবার চেষ্টা করুন" : "Retry previous order";
      const retry = page.getByRole("button",{name:retryLabel});
      await page.waitForFunction(name => document.activeElement?.textContent.includes(name),retryLabel);
      await page.reload({waitUntil:"domcontentloaded"});
      await retry.click();
    }
    await page.waitForURL("**/QA-ORDER-123/order-success");
    await page.getByText("QA-ORDER-123",{exact:true}).first().waitFor();
    assert.equal(bodies.length, loseResponse ? 2 : 1);
    assert.equal(new Set(bodies.map(body => JSON.stringify(body))).size,1);
    assert.deepEqual(pageErrors, []);
    console.log("PASS", guest ? "guest" : "account", operation, locale, loseResponse ? "same intent after response loss and reload" : "single create and confirmed receipt");
  } catch (error) {
    console.error(pageErrors, (await page.locator("body").innerText()).slice(-900));
    throw error;
  } finally {
    await context.close();
  }
}

(async () => {
  const browser = await chromium.launch();
  try {
    await scenario(browser,"getItem","en",false);
    await scenario(browser,"removeItem","bn",false);
    await scenario(browser,"setItem","bn",true);
    await scenario(browser,"setItem","en",false,true);
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode=1; });
