// Run with UX_BASE_URL pointing at a local Next server (default: localhost:3041).
// A read-only local catalogue fixture can supply SSR data. No business mutations occur.
// Next development chrome is hidden; no production UI is excluded from the audit.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || '../../../pos-frontend/andgateBOSWeb/node_modules/playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const base = process.env.UX_BASE_URL || 'http://localhost:3041';
const out = process.env.UX_EVIDENCE_DIR || '/tmp/hawkeri-public-ux';
const axePath = process.env.AXE_MODULE || process.cwd() + '/../pos-frontend/andgateBOSWeb/node_modules/axe-core/axe.min.js';
fs.mkdirSync(out, { recursive: true });

(async () => {
  const browser = await chromium.launch();
  const results = [];
  try {
    for (const path of ['/', '/product', '/checkout']) {
      for (const width of [390, 1440]) {
        const context = await browser.newContext({ viewport: { width, height: 900 } });
        const page = await context.newPage();
        page.setDefaultNavigationTimeout(90000);
        const response = await page.goto(base + path, { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(1500);
        await page.evaluate(() => document.fonts.ready);
        await page.addStyleTag({ content: 'nextjs-portal{display:none!important}' });
        const state = {
          path, width, status: response.status(),
          homeCampaigns: await page.locator('.market-mini-campaign,.market-collection').count(),
          overflow: await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
        };
        if (width === 390) {
          const bottomNav = page.getByRole('navigation', { name: 'Shopping navigation' });
          await bottomNav.waitFor();
          assert.equal(await page.getByRole('navigation', { name: 'Quick access' }).count(), 0);
          state.bottomTargets = await bottomNav.locator('a').evaluateAll(links => links.map(link => {
            const rect = link.getBoundingClientRect();
            return {
              text: link.textContent, width: rect.width, height: rect.height,
              unobscured: link.contains(document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)),
            };
          }));
          assert(state.bottomTargets.every(target => target.height >= 44 && target.width >= 44 && target.unobscured));
          // Development compilation can delay hydration after SSR controls appear.
          await page.waitForFunction(() => {
            const button = document.querySelector('button[aria-controls="mobile-main-menu"]');
            return button && Object.keys(button).some(key => key.startsWith('__reactProps$') && typeof button[key]?.onClick === 'function');
          });
          await page.getByRole('button', { name: 'Open menu', exact: true }).click();
          const lastLink = page.getByRole('navigation', { name: 'Browse Hawkeri' }).getByRole('link', { name: 'Order Tracking', exact: true });
          await lastLink.scrollIntoViewIfNeeded();
          assert(await lastLink.evaluate(link => link.getBoundingClientRect().bottom < innerHeight - 64));
          await page.keyboard.press('Escape');
          const toggle = page.getByRole('button', { name: 'Open menu', exact: true });
          assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
          assert.equal(await toggle.evaluate(button => button === document.activeElement), true);
        }
        await page.addScriptTag({ path: axePath });
        const audit = await page.evaluate(() => axe.run(document, {
          runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'] },
        }));
        state.violations = audit.violations.map(violation => ({
          id: violation.id,
          nodes: violation.nodes.map(node => ({ target: node.target, summary: node.failureSummary })),
        }));
        await page.screenshot({ path: `${out}/${path.replaceAll('/', '') || 'home'}-${width}.png`, fullPage: true });
        results.push(state);
        fs.writeFileSync(`${out}/results.json`, JSON.stringify(results, null, 2));
        console.log(JSON.stringify(state));
        assert.equal(state.overflow, false);
        assert.equal(state.violations.length, 0, JSON.stringify(state.violations));
        await context.close();
      }
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
