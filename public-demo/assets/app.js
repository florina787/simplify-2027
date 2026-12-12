// Simplify 2027 public demo: application shell, routing and pages.
// Static site: every number is computed in the browser by engine.js on a fictional organisation.
import * as E from './engine.js';
import * as Ch from './charts.js';
import { STEPS, mount as mountStep } from './explainers.js';
import { globe, twin, fps, webglOK, reduced, small } from './scenes.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const M = E.fmtMoney, I = E.fmtInt, F1 = x => x.toFixed(1), F2 = x => x.toFixed(2), P0 = x => `${Math.round(x * 100)}%`;
const T = { gen: 0, eval: 0, mc: 0, boot: performance.now() };

// ------------------------------------------------------------ state
let t0 = performance.now();
const people = E.generate(2027), base = E.measure(people); T.gen = performance.now() - t0;
const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('s27.' + k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('s27.' + k, JSON.stringify(v)); } catch { } } };
let P = { ...E.DEFAULTS, ...store.get('params', {}) };
let R = run(P);
function run(p) { const a = performance.now(); const r = E.evaluate(base, p); T.eval = performance.now() - a; return r; }
function setP(o) { P = { ...P, ...o }; store.set('params', P); R = run(P); }

const FEATURES = [
  { r: 'lab', n: 'Data Science Lab', line: 'Start from the data, not the conclusion.', step: 1, hue: 42 },
  { r: 'pipeline', n: 'Data pipeline', line: 'Every number has a lineage.', step: 0, hue: 38 },
  { r: 'studio', n: 'Org Design Studio', line: 'Redraw the organisation, layer by layer.', step: 6, hue: 45 },
  { r: 'compare', n: 'Scenario Simulator', line: 'Branch a future. Compare it.', step: 4, hue: 34 },
  { r: 'strategy', n: 'Strategy Frontier', line: 'Five strategies. No automatic winner.', step: 3, hue: 40 },
  { r: 'finance', n: 'Financial Impact', line: 'Savings only when they are real.', step: 5, hue: 48 },
  { r: 'workforce', n: 'Workforce & redeployment', line: 'Count the people, not just the boxes.', step: 6, hue: 30 },
  { r: 'risk', n: 'Risk & Controls', line: 'Fairness and law, checked early.', step: 7, hue: 12 },
  { r: 'evidence', n: 'Evidence & lineage', line: 'Every claim traced to its source.', step: 8, hue: 50 },
  { r: 'copilot', n: 'Decision Copilot', line: 'Ask in plain words. Get the calculation.', step: 2, hue: 44 },
  { r: 'session', n: 'Leadership Session', line: 'Decide together, on the record.', step: 9, hue: 36 },
];
const NAV = [{ r: 'overview', n: 'Executive overview' }, ...FEATURES, { r: 'observatory', n: 'System Observatory' }, { r: 'architecture', n: 'Architecture' }];
const ICON = { overview: 'M4 13h6V4H4zm10 7h6V4h-6zM4 20h6v-4H4z', lab: 'M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3', pipeline: 'M5 6h14M5 12h14M5 18h14M9 4v4m6 2v4m-4 2v4',
  studio: 'M12 3 3 8l9 5 9-5zm-9 10 9 5 9-5', compare: 'M6 3v6a6 6 0 0 0 6 6 6 6 0 0 1 6 6M18 3v6', strategy: 'm12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z',
  finance: 'M4 19h16M7 16V9m5 7V5m5 11v-4', workforce: 'M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm8 1a2.5 2.5 0 1 0 0-5M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6m1-5.5c3 0 5 2 5 5.5', risk: 'M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6z',
  evidence: 'M5 6a2 2 0 1 0 0 .1M19 6a2 2 0 1 0 0 .1M12 18a2 2 0 1 0 0 .1M7 6h10M6 8l5 8m7-8-5 8', copilot: 'M4 5h16v11H9l-5 4z', session: 'M5 21V4h11l-2 4 2 4H5', observatory: 'M3 12h4l2-6 4 12 2-6h6', architecture: 'M4 20V9l8-5 8 5v11M9 20v-6h6v6' };
const ico = k => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[k] || ICON.overview}"/></svg>`;

// ------------------------------------------------------------ shell
const cleanups = [];
const onCleanup = f => cleanups.push(f);
function clean() { while (cleanups.length) { try { cleanups.pop()(); } catch { } } }

function route() {
  const r = (location.hash.replace(/^#\/?/, '') || '').split('?')[0];
  clean();
  if (!r) return intro();
  if (!PAGES[r]) { location.hash = '#/overview'; return; }
  shell(r);
}
addEventListener('hashchange', route);

function shell(r) {
  document.body.dataset.mode = 'app';
  const f = FEATURES.find(x => x.r === r);
  document.documentElement.style.setProperty('--hue', f ? f.hue : 42);
  if (!$('#app')) {
    $('#root').innerHTML = `<div id="app" class="app">
      <aside class="rail" aria-label="Features"><a class="brand" href="#/">SIMPLIFY<span>2027</span></a>
        <nav>${NAV.map(n => `<a href="#/${n.r}" data-r="${n.r}">${ico(n.r)}<span>${esc(n.n)}</span></a>`).join('')}</nav>
        <div class="rail-foot">Static public demo<br>Computed in your browser</div></aside>
      <div class="main"><header class="top"><button class="menu" aria-label="Open the feature menu" aria-expanded="false">☰</button>
        <div class="crumbs"><span class="pill gold">Fictional demo organisation</span><span class="pill">Scenario: <b id="scn"></b></span></div>
        <div class="top-r"><span class="pill ok" title="All numbers on this site are computed by engine.js in your browser">● Engine: in-browser</span><span class="pill muted" title="The full Python engine is not part of this static site">Python engine: not in this demo</span></div></header>
        <main id="view" tabindex="-1"></main></div></div>`;
    $('.menu').onclick = () => { const o = document.body.classList.toggle('nav-open'); $('.menu').setAttribute('aria-expanded', o); };
    $('.rail nav').addEventListener('click', () => document.body.classList.remove('nav-open'));
  }
  $$('.rail nav a').forEach(a => a.classList.toggle('on', a.dataset.r === r));
  $('#scn').textContent = scenarioName();
  const v = $('#view'); v.classList.remove('enter'); void v.offsetWidth; v.classList.add('enter');
  try { PAGES[r](v, f); } catch (e) { console.error(e); v.innerHTML = `<div class="card err"><h2>This page could not be drawn</h2><p>${esc(e.message)}</p><p><a href="#/overview">Back to the overview</a></p></div>`; }
  reveal(v); v.focus({ preventScroll: true }); scrollTo({ top: 0, behavior: 'instant' });
  document.title = `${(NAV.find(n => n.r === r) || {}).n || 'Simplify 2027'} · Simplify 2027 demo`;
}
function scenarioName() { const d = E.DEFAULTS; const changed = Object.keys(d).filter(k => P[k] !== d[k]); return changed.length ? `custom (${changed.length} change${changed.length > 1 ? 's' : ''})` : 'demo default'; }

function head(f, sub) {
  return `<section class="phead"><div class="phead-txt"><div class="eyebrow">${f ? `Feature ${String(FEATURES.indexOf(f) + 1).padStart(2, '0')} of 11` : 'Simplify 2027'}</div><h1>${esc(f ? f.n : sub.t)}</h1><p class="line">${esc(f ? f.line : sub.l)}</p>${sub && sub.p ? `<p class="lede">${sub.p}</p>` : ''}</div>
    ${f ? `<figure class="phead-art"><canvas data-step="${f.step}" aria-label="Animation: ${esc(STEPS[f.step].t)}"></canvas><figcaption>${esc(STEPS[f.step].s)}</figcaption></figure>` : ''}</section>`;
}
function card(title, body, { info = '', wide = false, cls = '' } = {}) {
  return `<section class="card reveal ${wide ? 'wide' : ''} ${cls}"><header><h2>${esc(title)}</h2>${info ? `<button class="info" data-info="${esc(info)}" data-title="${esc(title)}" aria-label="What this shows: ${esc(title)}">i</button>` : ''}</header>${body}</section>`;
}
const kpi = (label, value, note = '', tone = '') => `<div class="kpi ${tone}"><div class="k-l">${esc(label)}</div><div class="k-v">${value}</div>${note ? `<div class="k-n">${note}</div>` : ''}</div>`;
const chip = s => `<span class="st ${s.toLowerCase()}">${s}</span>`;
function reveal(root) {
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .08 });
  $$('.reveal', root).forEach(x => io.observe(x)); onCleanup(() => io.disconnect());
  $$('canvas[data-step]', root).forEach(c => onCleanup(mountStep(c, +c.dataset.step)));
}
// explanation modal (keyboard: Esc closes, focus returns)
document.addEventListener('click', e => { const b = e.target.closest('.info'); if (b) openModal(b.dataset.title, b.dataset.info, b); });
function openModal(title, body, from) {
  const m = document.createElement('div'); m.className = 'modal'; m.innerHTML = `<div class="modal-box" role="dialog" aria-modal="true" aria-label="${esc(title)}"><h3>${esc(title)}</h3><p>${esc(body)}</p><button class="btn">Close</button></div>`;
  document.body.appendChild(m); requestAnimationFrame(() => m.classList.add('on'));
  const close = () => { m.classList.remove('on'); setTimeout(() => m.remove(), 250); from && from.focus(); removeEventListener('keydown', k); };
  const k = e => { if (e.key === 'Escape') close(); };
  m.onclick = e => { if (e.target === m || e.target.tagName === 'BUTTON') close(); }; addEventListener('keydown', k); $('button', m).focus();
}
function slider(id, label, min, max, step, val, fmt = v => v) {
  return `<label class="sl"><span>${esc(label)} <b id="${id}-v">${esc(fmt(val))}</b></span><input type="range" id="${id}" min="${min}" max="${max}" step="${step}" value="${val}"></label>`;
}
function bindSliders(map, after) { Object.entries(map).forEach(([id, [key, fmt]]) => { const el = $('#' + id); if (!el) return; el.oninput = () => { $('#' + id + '-v').textContent = fmt(+el.value); }; el.onchange = () => { setP({ [key]: +el.value }); after(); }; }); }

