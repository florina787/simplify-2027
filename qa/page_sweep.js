// Fresh-install page sweep: loads every page of a running Simplify 2027 app in headless Chromium and records
// JavaScript errors, API calls that fail with 5xx, pages stuck on a spinner and 'undefined'/'NaN' text.
// Usage:  node qa/page_sweep.js http://localhost:8027            (all pages)
//         node qa/page_sweep.js http://localhost:8027 "lab studio" (some pages)
// Added after QA defect D-06: the Lab failed on a fresh clone, which the campaign (run from a working copy) could not see.
const { chromium } = require('playwright');
const BASE = process.argv[2];
const ALL = 'lab ask strategy teams datamap consequences live radar war twin whatif newinfo studio compare observatory capabilities session challenge finance people exceptions feas evidence data qwen present roadmap';
const PAGES = (process.argv[3] || ALL).split(' ');
(async () => {
  const b = await chromium.launch();
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  const out = [];
  let cur = '';
  const errs = [];
  p.on('pageerror', e => errs.push([cur, 'pageerror', e.message, (e.stack||'').split('\n').slice(0,3).join(' | ')]));
  p.on('response', r => { if (r.url().includes('/api/') && r.status() >= 500) errs.push([cur, 'http' + r.status(), r.url().replace(BASE, '')]); });
  // first load: the front page, exactly as a user opens it
  cur = '(root)';
  await p.goto(BASE + '/');
  for (const pg of PAGES) {
    cur = pg;
    await p.evaluate(x => { location.hash = x; }, pg);   // the root now opens the front page (#home)
    let ok = false, t0 = Date.now();
    while (Date.now() - t0 < 120000) {
      const st = await p.evaluate(() => { const v = document.querySelector('#view'); return v ? { len: v.innerText.trim().length, spin: !!v.querySelector('.spinner') } : { len: 0, spin: true }; });
      if (st.len > 40 && !st.spin) { ok = true; break; }
      await p.waitForTimeout(500);
    }
    const txt = await p.evaluate(() => (document.querySelector('#view') || {}).innerText || '');
    out.push({ page: pg, loaded: ok, seconds: Math.round((Date.now() - t0) / 1000), bad: /undefined|NaN|\[object Object\]/.test(txt) });
  }
  console.log(JSON.stringify({ pages: out, errors: errs }, null, 1));
  await b.close();
  const bad = out.filter(x => !x.loaded || x.bad).length + errs.length;
  process.exitCode = bad ? 1 : 0;
})();
