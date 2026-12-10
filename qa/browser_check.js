// Browser layer of the QA campaign (Playwright + Chromium). Reads a JSON spec, writes JSON results.
// usage: node qa/browser_check.js spec.json out.json
const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const spec = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
  const res = { checks: [], errors: [] };
  const check = (ok, msg) => res.checks.push({ ok: !!ok, msg });
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: spec.viewport });
  const p = await ctx.newPage();
  p.on('pageerror', e => res.errors.push(String(e).slice(0, 200)));
  p.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.text())) res.errors.push('console: ' + m.text().slice(0, 200)); });
  try {
    for (const pg of spec.pages) {
      await p.goto(`${spec.base}/#${pg}`);
      if (spec.refresh && ['studio', 'compare', 'strategy'].includes(pg)) { await p.waitForTimeout(800); await p.reload(); }
      await p.waitForFunction(() => document.querySelector('#view') && document.querySelector('#view').innerText.trim().length > 40 && !document.querySelector('#view .spinner'), null, { timeout: 300000 }).catch(() => {});
      await p.waitForTimeout(1500);
      const txt = await p.innerText('#view');
      check(txt.trim().length > 40, `page ${pg} rendered blank`);
      for (const bad of ['undefined', 'NaN', '[object Object]']) check(!txt.includes(bad), `page ${pg} shows '${bad}'`);
      const charts = await p.evaluate(() => document.querySelectorAll('#view .js-plotly-plot, #view canvas').length);
      if (['compare', 'studio', 'finance', 'observatory', 'strategy', 'radar'].includes(pg)) check(charts > 0, `page ${pg} has no charts`);
      const clip = await p.evaluate(() => [...document.querySelectorAll('#view canvas')].filter(c => { const r = c.getBoundingClientRect(), pr = c.parentElement.getBoundingClientRect(); return r.width > 0 && (r.right > pr.right + 2 || r.left < pr.left - 2); }).length);
      check(clip === 0, `page ${pg}: ${clip} canvas element(s) overflow their container`);
      if (spec.viewport.width >= 1000) {
        const over = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        check(over <= 2, `page ${pg} overflows horizontally by ${over}px at ${spec.viewport.width}px`);
      }
      if (pg === 'studio' && spec.studio) {
        const { opt, sid, managers } = spec.studio;
        await p.click(`#spick [data-o='${opt}']`);
        await p.waitForFunction(s => (document.querySelector('#sid') || {}).textContent && document.querySelector('#sid').textContent.includes(s), sid, { timeout: 300000 }).catch(() => {});
        await p.waitForTimeout(1000);
        const t2 = await p.innerText('#skpi').catch(() => '');
        check(t2.includes(managers), `studio option ${opt}: managers ${managers} not shown (table: ${JSON.stringify(t2.slice(0, 120))})`);
        if (spec.repeat) { await p.click(`#spick [data-o='${opt}']`); await p.click(`#spick [data-o='${opt}']`); await p.waitForTimeout(2000); check((await p.innerText('#skpi').catch(() => '')).includes(managers), 'studio after repeated clicks lost its values'); }
      }
      if (pg === 'compare' && spec.compare) for (const [k, v] of spec.compare) check(txt.includes(v), `compare card for ${k} lacks NPV ${v}`);
    }
    if (spec.navigation) { await p.goBack(); await p.waitForTimeout(2000); check((await p.innerText('#view')).trim().length > 40, 'back navigation left a blank page'); }
  } catch (e) { check(false, `browser step failed: ${String(e).slice(0, 200)}`); }
  await b.close();
  check(res.errors.length === 0, `frontend errors: ${JSON.stringify(res.errors.slice(0, 3))}`);
  fs.writeFileSync(process.argv[3], JSON.stringify(res));
})();