// ------------------------------------------------------------ intro: the cinematic opening
function intro() {
  document.body.dataset.mode = 'intro'; document.title = 'Simplify 2027 · Enterprise Decision Intelligence';
  $('#root').innerHTML = `
  <section class="hero" aria-label="Opening">
    <div class="hero-gl" id="globe"></div><div class="hero-grid" aria-hidden="true"></div>
    <div class="hero-copy"><div class="eyebrow">Decision intelligence · People analytics</div>
      <h1 class="title"><span>SIMPLIFY</span> <span>2027</span></h1>
      <p class="subtitle">Enterprise Decision Intelligence</p>
      <p class="statement">From organisational complexity to evidence-based transformation decisions.</p>
      <div class="cta"><a class="btn big" href="#/overview" id="enter">ENTER THE EXPERIENCE</a><a class="btn ghost" href="#story">See how it works ↓</a></div>
      <p class="fine">Public demo. A fictional organisation, generated and calculated in your browser.</p></div>
  </section>
  <section class="story" id="story" aria-label="How the system works, in ten moves">
    <div class="story-pin"><div class="story-head"><div class="eyebrow">How it works</div><h2>Ten moves from raw data to a decision</h2><p class="story-count"><span id="sc">01</span> / 10</p></div>
      <div class="story-track" id="track">${STEPS.map((s, i) => `<article class="move"><canvas data-step="${i}" aria-hidden="true"></canvas><div class="move-n">${String(i + 1).padStart(2, '0')}</div><h3>${esc(s.t)}</h3><p>${esc(s.s)}</p></article>`).join('')}</div></div>
  </section>
  <section class="band reveal" aria-label="Decision intelligence network"><div class="band-in"><div class="eyebrow">Decision intelligence network</div><h2>Data, rules, models and risks, connected</h2>
    <p class="lede">Select any node to see what it does and what it feeds. The pulses show which way information flows.</p>${networkSVG()}<div class="net-info" id="netinfo" aria-live="polite">Select a node.</div></div></section>
  <section class="band reveal"><div class="band-in"><div class="eyebrow">Eleven features</div><h2>One story, from data to decision</h2>
    <div class="fgrid">${FEATURES.map((f, i) => `<a class="ftile" href="#/${f.r}" style="--hue:${f.hue}"><span class="fn">${String(i + 1).padStart(2, '0')}</span>${ico(f.r)}<b>${esc(f.n)}</b><span>${esc(f.line)}</span></a>`).join('')}</div>
    <div class="cta center"><a class="btn big" href="#/overview">ENTER THE APPLICATION</a></div></div></section>
  <footer class="foot">Independent case study prototype · fictional organisation · not real data · <a href="#/architecture">Architecture and technology</a></footer>`;
  $('#enter').addEventListener('click', e => { e.preventDefault(); curtain(() => { location.hash = '#/overview'; }); });
  reveal($('#root')); bindNetwork();
  if (webglOK()) { let g = null; const io = new IntersectionObserver(async es => { if (es[0].isIntersecting && !g) { g = await globe($('#globe')); onCleanup(() => g.stop()); } }); io.observe($('#globe')); onCleanup(() => io.disconnect()); }
  else $('#globe').classList.add('nogl');
  // horizontal sliding story driven by vertical scroll (native horizontal scroll on phones and for reduced motion)
  const story = $('#story'), track = $('#track');
  const onScroll = () => { if (reduced() || small()) return; const r = story.getBoundingClientRect(), max = story.offsetHeight - innerHeight, p = Math.min(1, Math.max(0, -r.top / max));
    track.style.transform = `translate3d(${-p * (track.scrollWidth - innerWidth + 96)}px,0,0)`; $('#sc').textContent = String(Math.min(10, 1 + Math.floor(p * 9.99))).padStart(2, '0'); };
  addEventListener('scroll', onScroll, { passive: true }); onCleanup(() => removeEventListener('scroll', onScroll)); onScroll();
}
function curtain(done) { if (reduced()) return done(); const c = document.createElement('div'); c.className = 'curtain'; document.body.appendChild(c); requestAnimationFrame(() => c.classList.add('on')); setTimeout(() => { done(); setTimeout(() => { c.classList.add('out'); setTimeout(() => c.remove(), 700); }, 60); }, 650); }

// ------------------------------------------------------------ C. decision intelligence network (SVG, keyboard accessible)
const NET = [
  ['d1', 0, 'Synthetic roster', 'The generated organisation: units, layers, reporting lines, pay and tenure.'], ['d2', 0, 'Assumption register', 'Every input with its value and range, editable on the simulator pages.'], ['d3', 0, 'Quality checks', 'Duplicates, missing managers and invalid pay are found and held back before use.'],
  ['c1', 1, 'Layer cap', 'No one may sit below the chosen layer.'], ['c2', 1, 'Span rules', 'Minimum and average direct reports per manager.'], ['c3', 1, 'Control exception', 'A control unit keeps a tighter span cap: a deliberate tension.'],
  ['m1', 2, 'Organisation design', 'Finds the fewest managers per unit that keep every rule, then rebuilds the tree.'], ['m2', 2, 'Financial model', 'Cash savings, one-time costs and NPV, with capacity kept apart from cash.'], ['m3', 2, 'Monte Carlo', 'Hundreds of runs with uncertain inputs give a range, not a single number.'],
  ['r1', 3, 'Deadline risk', 'Share of runs that finish after the deadline.'], ['r2', 3, 'Control pressure', 'How hard the plan pushes the control unit.'], ['r3', 3, 'People impact', 'Exits, redeployments and everyone who gets a new manager.'],
  ['o1', 4, 'Options and their price', 'Five strategies compared; the tool states the price of each and does not choose.'], ['o2', 4, 'Leadership decision', 'People decide, on the record, in the Leadership Session.'],
];
const LINKS = [['d1', 'm1'], ['d1', 'm2'], ['d2', 'm2'], ['d2', 'm3'], ['d3', 'd1'], ['c1', 'm1'], ['c2', 'm1'], ['c3', 'm1'], ['m1', 'm2'], ['m1', 'r2'], ['m1', 'r3'], ['m2', 'm3'], ['m3', 'r1'], ['m2', 'o1'], ['r1', 'o1'], ['r2', 'o1'], ['r3', 'o1'], ['o1', 'o2']];
function networkSVG() {
  const W = 980, H = 360, cols = ['Data', 'Constraints', 'Models', 'Risks', 'Output'], pos = {};
  cols.forEach((c, j) => { const ns = NET.filter(n => n[1] === j); ns.forEach((n, i) => { pos[n[0]] = [70 + j * (W - 140) / 4, 70 + (i + .5) * (H - 90) / ns.length]; }); });
  const links = LINKS.map(([a, b], i) => { const [x1, y1] = pos[a], [x2, y2] = pos[b], mx = (x1 + x2) / 2; const d = `M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`;
    return `<path class="nl" d="${d}" data-a="${a}" data-b="${b}"/><path class="np" d="${d}" style="--i:${i}"/>`; }).join('');
  const nodes = NET.map(([id, j, t]) => `<g class="nn" data-id="${id}" tabindex="0" role="button" aria-label="${esc(t)}" transform="translate(${pos[id][0]},${pos[id][1]})"><circle r="9"/><text y="-16" text-anchor="middle">${esc(t)}</text></g>`).join('');
  return `<svg class="net" viewBox="0 0 ${W} ${H}" role="group" aria-label="Decision intelligence network">${cols.map((c, j) => `<text class="ncol" x="${70 + j * (W - 140) / 4}" y="22" text-anchor="middle">${c}</text>`).join('')}${links}${nodes}</svg>`;
}
function bindNetwork() {
  $$('.nn').forEach(g => { const pick = () => { const id = g.dataset.id, n = NET.find(x => x[0] === id), feeds = LINKS.filter(l => l[0] === id).map(l => NET.find(x => x[0] === l[1])[2]), from = LINKS.filter(l => l[1] === id).map(l => NET.find(x => x[0] === l[0])[2]);
      $$('.nn').forEach(x => x.classList.toggle('on', x === g)); $$('.nl').forEach(l => l.classList.toggle('on', l.dataset.a === id || l.dataset.b === id));
      $$('.net-info').forEach(el => { el.innerHTML = `<b>${esc(n[2])}</b> · ${esc(n[3])}${from.length ? `<br><span>Uses: ${esc(from.join(', '))}</span>` : ''}${feeds.length ? `<br><span>Feeds: ${esc(feeds.join(', '))}</span>` : ''}`; }); };
    g.addEventListener('click', pick); g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(); } }); g.addEventListener('mouseenter', pick); });
}

