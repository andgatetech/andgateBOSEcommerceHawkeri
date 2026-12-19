// Self-contained loopback fixture for worker upgrades and offline behavior.
const { createServer } = require("node:http");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const assert = require("node:assert/strict");
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || "../../../pos-frontend/andgateBOSWeb/node_modules/playwright");
const worker = readFileSync(join(__dirname, "../../public/sw.js"), "utf8");

(async () => {
  let upgraded = false;
  const server = createServer((req, res) => {
    if (req.url === "/sw.js") {
      res.setHeader("Content-Type","application/javascript");
      res.setHeader("Cache-Control","no-store");
      return res.end(upgraded ? worker : 'self.addEventListener("install", () => self.skipWaiting());self.addEventListener("activate",e=>e.waitUntil(clients.claim()));');
    }
    res.setHeader("Content-Type", "text/html");
    return res.end(req.url === "/offline" ? "PUBLIC OFFLINE FIXTURE" : "Fixture");
  });
  await new Promise(resolve => server.listen(0,"127.0.0.1",resolve));
  const browser = await chromium.launch();
  try {
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await page.goto("http://127.0.0.1:" + server.address().port);
    await page.evaluate(async () => {
      await navigator.serviceWorker.register("/sw.js");
      await navigator.serviceWorker.ready;
      const oldCache = await caches.open("hawkeri-pages-home-20261203");
      await oldCache.put("/api/me",new Response("synthetic shopper"));
      await caches.open("unrelated-app");
    });
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
    upgraded = true;
    await page.evaluate(async () => {
      const change = new Promise(resolve => navigator.serviceWorker.addEventListener("controllerchange", resolve, {once:true}));
      await (await navigator.serviceWorker.ready).update();
      await change;
      const active = (await navigator.serviceWorker.ready).active;
      if (active.state !== "activated") await new Promise(resolve => active.addEventListener("statechange",() => { if (active.state === "activated") resolve(); }));
    });
    for (const account of ["shopper", "merchant", "signed-out"]) {
      await ctx.addCookies([{name:"fixture_session",value:account,url:page.url()}]);
      assert.equal(await page.evaluate(async () => (await fetch("/api/me")).status),200);
    }
    const cacheKeys = await page.evaluate(async () => {
      const keys = await caches.keys();
      const urls = [];
      for (const key of keys) for (const entry of await (await caches.open(key)).keys()) urls.push(new URL(entry.url).pathname);
      return {keys, urls};
    });
    assert(cacheKeys.keys.includes("unrelated-app"));
    assert(!cacheKeys.keys.includes("hawkeri-pages-home-20261203"));
    assert.deepEqual(cacheKeys.urls,["/offline"]);
    await ctx.setOffline(true);
    assert.equal(await page.evaluate(async () => (await fetch("/api/me")).status),503);
    await page.goto(new URL("/catalog",page.url()).href);
    assert((await page.textContent("body")).includes("PUBLIC OFFLINE FIXTURE"));
    console.log("PASS old-worker cleanup, three session states, offline private API and public navigation");
  } finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
})().catch(error => { console.error(error); process.exitCode=1; });
