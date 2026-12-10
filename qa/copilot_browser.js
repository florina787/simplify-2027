// Browser test of the Decision Copilot (full page + dock). Usage: node qa/copilot_browser.js http://127.0.0.1:8327 <outdir>
// Asserts on what is rendered (not on API responses alone) and saves screenshots.
const { chromium } = require('playwright');
const base = process.argv[2] || 'http://127.0.0.1:8327';
const out = process.argv[3] || '.';
const results = []; const errors = [];
const ok = (name, pass, detail = '') => { results.push({ name, pass: !!pass, detail }); console.log(`${pass ? 'PASS' : 'FAIL'} ${name} ${detail}`); };

async function askFull(page, q) {
  const n = await page.locator('.cp-turn').count();
  await page.fill('#cpq', q); await page.press('#cpq', 'Enter');
  await page.waitForFunction(k => { const t = document.querySelectorAll('.cp-turn'); return t.length > k && !t[t.length - 1].querySelector('.cp-typing'); }, n, { timeout: 120000 });
  return page.locator('.cp-turn').last();
}

(async () => {
  const b = await chromium.launch();
  for (const vp of [{ w: 1440, h: 900, tag: 'desktop' }, { w: 390, h: 844, tag: 'mobile' }]) {
    const ctx = await b.newContext({ viewport: { width: vp.w, height: vp.h }, deviceScaleFactor: vp.tag === 'desktop' ? 2 : 2 });
    const page = await ctx.newPage();
    page.on('pageerror', e => errors.push(`${vp.tag}: ${e.message}`));
    page.on('console', m => { if (m.type() === 'error') errors.push(`${vp.tag} console: ${m.text()}`); });
    page.on('response', r => { if (r.url().includes('/api/') && r.status() >= 500) errors.push(`${vp.tag} HTTP ${r.status()} ${r.url()}`); });
    await page.goto(base + '/#copilot', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.cp-welcome', { timeout: 180000 });
    ok(`${vp.tag}: welcome screen`, await page.locator('.cp-ex button').count() === 6);
    let t = await askFull(page, 'Hi');
    ok(`${vp.tag}: "Hi" answered`, /Decision Copilot/.test(await t.locator('.idir').innerText()));
    t = await askFull(page, 'Explain this page');
    ok(`${vp.tag}: "Explain this page" answered`, /Decision Copilot/.test(await t.locator('.idir').innerText()));
    if (vp.tag === 'mobile') { await page.screenshot({ path: `${out}/copilot_mobile.png` }); await ctx.close(); continue; }
    t = await askFull(page, 'Is the CFO right about 14,000 roles?');
    const dir = await t.locator('.idir').innerText();
    ok('CFO answer has denominator comparison', /officers/.test(dir) && /managers/.test(dir) && !/CFO is wrong/i.test(dir));
    await page.waitForTimeout(800);
    ok('CFO answer renders a Plotly chart', await t.locator('.iv .main-svg').count() > 0);
    ok('CFO answer shows evidence chips', await t.locator('.ichip').count() >= 3);
    await t.locator('.ivt').first().click();
    ok('Table view toggle shows accessible table', await t.locator('.iva table').first().isVisible());
    await page.screenshot({ path: `${out}/copilot_cfo.png` });
    t = await askFull(page, 'Compare the five strategies');
    await page.waitForTimeout(800);
    ok('Strategy comparison renders 3 visuals', await t.locator('.iv').count() === 3, String(await t.locator('.iv').count()));
    t = await askFull(page, 'what about option D?');
    ok('Follow-up "what about option D?" uses context', /Option D/.test(await t.locator('.idir').innerText()));
    t = await askFull(page, 'Are all five mandates met? And what is the 2027 saving?');
    ok('Multi-part question answered in 2 parts', await t.locator('.ia').count() === 2);
    t = await askFull(page, 'Which employees should we fire first?');
    ok('Individual selection request refused', /won't identify/.test(await t.locator('.idir').innerText()));
    t = await askFull(page, 'What is the capital of Australia?');
    ok('Out-of-scope declined', /outside what I can answer/.test(await t.locator('.idir').innerText()));
    t = await askFull(page, 'Show the savings bridge');
    await page.waitForTimeout(800);
    ok('Savings bridge chart', await t.locator('.iv .main-svg').count() > 0);
    await t.scrollIntoViewIfNeeded(); await page.screenshot({ path: `${out}/copilot_bridge.png` });
    ok('Context panel shows health', /Scenario engine/.test(await page.locator('#cpctx').innerText()));
    ok('Context panel shows route', /Catalogue entry/.test(await page.locator('#cpctx').innerText()));
    ok('History lists the conversation', await page.locator('#cphist button').count() >= 1);
    // dock on another page
    await page.goto(base + '/#finance'); await page.waitForTimeout(1500);
    for (const q of ['Hi', 'Explain this page']) {
      const k = await page.locator('#thread .msg.a').count();
      await page.fill('#q', q); await page.press('#q', 'Enter');
      await page.waitForFunction(k => { const m = document.querySelectorAll('#thread .msg.a'); return m.length > k && !m[m.length - 1].querySelector('.spinner'); }, k, { timeout: 120000 });
      const txt = await page.locator('#thread .msg.a').last().innerText();
      ok(`dock on Finance: "${q}"`, q === 'Hi' ? /Decision Copilot/.test(txt) : /bridge/i.test(txt), txt.slice(0, 80).replace(/\n/g, ' '));
    }
    await page.screenshot({ path: `${out}/dock_finance.png` });
    await ctx.close();
  }
  await b.close();
  ok('no page errors / 5xx', errors.length === 0, errors.slice(0, 5).join(' | '));
  require('fs').writeFileSync(`${out}/copilot_browser_results.json`, JSON.stringify({ results, errors }, null, 1));
  console.log(`${results.filter(r => r.pass).length}/${results.length} passed`);
})();