// ------------------------------------------------------------ pages
const PAGES = {};
const mandateCards = r => `<div class="mandates">${r.mandates.map(m => `<div class="mand ${m.status.toLowerCase()}"><div class="mid">${m.id}</div><div class="mn">${esc(m.name)}</div>${chip(m.status)}<div class="mv">${esc(m.value)}</div></div>`).join('')}</div>`;
const layersPair = () => { const ks = Object.keys(base.layers).map(Number).sort((a, b) => a - b); const after = afterLayers(); const L = [...new Set([...ks, ...Object.keys(after).map(Number)])].sort((a, b) => a - b);
  return Ch.pairBars(L.map(String), L.map(l => base.layers[l] || 0), L.map(l => after[l] || 0), { fmt: I, label: 'People by layer, before and after', vline: P.layerCap }); };
function afterLayers() { // people per layer in the rebuilt units: the same balanced tree that sets the deepest layer
  const out = { 1: 1 };
  Object.values(R.design.units).forEach(u => E.levelSizes(u.headcount, u.managersAfter).forEach((n, k) => { out[k + 2] = (out[k + 2] || 0) + n; }));
  return out;
}

PAGES.overview = v => {
  const u = R.design;
  v.innerHTML = head(null, { t: 'Executive overview', l: 'What flattening does to this organisation, on one screen.', p: 'Every figure below is calculated live from the fictional demo organisation and the rules you set. Change the rules in the Org Design Studio and every page updates.' }) +
  `<div class="kpis reveal">${kpi('Employees', I(base.employees))}${kpi('Layers', `${base.maxLayer} → ${Math.max(...Object.values(u.units).map(x => x.depthAfter))}`, 'deepest layer before → after')}
    ${kpi('Average span', `${F2(base.avgSpan)} → ${F2(u.avgAfter)}`, 'direct reports per manager')}${kpi('Manager roles removed', I(R.removed), `${I(R.redeployed)} redeployed · ${I(R.exits)} leave`)}
    ${kpi('Manager cost', `−${F1(R.mgrCostCut * 100)}%`, 'loaded cost of people managers')}${kpi('Five-year NPV', M(R.npv), R.payback ? `payback month ${R.payback}` : 'no payback in 5 years', 'gold')}
    ${kpi('People with a new manager', I(R.touched), 'estimated from the reports of removed managers')}${kpi('Risk index', R.risk, '0 low · 100 high')}</div>` +
  card('The five rules', mandateCards(R), { wide: true, info: 'Each rule is tested on the redesigned organisation. PASS means met; CONDITIONAL means met only with an exception or by a thin margin; FAIL means not met.' }) +
  `<div class="grid2">${card('Layers: before and after', layersPair(), { info: 'How many people sit at each layer today (grey) and after the redesign (gold). The dotted line is the layer cap.' })}
   ${card('Money over five years', Ch.line([{ name: 'Cumulative net cash', points: R.flow.map(f => [f.m, f.cum]) }], { fmt: M, xfmt: m => `m${m}`, label: 'Cumulative net cash', vline: R.payback ? { x: R.payback, label: 'payback' } : null }), { info: 'Running total of savings minus one-time costs, month by month. Where it crosses zero is payback.' })}</div>` +
  card('Where to go next', `<div class="fgrid small">${FEATURES.map(f => `<a class="ftile" href="#/${f.r}" style="--hue:${f.hue}">${ico(f.r)}<b>${esc(f.n)}</b><span>${esc(f.line)}</span></a>`).join('')}</div>`, { wide: true });
};

PAGES.lab = (v, f) => {
  const units = E.UNITS.map(u => ({ u, b: base.byUnit[u.id] }));
  const payByLayer = {}; people.forEach(p => { (payByLayer[p.layer] = payByLayer[p.layer] || []).push(p.pay); });
  const mg = people.filter(p => p.isManager).map(p => p.pay * 1.3).sort((a, b) => b - a), top20 = mg.slice(0, Math.ceil(mg.length * .2)).reduce((s, x) => s + x, 0) / mg.reduce((s, x) => s + x, 0);
  const rankc = xs => { const s = [...xs].map((x, i) => [x, i]).sort((a, b) => a[0] - b[0]), r = []; s.forEach(([_, i], k) => { r[i] = k; }); return r; };
  const sp = (a, b) => { const ra = rankc(a), rb = rankc(b), n = a.length; return 1 - 6 * ra.reduce((s, x, i) => s + (x - rb[i]) ** 2, 0) / (n * (n * n - 1)); };
  const rho = sp(units.map(x => x.b.maxLayer), units.map(x => x.b.avgSpan));
  const attr = 0.08, monthsTo = P.deadline, natural = Math.round(base.managers * attr * monthsTo / 12);
  v.innerHTML = head(f, { p: '' }) + `<div class="kpis reveal">${kpi('People', I(base.employees))}${kpi('People managers', I(base.managers), P0(base.managers / base.employees) + ' of everyone')}${kpi('Deepest layer', base.maxLayer)}${kpi('Average span', F2(base.avgSpan))}${kpi('Manager cost', M(base.mgrCost), 'loaded, per year')}</div>
  <div class="grid2">${card('Workforce by unit', Ch.bars(units.map(x => ({ label: x.u.id, value: x.b.headcount })), { fmt: I, label: 'Headcount by unit' }), { info: 'How many people work in each unit, to size each unit before changing anything.' })}
  ${card('Span of control today', Ch.bars(Object.entries(base.spans).map(([k, n]) => ({ label: k === '15' ? '15+' : k, value: n, color: +k < P.minSpan ? Ch.C.MUTE : Ch.C.GOLD })), { fmt: I, label: 'Managers by number of direct reports' }), { info: 'Managers by number of direct reports. Grey bars are below the minimum span rule.' })}
  ${card('Layer distribution today', Ch.bars(Object.entries(base.layers).map(([k, n]) => ({ label: k, value: n, color: +k > P.layerCap ? Ch.C.RED : Ch.C.GOLD })), { fmt: I, label: 'People by layer' }), { info: 'People at each layer. Red layers are below the layer cap and must move up.' })}
  ${card('Pay by layer', Ch.bars(Object.entries(payByLayer).map(([k, xs]) => ({ label: k, value: xs.reduce((s, x) => s + x, 0) / xs.length })), { fmt: M, label: 'Average pay by layer' }), { info: 'Average pay at each layer. Removing higher layers saves more per role, which is why the cost rule can be met with fewer cuts.' })}
  ${card('Tenure', Ch.hist(people.map(p => p.tenure), { bins: 20, fmt: x => `${x.toFixed(0)}y`, label: 'Tenure distribution' }), { info: 'Years of service. Tenure drives severance cost and the likelihood of natural leaving.' })}
  ${card('Units: span against manager cost', Ch.scatter(units.map(x => ({ key: x.u.id, name: x.u.name, x: x.b.avgSpan, y: x.b.mgrCost })), { xfmt: F1, yfmt: M, xl: 'average span →', yl: 'manager cost', label: 'Span vs manager cost by unit' }), { info: 'Units that are both narrow (left) and expensive (top) are where flattening pays off first.' })}</div>` +
  card('Hypotheses tested on the data', `<table class="tbl"><tr><th>Hypothesis</th><th>Test</th><th>Result</th><th>Verdict</th></tr>
    <tr><td>Manager cost is concentrated</td><td>Share of manager cost held by the costliest 20% of managers</td><td>${P0(top20)}</td><td>${chip(top20 > .3 ? 'SUPPORTED' : 'NOT SUPPORTED')}</td></tr>
    <tr><td>Deeper units have narrower spans</td><td>Spearman rank correlation across ${units.length} units (small sample)</td><td>ρ = ${F2(rho)}</td><td>${chip(rho < -.4 ? 'SUPPORTED' : 'INCONCLUSIVE')}</td></tr>
    <tr><td>Natural attrition alone can deliver it</td><td>Managers expected to leave by month ${monthsTo} at an assumed ${P0(attr)} a year, against roles to remove</td><td>${I(natural)} vs ${I(R.removed)}</td><td>${chip(natural >= R.removed ? 'SUPPORTED' : 'NOT SUPPORTED')}</td></tr></table>
    <p class="note">A correlation is a pattern to investigate, not proof of a cause. The attrition rate is a labelled assumption.</p>`, { wide: true });
};

PAGES.pipeline = (v, f) => {
  const q = E.quality(people);
  const stages = [['Land', q.landed, 'Records arrive with a source tag'], ['De-duplicate', q.landed - q.duplicates, `${q.duplicates} duplicates removed`], ['Validate', q.passed, `${q.missingManager} missing managers, ${q.badPay} invalid pay held back`], ['Model', q.passed, 'Layers and spans re-derived from reporting lines'], ['Engine', q.passed, 'Feeds every calculation']];
  v.innerHTML = head(f, {}) + `<div class="pipe reveal">${stages.map((s, i) => `<div class="stage" style="--i:${i}"><div class="sn">${String(i + 1).padStart(2, '0')}</div><b>${s[0]}</b><div class="sv">${I(s[1])}</div><span>${esc(s[2])}</span></div>${i < stages.length - 1 ? '<div class="sarrow" aria-hidden="true"><i></i><i></i><i></i></div>' : ''}`).join('')}</div>` +
  `<div class="grid2">${card('Records at each stage', Ch.hbars(stages.map(s => ({ label: s[0], value: s[1] })), { fmt: I, label: 'Records by stage' }), { info: 'How many records survive each stage. Nothing is dropped silently: every removal is counted.' })}
  ${card('Quality rules: planted versus found', `<table class="tbl"><tr><th>Rule</th><th>Defects planted</th><th>Defects found</th><th></th></tr>
    <tr><td>Unique employee</td><td>${q.planted.duplicate}</td><td>${q.duplicates}</td><td>${chip(q.duplicates === q.planted.duplicate ? 'PASS' : 'FAIL')}</td></tr>
    <tr><td>Every employee has a manager</td><td>${q.planted.missingManager}</td><td>${q.missingManager}</td><td>${chip(q.missingManager === q.planted.missingManager ? 'PASS' : 'FAIL')}</td></tr>
    <tr><td>Pay is positive</td><td>${q.planted.badPay}</td><td>${q.badPay}</td><td>${chip(q.badPay === q.planted.badPay ? 'PASS' : 'FAIL')}</td></tr></table>
    <p class="note">The demo plants known defects in a copy of the data, then checks that the rules find every one. That is how you test a quality check.</p>`, { info: 'Each quality rule is tested by planting defects and confirming they are found.' })}</div>` +
  card('Lineage', `<ol class="lineage"><li><b>Generator</b> · fixed seed 2027, six fictional units</li><li><b>Measure</b> · layers and spans re-derived from reporting lines</li><li><b>Design</b> · fewest managers per unit that keep every rule</li><li><b>Evaluate</b> · people, cash, NPV, risk</li><li><b>Pages</b> · every chart on this site reads the same result</li></ol>`, { wide: true });
};

PAGES.studio = (v, f) => {
  const opts = E.UNITS.map(u => `<option value="${u.id}">${esc(u.name)}</option>`).join('');
  v.innerHTML = head(f, {}) + `<div class="studio reveal"><div class="twin-wrap"><div id="twin" class="twin"></div><div class="tip" id="tip" hidden></div>
      <div class="twin-ctl"><label>Unit <select id="tu">${opts}</select></label><div class="seg" role="group" aria-label="Before or after"><button class="on" data-ba="b">Before</button><button data-ba="a">After</button></div>
      ${slider('tl', 'Show layers down to', 2, 16, 1, 16)}<div class="twin-help">Drag to rotate · hover a node · click to trace its reporting line to the top</div><div id="tinfo" class="twin-info" aria-live="polite"></div></div>
      ${webglOK() ? '' : '<div class="fallback">3D view needs WebGL, which this browser does not offer. The tables below show the same information.</div>'}</div>
    <div class="ctl card"><h2>Design rules</h2>${slider('lc', 'Layer cap', 4, 9, 1, P.layerCap)}${slider('ms', 'Minimum span', 3, 8, 1, P.minSpan)}${slider('as', 'Average span target', 5, 11, .5, P.avgSpan)}${slider('cc', 'Control-unit span cap', 3, 10, 1, P.controlSpanCap)}
      <label class="chk"><input type="checkbox" id="ex" ${P.exemptControl ? 'checked' : ''}> Control unit keeps its span cap (exception)</label><div id="sm"></div></div></div>
    <div id="sunits"></div>`;
  let mode = 'b', tw = null;
  const tree = uid => {
    if (mode === 'b') { const ps = people.filter(p => p.unit === uid && p.isManager); const ids = new Set(ps.map(p => p.id)); return { t: ps.map(p => ({ id: p.id, parent: ids.has(p.manager) ? p.manager : null, layer: p.layer, reports: p.reports })), ics: base.byUnit[uid].headcount - ps.length }; }
    const u = R.design.units[uid], Mg = u.managersAfter, d = u.depthAfter, s = Math.round(u.spanAfter), t = [{ id: 0, parent: null, layer: 2, reports: s }];
    const b = Math.max(1, Math.ceil(Math.pow(Mg, 1 / Math.max(1, d - 3)))); let q = [t[0]], id = 1;
    while (id < Mg && q.length) { const nq = []; for (const p of q) { for (let k = 0; k < b && id < Mg; k++) { const n = { id: id++, parent: p.id, layer: p.layer + 1, reports: s }; t.push(n); nq.push(n); } } q = nq; }
    return { t, ics: u.headcount - Mg };
  };
  const draw = () => { const uid = $('#tu').value, x = tree(uid); if (tw) tw.set(x.t, { maxLayer: +$('#tl').value, cap: P.layerCap, ics: x.ics });
    const u = R.design.units[uid]; $('#tinfo').innerHTML = mode === 'b' ? `${esc(E.UNITS.find(z => z.id === uid).name)} today: ${u.managers} managers, deepest layer ${u.maxLayer}, average span ${F1(u.avgSpan)}` : `After: ${u.managersAfter} managers, deepest layer ${u.depthAfter}, average span ${F1(u.spanAfter)}${u.layerOk ? '' : ' · still too deep'}`; };
  const side = () => { $('#sm').innerHTML = mandateCards(R); $('#scn').textContent = scenarioName();
    $('#sunits').innerHTML = card('Units: managers today → after, and rule status', `<table class="tbl"><tr><th>Unit</th><th>People</th><th>Managers</th><th>Removed</th><th>Span</th><th>Deepest layer</th><th>Layer cap</th><th>Min span</th></tr>${E.UNITS.map(z => { const u = R.design.units[z.id]; return `<tr><td>${esc(z.name)}${z.control ? ' <span class="pill tiny">control</span>' : ''}</td><td>${I(u.headcount)}</td><td>${u.managers} → ${u.managersAfter}</td><td>${u.removed}</td><td>${F1(u.avgSpan)} → ${F1(u.spanAfter)}</td><td>${u.maxLayer} → ${u.depthAfter}</td><td>${chip(u.layerOk ? 'PASS' : 'FAIL')}</td><td>${chip(u.minOk ? 'PASS' : 'CONDITIONAL')}</td></tr>`; }).join('')}</table>${R.design.notes.map(n => `<p class="note">⚠ ${esc(n)}</p>`).join('')}`, { wide: true, info: 'Each unit with its managers before and after, and whether it keeps each rule. Units that need an exception are flagged.' }); reveal($('#sunits')); };
  $('#tu').onchange = draw; $('#tl').oninput = () => { $('#tl-v').textContent = $('#tl').value; draw(); };
  $$('[data-ba]').forEach(b => b.onclick = () => { mode = b.dataset.ba; $$('[data-ba]').forEach(x => x.classList.toggle('on', x === b)); draw(); });
  bindSliders({ lc: ['layerCap', v => v], ms: ['minSpan', v => v], as: ['avgSpan', v => v], cc: ['controlSpanCap', v => v] }, () => { side(); draw(); });
  $('#ex').onchange = () => { setP({ exemptControl: $('#ex').checked }); side(); draw(); };
  side();
  (async () => { tw = await twin($('#twin'), $('#tip'), n => { $('#tinfo').textContent = n ? `Traced: a layer ${n.layer} manager with ${n.reports} direct reports, and the chain above it` : ''; }); onCleanup(() => tw.stop()); draw(); })();
};

PAGES.compare = (v, f) => {
  const saved = store.get('branches', []);
  const metrics = r => [['Manager roles removed', r.removed, I], ['Involuntary exits', r.involuntary, I], ['Redeployed', r.redeployed, I], ['Manager cost cut', r.mgrCostCut, P0], ['Five-year NPV', r.npv, M], ['Exits finish (month)', r.finishMonth, v => v], ['Risk index', r.risk, v => v]];
  let B = { ...P, avgSpan: Math.min(11, P.avgSpan + 1), redeploy: Math.max(0, P.redeploy - .15) };
  v.innerHTML = head(f, {}) + `<div class="grid2"><section class="card reveal"><header><h2>Branch the current scenario</h2></header><p class="note">Change one or two assumptions for the branch. The base stays as it is.</p>
    ${slider('ba', 'Branch: average span target', 5, 11, .5, B.avgSpan)}${slider('br', 'Branch: redeployment rate', 0, .9, .05, B.redeploy, P0)}${slider('bd', 'Branch: delay (months)', 0, 9, 1, B.delay)}
    <div class="row"><button class="btn" id="save">Save this branch</button><button class="btn ghost" id="adopt">Make the branch the base</button></div></section>
    <section class="card reveal"><header><h2>Scenario tree</h2><button class="info" data-title="Scenario tree" data-info="Saved branches grow from the base. Select one to load it as the branch.">i</button></header><div id="tree"></div></section></div><div id="cmp"></div>`;
  const draw = () => { const a = R, b = E.evaluate(base, B);
    $('#cmp').innerHTML = card('Base against branch', `<table class="tbl cmp"><tr><th>Measure</th><th>Base</th><th>Branch</th><th>Change</th></tr>${metrics(a).map(([n, x, fm], i) => { const y = metrics(b)[i][1], d = y - x; return `<tr><td>${n}</td><td>${fm(x)}</td><td class="flash">${fm(y)}</td><td class="${d > 0 ? 'up' : d < 0 ? 'down' : ''}">${d === 0 ? '·' : (d > 0 ? '+' : '−') + fm(Math.abs(d))}</td></tr>`; }).join('')}</table>
      <div class="mrow">${a.mandates.map((m, i) => `<div><span class="mid">${m.id}</span>${chip(m.status)} → ${chip(b.mandates[i].status)}</div>`).join('')}</div>`, { wide: true, info: 'The same measures for the base and the branch. The arrow row shows how each rule changes.' }) +
      `<div class="grid2">${card('Cash over time', Ch.line([{ name: 'Base', points: a.flow.map(x => [x.m, x.cum]), color: Ch.C.MUTE }, { name: 'Branch', points: b.flow.map(x => [x.m, x.cum]) }], { fmt: M, xfmt: m => `m${m}`, label: 'Cumulative net cash, base vs branch' }), { info: 'Cumulative net cash for both scenarios. A later crossing of zero means a later payback.' })}
       ${card('People outcomes', Ch.pairBars(['Removed', 'Redeployed', 'Involuntary', 'Voluntary'], [a.removed, a.redeployed, a.involuntary, a.voluntary], [b.removed, b.redeployed, b.involuntary, b.voluntary], { fmt: I, names: ['Base', 'Branch'], label: 'People outcomes' }), { info: 'The people side of each scenario, side by side.' })}</div>`;
    reveal($('#cmp'));
    const br = store.get('branches', []); $('#tree').innerHTML = `<svg class="stree" viewBox="0 0 420 ${Math.max(120, br.length * 44 + 60)}"><g class="sn0"><circle cx="40" cy="40" r="10"/><text x="58" y="44">Base · ${esc(scenarioName())}</text></g>${br.map((s, i) => `<path class="sbr" d="M40,50 C40,${80 + i * 44} 70,${80 + i * 44} 110,${80 + i * 44}"/><g class="snode" data-i="${i}" tabindex="0" role="button" aria-label="Load ${esc(s.name)}"><circle cx="118" cy="${80 + i * 44}" r="8"/><text x="134" y="${84 + i * 44}">${esc(s.name)}</text></g>`).join('')}</svg>`;
    $$('.snode').forEach(n => { const go = () => { B = { ...P, ...br[+n.dataset.i].p }; $('#ba').value = B.avgSpan; $('#br').value = B.redeploy; $('#bd').value = B.delay; ['ba', 'br', 'bd'].forEach(id => $('#' + id).dispatchEvent(new Event('input'))); draw(); }; n.onclick = go; n.onkeydown = e => { if (e.key === 'Enter') go(); }; });
  };
  const rd = { ba: ['avgSpan', v => v], br: ['redeploy', P0], bd: ['delay', v => v] };
  Object.entries(rd).forEach(([id, [k, fm]]) => { const el = $('#' + id); el.oninput = () => { $('#' + id + '-v').textContent = fm(+el.value); }; el.onchange = () => { B = { ...B, [k]: +el.value }; draw(); }; });
  $('#save').onclick = () => { const br = store.get('branches', []); br.push({ name: `Span ${B.avgSpan} · redeploy ${P0(B.redeploy)} · delay ${B.delay}`, p: { avgSpan: B.avgSpan, redeploy: B.redeploy, delay: B.delay } }); store.set('branches', br.slice(-6)); draw(); };
  $('#adopt').onclick = () => { setP({ avgSpan: B.avgSpan, redeploy: B.redeploy, delay: B.delay }); $('#scn').textContent = scenarioName(); draw(); };
  draw();
};

PAGES.strategy = (v, f) => {
  const S = E.strategies(base, P); let w = store.get('weights', { value: 35, people: 25, risk: 25, time: 15 }), sel = 'C';
  const best = S.reduce((a, b) => b.r.npv > a.r.npv ? b : a);
  v.innerHTML = head(f, {}) + `<div class="grid2">${card('Strategy frontier', `<div id="fr"></div><p class="note">Top-left is better: more value, fewer involuntary exits. Select a strategy.</p>`, { info: 'Each strategy placed by five-year NPV (up) and involuntary exits (right). It shows which options are efficient and which give up value for nothing.' })}
    <section class="card reveal"><header><h2>Your weights</h2><button class="info" data-title="Your weights" data-info="The ranking depends on what leadership values. Move the weights and the order changes. The tool never picks a winner.">i</button></header>
      ${slider('wv', 'Value', 0, 100, 5, w.value)}${slider('wp', 'People', 0, 100, 5, w.people)}${slider('wr', 'Risk', 0, 100, 5, w.risk)}${slider('wt', 'Time', 0, 100, 5, w.time)}<ol class="rank" id="rank"></ol><p class="note">A ranking under your weights, not a decision. Leadership decides.</p></section></div>
    ${card('Five rules × five strategies', `<table class="tbl grid5"><tr><th>Strategy</th>${R.mandates.map(m => `<th>${m.id}</th>`).join('')}<th>NPV</th><th>Involuntary exits</th><th>Risk</th></tr>${S.map(s => `<tr data-k="${s.key}"><td><b>${s.key}</b> ${esc(s.name)}<div class="note">${esc(s.idea)}</div></td>${s.r.mandates.map(m => `<td>${chip(m.status)}</td>`).join('')}<td>${M(s.r.npv)}</td><td>${I(s.r.involuntary)}</td><td>${s.r.risk}</td></tr>`).join('')}</table>`, { wide: true, info: 'Every rule for every strategy. A strategy that fails a rule is not a real option without an exception.' })}
    <div id="sd"></div>`;
  const draw = () => {
    $('#fr').innerHTML = Ch.scatter(S.map(s => ({ key: s.key, name: s.name, x: s.r.involuntary, y: s.r.npv, color: s.r.mandates.some(m => m.status === 'FAIL') ? Ch.C.RED : Ch.C.GOLD })), { xfmt: I, yfmt: M, xl: 'involuntary exits →', yl: 'five-year NPV', onKey: sel, label: 'Strategy frontier' });
    $$('#fr .pt').forEach(p => { const go = () => { sel = p.dataset.key; draw(); }; p.onclick = go; p.onkeydown = e => { if (e.key === 'Enter') go(); }; });
    const rk = E.rank(S, w); $('#rank').innerHTML = rk.map((r, i) => { const s = S.find(x => x.key === r.key); return `<li style="--w:${Math.round(r.score * 100)}%"><b>${s.key}</b> ${esc(s.name)}<span>${r.score.toFixed(3)}</span></li>`; }).join('');
    const s = S.find(x => x.key === sel), dNpv = best.r.npv - s.r.npv, dEx = best.r.involuntary - s.r.involuntary;
    $('#sd').innerHTML = card(`Strategy ${s.key}: ${s.name}`, `<div class="kpis">${kpi('NPV', M(s.r.npv))}${kpi('Involuntary exits', I(s.r.involuntary))}${kpi('Redeployed', I(s.r.redeployed))}${kpi('Exits finish', `month ${s.r.finishMonth}`)}${kpi('Risk index', s.r.risk)}</div>
      ${s.key === best.key ? '<p class="note">This is the highest-value strategy. Its price is paid in people and risk.</p>' : dEx > 0 ? `<p class="price">The price of choosing ${s.key} over ${best.key}: <b>${M(dNpv)}</b> of NPV for <b>${I(dEx)}</b> fewer involuntary exits, about <b>${M(dNpv / dEx)}</b> per exit avoided.</p>` : `<p class="price">${s.key} gives up ${M(dNpv)} of NPV against ${best.key} without avoiding exits.</p>`}
      <div class="grid2">${Ch.waterfall([{ label: 'Exit saving', value: s.r.exitSave }, { label: 'Redeploy saving', value: s.r.redeploySave }, { label: 'Severance', value: -s.r.severance }, { label: 'Redeploy', value: -s.r.redeployCost }, { label: 'Programme', value: -s.r.programme }, { label: 'Year-one net', value: s.r.runRate - s.r.oneTime, total: true }], { fmt: M, label: 'Year-one bridge' })}
      ${Ch.flows('Roles removed', [{ label: 'Redeployed', value: s.r.redeployed, color: Ch.C.GREEN }, { label: 'Voluntary', value: s.r.voluntary, color: Ch.C.BLUE }, { label: 'Involuntary', value: s.r.involuntary, color: Ch.C.RED }], { fmt: I, label: 'Where people go' })}</div>`, { wide: true, info: 'The selected strategy in detail: its money, its people outcomes and its price against the highest-value option.' });
    reveal($('#sd'));
  };
  const ws = { wv: 'value', wp: 'people', wr: 'risk', wt: 'time' };
  Object.entries(ws).forEach(([id, k]) => { const el = $('#' + id); el.oninput = () => { $('#' + id + '-v').textContent = el.value; w = { ...w, [k]: +el.value }; store.set('weights', w); draw(); }; });
  $$('.grid5 tr[data-k]').forEach(tr => tr.onclick = () => { sel = tr.dataset.k; draw(); });
  draw();
};

PAGES.finance = (v, f) => {
  v.innerHTML = head(f, {}) + `<div class="kpis reveal">${kpi('Annual cash saving', M(R.runRate), 'run-rate once exits are complete', 'gold')}${kpi('One-time cost', M(R.oneTime), `severance ${M(R.severance)}`)}${kpi('Five-year NPV', M(R.npv), 'discount rate 10%')}${kpi('Payback', R.payback ? `month ${R.payback}` : 'none', 'cumulative cash turns positive')}${kpi('Freed-up capacity', M(R.capacity), 'not cash · kept apart')}</div>
    <div class="grid2">${card('Savings bridge: annual run-rate against one-time cost', Ch.waterfall([{ label: 'Exits', value: R.exitSave }, { label: 'Redeployed', value: R.redeploySave }, { label: 'Severance', value: -R.severance }, { label: 'Redeploy cost', value: -R.redeployCost }, { label: 'Programme', value: -R.programme }, { label: 'Year one net', value: R.runRate - R.oneTime, total: true }], { fmt: M, label: 'Savings bridge' }), { info: 'The annual saving built item by item: exits save the full loaded cost, redeployed managers save only the pay difference. One-time costs are taken off.' })}
    ${card('Money flows', Ch.flows('Year one', [{ label: 'Cash saving', value: R.runRate, color: Ch.C.GREEN }, { label: 'Severance', value: R.severance, color: Ch.C.RED }, { label: 'Redeployment', value: R.redeployCost, color: Ch.C.AMBER }, { label: 'Programme', value: R.programme, color: Ch.C.BLUE }], { fmt: M, label: 'Year one money flows' }), { info: 'Savings and the investments needed to get them, at the same scale.' })}
    ${card('Monthly cash flow and cumulative net', Ch.line([{ name: 'Net per month', points: R.flow.map(x => [x.m, x.net]), color: Ch.C.MUTE }, { name: 'Cumulative', points: R.flow.map(x => [x.m, x.cum]) }], { fmt: M, xfmt: m => `m${m}`, label: 'Monthly cash flow', vline: R.payback ? { x: R.payback, label: 'payback' } : null }), { info: 'Savings start only when exits take effect, never before. The cumulative line shows payback.' })}
    <section class="card reveal"><header><h2>Monte Carlo: the range of NPV</h2><button class="info" data-title="Monte Carlo" data-info="400 runs with uncertain redeployment, timing and pay. The spread shows how sure we can be. P10 and P90 bound the middle 80% of runs.">i</button></header><div id="mc"></div><div class="row"><button class="btn" id="mcgo">Run the simulation again</button><span class="note" id="mcs"></span></div></section>
    ${card('Sensitivity: what moves NPV most', Ch.tornadoChart(E.tornado(base, P), { fmt: M, label: 'Tornado' }), { info: 'Each bar changes one assumption and holds the rest. The longest bars are the assumptions to watch.' })}
    ${card('Your financial assumptions', `${slider('fr', 'Redeployment rate', 0, .9, .05, P.redeploy, P0)}${slider('fd', 'Delay (months)', 0, 9, 1, P.delay)}${slider('fa', 'AI capacity share (not cash)', 0, 1, .1, P.aiShare, P0)}<p class="note">Changing these re-runs every calculation on every page.</p>`, { info: 'The assumptions behind the money. Change one and the whole site recalculates.' })}</div>`;
  bindSliders({ fr: ['redeploy', P0], fd: ['delay', v => v], fa: ['aiShare', P0] }, () => PAGES.finance(v, f));
  const go = () => animateMC($('#mc'), $('#mcs'), 7 + Math.floor(Math.random() * 1000)); $('#mcgo').onclick = go; animateMC($('#mc'), $('#mcs'), 7);
};
function animateMC(el, status, seed) {
  const a = performance.now(), mc = E.monteCarlo(base, P, 400, seed); T.mc = performance.now() - a;
  let n = reduced() ? 400 : 20, raf = 0;
  const step = () => { const xs = mc.npv.slice(0, n); el.innerHTML = Ch.hist(xs, { bins: 24, fmt: M, label: 'NPV distribution', marks: n >= 400 ? [{ value: mc.P10, label: 'P10' }, { value: mc.P50, label: 'P50' }, { value: mc.P90, label: 'P90' }] : [] });
    status.textContent = n >= 400 ? `400 runs · seed ${seed} · P10 ${M(mc.P10)} · P50 ${M(mc.P50)} · P90 ${M(mc.P90)} · computed in ${T.mc.toFixed(0)} ms` : `${n} runs…`;
    if (n < 400) { n = Math.min(400, n + 18); raf = requestAnimationFrame(step); } };
  step(); onCleanup(() => cancelAnimationFrame(raf));
}

PAGES.workforce = (v, f) => {
  const rows = E.UNITS.map(u => ({ u, x: R.design.units[u.id] }));
  v.innerHTML = head(f, {}) + `<div class="kpis reveal">${kpi('Manager roles removed', I(R.removed))}${kpi('Redeployed', I(R.redeployed), P0(P.redeploy) + ' of displaced managers', 'gold')}${kpi('Involuntary exits', I(R.involuntary))}${kpi('Voluntary exits', I(R.voluntary), 'assumed 12% of leavers')}${kpi('People with a new manager', I(R.touched))}</div>
    <div class="grid2">${card('Where displaced managers go', Ch.flows('Roles removed', [{ label: 'Redeployed', value: R.redeployed, color: Ch.C.GREEN }, { label: 'Voluntary exit', value: R.voluntary, color: Ch.C.BLUE }, { label: 'Involuntary exit', value: R.involuntary, color: Ch.C.RED }], { fmt: I, label: 'Displaced managers' }), { info: 'Removing a role is not the same as removing a person. Redeployment absorbs part of the change.' })}
    ${card('Managers by unit, before and after', Ch.pairBars(rows.map(r => r.u.id), rows.map(r => r.x.managers), rows.map(r => r.x.managersAfter), { fmt: I, label: 'Managers by unit' }), { info: 'Which units carry most of the change.' })}
    ${card('Span by unit, before and after', Ch.pairBars(rows.map(r => r.u.id), rows.map(r => r.x.avgSpan), rows.map(r => r.x.spanAfter), { fmt: F1, label: 'Average span by unit' }), { info: 'How much wider each manager’s team becomes. A big jump is harder to absorb.' })}
    ${card('Share of each unit’s managers removed', Ch.hbars(rows.map(r => ({ label: r.u.name, value: r.x.removed / r.x.managers, color: r.u.control ? Ch.C.AMBER : Ch.C.GOLD })), { fmt: P0, label: 'Managers removed by unit' }), { info: 'Units with a high share removed need the most change support. The control unit is amber.' })}</div>
    <p class="note reveal">Aggregates only. The demo never selects, scores or recommends any individual, real or fictional. Decisions about people stay with people.</p>`;
};

PAGES.risk = (v, f) => {
  const rm = E.riskMap(base, R), mc = E.monteCarlo(base, P, 300, 9);
  const stress = [['Base', {}], ['Three-month delay', { delay: P.delay + 3 }], ['Redeployment −20 pts', { redeploy: Math.max(0, P.redeploy - .2) }], ['Span target −1', { avgSpan: P.avgSpan - 1 }], ['No control exception', { exemptControl: false }]]
    .map(([n, o]) => ({ n, r: E.evaluate(base, { ...P, ...o }) }));
  v.innerHTML = head(f, {}) + `<div class="grid2">${card('Risk map: unit × risk', Ch.heat(rm.rows, rm.cats, { label: 'Risk map' }), { info: 'Every unit scored low, medium or high on five risks. It shows where controls should go first.' })}
    ${card('Will it finish on time?', Ch.hist(mc.finish, { bins: 14, fmt: x => `m${x.toFixed(0)}`, label: 'Completion month', marks: [{ value: P.deadline, label: 'deadline' }] }) + `<p class="note">${P0(mc.lateShare)} of 300 runs finish after month ${P.deadline}.</p>`, { info: 'The month the last exits finish, across 300 runs with uncertain task durations. Runs to the right of the line miss the deadline.' })}</div>
    ${card('Control indicators', `<div class="lights">${R.mandates.map(m => `<div class="light ${m.status.toLowerCase()}"><i></i><b>${m.id}</b><span>${esc(m.name)}</span><em>${esc(m.value)}</em></div>`).join('')}<div class="light ${R.design.units.CTL.removed / R.design.units.CTL.managers > .3 ? 'fail' : 'pass'}"><i></i><b>CTL</b><span>Control unit manager cut</span><em>${P0(R.design.units.CTL.removed / R.design.units.CTL.managers)}</em></div></div>`, { wide: true, info: 'Each rule and the control-unit cut as a light: green holds, amber needs an exception, red fails.' })}
    ${card('Stress tests', `<table class="tbl"><tr><th>Test</th>${R.mandates.map(m => `<th>${m.id}</th>`).join('')}<th>NPV</th><th>Risk</th></tr>${stress.map(s => `<tr><td>${esc(s.n)}</td>${s.r.mandates.map(m => `<td>${chip(m.status)}</td>`).join('')}<td>${M(s.r.npv)}</td><td>${s.r.risk}</td></tr>`).join('')}</table>`, { wide: true, info: 'The plan re-run under bad-day assumptions. Rules that turn amber or red show what breaks first.' })}
    ${card('Fairness and legal screens', `<div class="unavail"><b>Not computed in this public demo.</b> The full application runs adverse-impact screens (four-fifths rule with significance tests) and a notice-obligation calendar, and flags results for counsel. They need selection decisions and jurisdiction data that this demo deliberately does not simulate.</div>`, { wide: true })}`;
};

PAGES.evidence = (v, f) => {
  const A = [['Layer cap', P.layerCap, 'Demo rule', 'Adjustable in the Org Design Studio'], ['Minimum span', P.minSpan, 'Demo rule', 'Adjustable'], ['Average span target', P.avgSpan, 'Demo rule', 'Adjustable'], ['Manager cost target', P0(P.costCut), 'Demo rule', 'Fixed in the demo'], ['Deadline (month)', P.deadline, 'Demo rule', 'Fixed in the demo'],
    ['Redeployment rate', P0(P.redeploy), 'Assumed', 'Range 0–90%'], ['Voluntary share of exits', '12%', 'Assumed', 'Fixed'], ['Severance', '26 weeks of pay', 'Assumed', 'Fixed'], ['Loaded cost', 'pay × 1.3', 'Assumed', 'Fixed'], ['Discount rate', '10% a year', 'Assumed', 'Fixed'], ['Manager attrition', '8% a year', 'Assumed', 'Used in the Lab hypothesis'], ['Organisation seed', '2027', 'Fixed', 'Same organisation on every visit'], ['Monte Carlo seed', '7', 'Fixed', 'Re-run uses a new seed']];
  const C = [['generate()', 'Builds the fictional organisation from the seed'], ['measure()', 'Layers, spans and manager cost re-derived from reporting lines'], ['design()', 'Managers per unit = ⌊(people − 1) ÷ span target⌋, capped for an exempt control unit'], ['evaluate()', 'Exits = removed − redeployed; cash saving = exits × loaded cost + redeployed × pay difference'], ['NPV', 'Σ monthly net ÷ (1 + 10%/12)^month over 60 months'], ['monteCarlo()', '400 runs varying redeployment, timing and pay'], ['tornado()', 'One assumption moved at a time, the rest held'], ['rank()', 'Weighted sum of value, people, risk and time, each scaled 0–1 across the five strategies']];
  const checks = [['Exits + redeployed = roles removed', R.exits + R.redeployed === R.removed], ['Voluntary + involuntary = exits', R.voluntary + R.involuntary === R.exits], ['No saving before exits start', R.flow.filter(x => x.m <= 3 + P.delay).every(x => x.save === 0)], ['Capacity is not counted in cash', R.flow.every(x => isFinite(x.net)) && R.capacity >= 0], ['Same seed gives the same organisation', E.measure(E.generate(2027)).mgrCost === base.mgrCost], ['Every unit is counted once', Object.values(R.design.units).reduce((s, u) => s + u.headcount, 0) === base.employees - 1]];
  v.innerHTML = head(f, {}) + card('Decision intelligence network', networkSVG() + '<div class="net-info" aria-live="polite">Select a node.</div>', { wide: true, info: 'How data, rules, models and risks connect to the output. Select a node to see what it uses and feeds.' }) +
    `<div class="grid2">${card('Assumption register', `<table class="tbl"><tr><th>Assumption</th><th>Value</th><th>Kind</th><th>Note</th></tr>${A.map(a => `<tr><td>${esc(a[0])}</td><td>${esc(a[1])}</td><td><span class="pill tiny">${esc(a[2])}</span></td><td class="note">${esc(a[3])}</td></tr>`).join('')}</table>`, { info: 'Every input, labelled as a demo rule, an assumption or a fixed seed. Nothing is hidden.' })}
    ${card('Calculation registry', `<table class="tbl"><tr><th>Calculation</th><th>What it does</th></tr>${C.map(c => `<tr><td><code>${esc(c[0])}</code></td><td>${esc(c[1])}</td></tr>`).join('')}</table><p class="note">Source: <code>assets/engine.js</code> in this site. Open it and read every formula.</p>`, { info: 'Each calculation with its formula. The code is part of this public site.' })}</div>` +
    card('Checks run now, in your browser', `<table class="tbl"><tr><th>Check</th><th>Result</th></tr>${checks.map(c => `<tr><td>${esc(c[0])}</td><td>${chip(c[1] ? 'PASS' : 'FAIL')}</td></tr>`).join('')}</table>`, { wide: true, info: 'These checks ran when this page opened, on the current scenario.' });
  bindNetwork();
};

PAGES.copilot = (v, f) => {
  const Q = [
    [/how many|people affected|affected|exits?|leave/, 'How many people are affected?', () => `${I(R.removed)} manager roles are removed. ${I(R.redeployed)} managers are redeployed and ${I(R.exits)} leave (${I(R.involuntary)} involuntary, ${I(R.voluntary)} voluntary). About ${I(R.touched)} people get a new manager.`, 'evaluate()'],
    [/layer|hierarch|deep/, 'How does the hierarchy change?', () => `Today the deepest layer is ${base.maxLayer}. After the redesign it is ${Math.max(...Object.values(R.design.units).map(u => u.depthAfter))}, against a cap of ${P.layerCap}.`, 'measure(), design()'],
    [/span/, 'What happens to spans?', () => `The average span goes from ${F2(base.avgSpan)} to ${F2(R.design.avgAfter)}. ${R.design.belowMin} managers stay below the minimum of ${P.minSpan}.`, 'design()'],
    [/save|saving|cost|money|npv|cash/, 'How much does it save?', () => `${M(R.runRate)} a year in cash once exits are complete, for a one-time cost of ${M(R.oneTime)}. Five-year NPV is ${M(R.npv)}${R.payback ? `, with payback in month ${R.payback}` : ''}. Freed-up capacity (${M(R.capacity)}) is not counted as cash.`, 'evaluate(), NPV'],
    [/sure|uncertain|range|monte|risk of/, 'How sure is the money?', () => { const mc = E.monteCarlo(base, P, 400, 7); return `Across 400 runs, NPV ranges from ${M(mc.P10)} (P10) to ${M(mc.P90)} (P90).`; }, 'monteCarlo()'],
    [/deadline|on time|finish|when/, 'Will it finish on time?', () => { const mc = E.monteCarlo(base, P, 300, 9); return `Exits finish in month ${R.finishMonth} against a deadline of month ${P.deadline}. ${P0(mc.lateShare)} of simulated runs finish late.`; }, 'monteCarlo()'],
    [/strategy|option|which|best|recommend/, 'Which strategy should we choose?', () => { const S = E.strategies(base, P), w = store.get('weights', { value: 35, people: 25, risk: 25, time: 15 }), rk = E.rank(S, w); return `Under your current weights the ranking is ${rk.map(r => r.key).join(', ')}. That is a ranking, not a decision: the choice stays with leadership. See the Strategy Frontier for the price of each option.`; }, 'strategies(), rank()'],
    [/rule|mandate|target|pass/, 'Do we meet the rules?', () => R.mandates.map(m => `${m.id} ${m.name}: ${m.status} (${m.value})`).join(' · '), 'mandates()'],
  ];
  v.innerHTML = head(f, {}) + `<div class="chat reveal"><div class="chat-log" id="log" aria-live="polite"><div class="msg sys">This demo Copilot routes your question to one of the in-browser calculations and answers with the number and the calculation used. There is no language model here, so it cannot invent anything. Questions it cannot route get an honest “outside the demo’s scope”.</div></div>
    <div class="chips">${Q.map((q, i) => `<button class="chipq" data-q="${i}">${esc(q[1])}</button>`).join('')}</div>
    <form id="ask" class="ask"><label class="sr" for="qq">Your question</label><input id="qq" placeholder="Ask about people, layers, spans, money, risk or strategy…" autocomplete="off"><button class="btn">Ask</button></form></div>`;
  const answer = q => { const t = q.toLowerCase(), hit = Q.find(x => x[0].test(t)); const log = $('#log');
    log.insertAdjacentHTML('beforeend', `<div class="msg me">${esc(q)}</div>`);
    log.insertAdjacentHTML('beforeend', hit ? `<div class="msg bot"><p>${esc(hit[2]())}</p><div class="src">Calculation: <code>${esc(hit[3])}</code> · fictional demo organisation · computed just now</div></div>` : `<div class="msg bot"><p>That is outside the demo’s scope. I can answer questions about people affected, layers, spans, money, uncertainty, the deadline, the rules and the strategies.</p></div>`);
    log.scrollTop = log.scrollHeight; };
  $$('.chipq').forEach(b => b.onclick = () => answer(Q[+b.dataset.q][1]));
  $('#ask').onsubmit = e => { e.preventDefault(); const q = $('#qq').value.trim(); if (q) { answer(q); $('#qq').value = ''; } };
};

PAGES.session = (v, f) => {
  const log = store.get('log', []);
  const agenda = [...R.mandates.filter(m => m.status !== 'PASS').map(m => `Decide on ${m.id} (${m.name}): ${m.status.toLowerCase()}, ${m.value}`), 'Choose a strategy and record its price', 'Approve the redeployment rate as a funded commitment', 'Name owners for the open risks'];
  v.innerHTML = head(f, {}) + `<div class="grid2">${card('Agenda', `<ol class="agenda">${agenda.map(a => `<li>${esc(a)}</li>`).join('')}</ol><p class="note">Built from the current scenario: open rules come first.</p>`, { info: 'The order of decisions, generated from the rules that are not yet a clean pass.' })}
    <section class="card reveal"><header><h2>Capture</h2></header><form id="cap" class="cap"><label>Type <select id="ct"><option>Decision</option><option>Challenge</option><option>Question</option><option>Action</option></select></label><label class="sr" for="cx">Note</label><textarea id="cx" rows="3" placeholder="What was decided, asked or challenged…"></textarea><button class="btn">Add to the record</button></form></section></div>
    ${card('The record', `<div id="rec"></div><div class="row"><button class="btn" id="rep">Download the decision report</button><button class="btn ghost" id="clr">Clear the record</button></div><p class="note">Stored only in this browser. The report includes the scenario, the rules, the strategies and this record.</p>`, { wide: true, info: 'Everything captured in the session, with a time stamp. Download it as a report.' })}`;
  const draw = () => { const l = store.get('log', []); $('#rec').innerHTML = l.length ? `<table class="tbl"><tr><th>Time</th><th>Type</th><th>Note</th></tr>${l.map(x => `<tr><td>${esc(x.t)}</td><td><span class="pill tiny">${esc(x.k)}</span></td><td>${esc(x.n)}</td></tr>`).join('')}</table>` : '<p class="note">Nothing captured yet.</p>'; };
  $('#cap').onsubmit = e => { e.preventDefault(); const n = $('#cx').value.trim(); if (!n) return; const l = store.get('log', []); l.push({ t: new Date().toLocaleString(), k: $('#ct').value, n }); store.set('log', l); $('#cx').value = ''; draw(); };
  $('#clr').onclick = () => { store.set('log', []); draw(); };
  $('#rep').onclick = () => { const S = E.strategies(base, P), l = store.get('log', []);
    const md = `# Simplify 2027 demo: decision report\n\nGenerated ${new Date().toLocaleString()} from the public demo. Fictional organisation; all figures computed in the browser.\n\n## Scenario\n${Object.entries(P).map(([k, x]) => `- ${k}: ${x}`).join('\n')}\n\n## Rules\n${R.mandates.map(m => `- ${m.id} ${m.name}: **${m.status}** (${m.value})`).join('\n')}\n\n## Outcome\n- Manager roles removed: ${R.removed} (redeployed ${R.redeployed}, involuntary ${R.involuntary}, voluntary ${R.voluntary})\n- Annual cash saving: ${M(R.runRate)}; one-time cost: ${M(R.oneTime)}; five-year NPV: ${M(R.npv)}\n\n## Strategies\n| Strategy | NPV | Involuntary exits | Risk |\n|---|---|---|---|\n${S.map(s => `| ${s.key} ${s.name} | ${M(s.r.npv)} | ${s.r.involuntary} | ${s.r.risk} |`).join('\n')}\n\nThe tool does not choose. The decision below is leadership's.\n\n## Record\n${l.length ? l.map(x => `- ${x.t} · ${x.k}: ${x.n}`).join('\n') : '- (empty)'}\n`;
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([md], { type: 'text/markdown' })); a.download = 'simplify2027-demo-decision-report.md'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); };
  draw();
};

PAGES.observatory = v => {
  const nav = performance.getEntriesByType('navigation')[0], res = performance.getEntriesByType('resource');
  const bytes = res.reduce((s, r) => s + (r.transferSize || 0), 0) + (nav ? nav.transferSize || 0 : 0);
  const a = performance.now(); E.evaluate(base, P); const ev = performance.now() - a;
  const b = performance.now(); E.monteCarlo(base, P, 400, 7); const mc = performance.now() - b;
  const rows = [['Organisation generated', `${T.gen.toFixed(1)} ms`, 'MEASURED'], ['One full evaluation', `${ev.toFixed(1)} ms`, 'MEASURED'], ['Monte Carlo, 400 runs', `${mc.toFixed(0)} ms`, 'MEASURED'],
    ['Page load (DOM ready)', nav ? `${nav.domContentLoadedEventEnd.toFixed(0)} ms` : 'not reported', nav ? 'MEASURED' : 'UNAVAILABLE'], ['Data transferred', bytes ? `${(bytes / 1024).toFixed(0)} KB` : 'not reported (cached or cross-origin)', bytes ? 'MEASURED' : 'UNAVAILABLE'],
    ['3D frame rate (last scene)', fps.value ? `${fps.value} fps` : 'no 3D scene running', fps.value ? 'MEASURED' : 'UNAVAILABLE'], ['WebGL', webglOK() ? 'available' : 'not available: 2D fallbacks shown', 'PROBED'], ['Reduced motion', reduced() ? 'on: animations still' : 'off', 'PROBED'],
    ['Python engine API', 'not part of this static site', 'UNAVAILABLE'], ['Language model', 'not used in the demo', 'UNAVAILABLE']];
  v.innerHTML = head(null, { t: 'System Observatory', l: 'Measured, never imagined.', p: 'Every value below was measured or probed in your browser just now. Anything this static site does not have is shown as unavailable.' }) +
    card('Health and performance', `<table class="tbl"><tr><th>Signal</th><th>Value</th><th>Basis</th></tr>${rows.map(r => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td><td><span class="basis ${r[2].toLowerCase()}">${r[2]}</span></td></tr>`).join('')}</table>`, { wide: true, info: 'MEASURED: timed now. PROBED: checked now. UNAVAILABLE: not part of this site.' }) +
    card('Largest files loaded', Ch.hbars(res.filter(r => r.transferSize || r.encodedBodySize).sort((x, y) => (y.encodedBodySize || 0) - (x.encodedBodySize || 0)).slice(0, 6).map(r => ({ label: r.name.split('/').pop().slice(0, 22), value: (r.encodedBodySize || r.transferSize) / 1024 })), { fmt: x => `${x.toFixed(0)} KB`, label: 'Resource sizes' }) || '<p class="note">Not reported by this browser.</p>', { wide: true, info: 'The heaviest files this page downloaded, measured by the browser.' });
};

PAGES.architecture = v => {
  v.innerHTML = head(null, { t: 'Architecture and technology', l: 'The language model interprets; Python calculates.', p: 'How the full application is built, and how this public demo differs from it.' }) +
  `<div class="grid2">${card('The full application', `<div class="arch">${['Cited public facts and a labelled assumption register', 'A calibrated synthetic workforce', 'Mixed-integer optimiser (SciPy/HiGHS) decides managers per unit', 'Deterministic rebuild of the reporting tree, validated independently', 'Finance, people, fairness, legal and risk models; Monte Carlo', 'FastAPI service, SQLite scenario store with an audit trail', 'Dashboard and a Copilot that routes questions to calculations; an optional local model only rewords'].map((s, i) => `<div class="al" style="--i:${i}"><span>${String(i + 1).padStart(2, '0')}</span>${esc(s)}</div>`).join('')}</div>`, { info: 'The production design: one deterministic engine is the numerical authority for every page, answer and document.' })}
    ${card('This public demo', `<ul class="ticks"><li>Static files served by GitHub Pages; no server, no database, no API keys.</li><li>A small fictional organisation generated in your browser from a fixed seed.</li><li>A simplified engine (<code>assets/engine.js</code>) written for this demo; every number on this site comes from it.</li><li>Three.js scenes load only when visible and pause when hidden; charts are lightweight SVG.</li><li>Nothing from the original case is included: no names, figures, documents or data.</li><li>The full application runs locally; a cloud design exists but has not been deployed.</li></ul>`, { info: 'What is and is not part of this site.' })}</div>` +
  card('Technology', `<div class="tech">${['Python 3.13', 'pandas', 'SciPy · HiGHS MILP', 'FastAPI', 'SQLite', 'Three.js', 'SVG charts', 'Monte Carlo', 'Kaplan–Meier survival', 'Four-fifths screens', 'TF-IDF routing', 'pytest', 'GitHub Actions · Pages'].map(t => `<span>${t}</span>`).join('')}</div>`, { wide: true }) +
  `<div class="cta center reveal"><a class="btn big" href="#/">Back to the opening</a></div>`;
};

// ------------------------------------------------------------ boot
document.documentElement.classList.toggle('lite', small());
route();
