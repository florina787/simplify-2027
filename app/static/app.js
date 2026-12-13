// Simplify 2027 decision platform - single-page UI. Every number shown comes from the API (Python engine).
import { renderAnswer, askCopilot, copilotPage } from './intel.js';
import { showHome, showFeatures, hideHome } from './cinema.js';
import * as Story from './story.js';
const $ = (s, el = document) => el.querySelector(s);
const view = () => $('#view');
const S = { meta: null, base: null, cur: null, curOv: {}, saved: [], rm: matchMedia('(prefers-reduced-motion: reduce)').matches };
const api = async (u, body, method) => {
  const r = await fetch(u, body ? { method: method || 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {});
  if (!r.ok) throw new Error(`${u}: ${r.status} ${await r.text()}`);
  return r.json();
};
const fmt = {
  usd: v => v == null ? '-' : (Math.abs(v) >= 1e9 ? `$${(v / 1e9).toFixed(2)}bn` : `$${(v / 1e6).toFixed(0)}m`),
  int: v => v == null ? '-' : Math.round(v).toLocaleString('en-US'),
  pct: v => v == null ? '-' : `${(v * 100).toFixed(1)}%`,
  f2: v => v == null ? '-' : (+v).toFixed(2),
};
const ref = (id, txt) => `<span class="ref" data-ref="${id}">${txt ?? id}</span>`;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const spin = t => `<span class="spinner"></span> <span class="muted">${t || 'Running the engine...'}</span>`;
const DARK = { paper_bgcolor: 'rgba(0,0,0,0)', plot_bgcolor: 'rgba(0,0,0,0)', font: { color: '#c9d3f0', size: 12 }, margin: { l: 56, r: 16, t: 30, b: 44 },
  xaxis: { gridcolor: '#1f2a45', zerolinecolor: '#2b3858' }, yaxis: { gridcolor: '#1f2a45', zerolinecolor: '#2b3858' }, legend: { orientation: 'h', y: -0.18 } };
const COLORS = ['#4f8cff', '#8b6cff', '#22d3ee', '#34d399', '#fbbf24', '#f87171', '#f472b6', '#a3e635', '#38bdf8', '#c084fc', '#fb923c', '#94a3b8', '#2dd4bf', '#e879f9'];
function plot(id, data, layout = {}, meta) {
  const el = document.getElementById(id); if (!el) return;
  const L = Object.assign({}, DARK, layout, { xaxis: Object.assign({}, DARK.xaxis, layout.xaxis), yaxis: Object.assign({}, DARK.yaxis, layout.yaxis) });
  if (!S.rm) L.transition = { duration: 500, easing: 'cubic-in-out' };
  const cfg = { displaylogo: false, responsive: true, toImageButtonOptions: { format: 'png', filename: id } };
  // Progressive entrance: the first time a bar or line chart is drawn it grows from zero to the engine's values.
  // Only the real data is animated; nothing is invented. Skipped under reduced motion.
  const grow = !S.rm && !el.data && data.length && data.every(t => (t.type === 'bar' || t.type === 'scatter') && Array.isArray(t.orientation === 'h' ? t.x : t.y) && (t.orientation === 'h' ? t.x : t.y).every(v => typeof v === 'number'));
  if (grow) {
    const zero = data.map(t => t.orientation === 'h' ? { ...t, x: t.x.map(() => 0) } : { ...t, y: t.y.map(() => 0) });
    const ax = data[0].orientation === 'h' ? 'xaxis' : 'yaxis', vals = data.flatMap(t => t.orientation === 'h' ? t.x : t.y);
    const lo = Math.min(0, ...vals), hi = Math.max(0, ...vals), pad = (hi - lo) * 0.08 || 1;
    const L0 = { ...L, [ax]: { ...L[ax], range: L[ax].range || [lo - (lo < 0 ? pad : 0), hi + pad] } };
    Plotly.react(el, zero, L0, cfg).then(() => Plotly.animate(el, { data, layout: L }, { transition: { duration: 750, easing: 'cubic-out' }, frame: { duration: 750, redraw: false } })).catch(() => Plotly.react(el, data, L, cfg));
  } else Plotly.react(el, data, L, cfg);
  if (meta) { let m = el.nextElementSibling; if (!m || !m.classList.contains('meta')) { m = document.createElement('div'); m.className = 'meta'; el.after(m); }
    m.innerHTML = `Source: ${meta.calc.map(c => ref(c)).join(', ')} · scenario ${S.cur ? S.cur.scenario_hash : '-'} · ${meta.note || 'engine output'} · synthetic workforce`; }
}

// ------------------------------------------------------------------ navigation
const PAGES = [
  ['lab', 'Data Science Lab', 'lab', 1], ['copilot', 'Decision Copilot', 'chat', 1], ['ask', 'Executive Copilot', 'chat', 1], ['consequences', 'Decision Simulator', 'sim', 1], ['studio', 'Org Design Studio', 'people', 1], ['compare', 'Scenario Compare', 'sim', 1], ['teams', 'Workforce & Org', 'people', 1],
  ['finance', 'Financial Impact', 'money', 1], ['session', 'Leadership Session', 'flag', 1], ['radar', 'Risk & Controls', 'shield', 1], ['feas', 'Transformation Roadmap', 'flag', 1], ['evidence', 'Evidence & Research', 'book', 1], ['observatory', 'System Observatory', 'shield', 1], ['capabilities', 'Capability Map', 'lab', 1],
  ['strategy', 'Strategy Frontier'], ['live', 'Live Change'], ['war', 'War Room'], ['twin', 'Digital Twin'], ['whatif', 'What-if'], ['newinfo', 'New Info'], ['challenge', 'Challenge'],
  ['people', 'People Impact'], ['exceptions', 'Exceptions'], ['datamap', 'Data Map'], ['data', 'Data & ML'], ['qwen', 'Qwen Lab'], ['present', 'Present'], ['roadmap', 'Platform Roadmap'],
  ...Story.NEW_PAGES,
];
function buildNav() {
  // Two experiences over one platform: the guided Leadership Story and Explore the Platform (every page, grouped).
  const n = $('#nav'), lab = k => (PAGES.find(p => p[0] === k) || [k, k])[1], ic = k => (PAGES.find(p => p[0] === k) || [])[2];
  n.insertAdjacentHTML('beforeend', `<div class="modes" role="group" aria-label="Experience"><button data-p="story" class="mode-story">${ico('flag')}Leadership Story</button></div>`);
  const open = JSON.parse(localStorage.getItem('navOpen') || '["Briefing","Evidence","Scenarios","Strategy","Impact"]');
  Story.GROUPS.forEach(([g, keys]) => n.insertAdjacentHTML('beforeend', `<details class="ngrp" data-g="${g}" ${open.includes(g) ? 'open' : ''}><summary>${g}</summary>${keys.map(k => `<button data-p="${k}">${ico(ic(k) || 'dot')}${lab(k)}</button>`).join('')}</details>`));
  const mapped = new Set(Story.GROUPS.flatMap(g => g[1])), rest = PAGES.filter(p => !mapped.has(p[0]));
  if (rest.length) n.insertAdjacentHTML('beforeend', `<details class="ngrp"><summary>Other</summary>${rest.map(([k, l]) => `<button data-p="${k}">${l}</button>`).join('')}</details>`);
  n.querySelectorAll('details.ngrp').forEach(d => d.ontoggle = () => localStorage.setItem('navOpen', JSON.stringify([...n.querySelectorAll('details.ngrp[open]')].map(x => x.dataset.g))));
  n.addEventListener('click', e => { const b = e.target.closest('button[data-p]'); if (b) go(b.dataset.p); });
}
function go(p, inStory) {
  // The cinematic front page (#home) and the feature showcase (#features) are overlays; the app underneath is untouched.
  if (p === 'home' || p === 'features') {
    Story.leave();
    if (location.hash !== '#' + p) location.hash = p;
    S.page = p; (p === 'home' ? showHome : showFeatures)(go); return;
  }
  hideHome();
  // Leadership Story: #story/<route>/<step>/<screen>. It renders the same pages below a narration bar.
  if (p === 'story' || p.startsWith('story/')) return Story.route(p);
  if (!inStory) Story.leave();
  // Deep links into a laboratory tab: #lab/eda, #lab/optimisation ...
  let [base, sub] = p.split('/');
  if (!PAGES.find(x => x[0] === base)) { base = 'lab'; sub = null; p = 'lab'; }
  if (base === 'lab' && sub) S.lab = { ...(S.lab || {}), tab: sub };
  if (!inStory) { if (location.hash.slice(1) !== p) location.hash = p; S.page = p; }
  if (S.cleanup) { try { S.cleanup(); } catch (e) { } S.cleanup = null; } S.cleanupLab && S.cleanupLab(); if (base !== 'lab') $('#stage').style.removeProperty('--chatw');
  const pageKey = S.page; p = base;
  Chat.context(p);
  document.querySelectorAll('nav button').forEach(b => b.classList.toggle('on', inStory ? b.dataset.p === 'story' : b.dataset.p === p));
  $('#ptitle').textContent = (PAGES.find(x => x[0] === p) || PAGES[0])[1];
  view().innerHTML = '';
  const v = view(); v.classList.remove('enter'); void v.offsetWidth; if (!S.rm) v.classList.add('enter');
  // QA defect D-07: a page that is still loading when the user moves on used to throw "Cannot set properties of null"
  // when its late data arrived. Such errors are ignored only if the user has already left that page;
  // errors on the page being viewed still surface.
  Promise.resolve().then(() => (R[p] || R.ask)()).catch(e => {
    if (S.page !== pageKey) return;
    console.error(e); throw e;
  });
}

// ------------------------------------------------------------------ Fact Pages (click any number)
document.addEventListener('click', async e => {
  const r = e.target.closest('[data-ref]'); if (!r) return;
  const id = r.dataset.ref.split(/[ .]/)[0];
  if (S.facts && S.facts[id]) { const f = S.facts[id];
    openModal(`<div class="row"><h2 style="margin:0">${esc(f.id)}</h2><span class="pill">change impact</span><div style="flex:1"></div><button class="btn ghost" id="mclose">Close</button></div><p>${esc(f.title)} · source ${esc(f.source)}${f.ingestion ? ' · ingestion ' + esc(f.ingestion) : ''}</p>
      <h3 class="muted small">CITATIONS</h3>${f.citations.map(c => `<div class="small">“${esc(c.statement)}” — ${esc(c.source)}, ${esc(c.location)} → <b>${esc(JSON.stringify(c.value))}</b></div>`).join('')}
      <h3 class="muted small">LINEAGE</h3><div class="lineage">${f.lineage.map(l => `<div><b>${esc(l.step)}</b>: ${esc(l.detail)}</div>`).join('')}</div>`); return; }
  openModal(spin('Loading fact page'));
  try {
    const f = await api(`/api/fact/${encodeURIComponent(id)}`);
    const it = f.item;
    const title = it.claim || it.name || id;
    const val = it.value != null ? `<div class="kpi"><div class="v">${esc(Array.isArray(it.value) ? JSON.stringify(it.value) : it.value)} ${esc(it.units || it.unit || '')}</div></div>` : '';
    openModal(`<div class="row"><h2 style="margin:0">${esc(id)}</h2><span class="pill">${f.kind}</span>${it.status ? `<span class="pill ${it.status === 'VERIFIED' ? 'ok' : it.status === 'UNRESOLVED' ? 'bad' : 'warn'}">${it.status}</span>` : ''}${it.tag ? `<span class="pill">${it.tag}</span>` : ''}<div class="grow" style="flex:1"></div><button class="btn ghost" id="mclose">Close</button></div>
      <p>${esc(title)}</p>${val}
      ${it.url ? `<p class="small">Source URL: <a href="${esc(it.url)}" target="_blank" rel="noopener">${esc(it.url)}</a></p>` : ''}
      ${it.notes ? `<p class="small muted">${esc(it.notes)}</p>` : ''}
      <h3 class="muted small">LINEAGE</h3><div class="lineage">${f.lineage.map(l => `<div><b>${esc(l.step)}</b>: ${esc(l.detail)}</div>`).join('')}</div>
      <h3 class="muted small">USED BY</h3><div>${f.used_by.length ? f.used_by.map(x => ref(x)).join(' · ') : '<span class="muted">not referenced by a registered calculation</span>'}</div>`);
  } catch (err) { openModal(`<p>No fact page for <b>${esc(id)}</b>.</p><p class="muted small">${esc(err.message)}</p><button class="btn ghost" id="mclose">Close</button>`); }
});
function openModal(h) { $('#modal').style.display = 'flex'; $('#mbox').innerHTML = h; }
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal' || e.target.id === 'mclose') $('#modal').style.display = 'none'; });

// ------------------------------------------------------------------ engine state
async function ensureBase() {
  if (S.base) return S.base;
  const r = await api('/api/run', { overrides: S.curOv || {}, name: 'Active scenario' });
  S.base = r.summary; if (!S.cur) { S.cur = r.summary; S.curId = r.scenario_id; }
  return S.base;
}
async function runScenario(ov, name) {
  const prev = S.cur, prevOv = S.curOv;
  const r = await api('/api/run', { overrides: ov, name });
  S.cur = r.summary; S.curOv = ov; S.curId = r.scenario_id; S.lastRun = r;
  // every scenario change is announced so the Story can show what changed (engine outputs only)
  dispatchEvent(new CustomEvent('s27:scenario', { detail: { prev, prevOv, next: r.summary, nextOv: ov, id: r.scenario_id } }));
  $('#scnpill').textContent = `scenario: ${r.scenario_id}${Object.keys(ov).length ? ' (what-if)' : ''}`;
  return r;
}
function kpis(s, el) {
  const st = c => c.status || (c.met ? 'PASS' : 'FAIL');
  const pass = s.compliance.filter(c => st(c) === 'PASS').length, cond = s.compliance.filter(c => st(c) === 'CONDITIONAL').length;
  el.innerHTML = [
    ['Mandates', `${pass} pass${cond ? ` · ${cond} conditional` : ''}`, s.compliance.map(c => `${c.id} ${st(c)}`).join(' · '), 'ORG-01'],
    ['Manager cost', `-${fmt.pct(s.manager_cost.reduction_pct)}`, `${fmt.usd(s.manager_cost.reduction)} of ${fmt.usd(s.manager_cost.baseline)}`, 'FIN-10'],
    ['Average span', fmt.f2(s.future.avg_span), `from ${fmt.f2(s.baseline.avg_span)}`, 'ORG-03'],
    ['Max layer', s.future.max_layer, `from ${s.baseline.max_layer}`, 'ORG-01'],
    ['2027 in-year net', fmt.usd(s.finance.in_year_2027_net), `run-rate ${fmt.usd(s.finance.run_rate_cash_dec2027)}`, 'FIN-08'],
    ['5-yr NPV', fmt.usd(s.finance.npv_5yr), `P10-P90 ${fmt.usd(s.monte_carlo.npv.P10)} - ${fmt.usd(s.monte_carlo.npv.P90)}`, 'FIN-11'],
    ['Exits / redeployed', `${fmt.int(s.people.exits)} / ${fmt.int(s.people.redeployed)}`, `${fmt.int(s.people.displaced)} roles removed`, 'PPL-02'],
    ['Exit waves done', s.feasibility.exits_complete, `buffer ${s.feasibility.buffer_weeks} wks`, 'DQ-02'],
  ].map(([l, v, sub, r]) => `<div class="card kpi fade"><h3>${l}</h3><div class="v">${ref(r, v)}</div><div class="s">${sub}</div></div>`).join('');
}

// ------------------------------------------------------------------ pages
const R = {};
// overrides the user actually changed (the reference scenario is the Copilot's default, so it is not sent)
const userOverrides = () => (JSON.stringify(S.curOv || {}) === JSON.stringify(S.ref || {}) ? {} : (S.curOv || {}));
R.copilot = async () => {
  const initial = S.cpInitial; S.cpInitial = null;
  await copilotPage(view(), { onLeave: fn => { S.cleanup = fn; }, overrides: userOverrides, initial });
};

// ------------------------------------------------------------------ COPILOT DOCK: centre of every page
const PAGE_PROMPTS = {
  lab: ['What if the average span is ten?', 'Which hypotheses were tested?', 'What data quality issues exist?'],
  teams: ['Which units carry the cuts?', 'How many employees get a new manager?', 'What if the average span is ten?'],
  consequences: ['What if redeployment is 50%?', 'Can IRM keep spans of 6?', 'Challenge this strategy'],
  strategy: ['Which strategy should the CEO approve?', 'What would make Option C fail?', 'What is option B?'],
  ask: ['Does the plan meet the mandate?', 'Challenge this strategy', 'Is the CFO right about 14,000 roles?'],
  live: ['What changed in the latest scenario?', 'Which mandates are affected?', 'What must leadership decide now?'],
  radar: ['What are the biggest bottlenecks?', 'Challenge this strategy', 'What if AI token costs double?'],
  war: ['Which option should we choose and why?', 'What does the CRO want and is it feasible?', 'Compare redeployment-first with cost-led'],
  twin: ['How do layers change in the future state?', 'Which units carry the cuts?', 'How many employees get a new manager?'],
  whatif: ['What if redeployment is 50%?', 'What if design slips 4 weeks?', 'What if AI adoption is 40%?'],
  newinfo: ['What if severance costs increase by 15%?', 'What if the CRO request is approved?', 'Are we still on time?'],
  challenge: ['Challenge this strategy', 'What would the CFO object to?', 'What does exempting IRM cost?'],
  finance: ['Explain the savings bridge', 'What is the payback?', 'How much is already in the 2027 plan?'],
  people: ['How many people are affected and how?', 'What does the fairness screen show?', 'What notices are required?'],
  exceptions: ['What does exempting IRM from the cost target cost us?', 'What does the CRO want and is it feasible?', 'Which units carry the cuts?'],
  feas: ['Can we finish by 31 Dec 2027?', 'What if design slips 4 weeks?', 'Who owns the critical tasks?'],
  evidence: ['Which facts are unresolved?', 'How is net savings calculated?', 'Where does the 15.8% come from?'],
  data: ['Is the attrition model fair enough to use?', 'How was the attrition model validated?', 'What data quality issues exist?'],
  qwen: ['How is the assistant evaluated?', 'Is Qwen trained or prompted?', 'What does a token cost?'],
  present: ['Does the plan meet the mandate?', 'Explain the savings bridge', 'Challenge this strategy'],
  roadmap: ['What would an enterprise rollout need?', 'Which features are prototype vs roadmap?', 'How are secrets handled in AWS?'],
};
const Chat = {
  log: [],
  init() {
    const th = $('#thread');
    th.innerHTML = `<div class="msg a fade"><b>Decision Copilot</b><ul class="tight"><li>Ask</li><li>What-if</li><li>Challenge</li></ul></div>`;
    th.addEventListener('click', e => { const b = e.target.closest('.sugg button, [data-ask]'); if (b) Chat.send(b.dataset.ask || b.textContent); if (e.target.closest('[data-open-copilot]')) { S.cpInitial = Chat.log.length ? Chat.log[Chat.log.length - 1].q : null; go('copilot'); } const ap = e.target.closest('[data-apply]'); if (ap) { S.curOv = JSON.parse(ap.dataset.apply); runScenario(S.curOv, 'from copilot').then(() => go(S.page)); } });
    $('#pagesugg').addEventListener('click', e => { const b = e.target.closest('button'); if (b) Chat.send(b.textContent); });
    $('#send').onclick = () => Chat.send($('#q').value);
    $('#q').onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); Chat.send($('#q').value); } };
    document.querySelectorAll('[data-lay]').forEach(b => b.onclick = () => Chat.layout(b.dataset.lay));
    Chat.layout(localStorage.getItem('lay') || 'bal');
    const sp = $('#split'), st = $('#stage');
    sp.onmousedown = e => { e.preventDefault(); const mv = ev => { const r = st.getBoundingClientRect(); const p = Math.min(75, Math.max(30, (ev.clientX - r.left) / r.width * 100)); st.style.setProperty('--chatw', p + '%'); };
      const up = () => { removeEventListener('mousemove', mv); removeEventListener('mouseup', up); window.dispatchEvent(new Event('resize')); }; addEventListener('mousemove', mv); addEventListener('mouseup', up); };
    // any card title in the workspace can be handed to the copilot
    $('#view').addEventListener('click', e => { const h = e.target.closest('.card h3'); if (!h || e.target.closest('a,button,input,select')) return;
      $('#q').value = `Explain "${h.textContent.trim()}" on the ${(PAGES.find(x => x[0] === S.page) || [])[1]} page`; $('#q').focus(); });
  },
  layout(l) { const st = $('#stage'); st.classList.remove('lay-chat', 'lay-ws'); if (l !== 'bal') st.classList.add('lay-' + l); st.style.removeProperty('--chatw');
    document.querySelectorAll('[data-lay]').forEach(b => b.classList.toggle('on', b.dataset.lay === l)); localStorage.setItem('lay', l); setTimeout(() => window.dispatchEvent(new Event('resize')), 50); },
  context(p) {
    const name = (PAGES.find(x => x[0] === p) || PAGES[0])[1];
    $('#dockctx').innerHTML = `context: <b>${esc(name)}</b>`; $('#wstitle').textContent = name;
    $('#pagesugg').innerHTML = ['Explain this page', ...(PAGE_PROMPTS[p] || [])].map(q => `<button>${esc(q)}</button>`).join('');
    $('#q').placeholder = 'Ask...';
  },
  note(html) { $('#thread').insertAdjacentHTML('beforeend', `<div class="msg a fade">${html}</div>`); $('#thread').scrollTop = 1e9; },
  ctx: {},
  async send(q) {
    if (!q || !q.trim()) return; $('#q').value = '';
    const th = $('#thread');
    th.insertAdjacentHTML('beforeend', `<div class="msg q fade">${esc(q)}<span class="chip-ctx">${esc(S.page)}</span></div>`);
    const id = 'a' + Date.now(); th.insertAdjacentHTML('beforeend', `<div class="msg a" id="${id}"><span class="spinner"></span> <span class="muted">Routing the question and running the calculation…</span></div>`); th.scrollTop = 1e9;
    let r;
    try { r = await askCopilot(q, { context: Chat.ctx, page: S.page, overrides: userOverrides() }); }
    catch (err) { r = { kind: 'degraded', direct: 'The server could not be reached. Nothing was computed; check that the API is running and try again.', follow_ups: [] }; }
    const el = document.getElementById(id); if (!el) return;
    renderAnswer(el, r, { compact: true });
    Chat.ctx = r.context || Chat.ctx; Chat.log.push({ q, r }); S.lastAnswer = r;
    th.scrollTop = Math.max(0, el.offsetTop - th.offsetTop - 60);  // show the start of the answer, not its end
    if (S.page === 'ask') canvas(r);
  },
};

R.ask = async () => {
  view().innerHTML = `<div class="grid g2" id="kp"></div><div class="card" style="margin-top:14px"><h3>Answer canvas</h3><div id="canvas" class="muted small">Latest answer</div></div>`;
  const s = await ensureBase(); const k = $('#kp'); if (k) { kpis(S.cur || s, k); k.className = 'grid g4'; }
  if (S.lastAnswer) canvas(S.lastAnswer);
};
async function answerChart(id, r) {
  const s = r.overrides && Object.keys(r.overrides).length ? (await api('/api/run', { overrides: r.overrides })).summary : (S.cur || await ensureBase());
  drawChart(id, r.chart, s);
}
function canvas(r) {
  const c = $('#canvas'); if (!c) return;
  renderAnswer(c, r);
}
async function drawChart(cid, chart, s) {
  const ch = chart && chart.data;
  if (ch === 'none') { const el = document.getElementById(cid); if (el) el.style.display = 'none'; return; }
  if (ch === 'lab_opt') { const d = chart.rows; return plot(cid, [{ type: 'bar', x: d.map(r => r.label), y: d.map(r => r.managers), text: d.map(r => r.cost_cut == null ? '' : `−${(r.cost_cut * 100).toFixed(1)}% cost`), textposition: 'outside', marker: { color: ['#64748b', '#22d3ee', '#f472b6'] } }], { yaxis: { title: 'people managers' }, title: { text: 'MILP: managers kept by average-span target', font: { size: 13 } } }, { calc: ['OPT-MILP'], note: 'unit-sizing optimiser, live run' }); }
  if (ch === 'strategy') { const d = S.strat || (S.strat = await api('/api/strategy')); return frontier3d(cid, d); }
  if (ch === 'bottleneck') { const d = await api('/api/bottlenecks?overrides=' + encodeURIComponent(JSON.stringify(S.curOv || {}))); return radarChart(cid, d); }
  if (ch === 'bridge' || ch === 'cfo14k' && false) waterfall(cid, s);
  else if (ch === 'cfo14k') plot(cid, [{ type: 'bar', x: ['25% of VP+ officers', "CFO's figure", '25% of managers', 'Roles removed (plan)'], y: [14092, 14000, Math.round(.25 * s.baseline.managers), s.people.displaced], marker: { color: ['#8b6cff', '#f87171', '#4f8cff', '#22d3ee'] } }], { title: 'Reconciling the 14,000' }, { calc: ['D-OFFICERS', 'ORG-02'] });
  else if (ch === 'layer_capacity') plot(cid, [{ type: 'bar', x: ['IRM headcount', 'Capacity span 6', 'Capacity span 8', 'Capacity span 10'], y: [s.units.find(u => u.unit === 'IRM').H, ...[6, 8, 10].map(k => [0, 1, 2, 3, 4, 5].reduce((a, e) => a + k ** e, 0))], marker: { color: ['#fbbf24', '#f87171', '#34d399', '#34d399'] } }], { title: 'IRM: span cap vs layer limit', yaxis: { type: 'log' } }, { calc: ['ORG-04'] });
  else if (ch === 'sankey') sankey(cid, s);
  else if (ch === 'gantt') gantt(cid, s.feasibility);
  else if (ch === 'ai') plot(cid, [{ type: 'bar', x: s.ai.by_unit.map(u => u.unit), y: s.ai.by_unit.map(u => u.capacity_fte), name: 'capacity FTE', marker: { color: '#22d3ee' } }, { type: 'bar', x: s.ai.by_unit.map(u => u.unit), y: s.ai.by_unit.map(u => u.nonbackfill_fte), name: 'converted to cash', marker: { color: '#34d399' } }], { title: 'AI capacity vs cash conversion', barmode: 'overlay' }, { calc: ['AI-02', 'FIN-03'] });
  else layers(cid, s);
}
function waterfall(id, s) {
  const b = s.bridge;
  plot(id, [{ type: 'waterfall', orientation: 'v', x: b.map(x => x.label), y: b.map(x => x.value / 1e6), measure: b.map(() => 'relative'),
    connector: { line: { color: '#2b3858' } }, increasing: { marker: { color: '#34d399' } }, decreasing: { marker: { color: '#f87171' } }, text: b.map(x => x.calc_id), textposition: 'outside' }],
    { title: 'Savings bridge, annualised run-rate Dec 2027 vs one-time ($m)', xaxis: { tickangle: -25 }, margin: { b: 120, l: 56, r: 10, t: 30 } }, { calc: b.map(x => x.calc_id), note: 'run-rate items x12; one-time items total' });
}
function layers(id, s) {
  const L = s.layer_dist; const ks = Object.keys(L.baseline).map(Number).sort((a, b) => a - b);
  plot(id, [{ type: 'bar', orientation: 'h', y: ks.map(k => 'L' + k), x: ks.map(k => -(L.baseline[k] || 0)), name: 'Current', marker: { color: '#8b6cff' } },
    { type: 'bar', orientation: 'h', y: ks.map(k => 'L' + k), x: ks.map(k => L.future[k] || 0), name: 'Future', marker: { color: '#22d3ee' } }],
    { title: 'Layer pyramid: current (left) vs future (right)', barmode: 'overlay', yaxis: { autorange: 'reversed' }, shapes: [{ type: 'line', x0: 0, x1: 0, y0: -0.5, y1: ks.length, line: { color: '#555' } }] }, { calc: ['ORG-01'] });
}
function sankey(id, s) {
  const nodes = [...new Set(s.sankey.flatMap(l => [l.source, l.target]))];
  plot(id, [{ type: 'sankey', node: { label: nodes, color: nodes.map((n, i) => n.includes('Exit') ? '#f87171' : COLORS[i % COLORS.length]), pad: 12 },
    link: { source: s.sankey.map(l => nodes.indexOf(l.source)), target: s.sankey.map(l => nodes.indexOf(l.target)), value: s.sankey.map(l => l.value),
      color: s.sankey.map(l => l.type === 'exit' ? 'rgba(248,113,113,.35)' : 'rgba(34,211,238,.3)') } }], { title: 'Displaced managers: redeployment vs exit' }, { calc: ['PPL-02'] });
}
function gantt(id, f) {
  plot(id, f.tasks.map(t => ({ type: 'bar', orientation: 'h', y: [t.id + ' ' + t.name], x: [(new Date(t.end) - new Date(t.start)) / 864e5], base: [t.start],
    marker: { color: t.critical ? '#f87171' : '#4f8cff' }, hovertext: `${t.owner} · slack ${t.slack_weeks} wks`, showlegend: false })),
  { title: `Critical path (red) · exits complete ${f.exits_complete}`, xaxis: { type: 'date' }, yaxis: { autorange: 'reversed' }, margin: { l: 280, r: 10, t: 30, b: 40 },
    shapes: [{ type: 'line', x0: f.deadline, x1: f.deadline, yref: 'paper', y0: 0, y1: 1, line: { color: '#fbbf24', dash: 'dash', width: 2 } }],
    annotations: [{ x: f.deadline, yref: 'paper', y: 1.04, text: 'Deadline 31 Dec 2027', showarrow: false, font: { color: '#fbbf24' } }] }, { calc: ['DQ-02'] });
}



// ================================================================== STRATEGY FRONTIER
const MST = { PASS: '#34d399', CONDITIONAL: '#fbbf24', FAIL: '#f87171', 'NOT VALIDATED': '#64748b' };
function frontier3d(id, d) {
  const P = d.frontier.points;
  plot(id, [{ type: 'scatter3d', mode: 'markers+text', x: P.map(p => p.x_value / 1e9), y: P.map(p => p.y_risk), z: P.map(p => p.z_disruption), text: P.map(p => p.key), textfont: { size: 16, color: '#fff' },
    marker: { size: P.map(p => p.pareto ? 14 : 9), color: P.map(p => !p.feasible ? '#f87171' : p.pareto ? '#22d3ee' : '#8b6cff'), line: { color: '#fff', width: 1 }, opacity: 0.95 },
    hovertext: P.map(p => `${p.key} ${p.name}<br>NPV $${(p.x_value / 1e9).toFixed(2)}bn (P10 ${(p.p10 / 1e9).toFixed(2)} – P90 ${(p.p90 / 1e9).toFixed(2)})<br>risk ${p.y_risk} · exits ${p.z_disruption.toLocaleString()}<br>${p.fails.length ? 'FAILS ' + p.fails : p.pareto ? 'Pareto' : 'dominated by ' + p.dominated_by}`), hoverinfo: 'text' },
  ...P.map(p => ({ type: 'scatter3d', mode: 'lines', x: [p.p10 / 1e9, p.p90 / 1e9], y: [p.y_risk, p.y_risk], z: [p.z_disruption, p.z_disruption], line: { color: 'rgba(158,231,255,.5)', width: 4 }, hoverinfo: 'skip', showlegend: false }))],
  { scene: { xaxis: { title: 'NPV $bn', gridcolor: '#24314f' }, yaxis: { title: 'risk index', gridcolor: '#24314f' }, zaxis: { title: 'involuntary exits', gridcolor: '#24314f' }, bgcolor: 'rgba(0,0,0,0)', camera: { eye: { x: 1.6, y: -1.6, z: 0.9 } } },
    margin: { l: 0, r: 0, t: 10, b: 0 }, showlegend: false }, { calc: ['FIN-11', 'DQ-02', 'PPL-02'], note: 'cyan Pareto · violet dominated · red fails · line = NPV P10–P90' });
}
R.strategy = async () => {
  view().innerHTML = `<div class="card">${spin('Running five futures (first time ~90 s, then cached)')}</div>`;
  const d = S.strat = await api('/api/strategy' + (S.stratW ? '?weights=' + encodeURIComponent(JSON.stringify(S.stratW)) : ''));
  const rec = d.recommendation, O = d.options, w = d.frontier.weights;
  view().innerHTML = `<div class="card qhero"><div class="small muted">Executive question</div><b>${esc(d.question)}</b></div>
   <div class="grid g2" style="margin-top:12px"><div class="card"><h3>Strategy frontier</h3><div id="sf1" class="chart tall"></div></div>
    <div class="card"><h3>Five mandates × five futures</h3><div id="sf2" class="chart"></div>
     <h3 style="margin-top:8px">Weights</h3>${Object.entries(w).map(([k, v]) => `<div class="row small"><span style="width:80px">${k}</span><input type="range" min="0" max="1" step="0.05" value="${v.toFixed(2)}" data-sw="${k}" style="flex:1"><span>${(v * 100).toFixed(0)}%</span></div>`).join('')}</div></div>
   <div class="grid g2" style="margin-top:12px"><div class="card reco"><div class="row"><span class="pill">Highest weighted score</span><b style="font-size:18px">${rec.recommended} · ${esc(rec.name)}</b><span class="muted small">score ${rec.score}</span></div><div class="small muted">${esc(rec.label || '')}</div>
     <ul class="bul"><li>NPV ${fmt.usd(rec.financial.npv)} · 2027 net ${fmt.usd(rec.financial.net_2027)} · payback ${rec.financial.payback}</li><li>Exits ${fmt.int(rec.workforce.involuntary)} · redeployed ${fmt.int(rec.workforce.redeployed)}</li><li>Against: ${esc(rec.strongest_counter)}</li></ul></div>
   ${rec.proposal ? `<div class="card reco"><div class="row"><span class="pill ok">Memo proposal</span><b style="font-size:18px">${rec.proposal.option} · ${esc(rec.proposal.name)}</b></div><div class="small muted">${esc(rec.proposal.status)}</div>
     <ul class="bul small"><li>${esc(rec.proposal.basis)}</li><li>${esc(rec.proposal.price)}</li><li>${esc(rec.proposal.condition)}</li><li>Fallback: ${esc(rec.proposal.fallback)}</li></ul></div>` : ''}</div>
   <div class="grid g3" style="margin-top:12px">${O.map(o => `<div class="opt ${o.key === rec.recommended ? 'best' : ''}" data-opt="${o.key}"><div class="row"><b>${o.key}</b><span>${esc(o.name)}</span></div>
     <div class="row" style="margin:6px 0">${o.mandates.map(m => `<span class="mchip" style="background:${MST[m.status]}" title="${m.id} ${m.status}: ${esc(m.result)}">${m.id}</span>`).join('')}</div>
     <ul class="bul small">${o.design.slice(0, 3).map(x => `<li>${esc(x)}</li>`).join('')}</ul>
     <div class="small">NPV <b>${fmt.usd(o.metrics.npv)}</b> · exits <b>${fmt.int(o.metrics.involuntary)}</b> · risk <b>${o.metrics.risk_index}</b></div></div>`).join('')}</div>
   <div class="grid g2" style="margin-top:12px"><div class="card"><h3>Waterfall · <span id="wfk">${rec.recommended}</span></h3><div id="sf3" class="chart tall"></div></div><div class="card"><h3>People in motion · <span id="skk">${rec.recommended}</span></h3><div id="sf4" class="chart tall"></div><div id="sfrec" class="small muted"></div></div></div>
   <div class="grid g2" style="margin-top:12px"><div class="card"><h3>Span distribution</h3><div id="sf5" class="chart"></div></div><div class="card"><h3>Cumulative net cash</h3><div id="sf6" class="chart"></div></div></div>
   <div class="card" style="margin-top:12px"><h3>Six mandate tensions</h3><div class="grid g3">${d.tensions.map(t => `<div class="mini"><b>${t.id} ${esc(t.title)}</b><ul class="bul small"><li>${esc(t.math)}</li><li>${esc(t.solutions.join(' / '))}</li><li>Decide: ${esc(t.decision)}</li></ul></div>`).join('')}</div></div>`;
  frontier3d('sf1', d);
  plot('sf2', [{ type: 'heatmap', x: ['M1', 'M2', 'M3', 'M4', 'M5'], y: O.map(o => o.key), z: O.map(o => o.mandates.map(m => ({ PASS: 2, CONDITIONAL: 1, FAIL: 0 })[m.status] ?? -1)),
    text: O.map(o => o.mandates.map(m => m.status)), texttemplate: '%{text}', colorscale: [[0, '#7f1d1d'], [0.5, '#92400e'], [1, '#065f46']], showscale: false, zmin: 0, zmax: 2,
    hovertext: O.map(o => o.mandates.map(m => `${m.mandate}<br>${m.result}<br>${m.exceptions}`)), hoverinfo: 'text' }], { margin: { l: 30, r: 10, t: 10, b: 30 }, yaxis: { autorange: 'reversed' }, xaxis: { side: 'top' } }, { calc: ['ORG-01', 'ORG-02', 'ORG-03', 'FIN-10', 'DQ-02'], note: 'independent recomputation from manager_id edges' });
  const pick = k => { const o = O.find(x => x.key === k); $('#wfk').textContent = $('#skk').textContent = k;
    plot('sf3', [{ type: 'waterfall', x: o.bridge.map(b => b.label), y: o.bridge.map(b => b.value / 1e6), measure: o.bridge.map(() => 'relative'), text: o.bridge.map(b => b.category), textposition: 'outside',
      increasing: { marker: { color: '#34d399' } }, decreasing: { marker: { color: '#f87171' } }, connector: { line: { color: '#2b3858' } } }], { xaxis: { tickangle: -25 }, margin: { b: 120, l: 56, r: 10, t: 20 }, yaxis: { title: '$m' } }, { calc: o.bridge.map(b => b.calc_id), note: 'cash, avoidance and one-time kept separate' });
    const f = o.sankey, labels = ['Start: ' + f.start.toLocaleString(), ...f.terminals.map(t => `${t.outcome} ${t.count.toLocaleString()}`)];
    plot('sf4', [{ type: 'sankey', node: { label: labels, pad: 14, color: ['#4f8cff', '#334155', '#8b6cff', '#22d3ee', '#2dd4bf', '#34d399', '#fbbf24', '#f87171'] },
      link: { source: f.terminals.map(() => 0), target: f.terminals.map((_, i) => i + 1), value: f.terminals.map(t => t.count), color: f.terminals.map((t, i) => i >= 5 ? 'rgba(248,113,113,.35)' : 'rgba(34,211,238,.25)') } }], { margin: { l: 10, r: 10, t: 10, b: 10 } }, { calc: ['PPL-02'], note: f.reconciles ? 'reconciles exactly to start' : 'DOES NOT reconcile' });
    $('#sfrec').textContent = `Reconciles: ${f.reconciles ? 'yes' : 'NO (' + f.difference + ')'} · contingent ${fmt.int(f.contingent.total)} shown separately · AI ${fmt.int(f.overlays.ai_augmented_fte)} FTE overlay`;
    const h = o.mandates[2].distribution.hist; plot('sf5', [{ type: 'bar', x: h.map((_, i) => i), y: h, marker: { color: h.map((_, i) => i < 6 ? '#f87171' : '#22d3ee') } }], { xaxis: { title: 'direct reports' }, yaxis: { title: 'managers' },
      shapes: [{ type: 'line', x0: 5.5, x1: 5.5, yref: 'paper', y0: 0, y1: 1, line: { color: '#fbbf24', dash: 'dash' } }] }, { calc: ['ORG-02'], note: o.mandates[2].result });
    plot('sf6', O.map((x, i) => ({ type: 'scatter', mode: 'lines', name: x.key, x: x.cashflow.map(c => c.month), y: x.cashflow.map(c => c.cumulative_net / 1e6), line: { width: x.key === k ? 4 : 1.5, color: COLORS[i] } })), { yaxis: { title: '$m' } }, { calc: ['FIN-09'] });
    view().querySelectorAll('.opt').forEach(e => e.classList.toggle('sel', e.dataset.opt === k)); };
  pick(rec.recommended);
  view().querySelectorAll('[data-opt]').forEach(e => e.onclick = () => pick(e.dataset.opt));
  view().querySelectorAll('[data-sw]').forEach(sl => sl.onchange = () => { const nw = {}; view().querySelectorAll('[data-sw]').forEach(x => nw[x.dataset.sw] = +x.value); S.stratW = nw; R.strategy(); });
  $('#sf1').on && $('#sf1').on('plotly_click', e => { const k = e.points[0].text; if (k) pick(k); });
};

// ================================================================== DATA SCIENCE LABORATORY (primary experience)
const ICON = {
  dot: '<circle cx="12" cy="12" r="3"/>',
  lab: '<path d="M9 3h6M10 3v6L4.5 18.5A2 2 0 0 0 6.2 21h11.6a2 2 0 0 0 1.7-2.5L14 9V3"/><path d="M7 15h10"/>',
  chat: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
  sim: '<path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/>',
  people: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c.6-3.4 3-5.4 6-5.4s5.4 2 6 5.4"/><circle cx="17" cy="9" r="2.4"/><path d="M16 14.6c2.6.2 4.4 2 5 4.9"/>',
  money: '<path d="M12 3v18M16.5 7.5c-.6-1.5-2.3-2.5-4.5-2.5-2.5 0-4.5 1.3-4.5 3.3 0 4.6 9 2.4 9 7 0 2-2 3.4-4.5 3.4-2.3 0-4.1-1.1-4.7-2.8"/>',
  shield: '<path d="M12 3l8 3v6c0 4.6-3.4 8.2-8 9-4.6-.8-8-4.4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  book: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19a2 2 0 0 1 2-2h13"/>',
  db: '<ellipse cx="12" cy="5.5" rx="7.5" ry="2.8"/><path d="M4.5 5.5v13c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8v-13M4.5 12c0 1.5 3.4 2.8 7.5 2.8s7.5-1.3 7.5-2.8"/>',
  pipe: '<circle cx="5" cy="12" r="2.2"/><circle cx="19" cy="6" r="2.2"/><circle cx="19" cy="18" r="2.2"/><path d="M7 11l10-4M7 13l10 4"/>',
  chart: '<path d="M4 20V4M4 20h16"/><path d="M8 16v-5M12 16V8M16 16v-3"/>',
  sigma: '<path d="M18 5H6l6 7-6 7h12"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="1"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1"/><circle cx="15" cy="15" r="1"/><circle cx="15" cy="9" r="1"/><circle cx="9" cy="15" r="1"/>',
  reg: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  prio: '<path d="M4 6h9M4 12h6M4 18h3"/><path d="M17 20V6M14 9l3-3 3 3"/>',
  orbit: '<circle cx="12" cy="12" r="2.5"/><ellipse cx="12" cy="12" rx="9.5" ry="4"/><ellipse cx="12" cy="12" rx="4" ry="9.5"/>',
};
const ico = (k, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICON[k] || ''}</svg>`;
const cmeta = m => m ? `<div class="cmeta"><span>${esc(m.metric)}</span><span>unit: ${esc(m.unit)}</span><span>${esc(m.population)}</span><span>${esc(m.period)}</span><span>${esc(m.source)}</span><span class="cls ${String(m.classification).split(' ')[0]}">${esc(m.classification)}</span></div>` : '';
const clsTag = c => `<span class="cls ${String(c).split(' ')[0]}">${esc(c)}</span>`;
const LABTABS = [['observatory', 'Data Observatory', 'db'], ['pipeline', 'Pipeline & Governance', 'pipe'], ['eda', 'Workforce EDA', 'chart'], ['hypotheses', 'Hypothesis Tests', 'sigma'],
  ['optimisation', 'Optimisation Lab', 'target'], ['experiments', 'Flattening Experiments', 'dice'], ['priorities', 'Decision Priorities', 'prio'], ['registry', 'Experiment Registry', 'reg']];

R.lab = async () => {
  S.lab = S.lab || { tab: 'observatory' };
  $('#stage').style.setProperty('--chatw', '30%');
  view().innerHTML = `<div class="card">${spin('Loading the laboratory')}</div>`;
  const j = S.labJ = S.labJ || await api('/api/lab/journey');
  const b = j.baseline, pBelow = b.below7 / b.employees, pMgr = b.managers / b.employees;
  view().innerHTML = `
  <section class="hero fade"><div class="l"><div class="arc" style="display:none"></div><div class="logo">${ico('lab')} Simplify 2027 · Data Science Laboratory</div>
     <h1>From raw workforce data<br>to evidence-led decisions</h1>
     <p>${esc(j.problem)}</p>
     <div class="row" style="margin-top:16px"><span class="pill" style="background:rgba(255,255,255,.15);color:#fff;border-color:rgba(255,255,255,.3)">dataset ${j.dataset_version}</span><span class="pill" style="background:rgba(255,255,255,.15);color:#fff;border-color:rgba(255,255,255,.3)">assumptions ${j.assumption_version}</span><span class="pill" style="background:rgba(255,255,255,.15);color:#fff;border-color:rgba(255,255,255,.3)">seed ${j.seed}</span></div></div>
   <div class="r"><h2>Where the bank starts</h2><div class="small" style="opacity:.75">Synthetic roster · ${fmt.int(b.employees)} in scope</div>
     <svg class="wedges" viewBox="0 0 330 230">
       <rect x="20" y="${230 - 160 * pMgr / .7}" width="70" height="${160 * pMgr / .7}" rx="6" fill="#3b63e6"/><text x="55" y="${222 - 160 * pMgr / .7}" fill="#fff" font-size="15" font-weight="700" text-anchor="middle">${(pMgr * 100).toFixed(1)}%</text>
       <path d="M110 230 L110 ${230 - 150 * pBelow} Q190 ${170 - 150 * pBelow} 200 230 Z" fill="#f5c84b"/><text x="148" y="${222 - 70 * pBelow}" fill="#111" font-size="15" font-weight="700" text-anchor="middle">${(pBelow * 100).toFixed(0)}%</text>
       <path d="M210 230 L210 60 Q300 30 330 120 L330 230 Z" fill="#f3f4f6"/><text x="270" y="150" fill="#111" font-size="22" font-weight="800" text-anchor="middle">${b.max_layer}</text><text x="270" y="170" fill="#444" font-size="10" text-anchor="middle">layers deep</text></svg>
     <ul class="bul small" style="max-width:52%;margin-top:14px"><li>${(pMgr * 100).toFixed(1)}% are managers</li><li>${(pBelow * 100).toFixed(0)}% sit below layer 7</li><li>avg span ${b.avg_span.toFixed(2)} → target 8</li></ul></div></section>
  <div class="journey" id="journey">${j.steps.map((s, i) => `<button data-j="${s.key}" class="${S.lab.tab === s.key ? 'on' : ''}"><span class="n">${i + 1}</span><b>${esc(s.name)}</b><small>${esc(s.stat)}</small></button>`).join('')}</div>
  <div class="icongrid">${LABTABS.map(([k, l, ic]) => `<button data-lt="${k}">${ico(ic)}<span>${l}</span></button>`).join('')}
     <button data-go="consequences">${ico('sim')}<span>Decision Simulator</span></button><button data-go="teams">${ico('orbit')}<span>Teams & People</span></button><button data-go="strategy">${ico('target')}<span>Strategy Frontier</span></button><button data-go="finance">${ico('money')}<span>Financial Impact</span></button></div>
  <div class="labtabs" id="labtabs">${LABTABS.map(([k, l]) => `<button data-lt="${k}" class="${S.lab.tab === k ? 'on' : ''}">${l}</button>`).join('')}</div>
  <div id="labws"></div>`;
  view().querySelectorAll('[data-lt],[data-j]').forEach(x => x.onclick = () => {
    const k = x.dataset.lt || x.dataset.j;
    if (k === 'consequences' || k === 'decision') return go(k === 'decision' ? 'strategy' : 'consequences');
    labTab(k); $('#labws').scrollIntoView({ behavior: S.rm ? 'auto' : 'smooth' }); });
  view().querySelectorAll('[data-go]').forEach(x => x.onclick = () => go(x.dataset.go));
  labTab(S.lab.tab);
};
function labTab(k) {
  if (S.labCleanup) { try { S.labCleanup(); } catch (e) { } S.labCleanup = null; }
  S.lab.tab = k;
  view().querySelectorAll('#labtabs button').forEach(b => b.classList.toggle('on', b.dataset.lt === k));
  view().querySelectorAll('#journey button').forEach(b => b.classList.toggle('on', b.dataset.j === k));
  const w = $('#labws'); w.innerHTML = `<div class="card">${spin('Computing from the data')}</div>`;
  Chat.note && Chat.context('lab');
  return ({ observatory: labObservatory, pipeline: labPipeline, eda: labEDA, hypotheses: labHyp, optimisation: labOpt, experiments: labStories, priorities: labPrio, registry: labRegistry }[k] || labObservatory)(w);
}
S.cleanupLab = () => { if (S.labCleanup) { try { S.labCleanup(); } catch (e) { } S.labCleanup = null; } };

// ---------------- A. Observatory: 3D Data Universe + source explorer
async function labObservatory(w) {
  const src = S.labSrc = S.labSrc || await api('/api/lab/sources');
  const cats = ['Structured', 'Semi-structured', 'Unstructured'];
  w.innerHTML = `<div class="grid g2"><div class="card dark"><h3>The data universe</h3><div id="universe"></div>
      <div class="cmeta"><span>planet = source</span><span>ring = data family</span><span>size ∝ log(records)</span><span>colour = ingestion status</span><span>click a planet</span></div></div>
    <div class="card" id="srcx"><h3>Source explorer</h3><ul class="checks"><li><b>Pick a planet or a row</b><span>Metadata, schema, sample, validation, lineage and dependent metrics</span></li></ul></div></div>
    <div class="card" style="margin-top:14px"><h3>All ${src.length} sources</h3><div class="tbl"><table><tr><th>Source</th><th>Family</th><th>Type</th><th>Records / bytes</th><th>Status</th><th>Class</th><th>Used for</th></tr>
      ${src.map((s, i) => `<tr data-src="${i}" style="cursor:pointer"><td><b>${esc(s.name)}</b><div class="small muted">${esc(s.system)}</div></td><td>${s.category}</td><td>${esc(s.type)}</td><td>${fmt.int(s.records)}</td><td class="st-${s.status}">${s.status.replace(/_/g, ' ')}</td><td>${clsTag(s.classification)}</td><td class="small">${esc((s.downstream || []).slice(0, 3).join(', '))}</td></tr>`).join('')}</table></div></div>`;
  const show = i => { const s = src[i]; $('#srcx').innerHTML = `<h3>${esc(s.name)}</h3>
      <div class="row">${clsTag(s.classification)}<span class="st-${s.status}"><b>${s.status.replace(/_/g, ' ')}</b></span><span class="pill">${s.category}</span><span class="pill">${esc(s.period)}</span></div>
      <ul class="checks"><li><b>Why it matters</b><span>${esc(s.relevance)}</span></li><li><b>Provenance</b><span>${esc(s.provenance)}</span></li><li><b>Limitation</b><span>${esc(s.limitations)}</span></li></ul>
      <details open><summary class="small muted">1 · Representative record (${s.classification === 'SIMULATED' ? 'synthetic, not real bank data' : 'as stored'})</summary><pre class="hstat" style="white-space:pre-wrap;max-height:160px;overflow:auto">${esc(JSON.stringify(s.sample, null, 1))}</pre></details>
      <details><summary class="small muted">2 · Schema (${s.schema.length} fields)</summary><div class="tbl" style="max-height:180px"><table><tr><th>Field</th><th>Type</th><th>Null %</th></tr>${s.schema.map(f => `<tr><td>${esc(f.field)}</td><td>${esc(f.dtype)}</td><td>${f.null_pct ?? '-'}</td></tr>`).join('')}</table></div></details>
      <details><summary class="small muted">3 · Normalised representation</summary><pre class="hstat" style="white-space:pre-wrap">${esc(typeof s.normalized === 'string' ? s.normalized : JSON.stringify(s.normalized, null, 1))}</pre></details>
      <details open><summary class="small muted">4 · Validation (${(s.dq || []).filter(d => d.passed).length}/${(s.dq || []).length} passed)</summary><ul class="bul small">${(s.dq || []).map(d => `<li style="${d.passed ? '' : 'color:#b42318'}">${esc(d.rule)}: ${esc(d.detail)}${d.passed ? '' : ' (FAILED)'}</li>`).join('') || '<li>No checks: source not available</li>'}</ul></details>
      <div class="small"><b>Destination:</b> ${esc(s.destination)}</div><div class="small"><b>Metrics that depend on it:</b> ${esc((s.downstream || []).join(' · '))}</div>`; };
  w.querySelectorAll('[data-src]').forEach(r => r.onclick = () => show(+r.dataset.src));
  show(0);
  dataUniverse($('#universe'), src, cats, show);
}
async function dataUniverse(el, src, cats, onPick) {
  const THREE = await import('three');
  const W = el.clientWidth, H = el.clientHeight;
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true }); r.setPixelRatio(Math.min(2, devicePixelRatio)); r.setSize(W, H); el.appendChild(r.domElement);
  const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(45, W / H, 0.1, 200); cam.position.set(0, 21, 40); cam.lookAt(0, 0, 0);
  sc.add(new THREE.AmbientLight(0xffffff, 0.6)); const pl = new THREE.PointLight(0x9fd8ff, 60, 60); sc.add(pl);
  const core = new THREE.Mesh(new THREE.SphereGeometry(2.2, 48, 48), new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x0e7490, emissiveIntensity: 0.8, roughness: .3 })); sc.add(core);
  const COL = { ACCEPTED: 0x34d399, ACCEPTED_WITH_LIMITATIONS: 0xfbbf24, AWAITING_HUMAN_VALIDATION: 0xa78bfa, NOT_AVAILABLE: 0x64748b, QUARANTINED: 0xf87171, REJECTED: 0xf87171 };
  const planets = [], labels = [];
  cats.forEach((c, ci) => {
    const rad = 6 + ci * 4.2;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.03, 8, 160), new THREE.MeshBasicMaterial({ color: 0x3b4a7a })); ring.rotation.x = Math.PI / 2; sc.add(ring);
    const items = src.map((s, i) => [s, i]).filter(([s]) => s.category === c);
    items.forEach(([s, i], k) => {
      const a = k / items.length * Math.PI * 2 + ci;
      const size = 0.25 + Math.log10(Math.max(10, s.records)) * 0.12;
      const m = new THREE.Mesh(new THREE.SphereGeometry(size, 24, 24), new THREE.MeshStandardMaterial({ color: COL[s.status] || 0x94a3b8, emissive: COL[s.status] || 0x94a3b8, emissiveIntensity: .35 }));
      m.userData = { i, rad, a, speed: 0.08 / (1 + ci) }; sc.add(m); planets.push(m);
      const lb = document.createElement('div'); lb.className = 'u-lab'; lb.textContent = s.name.replace('Public HR dataset: ', '').replace('Public filing: ', '').slice(0, 26); el.appendChild(lb); labels.push(lb);
    });
  });
  // particles flowing into the core (one per available source)
  const pg = new THREE.BufferGeometry(), N = planets.length, pos = new Float32Array(N * 3); pg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0x7dd3fc, size: 0.25 })); sc.add(pts);
  const ray = new THREE.Raycaster(), mouse = new THREE.Vector2();
  r.domElement.onclick = e => { const b = r.domElement.getBoundingClientRect(); mouse.set((e.clientX - b.left) / b.width * 2 - 1, -(e.clientY - b.top) / b.height * 2 + 1); ray.setFromCamera(mouse, cam);
    const h = ray.intersectObjects(planets)[0]; if (h) onPick(h.object.userData.i); };
  let t = 0, raf, alive = true;
  const tick = () => { if (!alive) return; t += S.rm ? 0 : 0.016;
    planets.forEach((m, k) => { const u = m.userData, a = u.a + t * u.speed; m.position.set(Math.cos(a) * u.rad, Math.sin(a * 2) * 0.3, Math.sin(a) * u.rad);
      const f = ((t * 0.35 + k * 0.137) % 1); const avail = src[u.i].status !== 'NOT_AVAILABLE';
      pos[k * 3] = avail ? m.position.x * (1 - f) : 999; pos[k * 3 + 1] = m.position.y * (1 - f); pos[k * 3 + 2] = m.position.z * (1 - f);
      const v = m.position.clone().project(cam); labels[k].style.left = ((v.x + 1) / 2 * el.clientWidth + 8) + 'px'; labels[k].style.top = ((1 - v.y) / 2 * el.clientHeight - 6) + 'px'; });
    pg.attributes.position.needsUpdate = true; core.rotation.y += S.rm ? 0 : 0.004; r.render(sc, cam); raf = requestAnimationFrame(tick); };
  tick();
  S.labCleanup = () => { alive = false; cancelAnimationFrame(raf); sc.traverse(o => { o.geometry && o.geometry.dispose(); o.material && o.material.dispose(); }); r.dispose(); r.domElement.remove(); labels.forEach(l => l.remove()); };
}

// ---------------- B. Pipeline & governance
async function labPipeline(w) {
  const p = await api('/api/lab/pipeline');
  const sc = p.status_counts, ents = Object.entries(sc);
  w.innerHTML = `<div class="card dark"><h3>Live journey · source to decision</h3><div class="flow">${p.stages.map((s, i) => `<div class="stage fade" style="animation-delay:${i * 60}ms"><small>${i + 1}</small><b>${esc(s.name)}</b><div class="c">${fmt.int(s.count)}</div><small>${esc(s.detail)}</small><span class="dotrun" style="animation-delay:${i * 0.2}s"></span></div>`).join('')}</div>
     <div class="cmeta"><span>counts read from disk / app.db at request time</span><span class="cls DERIVED">DERIVED</span></div></div>
   <div class="grid g3" style="margin-top:14px">
    <div class="card"><h3>Source outcomes</h3><div id="pp1" class="chart" style="height:240px"></div>${cmeta({ metric: 'Sources by ingestion outcome', unit: 'sources', population: `${ents.reduce((a, b) => a + b[1], 0)} sources`, period: 'now', source: '/api/lab/pipeline', classification: 'DERIVED' })}</div>
    <div class="card"><h3>Graph integrity (HR roster)</h3><ul class="bul">${p.checks.graph.map(c => `<li style="${c.passed ? '' : 'color:#b42318'}"><b>${esc(c.rule)}</b> · <span class="muted">${esc(c.detail)}</span></li>`).join('')}</ul></div>
    <div class="card"><h3>Entity resolution · public Workday-like extract</h3><div id="pp2" class="chart" style="height:200px"></div><div class="small muted">${esc(p.entity_resolution.rule)}</div></div></div>
   <div class="grid g2" style="margin-top:14px">
    <div class="card"><h3>Missing values · HR roster</h3><div id="pp3" class="chart" style="height:260px"></div>${cmeta({ metric: 'Share of null values per field', unit: '%', population: 'synthetic roster', period: 'snapshot', source: 'SRC-HR', classification: 'DERIVED' })}</div>
    <div class="card"><h3>Public-data quality rules</h3><div class="tbl" style="max-height:290px"><table><tr><th>Dataset</th><th>Rule</th><th>Result</th></tr>${p.checks.public.map(r => `<tr><td>${esc(r.dataset)}</td><td>${esc(r.rule)}</td><td class="${r.passed ? 'st-ACCEPTED' : 'st-QUARANTINED'}">${r.passed ? 'pass' : 'FAIL'} · <span class="muted">${esc(r.detail)}</span></td></tr>`).join('')}</table></div></div></div>
   <div class="card" style="margin-top:14px"><h3>Data lifecycle: collect → dispose</h3><div class="lifecycle">${p.lifecycle.map((l, i) => `<div class="lc"><span class="n">${i + 1}</span><b>${esc(l.step)}</b><span class="small">${esc(l.what)}</span><div class="small muted">${esc(l.who)} · ${esc(l.control)}</div></div>`).join('')}</div></div>
   <div class="grid g2" style="margin-top:14px"><div class="card"><h3>Outcome definitions</h3><ul class="checks">${Object.entries(p.outcomes.definitions).map(([k, v]) => `<li><b class="st-${k}">${k.replace(/_/g, ' ')}</b><span>${esc(v)} · ${sc[k] || 0} source(s)</span></li>`).join('')}</ul></div>
    <div class="card"><h3>Access control</h3><table><tr><th>Role</th><th>Permissions</th></tr>${p.access.map(a => `<tr><td>${a.role}</td><td>${a.can.join(', ')}</td></tr>`).join('')}</table>
     <ul class="checks small" style="margin-top:10px"><li><b>Conflicts awaiting a human</b><span>${p.conflicts.conflicts} extracted value(s) across ${p.conflicts.documents} ingested document(s)</span></li><li><b>Duplicates</b><span>employee_id ${p.duplicates.employee_id} · exact rows ${p.duplicates.exact_rows}</span></li></ul></div></div>`;
  const SC = { ACCEPTED: '#34d399', ACCEPTED_WITH_LIMITATIONS: '#fbbf24', AWAITING_HUMAN_VALIDATION: '#a78bfa', NOT_AVAILABLE: '#64748b', QUARANTINED: '#f87171', REJECTED: '#f87171' };
  plot('pp1', [{ type: 'pie', hole: .62, labels: ents.map(e => e[0].replace(/_/g, ' ')), values: ents.map(e => e[1]), marker: { colors: ents.map(e => SC[e[0]]) }, textinfo: 'value' }], { margin: { l: 10, r: 10, t: 10, b: 10 }, showlegend: true, legend: { orientation: 'v', x: 1, y: .5, font: { size: 10 } } });
  const er = Object.entries(p.entity_resolution.counts);
  plot('pp2', [{ type: 'bar', orientation: 'h', y: er.map(e => e[0]), x: er.map(e => e[1]), marker: { color: er.map(e => e[0].startsWith('MATCHED') ? '#34d399' : '#f87171') }, text: er.map(e => fmt.int(e[1])), textposition: 'auto' }], { margin: { l: 170, r: 10, t: 10, b: 30 } });
  const ms = p.missing.slice(0, 14);
  plot('pp3', [{ type: 'bar', x: ms.map(m => m.field), y: ms.map(m => m.pct), marker: { color: '#7dd3fc' } }], { yaxis: { title: '% null' }, xaxis: { tickangle: -35 }, margin: { b: 90, l: 50, t: 10, r: 10 } });
}

// ---------------- C. EDA
async function labEDA(w) {
  const f = S.labF = S.labF || {};
  const q = new URLSearchParams({ unit: f.unit || '', layer: f.layer || 0, family: f.family || '' });
  const [e, base] = await Promise.all([api('/api/lab/eda?' + q), S.base ? Promise.resolve(S.base) : api('/api/run', { overrides: {} }).then(r => (S.base = r.summary))]);
  const h = e.headline, F = e.filters;
  const sel = (k, opts, lab) => `<select data-f="${k}"><option value="">${lab}: all</option>${opts.map(o => `<option ${String(f[k] || '') === String(o) ? 'selected' : ''}>${o}</option>`).join('')}</select>`;
  w.innerHTML = `<div class="card"><div class="row"><b>Population</b>${sel('unit', F.units, 'Unit')}${sel('layer', F.layers, 'Layer')}${sel('family', F.families, 'Job family')}<span class="muted small">${esc(e.population)}</span><div class="grow"></div>${clsTag('SIMULATED')}</div>
     <div class="grid g4" style="margin-top:10px">${[['Employees', fmt.int(h.employees)], ['Managers', `${fmt.int(h.managers)} · ${fmt.pct(h.manager_share)}`], ['Average span', `${fmt.f2(h.avg_span)} (median ${h.median_span ?? '-'})`], ['Manager cost', fmt.usd(h.manager_cost)]].map(([a, b]) => `<div class="pastel sky"><div class="small">${a}</div><div class="big">${b}</div></div>`).join('')}</div></div>
   <div class="grid g2" style="margin-top:14px">
    <div class="card"><h3>1 · Workforce by business unit</h3><div id="e1" class="chart"></div>${cmeta(e.by_unit.meta)}</div>
    <div class="card"><h3>2 · Managers vs individual contributors</h3><div id="e2" class="chart"></div>${cmeta(e.mgr_vs_ic.meta)}</div>
    <div class="card"><h3>3 · Layer distribution</h3><div id="e3" class="chart"></div>${cmeta(e.layers.meta)}</div>
    <div class="card"><h3>4 · Span of control</h3><div id="e4" class="chart"></div>${cmeta(e.spans.meta)}</div>
    <div class="card"><h3>5 · Compensation & outliers</h3><div id="e5" class="chart"></div>${cmeta(e.comp.meta)}<div class="small muted">Tukey threshold ${fmt.usd(e.comp.outlier_threshold)} · ${fmt.int(e.comp.outliers)} above it · median ${fmt.usd(e.comp.median)}</div></div>
    <div class="card"><h3>6 · Tenure</h3><div id="e6" class="chart"></div>${cmeta(e.tenure.meta)}</div>
    <div class="card"><h3>7 · Manager-cost concentration</h3><div id="e7" class="chart"></div>${cmeta(e.concentration.meta)}<div class="small muted">Gini ${fmt.f2(e.concentration.gini)} · top 10% of managers hold ${fmt.pct(e.concentration.top10_share)} of manager cost</div></div>
    <div class="card"><h3>8 · Unit comparison: span vs manager cost</h3><div id="e8" class="chart"></div>${cmeta(e.by_unit.meta)}</div>
    <div class="card"><h3>9 · Employee → manager network (sample)</h3><div id="e9" class="chart tall"></div><div class="cmeta"><span>${esc(e.network.note)}</span>${clsTag('SIMULATED')}</div></div>
    <div class="card"><h3>10 · Reporting hierarchy · pay band by layer</h3><div id="e10" class="chart tall"></div>${cmeta({ metric: 'P10 / median / P90 compensation by layer', unit: 'USD', population: e.population, period: 'snapshot', source: 'SRC-HR', classification: 'SIMULATED' })}</div>
    <div class="card"><h3>11 · Correlation (Spearman)</h3><div id="e11" class="chart"></div>${cmeta(e.corr.meta)}<div class="small" style="color:#fbbf24">${esc(e.corr.caution)}</div></div>
    <div class="card"><h3>12 · Before vs after (default plan)</h3><div id="e12" class="chart"></div>${cmeta({ metric: 'Employees by layer, baseline vs future', unit: 'people', population: 'all in scope (filters not applied)', period: 'baseline vs 31 Dec 2027', source: `engine ${base.scenario_hash}`, classification: 'SIMULATED' })}</div>
   </div>`;
  w.querySelectorAll('[data-f]').forEach(s => s.onchange = () => { f[s.dataset.f] = s.value; labTab('eda'); });
  const bu = e.by_unit.rows;
  plot('e1', [{ type: 'bar', name: 'employees', x: bu.map(r => r.unit), y: bu.map(r => r.employees), marker: { color: '#4f8cff' } }, { type: 'bar', name: 'managers', x: bu.map(r => r.unit), y: bu.map(r => r.managers), marker: { color: '#f472b6' } }], { barmode: 'group', yaxis: { title: 'people' } });
  plot('e2', [{ type: 'pie', hole: .6, labels: ['Managers', 'Individual contributors'], values: [e.mgr_vs_ic.managers, e.mgr_vs_ic.ics], marker: { colors: ['#f472b6', '#4f8cff'] } }], { margin: { t: 10, b: 10 } });
  plot('e3', [{ type: 'bar', x: e.layers.x, y: e.layers.current, marker: { color: e.layers.x.map(x => x > 7 ? '#f87171' : '#22d3ee') } }], { xaxis: { title: 'layer (CEO = 1)', dtick: 1 }, yaxis: { title: 'people' }, shapes: [{ type: 'line', x0: 7.5, x1: 7.5, yref: 'paper', y0: 0, y1: 1, line: { color: '#fbbf24', dash: 'dash' } }] });
  plot('e4', [{ type: 'bar', x: e.spans.x, y: e.spans.y, marker: { color: e.spans.x.map(x => x < 6 ? '#f87171' : '#34d399') } }], { xaxis: { title: 'direct reports' }, yaxis: { title: 'managers' }, shapes: [{ type: 'line', x0: 5.5, x1: 5.5, yref: 'paper', y0: 0, y1: 1, line: { color: '#fbbf24', dash: 'dash' } }] });
  plot('e5', [{ type: 'bar', x: e.comp.bins, y: e.comp.y, marker: { color: e.comp.bins.map(b => b > e.comp.outlier_threshold ? '#f87171' : '#8b6cff') } }], { xaxis: { type: 'log', title: 'USD / year (log)' }, yaxis: { title: 'people' }, shapes: [{ type: 'line', x0: e.comp.outlier_threshold, x1: e.comp.outlier_threshold, yref: 'paper', y0: 0, y1: 1, line: { color: '#fbbf24', dash: 'dash' } }] });
  plot('e6', [{ type: 'bar', x: e.tenure.x, y: e.tenure.y, marker: { color: '#2dd4bf' } }], { xaxis: { title: 'years' }, yaxis: { title: 'people' } });
  const lx = e.concentration.lorenz.map((_, i) => i / 100);
  plot('e7', [{ x: lx, y: e.concentration.lorenz, name: 'managers', line: { color: '#22d3ee', width: 3 }, fill: 'tonexty' }, { x: [0, 1], y: [0, 1], name: 'equal', line: { dash: 'dot', color: '#64748b' } }], { xaxis: { title: 'share of managers (lowest cost first)', tickformat: '.0%' }, yaxis: { title: 'share of manager cost', tickformat: '.0%' } });
  plot('e8', [{ type: 'scatter', mode: 'markers+text', x: bu.map(r => r.avg_span), y: bu.map(r => r.manager_cost / 1e6), text: bu.map(r => r.unit), textposition: 'top center', marker: { size: bu.map(r => 8 + Math.sqrt(r.employees) / 8), color: '#fbbf24', opacity: .85 } }], { xaxis: { title: 'average span' }, yaxis: { title: 'manager cost $m' } });
  // radial tree layout for the network sample
  const N = e.network.nodes, byId = Object.fromEntries(N.map(n => [n.employee_id, n])), kids = {};
  e.network.edges.forEach(([a, b]) => (kids[a] = kids[a] || []).push(b));
  const roots = N.filter(n => !e.network.edges.some(ed => ed[1] === n.employee_id)); let leaf = 0; const pos = {};
  const total = N.length; const place = (id, d) => { const ch = kids[id] || []; if (!ch.length) { pos[id] = leaf++ / total * 2 * Math.PI; return pos[id]; } const a = ch.map(c => place(c, d + 1)); pos[id] = a.reduce((x, y) => x + y, 0) / a.length; return pos[id]; };
  roots.forEach(r => place(r.employee_id, 0)); const minL = Math.min(...N.map(n => n.layer));
  const xy = id => { const n = byId[id], rr = (n.layer - minL) + 0.6; return [rr * Math.cos(pos[id]), rr * Math.sin(pos[id])]; };
  const ex = [], ey = []; e.network.edges.forEach(([a, b]) => { const p1 = xy(a), p2 = xy(b); ex.push(p1[0], p2[0], null); ey.push(p1[1], p2[1], null); });
  const units = [...new Set(N.map(n => n.unit))];
  plot('e9', [{ x: ex, y: ey, mode: 'lines', line: { color: 'rgba(125,211,252,.25)', width: 1 }, hoverinfo: 'skip', showlegend: false },
    ...units.map((u, i) => { const nn = N.filter(n => n.unit === u); return { x: nn.map(n => xy(n.employee_id)[0]), y: nn.map(n => xy(n.employee_id)[1]), mode: 'markers', name: u, text: nn.map(n => `${n.employee_id} · L${n.layer} · ${n.direct_reports} reports`), hoverinfo: 'text', marker: { size: nn.map(n => 5 + Math.sqrt(n.direct_reports) * 2), color: COLORS[i % COLORS.length], line: { width: 0 } } }; })],
    { xaxis: { visible: false }, yaxis: { visible: false, scaleanchor: 'x' }, margin: { l: 10, r: 10, t: 10, b: 10 }, legend: { font: { size: 9 } } });
  const cl = e.comp_by_layer;
  plot('e10', [{ x: cl.map(c => c.layer), y: cl.map(c => c.p90), name: 'P90', line: { color: '#f472b6' } }, { x: cl.map(c => c.layer), y: cl.map(c => c.p10), name: 'P10', fill: 'tonexty', fillcolor: 'rgba(139,108,255,.18)', line: { color: '#8b6cff' } }, { x: cl.map(c => c.layer), y: cl.map(c => c.p50), name: 'median', line: { color: '#fbbf24', width: 3 } }], { yaxis: { type: 'log', title: 'USD (log)' }, xaxis: { title: 'layer', dtick: 1 } });
  plot('e11', [{ type: 'heatmap', x: e.corr.cols, y: e.corr.cols, z: e.corr.z, zmin: -1, zmax: 1, colorscale: 'RdBu', reversescale: true, text: e.corr.z, texttemplate: '%{text}' }], { margin: { l: 100, b: 90, t: 10 } });
  const L0 = base.layer_dist.baseline, L1 = base.layer_dist.future, lk = Object.keys(L0).map(Number).sort((a, b) => a - b);
  plot('e12', [{ type: 'bar', name: 'today', x: lk, y: lk.map(k => L0[k] || 0), marker: { color: '#64748b' } }, { type: 'bar', name: 'after plan', x: lk, y: lk.map(k => L1[k] || 0), marker: { color: '#22d3ee' } }], { barmode: 'group', xaxis: { title: 'layer', dtick: 1 }, yaxis: { title: 'people' } });
}

// ---------------- D. Hypotheses
async function labHyp(w) {
  const H = await api('/api/lab/hypotheses');
  const sv = v => typeof v === 'number' ? (Math.abs(v) < 1e-3 && v !== 0 ? v.toExponential(2) : (Math.abs(v) >= 100 ? fmt.int(v) : (+v).toFixed(3))) : esc(JSON.stringify(v));
  w.innerHTML = H.map(h => `<div class="card hyp" style="margin-bottom:14px"><div class="row"><span class="tier P2">${h.id}</span><b style="font-size:16px">${esc(h.title)}</b><div class="grow"></div>${clsTag(h.classification)}</div>
     <div class="hcard" style="margin-top:8px"><div><ul class="checks"><li><b>Question</b><span>${esc(h.question)}</span></li><li><b>H₀ / H₁</b><span>${esc(h.h0)} / ${esc(h.h1)}</span></li>
       <li><b>Test (n = ${fmt.int(h.n)})</b><span>${esc(h.test)}. Assumes: ${esc(h.assumptions)}</span></li><li><b>Variables</b><span>${esc(h.variables.join(', '))}</span></li></ul>
       <div class="hstat">${Object.entries(h.statistic).map(([k, v]) => `${k} = ${sv(v)}`).join(' · ')}<br>${esc(h.estimate.label)}: <b>${sv(h.estimate.value)}</b>${h.estimate.ci95 ? ` · 95% CI [${h.estimate.ci95.map(x => (+x).toFixed(3)).join(', ')}]` : ''}</div>
       <div class="grid g2" style="margin-top:10px"><div class="pastel mint"><h4>Interpretation</h4><span class="small">${esc(h.interpretation)}</span></div><div class="pastel cream"><h4>Business implication</h4><span class="small">${esc(h.implication)}</span></div>
        <div class="pastel rose"><h4>Limitation</h4><span class="small">${esc(h.limitation)}</span></div><div class="pastel sky"><h4>Evidence still needed</h4><span class="small">${esc(h.needs_more)}</span></div></div></div>
      <div class="dark" style="border-radius:14px;padding:8px"><div id="hy_${h.id}" class="chart"></div></div></div></div>`).join('') + `<div class="small muted">Statistical significance is not business significance: with n in the tens of thousands, read the effect size first.</div>`;
  H.forEach(h => { const c = h.chart, id = 'hy_' + h.id;
    if (c.type === 'bar') plot(id, [{ type: 'bar', name: c.names[0], x: c.x, y: c.y, marker: { color: '#f472b6' } }, { type: 'bar', name: c.names[1], x: c.x, y: c.y2, marker: { color: '#4f8cff' } }], { barmode: 'group', yaxis: { tickformat: '.0%' } });
    if (c.type === 'box') plot(id, Object.entries(c.groups).map(([u, v], i) => ({ type: 'box', name: u, y: v, marker: { color: COLORS[i % COLORS.length] }, boxpoints: false })), { yaxis: { title: 'direct reports (capped 40)' }, showlegend: false });
    if (c.type === 'scatter') plot(id, [{ type: 'scatter', mode: 'markers+text', x: c.x, y: c.y, text: c.text, textposition: 'top center', marker: { size: 12, color: '#fbbf24' } }], { xaxis: { title: 'deepest layer in unit' }, yaxis: { title: 'manager share', tickformat: '.0%' } });
    if (c.type === 'heatmap') plot(id, [{ type: 'heatmap', z: c.z, x: c.labels, y: c.labels, colorscale: 'Viridis', zmin: 0, zmax: 1 }], { xaxis: { showticklabels: false }, yaxis: { showticklabels: false }, margin: { l: 10, r: 10, t: 10, b: 10 } });
    if (c.type === 'sens') plot(id, [{ type: 'bar', x: c.x.map(x => (x * 100).toFixed(0) + '%'), y: c.y, marker: { color: '#22d3ee' }, name: 'expected manager leavers by Dec 2027' }], { xaxis: { title: 'annual manager attrition (assumed)' }, yaxis: { title: 'managers' }, shapes: [{ type: 'line', xref: 'paper', x0: 0, x1: 1, y0: c.need, y1: c.need, line: { color: '#f87171', dash: 'dash' } }], annotations: [{ xref: 'paper', x: 0, y: c.need, text: `roles to remove ${fmt.int(c.need)}`, showarrow: false, yshift: 10, font: { color: '#f87171' } }] });
    if (c.type === 'table') { const by = {}; c.rows.forEach(r => by[r.ai_class] = (by[r.ai_class] || 0) + r.share); plot(id, [{ type: 'bar', x: Object.keys(by), y: Object.values(by), marker: { color: '#8b6cff' } }], { yaxis: { title: 'sum of task time shares (assumed)' } }); } });
}

// ---------------- E. Optimisation lab
async function labOpt(w) {
  const P = S.labOptP = S.labOptP || { avg_span_target: 8, min_span: 6, cost_target: 0.25, redeploy_rate: 0.35, max_layer: 7, cro_irm_span_cap: false };
  const d = await api('/api/lab/optimise?params=' + encodeURIComponent(JSON.stringify(P)));
  const r = d.result, rm = d.risk_math;
  const sl = (k, lo, hi, st, lab, f = v => v) => `<div class="mini param"><div class="row"><b>${lab}</b><div class="grow"></div><output>${f(P[k])}</output></div><input type="range" min="${lo}" max="${hi}" step="${st}" value="${P[k]}" data-op="${k}"></div>`;
  const vio = r.violations.reduce((a, v) => (a[v.id] = (a[v.id] || 0) + 1, a), {});
  w.innerHTML = `<div class="grid g2"><div class="card"><h3>Five mandates as constraints</h3><ul class="checks">${d.constraints.map(c => `<li class="${vio[c.id] ? 'xli' : ''}"><b>${c.id} · ${esc(c.text)} ${c.id === 'M5' ? '<span class="pill">project plan</span>' : vio[c.id] ? `<span class="pill bad">${vio[c.id]} violation(s)</span>` : '<span class="pill ok">holds</span>'}</b><span class="hstat" style="display:block;margin-top:4px">${esc(c.form)}</span></li>`).join('')}</ul>
      <div class="grid g2" style="margin-top:8px">${sl('avg_span_target', 6, 12, 0.5, 'Average span target')}${sl('min_span', 4, 8, 1, 'Minimum span')}${sl('cost_target', 0.15, 0.4, 0.01, 'Cost reduction', v => (v * 100).toFixed(0) + '%')}${sl('redeploy_rate', 0, 0.9, 0.05, 'Redeployment rate', v => (v * 100).toFixed(0) + '%')}${sl('max_layer', 6, 9, 1, 'Deepest layer')}
       <div class="mini param"><label class="row"><input type="checkbox" data-op="cro_irm_span_cap" ${P.cro_irm_span_cap ? 'checked' : ''}><b>CRO: IRM span ≤ 6</b></label></div></div>
      <div class="small muted" style="margin-top:6px">${esc(r.method)}</div></div>
    <div class="card"><h3>Solution · ${r.feasible ? '<span class="pill ok">all modelled constraints hold</span>' : '<span class="pill bad">INFEASIBLE as specified</span>'}</h3>
      <div class="grid g3">${[['Managers', `${fmt.int(r.managers0)} → ${fmt.int(r.managers1)}`, 'sky'], ['Manager cost', `−${fmt.pct(r.cost_cut)}`, 'mint'], ['Average span', fmt.f2(r.avg_span), 'lime']].map(([a, b, c]) => `<div class="pastel ${c}"><div class="small">${a}</div><div class="big">${b}</div></div>`).join('')}</div>
      <h4 style="margin:12px 0 4px">Constraint violations (reported, never hidden)</h4><ul class="bul ${r.violations.length ? 'x' : ''}">${r.violations.map(v => `<li><b>${v.id}</b> ${esc(v.detail)}</li>`).join('') || '<li>None</li>'}</ul>
      <div class="small muted">${esc(r.objective)} · solved in ${r.seconds}s · ${esc(r.note)}</div></div></div>
   <div class="grid g2" style="margin-top:14px"><div class="card"><h3>CRO exception arithmetic · IRM span cap vs everyone else</h3><div id="o1" class="chart"></div>
      <div class="hstat">${esc(rm.formula)} · R = ${fmt.int(rm.R)}, R_IRM = ${fmt.int(rm.R_irm)}</div><div class="small" style="margin-top:6px"><b>${esc(rm.reading)}</b></div>${cmeta({ metric: 'Span other units need so the firm averages 8', unit: 'direct reports', population: 'in-scope reports', period: 'baseline', source: 'SRC-HR', classification: 'DERIVED' })}</div>
    <div class="card"><h3>Managers kept by unit</h3><div id="o2" class="chart"></div>${cmeta({ metric: 'Managers today vs MILP solution', unit: 'managers', population: 'in-scope units', period: 'baseline → design', source: 'MILP', classification: 'DERIVED' })}</div></div>
   <div class="card" style="margin-top:14px"><h3>Unit table</h3><div class="tbl"><table><tr><th>Unit</th><th>People</th><th>Managers</th><th>→</th><th>Removed</th><th>Span ceiling</th><th>Exp. span</th><th>Fits 7 layers</th></tr>${r.table.map(u => `<tr><td>${u.unit}${u.protected ? ' <span class="pill">protected</span>' : ''}</td><td>${fmt.int(u.H)}</td><td>${fmt.int(u.M0)}</td><td>${fmt.int(u.M)}</td><td>${fmt.int(u.eliminated)}</td><td>${u.smax}</td><td>${fmt.f2(u.exp_reports_per_mgr)}</td><td class="${u.layer_feasible ? 'st-ACCEPTED' : 'st-QUARANTINED'}">${u.layer_feasible ? 'yes' : 'NO'}</td></tr>`).join('')}</table></div></div>
   <div class="card" style="margin-top:14px" id="o5"><h3>Five strategies under the same constraints</h3>${spin('Loading the five strategies')}</div>`;
  w.querySelectorAll('[data-op]').forEach(x => x.onchange = () => { P[x.dataset.op] = x.type === 'checkbox' ? x.checked : +x.value; labTab('optimisation'); });
  w.querySelectorAll('input[type=range][data-op]').forEach(x => x.oninput = () => x.previousElementSibling.querySelector('output').textContent = x.value);
  plot('o1', [{ x: rm.rows.map(x => x.irm_cap), y: rm.rows.map(x => x.required_other_span), mode: 'lines+markers', line: { color: '#f472b6', width: 3 }, name: 'other units must average' }], { xaxis: { title: 'IRM span cap', dtick: 1 }, yaxis: { title: 'required span elsewhere' }, shapes: [{ type: 'line', xref: 'paper', x0: 0, x1: 1, y0: 8, y1: 8, line: { color: '#fbbf24', dash: 'dash' } }] });
  plot('o2', [{ type: 'bar', name: 'today', x: r.table.map(u => u.unit), y: r.table.map(u => u.M0), marker: { color: '#64748b' } }, { type: 'bar', name: 'solution', x: r.table.map(u => u.unit), y: r.table.map(u => u.M), marker: { color: '#22d3ee' } }], { barmode: 'group' });
  api('/api/strategy').then(st => { const el = $('#o5'); if (!el) return; const MS = { PASS: 'ok', CONDITIONAL: 'warn', FAIL: 'bad' };
    el.innerHTML = `<h3>Five strategies under the same constraints</h3><div class="tbl"><table><tr><th>Option</th><th>M1</th><th>M2</th><th>M3</th><th>M4</th><th>M5</th><th>NPV</th><th>Involuntary exits</th><th>Risk index</th></tr>${st.options.map(o => `<tr><td><b>${o.key}</b> ${esc(o.name)}</td>${o.mandates.map(m => `<td><span class="pill ${MS[m.status] || ''}">${m.status}</span></td>`).join('')}<td>${fmt.usd(o.metrics.npv)}</td><td>${fmt.int(o.metrics.involuntary)}</td><td>${o.metrics.risk_index}</td></tr>`).join('')}</table></div>
     <div class="small muted">Independent mandate validator; no option is pre-selected. Scoring weights are on the Strategy page.</div>`; }).catch(() => {});
}

// ---------------- F. The Flattening Experiments
async function labStories(w) {
  const d = S.labStories = S.labStories || await api('/api/lab/stories');
  const k = S.labStory || 'S1', s = d.stories.find(x => x.id === k);
  const KIND = { deterministic: 'DERIVED', 'deterministic + simulated roster': 'SIMULATED', simulated: 'SIMULATED', assumed: 'ASSUMED', 'rule-based': 'DERIVED' };
  w.innerHTML = `<div class="card dark" style="background:linear-gradient(135deg,#0b1020,#1a1050)"><div class="small" style="color:#a9b6d8;letter-spacing:1px">THE FLATTENING EXPERIMENTS</div><h2 style="margin:4px 0 0">Five strategies. Multiple futures. One defensible decision.</h2>
     <div class="row" style="margin-top:12px">${d.stories.map(x => `<button class="btn ${x.id === k ? '' : 'ghost'}" data-st="${x.id}" style="${x.id === k ? '' : 'background:rgba(255,255,255,.06);color:#e6ecff;border-color:#334'}">${x.id} · ${esc(x.title)}</button>`).join('')}</div></div>
   <div class="grid g2" style="margin-top:14px"><div class="card"><div class="row"><b style="font-size:18px">${esc(s.title)}</b><div class="grow"></div>${clsTag(KIND[s.kind] || 'DERIVED')}<span class="pill">${esc(s.kind)}</span></div>
      <ul class="checks"><li><b>Question</b><span>${esc(s.question)}</span></li><li><b>Starting conditions</b><span>${esc(Object.entries(s.start).map(([a, b]) => `${a}: ${typeof b === 'number' ? (b > 100 ? fmt.int(b) : fmt.f2(b)) : b}`).join(' · '))}</span></li>
       <li><b>Decision tested</b><span>${esc(s.decision)}</span></li><li><b>Method</b><span>${esc(s.method)}</span></li><li><b>Assumptions</b><span>${esc(s.assumptions.join(' · '))}</span></li></ul>
      <div class="grid g2"><div class="pastel mint"><span class="tag">pros</span><h4>Benefits</h4><ul class="bul small">${s.benefits.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div><div class="pastel rose"><span class="tag">cons</span><h4>Risks</h4><ul class="bul x small">${s.risks.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div></div>
      <div class="pastel cream" style="margin-top:10px"><span class="tag">limits</span><h4>Evidence limitations</h4><span class="small">${esc(s.limitations)}</span></div></div>
    <div class="card"><h3 id="stt1">Result</h3><div id="st1" class="chart tall"></div><div id="stm" class="cmeta"></div></div></div>
   <div class="card" style="margin-top:14px"><h3 id="stt2">Detail</h3><div id="st2" class="chart"></div></div>`;
  w.querySelectorAll('[data-st]').forEach(b => b.onclick = () => { S.labStory = b.dataset.st; labTab('experiments'); });
  const meta = (m, c) => { $('#stm').innerHTML = `<span>${esc(m)}</span>${clsTag(c)}`; };
  if (k === 'S1') { const base = S.base || (S.base = (await api('/api/run', { overrides: {} })).summary); const L0 = base.layer_dist.baseline, lk = Object.keys(L0).map(Number);
    $('#stt1').textContent = 'Mandates · independent validator (Option A)';
    plot('st1', [{ type: 'bar', x: s.mandates.map(m => m.id), y: s.mandates.map(m => ({ PASS: 2, CONDITIONAL: 1, FAIL: 0 })[m.status]), text: s.mandates.map(m => m.status), textposition: 'inside', marker: { color: s.mandates.map(m => ({ PASS: '#34d399', CONDITIONAL: '#fbbf24', FAIL: '#f87171' })[m.status]) } }], { yaxis: { visible: false, range: [0, 2.2] } });
    meta('Option A, mandate status from simplify/strategy.validate_mandates', 'DERIVED');
    $('#stt2').textContent = 'Organisation depth: today vs after (default plan; Option A also ends at layer 7)';
    plot('st2', [{ type: 'bar', name: 'today', x: lk, y: lk.map(x => L0[x]), marker: { color: '#64748b' } }, { type: 'bar', name: 'after', x: lk, y: lk.map(x => base.layer_dist.future[x] || 0), marker: { color: '#22d3ee' } }], { barmode: 'group', xaxis: { dtick: 1, title: 'layer' } }); }
  if (k === 'S2') { const f = s.sankey; $('#stt1').textContent = 'People in motion (Option B)';
    plot('st1', [{ type: 'sankey', node: { label: ['Start ' + fmt.int(f.start), ...f.terminals.map(t => `${t.outcome} ${fmt.int(t.count)}`)], pad: 14, color: ['#4f8cff', '#334155', '#8b6cff', '#22d3ee', '#2dd4bf', '#34d399', '#fbbf24', '#f87171'] }, link: { source: f.terminals.map(() => 0), target: f.terminals.map((_, i) => i + 1), value: f.terminals.map(t => t.count) } }], { margin: { l: 10, r: 10, t: 10, b: 10 } });
    meta(`reconciles to start: ${f.reconciles ? 'yes' : 'NO'}`, 'SIMULATED');
    $('#stt2').textContent = 'Skills-adjacency network (job-family Jaccard ≥ 0.5; synthetic tags, not validated placements)';
    const H = await api('/api/lab/hypotheses'), h4 = H.find(h => h.id === 'H4').chart, L = h4.labels.slice(0, 24), n = L.length;
    const ang = L.map((_, i) => i / n * 2 * Math.PI), X = ang.map(Math.cos), Y = ang.map(Math.sin), ex = [], ey = [];
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (h4.z[i][j] >= 0.5) { ex.push(X[i], X[j], null); ey.push(Y[i], Y[j], null); }
    plot('st2', [{ x: ex, y: ey, mode: 'lines', line: { color: 'rgba(52,211,153,.25)', width: 1 }, hoverinfo: 'skip' }, { x: X, y: Y, mode: 'markers+text', text: L, textposition: 'top center', textfont: { size: 9 }, marker: { size: 9, color: '#fbbf24' } }], { xaxis: { visible: false }, yaxis: { visible: false, scaleanchor: 'x' }, showlegend: false, margin: { l: 10, r: 10, t: 10, b: 10 } }); }
  if (k === 'S3') { $('#stt1').textContent = 'Value bridge: cash vs avoided vs one-time (kept separate)';
    plot('st1', [{ type: 'waterfall', x: s.bridge.map(b => b.label), y: s.bridge.map(b => b.value / 1e6), measure: s.bridge.map(() => 'relative'), text: s.bridge.map(b => b.category), increasing: { marker: { color: '#34d399' } }, decreasing: { marker: { color: '#f87171' } } }], { xaxis: { tickangle: -25 }, margin: { b: 120 }, yaxis: { title: '$m' } });
    meta('engine finance bridge (FIN-*)', 'DERIVED');
    $('#stt2').textContent = 'Sensitivity tornado · 5-year NPV';
    const t = s.tornado.slice().sort((a, b) => Math.abs(a.high - a.low) - Math.abs(b.high - b.low)), b0 = s.finance.npv_5yr / 1e6;
    plot('st2', [{ type: 'bar', orientation: 'h', y: t.map(x => x.driver), x: t.map(x => x.low / 1e6), base: b0, name: 'low', marker: { color: '#f87171' } }, { type: 'bar', orientation: 'h', y: t.map(x => x.driver), x: t.map(x => x.high / 1e6), base: b0, name: 'high', marker: { color: '#34d399' } }], { barmode: 'overlay', margin: { l: 260 }, xaxis: { title: 'NPV $m' } }); }
  if (k === 'S4') { const by = {}; s.tasks.forEach(t => { by[t.ai_class] = by[t.ai_class] || { share: 0, cost: 0 }; by[t.ai_class].share += t.share; by[t.ai_class].cost += t.monthly_token_cost_per_user; });
    $('#stt1').textContent = 'Human + AI task flow (ASSUMED task library)';
    const cls = Object.keys(by), fam = [...new Set(s.tasks.map(t => t.job_family))];
    plot('st1', [{ type: 'sankey', node: { label: [...fam, ...cls], color: [...fam.map(() => '#4f8cff'), ...cls.map((_, i) => COLORS[i + 2])], pad: 10 }, link: { source: s.tasks.map(t => fam.indexOf(t.job_family)), target: s.tasks.map(t => fam.length + cls.indexOf(t.ai_class)), value: s.tasks.map(t => t.share) } }], { margin: { l: 10, r: 10, t: 10, b: 10 } });
    meta(`capacity ${fmt.int(s.ai.capacity_fte)} FTE released (hours, NOT cash); non-backfill ${fmt.int(s.ai.nonbackfill_fte)} FTE`, 'ASSUMED');
    $('#stt2').textContent = 'Token cost per user per month by task (list prices × assumed volumes)';
    const tt = s.tasks.filter(t => t.monthly_token_cost_per_user > 0).sort((a, b) => b.monthly_token_cost_per_user - a.monthly_token_cost_per_user).slice(0, 15);
    plot('st2', [{ type: 'bar', orientation: 'h', y: tt.map(t => t.task), x: tt.map(t => t.monthly_token_cost_per_user), marker: { color: '#8b6cff' }, text: tt.map(t => t.model), textposition: 'auto' }], { margin: { l: 260 }, xaxis: { title: 'USD / user / month' } }); }
  if (k === 'S5') { const g = s.graph; $('#stt1').textContent = 'Risk domino network (scenario pathways, not causal findings)';
    const nodes = g.nodes || [], n = nodes.length, P = {}; nodes.forEach((nd, i) => { const a = i / n * 2 * Math.PI; P[nd.id] = [Math.cos(a), Math.sin(a)]; });
    const ex = [], ey = []; (g.edges || []).forEach(e => { const a = P[e.source || e[0]], b = P[e.target || e[1]]; if (a && b) { ex.push(a[0], b[0], null); ey.push(a[1], b[1], null); } });
    plot('st1', [{ x: ex, y: ey, mode: 'lines', line: { color: 'rgba(248,113,113,.4)', width: 1.5 }, hoverinfo: 'skip' }, { x: nodes.map(nd => P[nd.id][0]), y: nodes.map(nd => P[nd.id][1]), mode: 'markers+text', text: nodes.map(nd => nd.label || nd.id), textposition: 'top center', textfont: { size: 9 }, marker: { size: nodes.map(nd => nd.root ? 18 : nd.affected ? 13 : 8), color: nodes.map(nd => nd.root ? '#f87171' : nd.affected ? '#fbbf24' : '#64748b') } }], { xaxis: { visible: false }, yaxis: { visible: false, scaleanchor: 'x' }, showlegend: false, margin: { l: 10, r: 10, t: 10, b: 10 } });
    meta('bottleneck.propagation: engine and assumed edges', 'DERIVED');
    $('#stt2').textContent = 'Bottlenecks by severity';
    const sv = { High: 3, Med: 2, Low: 1 };
    plot('st2', [{ type: 'bar', orientation: 'h', y: s.bottlenecks.map(b => b.id + ' ' + b.title.slice(0, 40)), x: s.bottlenecks.map(b => sv[b.severity]), marker: { color: s.bottlenecks.map(b => ({ High: '#f87171', Med: '#fbbf24', Low: '#34d399' })[b.severity]) }, text: s.bottlenecks.map(b => b.evidence), textposition: 'inside' }], { margin: { l: 300 }, xaxis: { tickvals: [1, 2, 3], ticktext: ['Low', 'Med', 'High'] } }); }
}

// ---------------- G. Decision priorities
async function labPrio(w) {
  const d = await api('/api/lab/priorities');
  const tiers = ['P0', 'P1', 'P2'], T = { P0: 'Decide now', P1: 'Decide next', P2: 'Monitor' };
  w.innerHTML = `<div class="sunhero"><h1>Decide in the right order</h1><p>${esc(d.rule)}</p></div>
   <div class="grid g3" style="margin:14px 0">${tiers.map((t, i) => `<div class="card dark"><h3>${t} · ${T[t]}</h3><div id="pd${i}" class="chart" style="height:170px"></div></div>`).join('')}</div>
   <div class="prio"><div class="side">${tiers.map((t, i) => `<a data-pt="${t}"><span class="n">${i + 1}</span>${t} · ${T[t]} <span class="muted small">(${d.counts[t]})</span></a>`).join('')}</div>
    <div>${tiers.map(t => `<h3 id="pt_${t}" style="margin:6px 0">${t} · ${T[t]}</h3>${d.items.filter(x => x.tier === t).map(x => `<div class="pitem"><div class="rk">${x.rank}</div><div><b>${esc(x.title)}</b><div class="small muted">${esc(x.why)}</div>
      <div class="row small" style="margin-top:4px"><span class="pill">${esc(x.owner)}</span><span class="pill">due ${esc(x.deadline)}</span><span class="pill">${esc(x.kind)}</span>${clsTag(x.evidence === 'measured' ? 'DERIVED' : x.evidence === 'modeled' ? 'SIMULATED' : String(x.evidence).toUpperCase())}${x.exposure_usd ? `<span class="pill">exposure ${fmt.usd(x.exposure_usd)}</span>` : ''}</div></div><span class="tier ${t}">${t}</span></div>`).join('')}`).join('')}
     <div class="small muted">Human leadership owns every decision; the ranking only orders the agenda.</div></div></div>`;
  const tot = d.items.length;
  tiers.forEach((t, i) => plot('pd' + i, [{ type: 'pie', hole: .7, values: [d.counts[t], tot - d.counts[t]], marker: { colors: [['#f87171', '#fbbf24', '#4f8cff'][i], '#1f2a45'] }, textinfo: 'none', sort: false }], { margin: { l: 0, r: 0, t: 0, b: 0 }, showlegend: false, annotations: [{ text: `<b>${d.counts[t]}</b><br>of ${tot}`, showarrow: false, font: { size: 18, color: '#fff' } }] }));
  w.querySelectorAll('[data-pt]').forEach(a => a.onclick = () => $('#pt_' + a.dataset.pt).scrollIntoView({ behavior: 'smooth' }));
}

// ---------------- H. Registry
async function labRegistry(w) {
  const r = await api('/api/lab/registry');
  w.innerHTML = `<div class="card"><h3>Experiment registry · ${r.length} runs</h3><div class="tbl"><table><tr><th>ID</th><th>Question</th><th>Method</th><th>Dataset</th><th>Assumptions</th><th>Seed</th><th>Run</th><th>Validation</th><th>Result</th><th>Limitations</th></tr>
    ${r.map(x => `<tr><td><b>${esc(x.exp_id)}</b></td><td>${esc(x.question)}</td><td class="small">${esc(x.method)}</td><td class="small">${esc(x.dataset_version)}</td><td class="small">${esc(x.assumption_version)}</td><td>${x.seed}</td><td class="small">${esc(x.ts)}</td><td><span class="pill ${/INFEAS|FAIL/.test(x.validation) ? 'bad' : 'ok'}">${esc(x.validation)}</span></td><td class="small"><code>${esc(String(x.result).slice(0, 140))}</code></td><td class="small muted">${esc(x.limitations)}</td></tr>`).join('')}</table></div>
    <div class="small muted">Every optimisation and hypothesis run is appended here (SQLite, append-only): dataset version + assumption version + seed reproduce it.</div></div>`;
}

// ================================================================== TEAMS & PEOPLE (structural dashboards)
R.teams = async () => {
  view().innerHTML = `<div class="card">${spin('Loading teams')}</div>`;
  const t = await api('/api/lab/teams');
  const U = t.units, n = U.length, pct = Math.round(-t.centre.value * 100);
  const pos = U.map((_, i) => { const a = i / n * 2 * Math.PI - Math.PI / 2; return [50 + 40 * Math.cos(a), 50 + 38 * Math.sin(a)]; });
  const av = u => [u.unit.slice(0, 2), u.unit.slice(-2), 'M', '+'].map((x, i) => `<i style="background:${COLORS[(u.unit.length + i * 3) % COLORS.length]}">${x}</i>`).join('');
  view().innerHTML = `<div class="orbit" id="orbit"><div class="centre" style="order:5"><div class="small" style="opacity:.7;font-family:ui-monospace">Enterprise · default plan V0</div><b>${esc(t.centre.label)}</b><div class="pct">−${pct}%</div>
       <div class="row small" style="opacity:.85"><span>avg span ${fmt.f2(t.centre.before)} → ${fmt.f2(t.centre.after)}</span><span>${n} units</span></div>
       <div class="bars">${Array.from({ length: 40 }, (_, i) => `<i class="${i < pct * 40 / 100 ? 'on' : ''}"></i>`).join('')}</div><div class="small" style="opacity:.6;margin-top:6px">${esc(t.note)}</div></div>${U.map((u, i) => `<div class="tcard fade" data-u="${u.unit}" style="left:calc(${pos[i][0]}% - 95px);top:calc(${pos[i][1]}% - 50px);animation-delay:${i * 50}ms"><div class="row"><b>${esc(u.unit)}</b><div class="grow"></div>${u.protected ? '🛡' : ''}</div>
       <div class="av">${av(u)}</div><div class="stats"><span>👥 ${fmt.int(u.headcount)}</span><span>M ${fmt.int(u.managers_before)}→${fmt.int(u.managers_after)}</span></div><div class="stats"><span>span ${fmt.f2(u.span_before)}→${fmt.f2(u.span_after)}</span><span>−${(u.cut * 100).toFixed(0)}%</span></div></div>`).join('')}
</div>
   <div class="card" style="margin-top:14px" id="emp"><div class="row"><h3 style="margin:0">Synthetic employee view</h3><input id="eid" placeholder="E052204" style="width:130px">${t.examples.map(x => `<button class="btn ghost xs" data-eid="${x}">${x}</button>`).join('')}<div class="grow"></div>${clsTag('SIMULATED')}</div><div id="empv" class="small muted" style="margin-top:8px">Pick a synthetic record. Structural fields only.</div></div>`;
  const showE = async id => { const e = await api('/api/lab/employee/' + encodeURIComponent(id)).catch(err => ({ err: String(err) })); const el = $('#empv');
    if (e.err) { el.innerHTML = `<span class="pill bad">${esc(e.err)}</span>`; return; }
    el.innerHTML = `<div class="etiles"><div class="etile g1"><small>${esc(e.unit)} · ${esc(e.job_family)}</small><div class="v">${esc(e.employee_id)}</div><small>${esc(e.corporate_title)} · ${esc(e.country)} · pay band ${esc(e.comp_band)}</small></div>
       <div class="etile g2"><small>Layer today → after</small><div class="v">${e.layer} → ${e.future ? e.future.layer : '-'}</div><small>${e.layer > 7 ? 'below layer 7 today' : 'within 7 layers today'}</small></div>
       <div class="etile g3"><small>Direct reports</small><div class="v">${e.direct_reports} → ${e.future ? e.future.direct_reports : '-'}</div><small>${e.is_manager ? 'people manager' : 'individual contributor'}</small></div>
       <div class="etile g4"><small>Change for this role</small><div class="v" style="font-size:20px">${e.exited ? 'role removed' : esc(e.future.status)}</div><small>${e.future && e.future.manager_changed ? 'new manager' : 'same manager'}</small></div>
       <div class="etile g5"><small>Tenure</small><div class="v">${(+e.tenure_years).toFixed(1)}</div><small>years</small></div>
       <div class="etile g6"><small>Chain to CEO (${e.chain_to_ceo.length} steps)</small><div class="chainline">${e.chain_to_ceo.map(c => `<span>L${c.layer}</span>`).join('→')}</div></div></div>
       <div class="small muted" style="margin-top:8px">${esc(e.note)}</div>`; };
  view().querySelectorAll('[data-eid]').forEach(b => b.onclick = () => showE(b.dataset.eid));
  $('#eid').onkeydown = ev => { if (ev.key === 'Enter') showE($('#eid').value.trim()); };
  view().querySelectorAll('[data-u]').forEach(c => c.onclick = () => { S.labF = { unit: c.dataset.u }; S.lab = { tab: 'eda' }; go('lab'); });
  showE(t.examples[t.examples.length - 1]);
};


// ================================================================== DATA MAP + CONSEQUENCE SIMULATOR
R.datamap = async () => {
  view().innerHTML = `<div class="card">${spin('Counting data')}</div>`;
  const d = await api('/api/datamap');
  view().innerHTML = `<div class="card qhero"><b>A bank is not one dataset</b><ul class="bul small"><li>${Object.entries(d.totals).map(([k, v]) => `${k}: ${fmt.int(v)}`).join(' · ')}</li><li>${esc(d.note)}</li></ul></div>
   <div class="card" style="margin-top:12px"><h3>Pipeline</h3><div class="row">${d.pipeline.map((x, i) => `<span class="pill">${i + 1}. ${esc(x)}</span>`).join('<span class="muted">→</span>')}</div></div>
   <div class="grid g2" style="margin-top:12px"><div class="card"><h3>Records by source</h3><div id="dm1" class="chart tall"></div></div>
    <div class="card"><h3>Why it matters</h3><table class="tbl small"><tr><th>Source</th><th>Type</th><th>Records</th><th>Why</th></tr>${d.families.map(f => `<tr><td>${esc(f.source)}</td><td>${f.family}</td><td>${fmt.int(f.records)}</td><td>${esc(f.why)}</td></tr>`).join('')}</table></div></div>`;
  const fams = ['Structured', 'Semi-structured', 'Unstructured'];
  plot('dm1', fams.map((fm, i) => { const r = d.families.filter(f => f.family === fm); return { type: 'bar', orientation: 'h', name: fm, y: r.map(f => f.source), x: r.map(f => f.records), marker: { color: COLORS[i] } }; }),
    { xaxis: { type: 'log', title: { text: 'records, log scale', standoff: 6 }, automargin: true, tickangle: 0 }, yaxis: { automargin: true, tickfont: { size: 11 } },
      legend: { orientation: 'h', x: 0, y: -0.12, yanchor: 'top' }, margin: { l: 10, r: 28, t: 10, b: 10 }, barmode: 'stack' });
};
R.consequences = async () => {
  const c = await api('/api/consequences');
  view().innerHTML = `<div class="card qhero"><b>Pick a decision. See what it does.</b><ul class="bul small"><li>Two engine runs: today's plan vs the decision</li><li>Customer effects are proxies</li></ul></div>
   <div class="row" style="margin:12px 0;flex-wrap:wrap;gap:6px">${c.decisions.map(x => `<button class="btn ghost xs" data-cq="${x.key}">${esc(x.label)}</button>`).join('')}</div><div id="cqout"></div>`;
  view().querySelectorAll('[data-cq]').forEach(b => b.onclick = () => cqRun(b.dataset.cq));
};
async function cqRun(k) {
  view().querySelectorAll('[data-cq]').forEach(b => b.classList.toggle('ghost', b.dataset.cq !== k));
  const o = $('#cqout'); o.innerHTML = `<div class="card">${spin('Running baseline and decision (~30 s)')}</div>`;
  const r = await api('/api/consequences/run/' + k);
  if (r.status !== 'OK') { o.innerHTML = `<div class="card"><span class="pill bad">Infeasible</span> ${esc(r.error)}</div>`; return; }
  const li = a => a.slice(0, 3).map(x => `<li>${esc(x.metric)}: ${val(x.before, x.unit)} → ${val(x.after, x.unit)}</li>`).join('') || '<li>none</li>';
  o.innerHTML = `<div class="grid g3"><div class="card"><h3>Gains</h3><ul class="bul small">${li(r.pros)}</ul></div><div class="card"><h3>Costs</h3><ul class="bul small">${li(r.cons)}</ul></div>
     <div class="card"><h3>Who bears it</h3><ul class="bul small">${r.tradeoff.who_bears.map(x => `<li>${esc(x)}</li>`).join('')}</ul><div class="row">${r.mandates.map(m => `<span class="mchip" style="background:${m.after ? '#065f46' : '#7f1d1d'}">${m.id}</span>`).join('')}</div></div></div>
   <div class="grid g2" style="margin-top:12px"><div class="card"><h3>Impact radar</h3><div id="cq1" class="chart tall"></div></div><div class="card"><h3>Cumulative net cash</h3><div id="cq2" class="chart tall"></div></div></div>
   <div class="grid g2" style="margin-top:12px"><div class="card"><h3>Manager cut by unit</h3><div id="cq3" class="chart"></div></div><div class="card"><h3>All consequences</h3><div style="max-height:320px;overflow:auto"><table class="tbl small"><tr><th>Dimension</th><th>Metric</th><th>Before</th><th>After</th><th>Effect</th><th>Basis</th></tr>${r.rows.map(x => `<tr><td>${esc(x.dimension)}</td><td>${esc(x.metric)}</td><td>${val(x.before, x.unit)}</td><td>${val(x.after, x.unit)}</td><td><span class="pill ${x.effect === 'positive' ? 'ok' : x.effect === 'negative' ? 'bad' : ''}">${x.effect}</span></td><td class="muted">${x.evidence}</td></tr>`).join('')}</table></div></div></div>`;
  const ks = Object.keys(r.radar.before);
  plot('cq1', [['before', 'Today\'s plan', '#64748b'], ['after', 'Decision', '#22d3ee']].map(([k2, n, col]) => ({ type: 'scatterpolar', fill: 'toself', name: n, r: [...ks.map(x => r.radar[k2][x]), r.radar[k2][ks[0]]], theta: [...ks.map(x => x.split(' (')[0]), ks[0].split(' (')[0]], line: { color: col } })),
    { polar: { radialaxis: { range: [0, 1] } }, margin: { l: 110, r: 110, t: 30, b: 30 }, legend: { orientation: 'h' } });
  const t = r.timeline; plot('cq2', [['monthly_before', 'Today\'s plan', '#64748b'], ['monthly_after', 'Decision', '#22d3ee']].map(([k2, n, col]) => ({ type: 'scatter', mode: 'lines', name: n, x: t.months, y: t[k2].map(v => v / 1e6), line: { color: col, width: 3 } })), { yaxis: { title: '$m' } });
  plot('cq3', [['cut_before', 'Today\'s plan', '#64748b'], ['cut_after', 'Decision', '#22d3ee']].map(([k2, n, col]) => ({ type: 'bar', name: n, x: r.units.map(u => u.unit), y: r.units.map(u => u[k2] * 100), marker: { color: col } })), { yaxis: { title: '% managers removed' }, barmode: 'group' });
}

// ================================================================== LIVE ENTERPRISE CHANGE SIMULATION
const STMAP = { 'File received': 'ingest', 'Document processing': 'ingest', 'Information extraction': 'extract', 'Evidence and change detection': 'extract',
  'Validation': 'validate', 'Approval': 'validate', 'Scenario engine': ['lake', 'engine', 'finance', 'workforce', 'ai'], 'Bottleneck engine': 'risk',
  'Immutable version': 'lake', 'Dashboard refresh': ['twin', 'dash'], 'Copilot notification': 'copilot' };
const val = (v, f) => v == null ? '-' : f === 'usd' ? fmt.usd(v) : f === 'pct' ? fmt.pct(v) : f === 'int' ? fmt.int(v) : f === 'f1' ? (+v).toFixed(1) : f === 'f2' ? fmt.f2(v) : esc(v);
R.live = async () => {
  S.live = S.live || { mode: 'doc' };
  view().innerHTML = `<div class="card livehdr" id="lvhdr">${spin('Loading scenario state...')}</div>
    <div class="row" style="margin:12px 0" id="lvtabs">${[['doc', 'A · Document upload'], ['ent', 'B · Enterprise sources'], ['par', 'C · Parameters & stress']].map(([k, l]) => `<button class="btn ${S.live.mode === k ? '' : 'ghost'}" data-m="${k}">${l}</button>`).join('')}
      <div style="flex:1"></div><button class="btn ghost xs" id="lvcmp">Compare versions</button><button class="btn ghost xs" id="lvrest">Restore original baseline</button></div>
    <div id="lvmode"></div><div id="lvresult"></div>`;
  $('#lvtabs').onclick = e => { const b = e.target.closest('[data-m]'); if (!b) return; S.live.mode = b.dataset.m; document.querySelectorAll('#lvtabs [data-m]').forEach(x => x.className = 'btn ' + (x.dataset.m === S.live.mode ? '' : 'ghost')); liveMode(); };
  $('#lvrest').onclick = async () => { await fetch('/api/live/activate/V0', { method: 'POST', headers: { 'X-Role': 'executive' } }); S.live.appr = null; S.live.proc = 'idle'; S.live.lastApply = null; S.cur = null; S.base = null; $('#lvresult').innerHTML = ''; setTimeout(liveMode, 300); S.curOv = {}; Chat.note('<b>Original baseline (V0) restored as the active scenario.</b> No version was deleted; V1+ stay in history.'); liveHeader(); };
  $('#lvcmp').onclick = () => liveCompareUI();
  await liveHeader(); liveMode();
  if (S.live.lastApply) liveResult(S.live.lastApply);
};
async function liveHeader() {
  const st = S.liveState = await api('/api/live/state'); const a = st.active;
  S.curOv = a.overrides || {};
  $('#scnpill').textContent = `scenario: ${a.id} · ${a.scenario_id}`;
  const ing = S.live.ing;
  const h = $('#lvhdr'); if (!h) return;
  h.innerHTML = `<div class="row"><span class="orb"></span><b style="font-size:16px;letter-spacing:.5px">LIVE ENTERPRISE CHANGE SIMULATION</b><span class="pill syn">SYNTHETIC DOCUMENTS · DEMO CONNECTORS</span></div>
    <div class="grid g4" style="margin-top:10px">
      ${[['Current scenario', `${a.id} · ${a.scenario_id}`], ['Baseline version', `${st.baseline.id} (never modified)`], ['Active version', `${a.id} from ${a.parent || '-'}`], ['Last refresh', a.ts],
         ['Source of information', a.source], ['Detected changes', ing ? Object.entries(ing.counts).filter(([, v]) => v).map(([k, v]) => `${k} ${v}`).join(', ') || '0' : '-'],
         ['Affected components', ing ? ing.affected_calcs.length : '-'], ['Processing / approval', `${S.live.proc || 'idle'} / ${S.live.appr || (st.in_review ? st.in_review + ' in review' : 'none pending')}`]]
      .map(([k, v]) => `<div class="mini"><div class="muted small">${k}</div><div>${esc(v)}</div></div>`).join('')}</div>
    <div class="small muted" style="margin-top:8px">Versions: ${st.versions.map(v => `<span class="pill ${v.status === 'ACTIVE' ? 'ok' : ''}" title="${esc(v.source)} · ${esc(v.reason || '')}">${v.id}</span>`).join(' ')}</div>`;
}
function liveMode() {
  const m = $('#lvmode'); if (!m) return;
  if (S.live.mode === 'doc') {
    m.innerHTML = `<div class="grid g2"><div class="card"><h3>Upload a document</h3><div id="drop" class="drop"><div style="font-size:28px">⬆</div><b>Drop file</b><div class="small muted">PDF · DOCX · XLSX · CSV · TXT</div><input type="file" id="fin" accept=".pdf,.docx,.xlsx,.csv,.txt" hidden></div></div>
      <div class="card"><h3>Synthetic demo documents</h3><div class="small muted">Synthetic</div><div class="fixl">${['01_CFO_Financial_Update.pdf', '02_Workforce_Cost_Revision.xlsx', '03_AI_Vendor_Pricing_Update.docx', '04_CIB_Client_Coverage_Requirement.docx', '05_CRO_Risk_and_Control_Constraint.pdf', '06_CHRO_Redeployment_Policy.txt', '07_Training_Capacity_Update.csv', '08_OC_Approval_Delay.txt', '09_Revenue_Forecast_Revision.xlsx', '10_Finance_Memo_CONFLICTING_DRAFT.docx'].map(n => `<button class="btn ghost xs" data-fx="${n}">📄 ${n.replace(/_/g, ' ').replace(/\.\w+$/, '')} <span class="muted">${n.split('.').pop()}</span></button>`).join('')}</div></div></div>
      <div id="lvpipe"></div><div id="lvreview"></div>`;
    const drop = $('#drop'), fin = $('#fin');
    drop.onclick = () => fin.click(); fin.onchange = () => fin.files[0] && liveUpload(fin.files[0]);
    drop.ondragover = e => { e.preventDefault(); drop.classList.add('over'); }; drop.ondragleave = () => drop.classList.remove('over');
    drop.ondrop = e => { e.preventDefault(); drop.classList.remove('over'); e.dataTransfer.files[0] && liveUpload(e.dataTransfer.files[0]); };
    m.querySelectorAll('[data-fx]').forEach(b => b.onclick = async () => { const r = await fetch('/api/live/fixture/' + b.dataset.fx); const blob = await r.blob(); liveUpload(new File([blob], b.dataset.fx)); });
    if (S.live.ing) { pipeline($('#lvpipe'), S.live.ing.stages); review(S.live.ing); }
  } else if (S.live.mode === 'ent') liveEnterprise(m);
  else liveParams(m);
}
function pipeline(el, stages, title = 'Document pipeline') {
  el.innerHTML = `<div class="card" style="margin-top:14px"><h3>${title}</h3><div class="pipe">${stages.map((s, i) => `<div class="pst ${s.status}" style="animation-delay:${S.rm ? 0 : i * 0.25}s"><div class="dot"></div><b>${esc(s.stage)}</b><div class="small muted">${esc(s.detail || '')}</div></div>`).join('')}</div></div>`;
}
async function liveUpload(file) {
  S.live.proc = 'processing'; liveHeader();
  $('#lvpipe').innerHTML = `<div class="card" style="margin-top:14px"><h3>Document pipeline</h3><div class="pipe"><div class="pst running"><div class="dot"></div><b>File received</b><div class="small muted">${esc(file.name)} · ${fmt.int(file.size)} bytes · ${esc(file.type || file.name.split('.').pop())} · ${new Date().toISOString().slice(0, 19)}</div></div><div class="pst running"><div class="dot"></div><b>Parsing and extracting</b><div class="small muted">${spin('waiting for the backend')}</div></div></div></div>`;
  $('#lvreview').innerHTML = '';
  const fd = new FormData(); fd.append('file', file); fd.append('source', 'manual upload');
  const r = await fetch('/api/live/upload', { method: 'POST', body: fd }).then(x => x.json());
  S.live.proc = r.status === 'REJECTED' ? 'rejected' : 'awaiting review';
  pipeline($('#lvpipe'), r.stages || []);
  if (r.status === 'REJECTED') { $('#lvreview').innerHTML = `<div class="card"><b class="notmet">Rejected:</b> ${esc(r.error)}</div>`; Chat.note(`<b>Document rejected:</b> ${esc(file.name)} - ${esc(r.error)}`); liveHeader(); return; }
  S.live.ing = r; liveHeader(); review(r);
  Chat.note(`<b>New document received:</b> ${esc(r.filename)}. I found ${r.items.length} candidate change(s): ${Object.entries(r.counts).filter(([, v]) => v).map(([k, v]) => `${k} ${v}`).join(', ') || 'none'}. Awaiting approval.`);
}
function review(r, el = $('#lvreview')) {
  const stc = { NEW: 'ok', CHANGED: 'ok', CONFLICT: 'bad', DUPLICATE: '', MISSING: 'warn', UNCERTAIN: 'warn', OUT_OF_RANGE: 'bad' };
  const ent = Object.entries(r.entities || {}).filter(([, v]) => v.length);
  el.innerHTML = `<div class="card" style="margin-top:14px"><h3>Extracted information</h3><div class="row small">${ent.map(([k, v]) => `<span class="pill" title="${esc(v.slice(0, 8).map(x => x.value + ' @ ' + x.loc).join('\n'))}">${k}: ${v.length}</span>`).join('')}</div>
    <div class="small muted" style="margin-top:4px">${esc(r.note)}</div></div>
    <div class="card" style="margin-top:14px"><h3>Human review · ${esc(r.filename || r.source)}</h3><div class="tbl"><table><tr><th>Accept</th><th>Statement</th><th>Extracted</th><th>Existing</th><th>Proposed</th><th>Source / location</th><th>Confidence</th><th>Status</th><th>Impact</th></tr>
    ${r.items.map(i => { const can = ['NEW', 'CHANGED', 'CONFLICT', 'UNCERTAIN'].includes(i.status);
      const inp = !can ? '<span class="muted">n/a</span>' : i.status === 'CONFLICT' ? `<input type="radio" name="cf_${i.param}" value="${i.item_id}">` : `<input type="checkbox" value="${i.item_id}" ${i.auto_acceptable ? 'checked' : ''}>`;
      return `<tr><td>${inp}</td><td>${esc(i.statement)}</td><td><code>${esc(i.extracted_text || '-')}</code></td><td>${esc(JSON.stringify(i.existing_value))}</td><td><b>${esc(JSON.stringify(i.proposed_value))}</b><div class="small muted">${esc(i.label)} · ${esc(i.tag)}</div></td>
      <td class="small">${esc(i.source)}<br>${esc(i.loc)}</td><td>${(i.confidence * 100).toFixed(0)}%<div class="small muted">${esc(i.confidence_basis)}</div></td><td><span class="pill ${stc[i.status]}">${i.status}</span></td><td class="small">${esc(i.impact)}<br>${i.affected_calcs.map(c => ref(c)).join(' ')}</td></tr>`; }).join('')}</table></div>
    <ul class="tight small muted"><li>Conflict: pick one</li><li>Uncertain: unticked</li><li>Missing / duplicate: blocked</li></ul>
    <div class="row" style="margin-top:10px"><input id="apname" placeholder="Approver name" value="${esc(S.live.approver || '')}"><input id="apreason" style="flex:1" placeholder="Reason for accepting (required)"><select id="aprole"><option value="executive">executive</option><option value="people_analytics">people_analytics</option><option value="hr_business_partner">hr_business_partner (cannot approve)</option></select><button class="btn" id="apgo">Approve and recalculate</button></div><div id="aperr" class="small notmet"></div></div>`;
  $('#apgo').onclick = () => { const acc = [...el.querySelectorAll('input[type=checkbox]:checked,input[type=radio]:checked')].map(x => x.value);
    if (!acc.length) { $('#aperr').textContent = 'Select at least one change.'; return; }
    S.live.approver = $('#apname').value;
    liveApply({ ingestion: r.id, accept: acc, approver: $('#apname').value, reason: $('#apreason').value }, $('#aprole').value); };
}
async function liveApply(body, role = 'executive') {
  S.live.proc = 'recalculating'; S.live.appr = 'approved - running engines'; liveHeader();
  const ov = cinema(); ov.set('source', 'done'); ov.set('ingest', 'done'); ov.set('extract', 'done'); ov.set('validate', 'running'); ov.msg('Validating and recording approval...');
  let r;
  try {
    r = await fetch('/api/live/apply', { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Role': role }, body: JSON.stringify(body) }).then(x => x.json());
  } catch (e) { r = { status: 'FAILED', error: e.message, stages: [] }; }
  if (r.status !== 'APPLIED') {
    ov.set('validate', 'failed'); ov.msg(`<b class="notmet">${esc(r.status)}</b> · ${esc(r.error || '')} · nothing was applied; the active scenario is unchanged.`, true);
    S.live.proc = 'failed'; S.live.appr = r.status.toLowerCase(); liveHeader(); $('#aperr') && ($('#aperr').textContent = r.error || r.status);
    Chat.note(`<b>Change not applied (${esc(r.status)}):</b> ${esc(r.error || '')}. The active scenario is unchanged.`); return;
  }
  // replay the backend's confirmed stage log in order (all already confirmed)
  for (const s of r.stages) { const ks = [].concat(STMAP[s.stage] || []); ks.forEach(k => ov.set(k, s.status === 'done' ? 'done' : 'failed')); ov.msg(`${esc(s.stage)}: ${esc(s.detail)}`); await new Promise(z => setTimeout(z, S.rm ? 0 : 450)); }
  ov.msg(`<b class="met">${r.version} is live</b> · created from ${r.parent} in ${r.elapsed_s}s · ${r.explanation.changed.length} metrics changed, ${r.explanation.unchanged.length} unchanged`, true);
  S.curOv = r.overrides; S.cur = null; S.base = null; S.live.lastApply = r; S.live.proc = 'complete'; S.live.appr = `approved (${r.version})`; S.live.ing = null;
  liveHeader(); liveMode(); liveResult(r);
  Chat.note(`<b>Scenario ${r.version} - what changed</b><pre class="ans">${esc(r.explanation.text)}</pre><div class="foot">Fact page: ${ref(r.fact_page.id, r.fact_page.id)} · ${esc(r.explanation.generated_by)}</div>`);
  S.facts = S.facts || {}; S.facts[r.fact_page.id] = r.fact_page;
}
function cinema() {
  let o = $('#cine'); if (o) o.remove();
  document.body.insertAdjacentHTML('beforeend', `<div id="cine"><div class="cbox"><div class="row"><b>Change propagation · live backend state</b><span class="small muted">cyan done · amber running · red failed</span><div style="flex:1"></div><button class="btn ghost xs" id="cclose">Close</button></div><div id="c3d"></div><div id="cmsg" class="small"></div></div></div>`);
  let h = null; const list = {};
  const fallback = () => { $('#c3d').innerHTML = `<div class="pipe">${['source', 'ingest', 'extract', 'validate', 'lake', 'engine', 'finance', 'workforce', 'ai', 'risk', 'twin', 'dash', 'copilot'].map(k => `<div class="pst idle" id="cf_${k}"><div class="dot"></div><b>${k}</b></div>`).join('')}</div>`; };
  if (S.rm) fallback(); else import('/live3d.js').then(m => { h = m.mount($('#c3d'), { reduced: S.rm }); Object.entries(list).forEach(([k, s]) => h.setState(k, s)); }).catch(fallback);
  $('#cclose').onclick = () => { h && h.dispose(); $('#cine').remove(); };
  return { set(k, s) { list[k] = s; if (h) h.setState(k, s); const e = $('#cf_' + k); if (e) e.className = 'pst ' + s; if (s === 'done') ['lake', 'engine'].includes(k); },
    msg(t, keep) { $('#cmsg') && ($('#cmsg').innerHTML = t); } };
}
function liveResult(r) {
  const el = $('#lvresult'); if (!el) return;
  const rows = r.compare_parent, A = r.charts_before, B = r.charts_after;
  el.innerHTML = `<div class="card" style="margin-top:14px"><h3>${r.parent} → ${r.version} · before and after</h3><div class="tbl"><table><tr><th>Metric</th><th>${r.parent}</th><th>${r.version}</th><th>Change</th><th>%</th><th>Direction</th><th>Source</th></tr>
    ${rows.map(x => `<tr class="${x.changed ? 'chg ' + x.direction : 'same'}"><td>${esc(x.metric)}</td><td>${val(x.original, x.fmt)}</td><td><b>${val(x.revised, x.fmt)}</b></td><td>${x.abs_change == null ? (x.changed ? 'changed' : '-') : val(x.abs_change, x.fmt)}</td><td>${x.pct_change == null ? '' : fmt.pct(x.pct_change)}</td><td>${x.direction}</td><td>${ref(x.calc)}</td></tr>`).join('')}</table></div>
    <div class="small muted">Grey = unchanged</div></div>
    <div class="grid g2" style="margin-top:14px"><div class="card"><h3>Financial waterfall transformation</h3><div class="row"><button class="btn ghost xs" id="wfplay">▶ Replay ${r.parent} → ${r.version}</button></div><div id="lv1" class="chart tall"></div></div>
      <div class="card"><h3>Mandate monitor</h3><table><tr><th>Mandate</th><th>${r.parent}</th><th>${r.version}</th><th>Evidence</th></tr>${r.mandates.map(m => `<tr><td>${m.id} ${esc(m.target)}</td><td class="${m.before ? 'met' : 'notmet'}">${m.before ? 'PASS' : 'FAIL'}</td><td class="${m.after ? 'met' : 'notmet'}"><b>${m.after ? 'PASS' : 'FAIL'}</b></td><td class="small">${esc(m.after_value)}</td></tr>`).join('')}</table>
      <h3 style="margin-top:12px">Bottleneck changes</h3><table>${r.bottlenecks.filter(b => b.change !== 'same').map(b => `<tr><td>${b.id}</td><td>${esc(b.title)}</td><td>${b.before || 'new'} → <b>${b.after}</b></td><td class="small">${esc(b.mitigation)}</td></tr>`).join('') || '<tr><td class="muted">No severity changed.</td></tr>'}</table></div></div>
    <div class="grid g2" style="margin-top:14px"><div class="card"><h3>Cumulative net cash: ${r.parent} vs ${r.version}</h3><div id="lv2" class="chart"></div></div><div class="card"><h3>Bottleneck radar: before vs after</h3><div id="lv3" class="chart"></div></div></div>
    <div class="grid g2" style="margin-top:14px"><div class="card"><h3>Workforce flows (${r.version})</h3><div id="lv4" class="chart"></div></div><div class="card"><h3>Layers: ${r.parent} vs ${r.version}</h3><div id="lv5" class="chart"></div></div></div>`;
  const wf = (C, name) => ({ type: 'waterfall', name, x: C.bridge.map(x => x.label), y: C.bridge.map(x => x.value / 1e6), measure: C.bridge.map(() => 'relative'), text: C.bridge.map(x => x.calc_id), textposition: 'outside',
    increasing: { marker: { color: '#34d399' } }, decreasing: { marker: { color: '#f87171' } }, connector: { line: { color: '#2b3858' } } });
  const draw = C => plot('lv1', [wf(C, 'bridge')], { title: `Savings bridge ($m) · ${C === A ? r.parent : r.version}`, xaxis: { tickangle: -25 }, margin: { b: 120, l: 56, r: 10, t: 30 } }, { calc: C.bridge.map(x => x.calc_id), note: 'engine output per version' });
  const play = () => { draw(A); setTimeout(() => draw(B), S.rm ? 0 : 900); }; play(); $('#wfplay').onclick = play;
  plot('lv2', [[A, r.parent, '#8b6cff'], [B, r.version, '#22d3ee']].map(([C, n, c]) => ({ type: 'scatter', mode: 'lines', name: n, x: C.cashflow_monthly.map(m => m.month), y: C.cashflow_monthly.map(m => m.cumulative_net / 1e6), line: { color: c, width: 3 } })),
    { title: `Payback ${A.finance.payback_month} → ${B.finance.payback_month}`, yaxis: { title: '$m' } }, { calc: ['FIN-09'] });
  plot('lv3', [[A, r.parent, '#8b6cff'], [B, r.version, '#f87171']].map(([C, n, c]) => ({ type: 'scatterpolar', name: n, r: [...C.radar.map(x => x.level), C.radar[0].level], theta: [...C.radar.map(x => x.dimension), C.radar[0].dimension], fill: 'toself', line: { color: c }, opacity: 0.7 })),
    { polar: { bgcolor: 'rgba(0,0,0,0)', radialaxis: { range: [0, 3], tickvals: [1, 2, 3], ticktext: ['Low', 'Med', 'High'] } } }, { calc: ['DQ-02'], note: 'severity by rule, not probability' });
  sankey('lv4', B);
  const ks = Object.keys(A.layer_dist.baseline).map(Number).sort((a, b) => a - b);
  plot('lv5', [[A, r.parent, '#8b6cff'], [B, r.version, '#22d3ee']].map(([C, n, c]) => ({ type: 'bar', name: n, x: ks.map(k => 'L' + k), y: ks.map(k => C.layer_dist.future[k] || 0), marker: { color: c } })), { barmode: 'group' }, { calc: ['ORG-01'] });
}
async function liveEnterprise(m) {
  m.innerHTML = spin('Loading enterprise sources...');
  const [st, lib, hist] = await Promise.all([api('/api/live/state'), api('/api/live/library'), api('/api/live/history')]);
  m.innerHTML = `<div class="grid g3">${st.connectors.map(c => `<div class="card conn"><div class="row"><b>${esc(c.name)}</b><span class="pill warn">${c.mode}</span></div><div class="small muted">${esc(c.scope)}</div>
      <div class="small">Last sync: ${c.last_sync || 'never'} · events ${c.events}</div>${c.kind === 'structured' ? `<div class="small" style="margin:6px 0">Next synthetic event: “${esc(c.event.statement)}”</div><button class="btn ghost xs" data-ev="${c.id}">Trigger event</button>` : '<div class="small" style="margin:6px 0">Pick a library document below.</div>'}</div>`).join('')}</div>
    <div class="grid g2" style="margin-top:14px"><div class="card"><h3>SharePoint library · ${esc(lib.label)}</h3><div class="row"><button class="btn ghost xs" id="spsync">Run scheduled sync</button><span id="spsyncout" class="small muted"></span></div>
      ${Object.entries(lib.folders).map(([f, ds]) => `<div class="folder"><b>📁 ${esc(f)}</b>${ds.map(d => `<div class="doc row"><span>📄 ${esc(d.name)}</span><span class="small muted">${fmt.int(d.bytes)} B · ${d.synced ? 'synced' : 'new'}</span><div style="flex:1"></div><a class="small" href="/api/live/fixture/${encodeURIComponent(d.name)}" target="_blank">preview</a><button class="btn ghost xs" data-sp="${esc(d.path)}">New-file event</button></div>`).join('')}</div>`).join('')}</div>
      <div class="card"><h3>Automation sequence</h3><div id="autoseq"></div><h3 style="margin-top:12px">Synchronisation history</h3><div class="tbl" style="max-height:260px"><table><tr><th>Time</th><th>Connector</th><th>Kind</th><th>Detail</th></tr>${hist.map(h => `<tr><td class="small">${h.ts}</td><td>${h.connector}</td><td>${h.kind}</td><td class="small">${esc(h.detail)}</td></tr>`).join('')}</table></div></div></div>
    <div id="entreview"></div>`;
  const seq = ['New document detected', 'File downloaded', 'Content extracted', 'Entity resolution', 'Change detection', 'Validation', 'Approval', 'Scenario recalculation', 'Dashboard refresh', 'Copilot notification'];
  const showSeq = (statuses) => $('#autoseq').innerHTML = `<div class="pipe">${seq.map((s, i) => `<div class="pst ${statuses[i] || 'idle'}"><div class="dot"></div><b>${s}</b></div>`).join('')}</div>`;
  showSeq([]);
  const handle = async (url, body) => {
    showSeq(['running']);
    const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) }).then(x => x.json());
    if (r.status === 'DUPLICATE') { showSeq(['done', 'failed']); $('#entreview').innerHTML = `<div class="card" style="margin-top:14px"><b>Duplicate event ignored</b> (${esc(r.event_id)}): already processed as ${esc(r.ingestion)} at ${esc(r.first_seen)}. Idempotency check passed.</div>`; Chat.note(`<b>Connector event ignored</b> - duplicate of ${esc(r.ingestion)}.`); return; }
    if (!r.id) { showSeq(['done', 'failed']); $('#entreview').innerHTML = `<div class="card notmet">${esc(r.error || r.detail || 'failed')}</div>`; return; }
    showSeq(r.automation.map(a => a.status));
    S.live.ing = r; liveHeader(); review(r, $('#entreview'));
    Chat.note(`<b>Enterprise event (DEMO SIMULATION):</b> ${esc(r.source)} → ${r.items.length} candidate change(s). Awaiting approval.`);
  };
  m.querySelectorAll('[data-sp]').forEach(b => b.onclick = () => handle('/api/live/connector/sharepoint', { path: b.dataset.sp }));
  m.querySelectorAll('[data-ev]').forEach(b => b.onclick = () => handle('/api/live/connector/' + b.dataset.ev, {}));
  $('#spsync').onclick = async () => { const r = await api('/api/live/sync', {}); $('#spsyncout').textContent = `checked ${r.checked}; new: ${r.new.length ? r.new.join(', ') : 'none'}`; };
}
async function liveParams(m) {
  const d = await api('/api/live/params');
  const ctl = p => { if (p.key === 'start_date') return `<input type="date" data-k="${p.key}" value="${p.current}" min="2026-12-14">`;
    if (p.key === 'protect_units' || p.key === 'exempt_cost') return `<select data-k="${p.key}" multiple size="3">${S.meta.units.map(u => `<option ${(p.current || []).includes(u.key) ? 'selected' : ''}>${u.key}</option>`).join('')}</select>`;
    return `<input type="range" data-k="${p.key}" min="${p.lo}" max="${p.hi}" step="${p.step}" value="${p.current ?? 0}"><output>${p.current}</output>`; };
  m.innerHTML = `<div class="card"><h3>Parameters</h3><div class="grid g3">${d.params.map(p => `<div class="mini param" data-p="${p.key}"><div class="row"><b>${esc(p.label)}</b><span class="pill">${esc(p.tag)}</span>${p.confirm ? '<span class="pill warn">confirm</span>' : ''}</div>
    <div class="small muted">${esc(p.unit)} · register ${ref(p.aid)} · affects ${p.calcs.map(c => ref(c)).join(' ')}</div>${ctl(p)}<div class="small">previous <b>${esc(JSON.stringify(p.current))}</b> → new <b class="nv">-</b></div></div>`).join('')}</div>
    <div class="row" style="margin-top:12px"><input id="preason" style="flex:1" placeholder="Reason for the change (required)"><input id="pname" placeholder="Approver" value="${esc(S.live.approver || '')}"><label class="small"><input type="checkbox" id="pconf"> I confirm changes marked “confirm”</label><button class="btn" id="pgo">Apply parameter changes</button></div><div id="perr" class="small notmet"></div></div>
    <div class="card" style="margin-top:14px"><h3>Compound stress scenarios</h3><div class="row">${Object.entries(d.compound).map(([k, v]) => `<button class="btn ghost" data-cp="${esc(k)}" title="${esc(JSON.stringify(v))}">${esc(k)}</button>`).join('')}</div></div>`;
  const changed = {};
  m.querySelectorAll('[data-k]').forEach(i => i.oninput = () => { const k = i.dataset.k; const p = d.params.find(x => x.key === k);
    let v = i.type === 'range' ? +i.value : i.multiple ? [...i.selectedOptions].map(o => o.value) : i.value;
    if (i.nextElementSibling && i.nextElementSibling.tagName === 'OUTPUT') i.nextElementSibling.textContent = v;
    if (JSON.stringify(v) === JSON.stringify(p.current)) delete changed[k]; else changed[k] = v;
    i.closest('.param').classList.toggle('dirty', k in changed); i.closest('.param').querySelector('.nv').textContent = k in changed ? JSON.stringify(v) : '-'; });
  $('#pgo').onclick = () => { const keys = Object.keys(changed); if (!keys.length) { $('#perr').textContent = 'Change at least one parameter.'; return; }
    if (keys.some(k => d.params.find(p => p.key === k).confirm) && !$('#pconf').checked) { $('#perr').textContent = 'Some changes need explicit confirmation.'; return; }
    liveApply({ direct: changed, reason: $('#preason').value, approver: $('#pname').value }); };
  m.querySelectorAll('[data-cp]').forEach(b => b.onclick = () => { const reason = $('#preason').value || `Compound stress test: ${b.dataset.cp}`; liveApply({ compound: b.dataset.cp, reason, approver: $('#pname').value || 'facilitator' }); });
}
async function liveCompareUI() {
  const st = S.liveState || await api('/api/live/state');
  const el = $('#lvresult');
  el.innerHTML = `<div class="card" style="margin-top:14px"><h3>Compare any two versions</h3><div class="row"><select id="ca">${st.versions.map(v => `<option>${v.id}</option>`).join('')}</select> vs <select id="cb">${st.versions.map(v => `<option ${v.status === 'ACTIVE' ? 'selected' : ''}>${v.id}</option>`).join('')}</select><button class="btn" id="cgo">Compare</button></div>
    <div class="tbl" style="margin-top:8px"><table><tr><th>Version</th><th>Parent</th><th>Created</th><th>Source</th><th>Approver</th><th>Reason</th><th>Status</th><th></th></tr>${st.versions.map(v => `<tr><td>${v.id}</td><td>${v.parent || '-'}</td><td class="small">${v.ts}</td><td class="small">${esc(v.source)}</td><td>${esc(v.approver)} (${esc(v.role)})</td><td class="small">${esc(v.reason)}</td><td>${v.status}</td><td>${v.status !== 'ACTIVE' ? `<button class="btn ghost xs" data-act="${v.id}">Make active</button>` : ''}</td></tr>`).join('')}</table></div><div id="cout"></div></div>`;
  el.querySelectorAll('[data-act]').forEach(b => b.onclick = async () => { await fetch('/api/live/activate/' + b.dataset.act, { method: 'POST', headers: { 'X-Role': 'executive' } }); Chat.note(`<b>${b.dataset.act} is now the active scenario.</b>`); await liveHeader(); liveCompareUI(); });
  $('#cgo').onclick = async () => { $('#cout').innerHTML = spin('Loading both versions from the engine cache...'); const c = await api(`/api/live/compare?a=${$('#ca').value}&b=${$('#cb').value}`);
    liveResult({ parent: c.a.id, version: c.b.id, compare_parent: c.rows, charts_before: c.charts_a, charts_after: c.charts_b, mandates: c.charts_b.compliance.map((x, i) => ({ id: x.id, target: x.target, before: c.charts_a.compliance[i].met, after: x.met, after_value: x.value })),
      bottlenecks: [] }); };
}

// ---- Bottleneck Radar
function radarChart(id, d) {
  const r = d.radar;
  plot(id, [{ type: 'scatterpolar', r: [...r.map(x => x.level), r[0].level], theta: [...r.map(x => x.dimension), r[0].dimension], fill: 'toself', name: 'worst severity',
    line: { color: '#f87171' }, fillcolor: 'rgba(248,113,113,.25)', text: [...r.map(x => `${x.count} items · ${x.items.join(', ')}`), ''], hoverinfo: 'theta+text' }],
  { title: 'Bottleneck radar (worst severity per dimension: 1 Low, 2 Med, 3 High)', polar: { bgcolor: 'rgba(0,0,0,0)', radialaxis: { range: [0, 3], tickvals: [1, 2, 3], ticktext: ['Low', 'Med', 'High'], gridcolor: '#24314f' }, angularaxis: { gridcolor: '#24314f' } }, showlegend: false },
  { calc: ['DQ-02', 'PPL-01', 'ORG-04'], note: 'severity by stated rule, not probability' });
}
R.radar = async () => {
  view().innerHTML = `<div class="card">${spin('Detecting bottlenecks on the active scenario...')}</div>`;
  const ov = S.curOv || {};
  const d = await api('/api/bottlenecks?overrides=' + encodeURIComponent(JSON.stringify(ov))); S.bn = d;
  const lib = S.bnlib || (S.bnlib = await api('/api/bottlenecks/library'));
  const sevc = { High: 'bad', Med: 'warn', Low: 'ok' };
  view().innerHTML = `<div class="grid g2"><div class="card"><h3>Transformation bottleneck radar</h3><div id="br1" class="chart"></div></div>
    <div class="card"><h3>Selected dimension</h3><div id="brsel" class="small muted">Click a dimension on the radar, or a row below.</div></div></div>
    <div class="card" style="margin-top:14px"><h3>Mitigation priority engine</h3><div class="tbl"><table><tr><th>#</th><th>Bottleneck</th><th>Sev</th><th>Evidence</th><th>When</th><th>Action</th><th>Owner</th><th>Deadline</th><th>KPI / escalation</th></tr>
      ${d.priorities.map(r => `<tr data-bn="${r.bottleneck}"><td>${r.rank}</td><td><b>${r.bottleneck}</b> ${esc(r.title)}</td><td><span class="pill ${sevc[r.severity]}">${r.severity}</span></td><td>${r.evidence_type}</td><td>${r.horizon}</td><td>${esc(r.action)}</td><td>${esc(r.owner)}</td><td>${r.deadline}</td><td class="small">${esc(r.kpi)} · <i>${esc(r.escalation)}</i></td></tr>`).join('')}</table></div>
      <div class="small muted">Rank: severity › urgency › exposure › downstream · owners proposed · ${esc(d.legend.measured)} / ${esc(d.legend.modeled)} / ${esc(d.legend.assumed)}.</div></div>
    <div class="grid g2" style="margin-top:14px"><div class="card"><h3>Propagation network</h3><div id="br2" class="chart tall"></div></div>
      <div class="card"><h3>Unit x category heatmap</h3><div id="br3" class="chart tall"></div></div></div>
    <div class="grid g2" style="margin-top:14px"><div class="card"><h3>Mitigation simulator (re-runs the engine)</h3><div class="row"><select id="mitsel">${[...lib.simulatable, ...lib.whatifs].map(x => `<option>${x}</option>`).join('')}</select><button class="btn" id="mitgo">Simulate</button></div><div id="mitout" class="small" style="margin-top:8px"></div><div id="br5" class="chart"></div></div>
      <div class="card"><h3>Completion forecast (Monte Carlo, assumed duration ranges)</h3><div id="br4" class="chart"></div></div></div>
    <div class="grid g2" style="margin-top:14px"><div class="card"><h3>Stress tests A-F</h3><div class="row">${Object.entries(lib.stress).map(([k, v]) => `<button class="btn ghost xs" data-st="${k}" title="${esc(v)}">${k}</button>`).join('')}</div><div id="stout" class="small" style="margin-top:8px">Pick a compound stress scenario.</div></div>
      <div class="card"><h3>AI adoption funnel</h3><div id="br6" class="chart"></div></div></div>
    <div class="card" style="margin-top:14px"><h3>Early warning indicators</h3><div class="tbl"><table><tr><th>Area</th><th>Indicator</th><th>Baseline</th><th>Target</th><th>Current</th><th>Threshold</th><th>Source</th><th>Owner</th><th>Escalation</th></tr>
      ${d.early_warning.map(w => `<tr><td>${w.area}</td><td>${esc(w.indicator)}</td><td>${esc(w.baseline)}</td><td>${esc(w.target)}</td><td>${esc(typeof w.current === 'number' ? +w.current.toFixed(3) : w.current)}</td><td>${esc(w.threshold)}</td><td class="small">${esc(w.source)}</td><td>${esc(w.owner)}</td><td>${esc(w.escalation)}</td></tr>`).join('')}</table></div></div>`;
  radarChart('br1', d);
  const show = dim => { const items = d.bottlenecks.filter(b => b.dimension === dim || b.id === dim);
    $('#brsel').innerHTML = items.map(b => `<div style="margin-bottom:10px"><b>${b.id} · ${esc(b.title)}</b> <span class="pill ${sevc[b.severity]}">${b.severity}</span> <span class="pill">${b.evidence_type}</span>
      <div>${esc(b.metric)}</div><div class="muted">Root cause: ${esc(b.root_cause)}</div><div class="muted">Severity rule: ${esc(b.severity_rule)} · impact in ~${b.time_to_impact_months} months${b.exposure_usd ? ` · exposure ${fmt.usd(b.exposure_usd)} (${esc(b.exposure_basis)})` : ''}</div>
      <div>Mitigation: ${esc(b.mitigation_detail.action)} · owner ${esc(b.owner)} · evidence ${b.evidence.map(x => ref(x)).join(' ')}</div></div>`).join('') || 'No bottleneck in this dimension.'; };
  $('#br1').on && $('#br1').on('plotly_click', e => show(e.points[0].theta));
  view().querySelectorAll('[data-bn]').forEach(tr => tr.onclick = () => show(tr.dataset.bn));
  const P = d.propagation, N = P.nodes, ang = N.map((_, i) => 2 * Math.PI * i / N.length), xy = N.map((n, i) => [Math.cos(ang[i]), Math.sin(ang[i])]);
  const idx = Object.fromEntries(N.map((n, i) => [n.id, i]));
  plot('br2', [...P.edges.map(e => ({ type: 'scatter', mode: 'lines', x: [xy[idx[e.source]][0], xy[idx[e.target]][0]], y: [xy[idx[e.source]][1], xy[idx[e.target]][1]], hoverinfo: 'skip', showlegend: false,
    line: { color: e.active ? (e.type === 'engine' ? '#22d3ee' : '#fbbf24') : '#24314f', width: e.active ? 2 : 1, dash: e.type === 'engine' ? 'solid' : 'dot' } })),
  { type: 'scatter', mode: 'markers+text', x: xy.map(p => p[0]), y: xy.map(p => p[1]), text: N.map(n => n.label), textposition: 'top center', textfont: { size: 9 }, showlegend: false,
    marker: { size: N.map(n => n.root ? 18 : 10), color: N.map(n => n.root ? '#f87171' : n.affected ? '#fbbf24' : '#334155') }, hovertext: N.map(n => `${n.label}<br>downstream: ${n.downstream.length}`), hoverinfo: 'text' }],
  { title: 'Red = active root cause · solid cyan = engine-computed link · dotted amber = modeled assumption', xaxis: { visible: false }, yaxis: { visible: false }, margin: { l: 10, r: 10, t: 30, b: 10 } }, { calc: ['DQ-02'], note: 'links labelled engine vs assumed' });
  const H = d.heatmap; plot('br3', [{ type: 'heatmap', x: H.units, y: H.categories, z: H.z, colorscale: 'YlOrRd', hovertemplate: '%{y} · %{x}: %{z}<extra></extra>' }], { title: 'Raw indicators per unit (see definitions)', margin: { l: 70, r: 10, t: 30, b: 80 } }, { calc: ['ORG-02', 'PPL-02'], note: H.note });
  const C = d.completion; plot('br4', [{ type: 'bar', x: C.histogram.dates, y: C.histogram.counts, marker: { color: C.histogram.dates.map(x => x > C.deadline ? '#f87171' : '#34d399') } }],
    { title: `Final exit wave: P10 ${C.P10} · P50 ${C.P50} · P90 ${C.P90} · ${(C.share_after_deadline * 100).toFixed(0)}% of runs after deadline`, xaxis: { type: 'date' },
      shapes: [{ type: 'line', x0: C.deadline, x1: C.deadline, yref: 'paper', y0: 0, y1: 1, line: { color: '#fbbf24', dash: 'dash' } }] }, { calc: ['DQ-02'], note: C.caveat });
  plot('br6', [{ type: 'funnel', y: d.ai_funnel.map(f => f.stage), x: d.ai_funnel.map(f => Math.round(f.value)), text: d.ai_funnel.map(f => f.basis), textposition: 'inside', marker: { color: COLORS } }], { margin: { l: 220, r: 10, t: 20, b: 30 } }, { calc: ['AI-01', 'AI-02'] });
  $('#mitgo').onclick = async () => { const b = $('#mitgo'); b.disabled = true; $('#mitout').innerHTML = spin('Re-running the engine with and without the mitigation...');
    try { const m = await api('/api/bottlenecks/simulate', { overrides: ov, lever: $('#mitsel').value }); if (m.error) { $('#mitout').textContent = m.error; return; }
      $('#mitout').innerHTML = `<table><tr><th></th><th>Before</th><th>After</th></tr><tr><td>NPV</td><td>${fmt.usd(m.before.npv)}</td><td>${fmt.usd(m.after.npv)}</td></tr><tr><td>2027 net</td><td>${fmt.usd(m.before.net_2027)}</td><td>${fmt.usd(m.after.net_2027)}</td></tr><tr><td>Exits</td><td>${fmt.int(m.before.exits)}</td><td>${fmt.int(m.after.exits)}</td></tr><tr><td>Mandates</td><td>${m.before.mandates_met}/5</td><td>${m.after.mandates_met}/5</td></tr><tr><td>Exits complete</td><td>${m.before.exits_complete}</td><td>${m.after.exits_complete}</td></tr><tr><td>Severity changed</td><td colspan=2>${m.changed.map(k => `${k}: ${m.severity_before[k]} → ${m.severity_after[k]}`).join('; ') || 'none'}</td></tr></table><div class="muted">${esc(m.note)}</div>`;
      plot('br5', [{ type: 'bar', x: ['Exposure before', 'Exposure after'], y: [m.exposure_before, m.exposure_after], marker: { color: ['#f87171', '#34d399'] } }], { title: 'Quantified exposure (stated bases)' }, { calc: ['FIN-08'] });
      Chat.note(`<b>Mitigation simulated:</b> ${esc(m.lever)}. NPV ${fmt.usd(m.before.npv)} → ${fmt.usd(m.after.npv)}; mandates ${m.after.mandates_met}/5; severity changed: ${m.changed.join(', ') || 'none'}.`);
    } finally { b.disabled = false; } };
  view().querySelectorAll('[data-st]').forEach(b => b.onclick = async () => { $('#stout').innerHTML = spin(`Running stress test ${b.dataset.st} (two engine runs)...`);
    const t = await api(`/api/bottlenecks/stress/${b.dataset.st}?overrides=` + encodeURIComponent(JSON.stringify(ov)));
    $('#stout').innerHTML = `<b>${t.key}: ${esc(t.name)}</b><div>What happens first: ${esc(t.what_happens_first)}</div><div>NPV Δ ${fmt.usd(t.financial.npv_delta)} · 2027 net Δ ${fmt.usd(t.financial.net_2027_delta)} · one-time Δ ${fmt.usd(t.financial.one_time_delta)}</div>
      <div>Exits Δ ${fmt.int(t.workforce.exits_delta)} · redeployed Δ ${fmt.int(t.workforce.redeployed_delta)} · exits complete ${t.timeline.exits_complete} (buffer ${t.timeline.buffer_weeks} wks)</div>
      <div>Mandates: ${t.mandates.map(m => `<span class="${m.met ? 'met' : 'notmet'}">${m.id}</span>`).join(' ')}</div><div>Worsened: ${t.worsened.map(w => w.id).join(', ') || 'none'}</div>
      <div>Critical actions: ${t.critical_actions.map(esc).join('; ')}</div>${t.not_modelled ? `<div class="muted">Not modelled: ${esc(t.not_modelled)}</div>` : ''}`;
    Chat.note(`<b>Stress test ${t.key}</b> (${esc(t.name)}): NPV Δ ${fmt.usd(t.financial.npv_delta)}, mandates met ${t.mandates.filter(m => m.met).length}/5, first impact: ${esc(t.what_happens_first)}.`); });
};

// ---- War Room
R.war = async () => {
  view().innerHTML = `<div class="row" id="scnsel"></div><div id="wr" style="margin-top:12px"></div>`;
  $('#scnsel').innerHTML = S.meta.war_room.map(s => `<button class="btn ghost" data-s="${s.id}">${s.id} · ${esc(s.title)}</button>`).join('');
  $('#scnsel').onclick = e => { const b = e.target.closest('[data-s]'); if (b) loadWar(b.dataset.s); };
  loadWar(S.warId || 'S1');
};
async function loadWar(id, weights) {
  S.warId = id; const wr = $('#wr'); if (!wr) return;
  const sc = S.meta.war_room.find(s => s.id === id);
  if (!weights) wr.innerHTML = `<div class="card">${spin(`Running ${sc.options.length} options through the engine (first time ~10 s per option; cached afterwards)...`)}</div>`;
  const d = await api(`/api/warroom/${id}${weights ? '?weights=' + encodeURIComponent(JSON.stringify(weights)) : ''}`);
  S.war = d; const rk = d.ranking; const best = rk.ranking[0].key;
  const engine = sc.kind === 'engine';
  const w = rk.weights;
  wr.innerHTML = `<div class="grid g3">
    <div class="card" style="grid-column:span 2"><h3>Situation · owner ${esc(sc.owner)} · decide by ${sc.deadline}</h3><p>${esc(sc.situation)}</p>
      <div class="small">Facts: ${sc.facts.map(f => ref(f)).join(' · ')}</div><div class="small muted">${esc(d.note)}</div>${sc.note ? `<div class="small" style="margin-top:6px"><b>Note:</b> ${esc(sc.note)}</div>` : ''}</div>
    <div class="card"><h3>Criteria weights (editable)</h3>${rk.criteria.map(c => `<div class="small">${c.label}<input type="range" min="0" max="0.5" step="0.05" value="${w[c.key]}" data-w="${c.key}"><span class="muted"> ${w[c.key]}</span></div>`).join('')}
      <div class="small muted">${esc(rk.method)}</div></div></div>
    <div class="grid g4" style="margin-top:14px">${d.options.map(o => {
      const r = rk.ranking.find(x => x.key === o.key); const m = o.metrics;
      return `<div class="opt ${o.key === best ? 'best' : ''} fade"><div class="row"><b>${o.key}</b><span>${esc(o.name)}</span></div>
      <div class="small" style="margin:6px 0">Score <b>${r.total.toFixed(3)}</b> ${r.pareto ? '<span class="pill ok">Pareto</span>' : `<span class="pill bad">dominated by ${r.dominated_by.join(',')}</span>`}</div>
      ${engine ? `<table><tr><td>Mandates met</td><td>${m.mandates_met}/5</td></tr><tr><td>NPV 5y</td><td>${ref('FIN-08', fmt.usd(m.npv))}</td></tr><tr><td>2027 net</td><td>${fmt.usd(m.net_2027)}</td></tr>
        <tr><td>Involuntary exits</td><td>${fmt.int(m.exits)}</td></tr><tr><td>Redeployed</td><td>${fmt.int(m.redeployed)}</td></tr><tr><td>Reassigned</td><td>${fmt.int(m.reassigned)}</td></tr><tr><td>High risks</td><td>${m.risk}</td></tr></table>`
        : `<table><tr><td>Capacity FTE</td><td>${ref('AI-02', fmt.int(m.capacity_fte))}</td></tr><tr><td>AI cost / yr</td><td>${ref('AI-04', fmt.usd(m.ai_cost))}</td></tr><tr><td>Token cost / yr</td><td>${fmt.usd(m.token_cost)}</td></tr><tr><td>Net if converted</td><td>${fmt.usd(m.net_value_if_converted)}</td></tr></table>`}
      ${o.basis ? `<div class="small muted">${esc(o.basis)}</div>` : ''}
      ${o.stakeholders ? `<div style="margin-top:6px">${o.stakeholders.map(x => `<span class="st ${x.stance}" title="${esc(x.reason)}">${x.stakeholder}: ${x.stance}</span>`).join('')}</div>` : ''}
      ${o.scenario_id ? `<div class="small" style="margin-top:6px"><a href="#" data-load="${o.key}">Open in What-if Studio</a></div>` : ''}</div>`;
    }).join('')}</div>
    <div class="grid g2" style="margin-top:14px"><div class="card"><h3>Weighted scores by criterion</h3><div id="wr1" class="chart"></div></div>
      <div class="card"><h3>Risk-return frontier</h3><div id="wr2" class="chart"></div></div></div>
    <div class="card" style="margin-top:14px"><h3>Decision record</h3><div class="row"><select id="dsel">${d.options.map(o => `<option value="${o.key}">${o.key} · ${esc(o.name)}</option>`).join('')}</select>
      <input id="drat" style="flex:1" placeholder="Rationale (required)"><input id="down" placeholder="Decision owner" value="${esc(sc.owner)}"><button class="btn" id="dsave">Record decision</button></div><div id="dout" class="small"></div></div>`;
  plot('wr1', rk.criteria.map((c, i) => ({ type: 'bar', name: c.label, x: rk.ranking.map(r => r.key), y: rk.ranking.map(r => r.scores[c.key] * w[c.key]), marker: { color: COLORS[i] } })), { barmode: 'stack', title: 'Contribution to total score' }, { calc: ['DQ-01'] });
  const xs = d.options.map(o => engine ? o.metrics.exits + o.metrics.risk * 1000 : o.metrics.ai_cost), ys = d.options.map(o => engine ? o.metrics.npv : o.metrics.net_value_if_converted);
  plot('wr2', [{ type: 'scatter', mode: 'markers+text', x: xs, y: ys, text: d.options.map(o => o.key), textposition: 'top center',
    marker: { size: d.options.map(o => 16 + 6 * (o.metrics.mandates_met || 0)), color: d.options.map(o => rk.ranking.find(r => r.key === o.key).pareto ? '#22d3ee' : '#f87171') } }],
  { title: engine ? 'NPV vs people risk (exits + 1000 x high risks)' : 'Net value vs AI cost', xaxis: { title: engine ? 'people risk (lower is better)' : 'AI cost $' }, yaxis: { title: 'value $' } }, { calc: ['DQ-01', 'FIN-08'], note: 'marker size = mandates met; cyan = Pareto' });
  wr.querySelectorAll('[data-w]').forEach(sl => sl.onchange = () => { const nw = {}; wr.querySelectorAll('[data-w]').forEach(x => nw[x.dataset.w] = +x.value); loadWar(id, nw); });
  wr.querySelectorAll('[data-load]').forEach(a => a.onclick = async e => { e.preventDefault(); const o = d.options.find(x => x.key === a.dataset.load); S.curOv = o.params || {}; go('whatif'); });
  $('#dsave').onclick = async () => {
    const k = $('#dsel').value, o = d.options.find(x => x.key === k); if (!$('#drat').value.trim()) { $('#dout').textContent = 'Rationale is required.'; return; }
    const rec = await api('/api/decision', { scenario: id, title: sc.title, option: k, option_name: o.name, rationale: $('#drat').value, owner: $('#down').value,
      weights: rk.weights, ranking: rk.ranking, scenario_id: o.scenario_id, rejected: d.options.filter(x => x.key !== k).map(x => x.key), monitoring: sc.monitoring,
      model_version: S.meta.model_version, param_version: S.meta.param_version });
    $('#dout').innerHTML = `Saved <b>${rec.decision_id}</b> on ${rec.date}. Monitoring: ${sc.monitoring.join(', ')}.`;
  };
}

// ---- Digital twin (3D, with 2D fallback)
R.twin = async () => {
  view().innerHTML = `<div class="grid g3"><div class="card" style="grid-column:span 2"><div class="row"><h3 style="margin:0">Organisation twin · unit x layer · bar height = headcount (log)</h3><div style="flex:1"></div>
    <button class="btn ghost" id="tb">Current</button><button class="btn" id="tf">Transform to future</button></div><div id="twin3d" style="margin-top:8px"></div>
    <div class="meta">Each column is a unit, each row a layer (1 at top). Nodes below layer 7 dissolve in the future state; numbers are the engine's (unit, layer) counts. ${ref('ORG-01')} ${ref('ORG-05')}</div></div>
    <div class="card"><h3>Selected cell</h3><div id="tinfo" class="small muted">Hover a block.</div><h3 style="margin-top:14px">Filter unit</h3><select id="tunit"><option value="">All units</option>${S.meta.units.map(u => `<option>${u.key}</option>`).join('')}</select>
    <div id="t2d" class="chart" style="margin-top:10px"></div></div></div>`;
  const d = await api('/api/twin?overrides=' + encodeURIComponent(JSON.stringify(S.curOv || {})));
  heat2d(d, '');
  $('#tunit').onchange = () => { heat2d(d, $('#tunit').value); S.twinFilter && S.twinFilter($('#tunit').value); };
  try { const m = await import('/twin3d.js'); m.mount($('#twin3d'), d, { reduced: S.rm, info: h => $('#tinfo').innerHTML = h, setFilter: f => S.twinFilter = f, btnB: $('#tb'), btnF: $('#tf') }); }
  catch (e) { $('#twin3d').innerHTML = `<div style="padding:20px" class="muted">3D view unavailable (${esc(e.message)}). The 2D twin on the right shows the same data.</div>`; }
};
function heat2d(d, unit) {
  const U = S.meta.units.map(u => u.key).filter(u => !unit || u === unit); const Ls = [...Array(16)].map((_, i) => i + 1);
  const z = (side) => Ls.map(l => U.map(u => { const n = d.twin[side].nodes.find(x => x.unit === u && x.layer === l); return n ? n.n : null; }));
  plot('t2d', [{ type: 'heatmap', x: U, y: Ls, z: z('future'), colorscale: [[0, '#0e1526'], [1, '#22d3ee']], showscale: false, hovertemplate: '%{x} L%{y}: %{z}<extra>future</extra>' }],
    { title: 'Future headcount by unit x layer (2D twin)', yaxis: { autorange: 'reversed', dtick: 1 }, margin: { l: 30, r: 5, t: 30, b: 70 } }, { calc: ['ORG-01'] });
}

// ---- What-if Studio / simulator
const LEVERS = [
  ['cost_target', 'Manager cost target', 0.1, 0.35, 0.01, 'pct'], ['avg_span_target', 'Average span target', 6, 10, 0.5, 'f2'], ['min_span', 'Minimum span', 3, 8, 1, 'int'],
  ['max_layer', 'Max layer', 6, 9, 1, 'int'], ['redeploy_rate', 'Redeployment rate', 0.1, 0.8, 0.05, 'pct'], ['max_unit_cut', 'Max cut per unit', 0.2, 0.6, 0.05, 'pct'],
  ['ai_adoption', 'AI adoption', 0, 0.8, 0.05, 'pct'], ['att_mgr', 'Manager attrition', 0.03, 0.15, 0.01, 'pct'], ['discount_rate', 'Discount rate', 0.04, 0.16, 0.01, 'pct'],
  ['implementation_delay_weeks', 'Implementation delay (weeks)', 0, 12, 1, 'int'], ['mgr_comp_multiple', 'Manager comp multiple', 1.6, 2.6, 0.1, 'f2'], ['reinvest_share', 'Reinvest share of savings', 0, 0.4, 0.05, 'pct'],
];
R.whatif = async () => {
  const p = S.meta.params, ov = S.curOv || {};
  view().innerHTML = `<div class="grid g3"><div class="card"><h3>Scenario levers</h3>${LEVERS.map(([k, l, a, b, st, f]) => {
    const v = ov[k] ?? p[k]; return `<div class="small" style="margin-bottom:6px">${l} <b id="v_${k}">${fmt[f](v)}</b> <span class="muted">(default ${fmt[f](p[k])})</span><input type="range" min="${a}" max="${b}" step="${st}" value="${v}" data-k="${k}" data-f="${f}"></div>`; }).join('')}
    <div class="small">Exceptions: ${S.meta.exceptions.map(e => `<label title="${esc(e.unit + ': ' + e.rule)}"><input type="checkbox" data-ex="${e.exception_id}"> ${e.exception_id}</label>`).join(' ')}</div>
    <div class="row" style="margin-top:10px"><input id="sname" placeholder="Scenario name" style="flex:1"><button class="btn" id="srun">Run</button><button class="btn ghost" id="sreset">Reset</button></div>
    <div class="small muted" style="margin-top:6px">Full engine run · baseline untouched</div></div>
    <div style="grid-column:span 2"><div class="grid g4" id="wk"></div><div class="card" style="margin-top:14px"><h3>Scenario vs baseline</h3><div id="wdiff">${spin('Loading baseline')}</div></div>
    <div class="card" style="margin-top:14px"><h3>Simulator record</h3><div id="wprov" class="small"></div><div class="row" style="margin-top:8px"><button class="btn ghost" id="sdup">Duplicate</button><button class="btn ghost" id="sexp">Export JSON</button><select id="scmp"></select><button class="btn ghost" id="scmpb">Compare with selected</button></div><div id="scmpo"></div></div></div></div>`;
  view().querySelectorAll('[data-k]').forEach(sl => sl.oninput = () => $('#v_' + sl.dataset.k).textContent = fmt[sl.dataset.f](+sl.value));
  const collect = () => { const o = {}; view().querySelectorAll('[data-k]').forEach(sl => { const v = +sl.value; if (Math.abs(v - p[sl.dataset.k]) > 1e-9) o[sl.dataset.k] = v; });
    const ex = [...view().querySelectorAll('[data-ex]:checked')].map(x => x.dataset.ex); if (ex.length) o.__exceptions = ex; return o; };
  const show = async (r) => {
    const s = r.summary; kpis(s, $('#wk'));
    const b = await ensureBase(); const dd = await api('/api/compare', { a: {}, b: S.curOv });
    $('#wdiff').innerHTML = `${dd.diff.newly_violated.length ? `<p class="notmet">Newly violated: ${dd.diff.newly_violated.join(', ')}</p>` : ''}<table><tr><th>Metric</th><th>Baseline</th><th>Scenario</th><th>Change</th></tr>${dd.diff.rows.map(x => `<tr><td>${x.metric}</td><td>${fmt[x.fmt](x.a)}</td><td>${fmt[x.fmt](x.b)}</td><td class="${x.delta > 0 ? 'met' : x.delta < 0 ? 'notmet' : ''}">${x.fmt === 'pct' ? fmt.pct(x.delta) : x.fmt === 'usd' ? fmt.usd(x.delta) : fmt.f2(x.delta)}</td></tr>`).join('')}</table>`;
    const risk = s.risks.map(x => `<span class="pill ${x.level === 'High' ? 'bad' : 'warn'}">${x.level}: ${esc(x.risk)}</span>`).join(' ');
    $('#wprov').innerHTML = `<b>${r.scenario_id}</b> · owner local-user · ${new Date().toISOString().slice(0, 10)} · baseline ${s.baseline_id} · params ${s.param_version} · model ${s.model_version} · runtime ${r.runtime_sec}s<br>
      <table><tr><th>Input</th><th>Value</th><th>Default</th><th>Register</th></tr>${(r.provenance || []).map(x => `<tr><td>${x.param}</td><td>${esc(JSON.stringify(x.value))}</td><td>${esc(JSON.stringify(x.default))}</td><td>${x.register_id ? ref(x.register_id, x.register_id + ' (' + x.register_tag + ')') : x.register_tag}</td></tr>`).join('')}</table><div style="margin-top:6px">Risk flags: ${risk || 'none'}</div>`;
    const sv = await api('/api/scenarios'); $('#scmp').innerHTML = sv.map(x => `<option value='${esc(JSON.stringify(x.overrides))}'>${esc(x.name)}</option>`).join('');
  };
  const doRun = async (o, name) => { $('#srun').disabled = true; $('#wdiff').innerHTML = spin(); try { await show(await runScenario(expand(o), name)); } finally { $('#srun').disabled = false; } };
  $('#srun').onclick = () => doRun(collect(), $('#sname').value || undefined);
  $('#sreset').onclick = () => { S.curOv = { ...(S.ref || {}) }; R.whatif(); };
  $('#sdup').onclick = () => { $('#sname').value = ($('#sname').value || S.curId) + ' (copy)'; };
  $('#sexp').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ scenario_id: S.curId, overrides: S.curOv, summary: S.cur }, null, 1)], { type: 'application/json' })); a.download = `${S.curId}.json`; a.click(); };
  $('#scmpb').onclick = async () => { const d = await api('/api/compare', { a: JSON.parse($('#scmp').value || '{}'), b: S.curOv }); $('#scmpo').innerHTML = `<table>${d.diff.rows.map(x => `<tr><td>${x.metric}</td><td>${fmt[x.fmt](x.a)}</td><td>${fmt[x.fmt](x.b)}</td></tr>`).join('')}</table>`; };
  await doRun(ov);
};
function expand(o) {
  o = Object.assign({}, o); const ex = o.__exceptions; delete o.__exceptions;
  (ex || []).forEach(id => { const e = S.meta.exceptions.find(x => x.exception_id === id); if (!e) return;
    Object.entries(e.params).forEach(([k, v]) => { o[k] = Array.isArray(v) ? [...new Set([...(o[k] || []), ...v])].sort() : v; }); });
  return o;
}

// ---- New information mode
R.newinfo = async () => {
  view().innerHTML = `<div class="grid g2"><div class="card"><h3>New information</h3><textarea id="nt" rows="3" style="width:100%" placeholder="e.g. Finance now says redeployment was 25% in 2026, not 35%"></textarea>
    <div class="row" style="margin-top:8px"><select id="np">${LEVERS.map(l => `<option value="${l[0]}">${l[1]}</option>`).join('')}<option value="headcount">Headcount</option></select><input id="nv" placeholder="new value e.g. 0.25"><button class="btn" id="ngo">Record and re-run</button></div>
    <p class="small muted">Stored as dated scenario input · register untouched</p></div>
    <div class="card"><h3>History</h3><div id="nh" class="tbl small"></div></div></div><div id="nout" style="margin-top:14px"></div>`;
  const hist = async () => { const h = await api('/api/newinfo'); if (!$('#nh')) return; $('#nh').innerHTML = `<table>${h.map(x => `<tr><td>${x.created}</td><td>${esc(x.text)}</td><td>${esc(x.overrides)}</td></tr>`).join('')}</table>`; };
  hist();
  $('#ngo').onclick = async () => {
    const v = parseFloat($('#nv').value); if (isNaN(v)) return; $('#nout').innerHTML = `<div class="card">${spin('Re-running before and after')}</div>`;
    const r = await api('/api/newinfo', { text: $('#nt').value || `${$('#np').value} = ${v}`, overrides: { [$('#np').value]: v }, base_overrides: {} });
    $('#nout').innerHTML = `<div class="grid g2"><div class="card"><h3>${r.id} · ${esc(r.recommendation_change)}</h3><p class="small">Affected inputs: ${r.affected_inputs.map(a => `${a.param}=${a.value} (${esc(a.register)})`).join('; ')}</p>
      <p class="small">Recalculated: ${r.affected_calculations.join(', ')}</p><p class="small">Changed: ${r.changed.join(', ') || 'none'}</p><p class="small muted">Stable: ${r.stable.join(', ')}</p>
      <p class="small">Open questions: ${r.unresolved.join(' ')}</p></div>
      <div class="card"><h3>Mandates before -> after</h3><table>${r.after.map((c, i) => `<tr><td>${c.id}</td><td class="${r.before[i].met ? 'met' : 'notmet'}">${r.before[i].met ? 'MET' : 'NOT MET'}</td><td class="${c.met ? 'met' : 'notmet'}">${c.met ? 'MET' : 'NOT MET'}</td><td class="small">${esc(c.value)}</td></tr>`).join('')}</table>
      <table style="margin-top:8px">${r.diff.rows.filter(x => x.a !== x.b).map(x => `<tr><td>${x.metric}</td><td>${fmt[x.fmt](x.a)}</td><td>${fmt[x.fmt](x.b)}</td></tr>`).join('')}</table></div></div>`;
    hist();
  };
};



// ---- Org Design Studio: current -> selected strategy, all from one engine run
R.studio = async () => {
  S.studioOpt = S.studioOpt || (S.meta.decision && S.meta.decision.option) || 'C';
  view().innerHTML = `<div class="studio-hero"><div><div class="eyebrow">Org Design Studio · living organisational twin · synthetic workforce</div>
      <h2>Watch the organisation reshape itself</h2><p>Pick a strategy. The engine re-plans every unit (MILP), rebuilds the reporting lines and the twin morphs from today's structure to that future. Nothing here is drawn by hand.</p></div>
      <div class="stratpick" id="spick"></div><div class="row"><button class="btn ghost" id="sreplay">Replay transformation</button><button class="btn ghost" id="scur">Show current</button><span class="small muted" id="sid"></span></div></div>
    <div class="grid g3" style="margin-top:12px"><div class="card dark" style="grid-column:1/-1"><div id="stwin" style="height:460px"></div><div class="meta">Columns = business units; rows = layers (1 at top); block size = headcount (log scale); gold line = layer 7 limit. Hover a block.</div></div>
      <div class="card"><h3>Before → after</h3><div id="skpi"></div><h3 style="margin-top:10px">Selected cell</h3><div id="sinfo" class="small muted">Hover a block in the twin.</div></div></div>
    <div class="grid g3" style="margin-top:12px"><div class="card"><h3>Layer distribution</h3><div id="sl" class="chart"></div></div><div class="card"><h3>Span of control</h3><div id="ss" class="chart"></div></div><div class="card"><h3>Where displaced managers go</h3><div id="sk" class="chart"></div></div></div>
    <div class="card" style="margin-top:12px"><h3>Units: managers today → future, and constraint status</h3><div id="sunits"></div></div>`;
  const load = async (opt) => {
    S.studioOpt = opt;
    $('#spick').innerHTML = ['A', 'B', 'C', 'D', 'E'].map(k => `<button class="spill ${k === opt ? 'on' : ''}" data-o="${k}">${k}${k === (S.meta.decision || {}).option ? ' <span class="badge">memo</span>' : ''}</button>`).join('');
    $('#stwin').innerHTML = `<div style="padding:30px">${spin('Engine re-planning option ' + opt)}</div>`;
    const d = await api('/api/studio?option=' + opt); S.studio = d;
    $('#sid').textContent = `${d.name} · scenario ${d.scenario_id}`;
    const b = d.baseline, f = d.future, p = d.people, m2 = d.compliance.find(c => c.id === 'M2');
    const row = (l, a, z, r) => `<tr><td>${l}</td><td>${a}</td><td>→</td><td><b>${z}</b></td><td>${r ? ref(r) : ''}</td></tr>`;
    $('#skpi').innerHTML = `<table class="ba">${row('In-scope employees', fmt.int(b.employees), fmt.int(f.employees), 'ORG-01')}${row('People managers', fmt.int(b.managers), fmt.int(f.managers), 'ORG-02')}
      ${row('Average span', fmt.f2(b.avg_span), fmt.f2(f.avg_span), 'ORG-03')}${row('Deepest layer', b.max_layer, f.max_layer, 'ORG-01')}${row('Manager cost', fmt.usd(d.manager_cost.baseline), fmt.usd(d.manager_cost.future), 'FIN-10')}</table>
      <ul class="checks small"><li><b>${fmt.int(p.displaced)} manager roles removed</b><span>${fmt.int(p.redeployed)} redeployed · ${fmt.int(p.exits)} exits (${fmt.int(p.voluntary_exits)} voluntary)</span></li>
      <li><b>${fmt.int(p.reassigned)} employees get a new manager</b><span>reporting lines rebuilt from manager_id</span></li>
      <li class="${m2.status === 'PASS' ? '' : 'x'}"><b>M2 ${m2.status}</b><span>${esc(m2.value)}</span></li></ul>
      <div class="row">${d.compliance.map(c => `<span class="mchip" style="background:${MST[c.status] || '#64748b'}" title="${esc(c.value)}">${c.id}</span>`).join('')}</div>`;
    const Ls = [...Array(16)].map((_, i) => i + 1), ld = d.layer_dist;
    plot('sl', [{ type: 'bar', name: 'today', x: Ls, y: Ls.map(l => ld.baseline[l] || ld.baseline[String(l)] || 0), marker: { color: '#64748b' } },
      { type: 'bar', name: 'option ' + opt, x: Ls, y: Ls.map(l => ld.future[l] || ld.future[String(l)] || 0), marker: { color: '#c9a86a' } }],
      { barmode: 'group', xaxis: { title: 'layer (CEO = 1)', dtick: 1 }, yaxis: { title: 'employees' }, shapes: [{ type: 'line', x0: 7.5, x1: 7.5, yref: 'paper', y0: 0, y1: 1, line: { color: '#fbbf24', dash: 'dash' } }], margin: { t: 10 } }, { calc: ['ORG-01'] });
    const sh = d.span_hist, K = [...new Set([...Object.keys(sh.baseline), ...Object.keys(sh.future)].map(Number))].sort((a, z) => a - z).filter(k => k <= 30);
    plot('ss', [{ type: 'bar', name: 'today', x: K, y: K.map(k => sh.baseline[k] || 0), marker: { color: '#64748b' } }, { type: 'bar', name: 'option ' + opt, x: K, y: K.map(k => sh.future[k] || 0), marker: { color: '#8b6cff' } }],
      { barmode: 'group', xaxis: { title: 'direct reports per manager' }, yaxis: { title: 'managers' }, shapes: [{ type: 'line', x0: 5.5, x1: 5.5, yref: 'paper', y0: 0, y1: 1, line: { color: '#f87171', dash: 'dot' } }], margin: { t: 10 } }, { calc: ['ORG-02', 'ORG-03'] });
    const fl = [['Roles removed', 'Redeployed', p.redeployed], ['Roles removed', 'Voluntary exit', p.voluntary_exits], ['Roles removed', 'Involuntary exit', p.involuntary_exits]];
    const N = ['Roles removed', 'Redeployed', 'Voluntary exit', 'Involuntary exit'];
    plot('sk', [{ type: 'sankey', node: { label: N.map((n, i) => `${n} ${fmt.int([p.displaced, p.redeployed, p.voluntary_exits, p.involuntary_exits][i])}`), color: ['#8b6cff', '#34d399', '#fbbf24', '#f87171'], pad: 18 },
      link: { source: fl.map(x => N.indexOf(x[0])), target: fl.map(x => N.indexOf(x[1])), value: fl.map(x => x[2]), color: ['rgba(52,211,153,.35)', 'rgba(251,191,36,.35)', 'rgba(248,113,113,.35)'] } }],
      { margin: { t: 10, l: 5, r: 5, b: 5 } }, { calc: ['PPL-01', 'PPL-02'], note: `reconciles: ${fmt.int(p.displaced)} = ${fmt.int(p.redeployed)} + ${fmt.int(p.exits)}` });
    $('#sunits').innerHTML = `<table><tr><th>Unit</th><th>Managers today</th><th>Future</th><th>Removed</th><th>Future avg span</th><th>Deepest layer</th><th>Redeployed</th><th>Exits</th><th>Status</th></tr>${d.units.map(u => {
      const st = u.future_max_layer > 7 ? 'layer > 7' : (u.unit === 'CEO' ? '' : u.future_avg_span < 6 ? 'span < 6 (exception)' : 'ok');
      return `<tr><td><b>${u.unit}</b></td><td>${fmt.int(u.M0)}</td><td>${fmt.int(u.M)}</td><td>${fmt.int(u.eliminated)} <span class="muted small">(${u.M0 ? Math.round(100 * u.eliminated / u.M0) : 0}%)</span></td><td>${fmt.f2(u.future_avg_span)}</td><td>${u.future_max_layer}</td><td>${fmt.int(u.redeployed)}</td><td>${fmt.int(u.exits)}</td><td class="${st === 'ok' ? 'met' : st ? 'notmet' : ''}">${st}</td></tr>`; }).join('')}</table>`;
    try { const m = await import('/twin3d.js'); const tb = document.createElement('button'), tf = document.createElement('button');
      m.mount($('#stwin'), d, { reduced: S.rm, info: h => $('#sinfo').innerHTML = h, setFilter: fn => S.twinFilter = fn, btnB: tb, btnF: tf });
      S.studioB = tb; S.studioF = tf; setTimeout(() => tf.click(), S.rm ? 0 : 700); }
    catch (e) { $('#stwin').innerHTML = `<div style="padding:20px" class="muted">3D view unavailable (${esc(e.message)}). The charts below show the same engine output.</div>`; }
  };
  $('#spick').onclick = e => { const b = e.target.closest('[data-o]'); if (b) load(b.dataset.o); };
  $('#sreplay').onclick = () => { if (!S.studioB) return; S.studioB.click(); setTimeout(() => S.studioF.click(), 1400); };
  $('#scur').onclick = () => S.studioB && S.studioB.click();
  load(S.studioOpt);
};

// ---- Scenario Compare: five futures side by side (light comparison layout)
R.compare = async () => {
  view().innerHTML = `<div class="cmp-hero"><h2>Compare five futures on one engine</h2><p>Same baseline, same definitions, same financial method. Mandates are tested first; scores only rank options that pass. The memo proposal and the model's top score are shown separately.</p><div id="cmpmeta" class="small"></div></div><div id="cmpbody">${spin('Loading the five strategy runs (cached after the first time)')}</div>`;
  const d = await api('/api/strategy'); const O = d.options, P = Object.fromEntries(d.frontier.points.map(p => [p.key, p])), rec = d.recommendation, prop = (rec.proposal || {}).option;
  $('#cmpmeta').innerHTML = `Highest weighted score: <b>${rec.recommended}</b> (${rec.score}) · memo proposal: <b>${prop}</b> (judgement, pending OC) · weights ${Object.entries(d.frontier.weights).map(([k, v]) => `${k} ${(v * 100).toFixed(0)}%`).join(' · ')}`;
  const mx = k => Math.max(...O.map(o => Math.abs(o.metrics[k]) || 0)) || 1;
  const bar = (o, k, f, good) => `<div class="mbar"><span>${f(o.metrics[k])}</span><i style="width:${Math.max(4, 100 * Math.abs(o.metrics[k]) / mx(k))}%;background:${good ? '#6d5efc' : '#f0a6c8'}"></i></div>`;
  $('#cmpbody').innerHTML = `<div class="cmp-cards">${O.map(o => { const p = P[o.key]; return `<div class="cmp-card ${o.key === prop ? 'prop' : ''} ${o.key === rec.recommended ? 'top' : ''}">
      <div class="row"><span class="cmp-k">${o.key}</span><b>${esc(o.name)}</b></div><div class="small muted">${esc(o.stance)}</div>
      <div class="row" style="margin:8px 0">${o.mandates.map(m => `<span class="mchip" style="background:${MST[m.status]}" title="${m.id} ${m.status}: ${esc(m.result)}">${m.id}</span>`).join('')}</div>
      <div class="small">5-yr NPV</div>${bar(o, 'npv', fmt.usd, 1)}<div class="small">2027 net</div>${bar(o, 'net_2027', fmt.usd, 1)}
      <div class="small">Involuntary exits</div>${bar(o, 'involuntary', fmt.int, 0)}<div class="small">Risk index</div>${bar(o, 'risk_index', x => x, 0)}
      <div class="small muted" style="margin-top:6px">IRM cut ${(o.metrics.irm_cut * 100).toFixed(0)}% · CIB cut ${(o.metrics.cib_cut * 100).toFixed(0)}% · buffer ${o.metrics.buffer_weeks} wks</div>
      <div class="cmp-foot">${p.score == null ? '<span class="pill bad">fails ' + p.fails.join(', ') + ' – not scored</span>' : `score <b>${p.score}</b>`} ${o.key === prop ? '<span class="pill ok">memo proposal</span>' : ''} ${o.key === rec.recommended ? '<span class="pill">top score</span>' : ''}</div></div>`; }).join('')}</div>
    <div class="grid g2" style="margin-top:14px"><div class="card"><h3>Normalised trade-offs (1 = best of the five)</h3><div id="cmpr" class="chart tall"></div></div>
      <div class="card"><h3>Money and people, side by side</h3><div id="cmpb" class="chart tall"></div></div></div>
    <div class="card" style="margin-top:14px"><h3>Full comparison</h3><table><tr><th>Metric</th>${O.map(o => `<th>${o.key}</th>`).join('')}</tr>${[
      ['Manager-cost cut', o => fmt.pct(o.metrics.cost_reduction)], ['Managers after', o => fmt.int(o.metrics.managers)], ['Average span', o => fmt.f2(o.metrics.avg_span)],
      ['Roles removed', o => fmt.int(o.metrics.displaced)], ['Redeployed', o => fmt.int(o.metrics.redeployed)], ['Involuntary exits', o => fmt.int(o.metrics.involuntary)],
      ['One-time cost', o => fmt.usd(o.metrics.one_time)], ['Cash run-rate Dec 2027', o => fmt.usd(o.metrics.run_rate)], ['2027 net', o => fmt.usd(o.metrics.net_2027)],
      ['5-yr NPV (P10–P90)', o => `${fmt.usd(o.metrics.npv)} <span class="muted small">(${fmt.usd(o.metrics.npv_p10)}–${fmt.usd(o.metrics.npv_p90)})</span>`], ['Payback', o => o.metrics.payback],
      ['Exits complete', o => `${o.metrics.exits_complete} (${o.metrics.buffer_weeks} wks)`], ['High-severity risks', o => o.metrics.high_bottlenecks], ['Scenario', o => `<span class="small">${o.scenario_id}</span>`]]
      .map(([l, f]) => `<tr><td>${l}</td>${O.map(o => `<td>${f(o)}</td>`).join('')}</tr>`).join('')}</table></div>`;
  const comps = ['value', 'risk', 'disruption', 'timing'];
  plot('cmpr', d.frontier.points.map((p, i) => ({ type: 'scatterpolar', r: [...comps.map(c => p.components[c]), p.components.value], theta: [...comps, comps[0]], name: p.key, fill: 'toself', opacity: 0.55, line: { color: COLORS[i] } })),
    { polar: { bgcolor: 'rgba(0,0,0,0)', radialaxis: { range: [0, 1], gridcolor: '#2a3550' }, angularaxis: { gridcolor: '#2a3550' } }, margin: { t: 20 } }, { calc: ['FIN-11', 'DQ-02'], note: 'min-max normalised across the five options' });
  plot('cmpb', [{ type: 'bar', name: 'NPV $bn', x: O.map(o => o.key), y: O.map(o => o.metrics.npv / 1e9), marker: { color: '#6d5efc' } },
    { type: 'bar', name: 'involuntary exits (000s)', x: O.map(o => o.key), y: O.map(o => o.metrics.involuntary / 1e3), marker: { color: '#f0a6c8' } }], { barmode: 'group', margin: { t: 20 } }, { calc: ['FIN-08', 'PPL-02'] });
};


// ---- System Observatory: measured telemetry only; every panel states its basis
const MS = v => v == null ? '–' : v >= 1000 ? (v / 1000).toFixed(1) + ' s' : v.toFixed(0) + ' ms';
const BASIS = b => `<span class="basis ${String(b || '').split(' ')[0]}">${esc(b || 'UNAVAILABLE')}</span>`;
R.observatory = async () => {
  view().innerHTML = `<div class="obs-hero"><div class="eyebrow">System Observatory</div><h2>Is the platform working, how fast, at what cost, and can we reproduce it?</h2>
    <p>MEASURED = recorded by this process from real requests · PROBED = checked live now · DERIVED = computed from stored data · ESTIMATED = a calculation, not a bill · UNAVAILABLE = not measured. No live values are simulated.</p>
    <div class="row"><button class="btn" id="orepro">Run reproducibility check</button><span id="oreprox" class="small"></span></div></div>
    <div id="obody">${spin('Collecting telemetry and probing dependencies')}</div>`;
  const [o, pl, md, rg, en, rs, ad] = await Promise.all(['', '/pipeline', '/models', '/rag', '/engine', '/resources', '/adoption'].map(x => api('/api/observatory' + x)));
  if (!$('#obody')) return; // user navigated away while telemetry loaded
  const h = o.health, c = o.copilot;
  const kp = (l, v, b, sub) => `<div class="card kpi"><h3>${l}</h3><div class="v">${v}</div><div class="s">${sub || ''} ${BASIS(b)}</div></div>`;
  $('#obody').innerHTML = `<div class="grid g4">${kp('API availability (24 h)', h.availability == null ? '–' : (h.availability * 100).toFixed(2) + '%', h.basis, `${fmt.int(h.requests)} requests · ${h.errors_5xx} 5xx`)}
      ${kp('API latency p50 / p95', `${MS(h.latency.p50)} / ${MS(h.latency.p95)}`, h.basis, `p99 ${MS(h.latency.p99)} · includes engine runs`)}
      ${kp('Copilot answers', fmt.int(c.answers), c.basis, `p50 ${MS(c.latency.p50)} · p95 ${MS(c.latency.p95)}`)}
      ${kp('Billing (actual)', '$' + rs.billing.llm_usd.toFixed(2), 'ACTUAL', 'no paid model call made')}</div>
    <div class="grid g2" style="margin-top:12px"><div class="card dark"><h3>Service dependency map ${BASIS('PROBED')}</h3><div id="odep" class="chart tall"></div></div>
      <div class="card"><h3>Copilot request journey (last answer) ${BASIS(c.basis)}</h3><div id="ojour" class="chart tall"></div><div class="small muted">${esc(c.privacy)}</div></div></div>
    <div class="grid g3" style="margin-top:12px"><div class="card"><h3>Latency by route category ${BASIS(h.basis)}</h3><div id="olat" class="chart"></div></div>
      <div class="card"><h3>Stage latency percentiles ${BASIS(c.basis)}</h3><div id="ostage" class="chart"></div></div>
      <div class="card"><h3>Service-level objectives</h3><div id="oslo"></div><div class="small muted">Targets set for this prototype; not contractual SLAs.</div></div></div>
    <div class="grid g2" style="margin-top:12px"><div class="card"><h3>Data pipeline health ${BASIS(pl.basis)} · run ${pl.run_ms} ms</h3><div id="opipe"></div><div id="opipex" class="small" style="margin-top:8px"></div></div>
      <div class="card"><h3>Model registry</h3><div id="omodel"></div></div></div>
    <div class="grid g3" style="margin-top:12px"><div class="card"><h3>Retrieval (RAG) ${BASIS(rg.basis)}</h3><div id="orag"></div></div>
      <div class="card"><h3>Experiment executions ${BASIS(en.basis)}</h3><div id="oexp" class="chart"></div><div id="oexpx" class="small"></div></div>
      <div class="card"><h3>Cost: actual vs estimated</h3><div id="ocost" class="chart"></div><div class="small muted">${esc(rs.estimate.note)}</div></div></div>
    <div class="grid g2" style="margin-top:12px"><div class="card"><h3>Incidents and errors ${BASIS(h.basis)}</h3><div id="oinc"></div></div>
      <div class="card"><h3>Usage and resources</h3><div id="ores"></div></div></div>`;
  // dependency network: fixed layered layout, node colour = live probe
  const depOk = Object.fromEntries(h.dependencies.map(d => [d.id, d])); const L = { frontend: [0, 2], api: [1, 2], copilot: [2, 3.2], engine: [2, 1.8], lab: [2, 0.6], rag: [3, 4.2], template: [3, 3.4], qwen: [3, 2.8], gemini: [3, 2.2], solver: [3, 1.4], baseline: [3, 0.8], lake: [3, 0.2], sqlite: [4, 1.8], plotly: [1, 3.6], three: [1, 4.2] };
  const col = k => depOk[k] ? (depOk[k].ok ? '#34d399' : '#f87171') : '#8b6cff';
  plot('odep', [{ type: 'scatter', mode: 'lines', x: h.edges.flatMap(([a, b]) => [L[a][0], L[b][0], null]), y: h.edges.flatMap(([a, b]) => [L[a][1], L[b][1], null]), line: { color: 'rgba(201,168,106,.45)', width: 1.5 }, hoverinfo: 'skip' },
    { type: 'scatter', mode: 'markers+text', x: Object.values(L).map(v => v[0]), y: Object.values(L).map(v => v[1]), text: Object.keys(L), textposition: 'top center', marker: { size: 18, color: Object.keys(L).map(col), line: { color: '#0b1220', width: 2 } },
      hovertext: Object.keys(L).map(k => depOk[k] ? `${depOk[k].name}: ${depOk[k].ok ? 'OK' : 'DOWN'} · ${depOk[k].detail} · ${depOk[k].ms} ms` : `${k}: in-process component`), hoverinfo: 'text' }],
    { showlegend: false, xaxis: { visible: false }, yaxis: { visible: false }, margin: { t: 10, l: 10, r: 10, b: 10 } });
  const lt = c.last_trace;
  if (lt) { let acc = 0; plot('ojour', [{ type: 'bar', orientation: 'h', y: lt.stages.map(s => s[0]), x: lt.stages.map(s => s[1]), base: lt.stages.map(s => { const b = acc; acc += s[1]; return b; }), marker: { color: lt.stages.map((_, i) => COLORS[i % COLORS.length]) }, hovertemplate: '%{y}: %{x:.1f} ms<extra></extra>' }],
      { title: `trace ${lt.trace_id} · ${lt.intent} · ${lt.total_ms.toFixed(0)} ms · provider ${lt.provider}`, yaxis: { autorange: 'reversed' }, xaxis: { title: 'ms (waterfall)' }, margin: { l: 90, t: 30 } }); }
  else $('#ojour').innerHTML = '<div class="muted small" style="padding:20px">No Copilot answers recorded yet. Ask the Copilot a question, then reload.</div>';
  plot('olat', [{ type: 'bar', x: h.routes.slice(0, 12).map(r => r.category), y: h.routes.slice(0, 12).map(r => r.p50), name: 'p50', marker: { color: '#6d5efc' } }, { type: 'bar', x: h.routes.slice(0, 12).map(r => r.category), y: h.routes.slice(0, 12).map(r => r.p95), name: 'p95', marker: { color: '#c9a86a' } }],
    { barmode: 'group', yaxis: { title: 'ms', type: 'log' }, margin: { t: 10, b: 80 } });
  plot('ostage', [{ type: 'bar', x: c.stages.map(s => s.stage), y: c.stages.map(s => s.p50), name: 'p50', marker: { color: '#22d3ee' } }, { type: 'bar', x: c.stages.map(s => s.stage), y: c.stages.map(s => s.p95), name: 'p95', marker: { color: '#8b6cff' } }],
    { barmode: 'group', yaxis: { title: 'ms', type: 'log' }, margin: { t: 10, b: 80 } });
  $('#oslo').innerHTML = `<table>${o.slos.map(x => `<tr><td><b>${esc(x.name)}</b><div class="small muted">${esc(x.metric)}</div></td><td>target ${(x.target * 100).toFixed(1)}%</td><td>${x.actual == null ? '–' : (x.actual * 100).toFixed(1) + '%'}<div class="small muted">n=${x.n}</div></td><td><span class="pill ${x.status === 'MET' ? 'ok' : x.status === 'BREACHED' ? 'bad' : ''}">${x.status}</span>${x.error_budget_remaining != null ? `<div class="small muted">budget ${(x.error_budget_remaining * 100).toFixed(0)}%</div>` : ''}</td></tr>`).join('')}</table>`;
  $('#opipe').innerHTML = `<div class="pipe">${pl.stages.map((s, i) => `<button class="pstage ${s.state}" data-i="${i}"><b>${esc(s.name)}</b><span>${fmt.int(s.count)}</span></button>`).join('')}</div>
    <div class="small" style="margin-top:6px">processed ${fmt.int(pl.totals.processed)} · accepted ${fmt.int(pl.totals.accepted)} · quarantined ${fmt.int(pl.totals.quarantined)} · rule failures ${pl.totals.schema_failures} · integrity failures ${pl.totals.integrity_failures} · unresolved matches ${fmt.int(pl.totals.unresolved_matches)} · source coverage ${(pl.totals.source_coverage * 100).toFixed(1)}%</div>`;
  $('#opipe').onclick = e => { const b = e.target.closest('[data-i]'); if (!b) return; const s = pl.stages[+b.dataset.i], er = s.error;
    $('#opipex').innerHTML = er ? `<b>${esc(s.name)} · ${s.state}</b><ul class="checks"><li class="x"><b>${esc(er.category)}</b><span>${fmt.int(er.affected_records)} records · sources: ${esc((er.sources || []).join(', '))}</span></li>
      ${(er.rules || []).map(r => `<li class="x"><b>rule</b><span>${esc(r)}</span></li>`).join('')}<li><b>Downstream</b><span>${esc((er.downstream || []).join(', '))}</span></li><li><b>Remediation</b><span>${esc(er.remedy || '')}</span></li><li><b>Retry</b><span>${esc(er.retry || '')}</span></li></ul>` : `<b>${esc(s.name)}</b>: no failures (${esc(s.detail)})`; };
  $('#omodel').innerHTML = `<table><tr><th>Model</th><th>Hosting</th><th>Status</th><th>Requests</th><th>Cost basis</th></tr>${md.registry.map(m => `<tr><td><b>${esc(m.name)}</b><div class="small muted">${esc(m.qwen_state || m.prompt_version)}</div></td><td class="small">${esc(m.hosting)}</td><td><span class="pill ${m.status.startsWith('ACTIVE') ? 'ok' : 'bad'}">${esc(m.status)}</span></td><td>${m.requests}</td><td class="small">${esc(m.cost_basis)}</td></tr>`).join('')}</table>
    ${md.comparison ? `<div class="small" style="margin-top:8px"><b>Offline benchmark</b> (${esc(md.comparison.basis)}): ${md.comparison.configs.map(x => `${esc(x.config)}: score ${x.mean_score}/5, numeric accuracy ${(x.numeric_accuracy * 100).toFixed(0)}%`).join(' · ')}. Both passes used the template provider; Qwen and Gemini have no evaluation results, so no model ranking is shown.</div>` : ''}`;
  $('#orag').innerHTML = `<ul class="checks small"><li><b>${rg.documents} passages indexed</b><span>${Object.entries(rg.by_kind).map(([k, v]) => `${k} ${v}`).join(' · ')}</span></li>
    <li><b>Retrieval latency p50 ${rg.latency.p50} ms · p95 ${rg.latency.p95} ms</b><span>measured now on ${rg.benchmark_queries} benchmark questions</span></li>
    <li class="${rg.stale_or_unresolved ? 'x' : ''}"><b>${rg.stale_or_unresolved} unresolved facts in the index</b><span>shown with an [UNRESOLVED] tag when retrieved</span></li>
    <li><b>Embeddings: ${esc(rg.embedding.type)}</b><span>no external embedding API</span></li><li class="x"><b>Recall / precision: ${rg.recall.value ?? 'not measured'}</b><span>${esc(rg.recall.note || rg.precision.note)}</span></li>
    <li><b>Duplicates ${rg.duplicates.length} · missing references ${rg.missing_references.length}</b><span>index version ${rg.version}</span></li></ul>`;
  const hm = en.heatmap; if (hm.days.length) plot('oexp', [{ type: 'heatmap', x: hm.days, y: hm.kinds, z: hm.z, colorscale: [[0, '#f5f3ff'], [1, '#6d5efc']], hovertemplate: '%{y} %{x}: %{z} runs<extra></extra>' }], { margin: { t: 10, l: 60 } });
  $('#oexpx').innerHTML = `${en.experiments} logged experiments · ${en.scenarios} saved scenarios · seed ${en.seed} · dataset ${esc(en.dataset_version)} · assumptions ${esc(en.assumption_version)}<br>${Object.entries(en.nature).map(([k, v]) => `${k}: ${esc(v)}`).join(' · ')}
    <br>Reproducibility checks: ${en.reproducibility.length ? en.reproducibility.slice(0, 3).map(r => `${r.identical ? 'identical' : 'DIFFERENT'} ${r.hash_a} (${r.ms} ms)`).join(' · ') : 'none yet (press the button above)'}`;
  plot('ocost', [{ type: 'waterfall', x: rs.waterfall.map(w => w.step), y: rs.waterfall.map(w => w.usd), measure: rs.waterfall.map(() => 'relative'), connector: { line: { color: '#94a3b8' } }, increasing: { marker: { color: '#c9a86a' } } }],
    { yaxis: { title: 'USD' }, margin: { t: 10, b: 110 } });
  $('#oinc').innerHTML = h.incidents.length ? `<table>${h.incidents.slice(0, 12).map(i => `<tr><td class="small">${esc(i.ts.slice(0, 19))}</td><td>${esc(i.route)}</td><td><span class="pill bad">${i.status}</span></td><td>${esc(i.kind)}</td><td>${fmt.int(i.ms)} ms</td></tr>`).join('')}</table>` : '<div class="small muted">No server errors or slow (> 30 s) requests in the window.</div>';
  $('#ores').innerHTML = `<ul class="checks small"><li><b>Storage</b><span>data ${rs.storage.data_mb} MB · outputs ${rs.storage.outputs_mb} MB · SQLite ${rs.storage.sqlite_mb} MB ${BASIS(rs.storage.basis)}</span></li>
    <li><b>Compute (this process)</b><span>${rs.compute.cpu_user_s == null ? esc(rs.compute.note || 'not measured on this platform') : `CPU ${rs.compute.cpu_user_s}s user · max RSS ${rs.compute.max_rss_mb} MB`} ${BASIS(rs.compute.basis)}</span></li>
    <li><b>Questions ${ad.questions} · simulations ${ad.simulations} · strategy views ${ad.strategy_comparisons} · decisions recorded ${ad.decisions_recorded}</b><span>${esc(ad.workflow.definition)} ${BASIS(ad.basis.split(' ')[0])}</span></li>
    <li class="x"><b>Concurrent sessions, abandoned journeys, feedback</b><span>not collected by this prototype ${BASIS('UNAVAILABLE')}</span></li>
    <li><b>Uptime ${fmt.int(h.uptime_s)} s</b><span>process started ${esc(h.process_started)}</span></li></ul>`;
  $('#orepro').onclick = async () => { $('#oreprox').innerHTML = spin('Running the reference scenario twice from scratch'); const r = await api('/api/observatory/repro', {}); $('#oreprox').innerHTML = `${r.identical ? '<span class="pill ok">identical</span>' : '<span class="pill bad">DIFFERENT</span>'} ${r.hash_a} vs ${r.hash_b} · ${fmt.int(r.ms)} ms ${BASIS('MEASURED')}`; };
};

// ---- Capability Map: what works today vs what is planned (purple feature gallery)
R.capabilities = async () => {
  const d = await api('/api/capabilities');
  const ST = { IMPLEMENTED_TESTED: 'Implemented · tested', IMPLEMENTED: 'Implemented', PROTOTYPE: 'Prototype', PLANNED: 'Planned', RESEARCH: 'Research', BLOCKED: 'Blocked' };
  const byStage = Object.entries(d.stages).map(([k, v]) => [Number(k), v, d.registry.filter(c => c.stage === Number(k))]);
  const n = s => d.registry.filter(c => c.status === s).length;
  view().innerHTML = `<div class="mh-hero"><div class="mh-pix"></div><div><div class="eyebrow">Capability Map · registry v${d.version}</div><h2>The evolution of the Enterprise Copilot</h2>
      <p>The Copilot routes only to capabilities whose dependencies pass a live probe. Planned items are shown as planned, never as features.</p>
      <div class="row">${Object.keys(ST).map(s => `<span class="mh-chip ${s}">${ST[s]} · ${n(s)}</span>`).join('')}</div></div></div>
    <div class="mh-stages">${byStage.map(([k, name, caps]) => `<div class="mh-stage"><div class="mh-stage-h"><span>Stage ${k}</span><b>${esc(name)}</b></div>
      ${caps.length ? caps.map(c => `<div class="mh-card ${c.status}"><div class="row"><b>${esc(c.name)}</b></div><div class="row" style="margin:6px 0"><span class="mh-chip ${c.status}">${ST[c.status]}</span>
        ${c.health !== 'N/A' ? `<span class="mh-chip ${c.health === 'AVAILABLE' ? 'IMPLEMENTED_TESTED' : 'BLOCKED'}">${c.health}</span>` : ''}${c.human_approval ? '<span class="mh-chip PLANNED">human approval</span>' : ''}</div>
        <div class="small">${c.tool ? `Copilot tool <code>${c.tool}</code> · ` : ''}${c.dependencies.length ? 'needs ' + c.dependencies.join(', ') : 'no runtime dependency'}${c.dependencies_down.length ? ` · <b>down: ${c.dependencies_down.join(', ')}</b>` : ''}</div>
        ${c.tests.length ? `<div class="small muted">tests: ${c.tests.map(esc).join(', ')}</div>` : ''}${c.notes ? `<div class="small muted">${esc(c.notes)}</div>` : ''}</div>`).join('') : '<div class="small muted">Nothing registered yet.</div>'}</div>`).join('')}</div>
    <div class="small muted" style="margin-top:10px">${Object.entries(d.legend).map(([k, v]) => `<b>${ST[k]}</b>: ${esc(v)}`).join(' · ')}</div>`;
};

// ---- Leadership working session (2 hours)
R.session = async () => {
  const A = await api('/api/session/agenda');
  S.sess = S.sess || { id: 'OC-' + new Date().toISOString().slice(0, 10), seg: 'S0', t0: null, timer: null };
  const segBy = id => A.segments.find(s => s.id === id);
  view().innerHTML = `<div class="card qhero"><div class="small muted">Two-hour leadership working session · ${A.minutes} minutes · session <b>${esc(S.sess.id)}</b></div>
    <b>${esc(A.rule)}</b><div class="small" style="margin-top:6px">Proposal under discussion: option ${esc(A.proposal.option)} · ${esc(A.proposal.status)}</div>
    <div class="row" style="margin-top:8px"><button class="btn" id="sstart">${S.sess.t0 ? 'Restart clock' : 'Start clock'}</button><span id="sclock" class="pill">00:00</span><button class="btn ghost" id="sexport">Export record (Markdown)</button></div></div>
   <div class="grid g2" style="margin-top:12px"><div class="card"><h3>Agenda</h3><div id="sagenda"></div></div>
    <div class="card"><h3 id="sseg"></h3><div id="sdetail"></div>
     <h3 style="margin-top:12px">Capture</h3><div class="row small"><select id="skind">${A.kinds.map(k => `<option>${k}</option>`).join('')}</select><select id="srole">${A.roles.map(k => `<option>${esc(k)}</option>`).join('')}</select>
      <input id="sowner" placeholder="owner (role)" style="width:110px"><input id="sdue" placeholder="due (YYYY-MM-DD)" style="width:120px"></div>
     <textarea id="stext" rows="3" style="width:100%;margin-top:6px" placeholder="What was decided, asked, objected to, or changed"></textarea><button class="btn" id="sadd">Add to record</button>
     <div id="slog" style="margin-top:10px"></div></div></div>`;
  const drawAgenda = () => { $('#sagenda').innerHTML = `<ol class="lifecycle">${A.segments.map(s => `<li class="${s.id === S.sess.seg ? 'on' : ''}" data-seg="${s.id}" style="cursor:pointer"><b>${s.start}-${s.start + s.minutes} min · ${esc(s.title)}</b><div class="small muted">${esc(s.decision)}</div></li>`).join('')}</ol>`; };
  const drawSeg = () => { const s = segBy(S.sess.seg); $('#sseg').textContent = `${s.id} · ${s.title}`;
    $('#sdetail').innerHTML = `<p><b>Question:</b> ${esc(s.question)}</p><p class="small"><b>Evidence:</b> ${s.evidence.map(esc).join(' · ')}</p><p class="small"><b>Decision needed:</b> ${esc(s.decision)}</p>
      <div class="row"><button class="btn ghost" data-open="${s.page}">Open ${esc(s.page)} page</button></div><div class="sugg" style="margin-top:6px">${s.prompts.map(q => `<button>${esc(q)}</button>`).join('')}</div>`; };
  const drawLog = async () => { const L = await api('/api/session/log/' + encodeURIComponent(S.sess.id)); S.sessMd = L.markdown;
    $('#slog').innerHTML = L.rows.length ? `<table>${L.rows.map(r => `<tr><td>${r.segment}</td><td><span class="pill">${r.kind}</span></td><td>${esc(r.role)}</td><td>${esc(r.text)}${r.owner ? ` <span class="small muted">owner ${esc(r.owner)} ${esc(r.due)}</span>` : ''}</td></tr>`).join('')}</table>` : '<div class="small muted">Nothing recorded yet.</div>'; };
  drawAgenda(); drawSeg(); drawLog();
  $('#sagenda').onclick = e => { const li = e.target.closest('[data-seg]'); if (li) { S.sess.seg = li.dataset.seg; drawAgenda(); drawSeg(); } };
  $('#sdetail').onclick = e => { const o = e.target.closest('[data-open]'); if (o) go(o.dataset.open); const b = e.target.closest('.sugg button'); if (b) Chat.send(b.textContent); };
  $('#sadd').onclick = async () => { const t = $('#stext').value.trim(); if (!t) return;
    await api('/api/session/capture', { session_id: S.sess.id, segment: S.sess.seg, kind: $('#skind').value, role: $('#srole').value, text: t, owner: $('#sowner').value, due: $('#sdue').value });
    $('#stext').value = ''; drawLog(); };
  $('#sexport').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([S.sessMd || ''], { type: 'text/markdown' })); a.download = `${S.sess.id}.md`; a.click(); };
  const tick = () => { if (!S.sess.t0 || !$('#sclock')) return; const m = (Date.now() - S.sess.t0) / 60000; $('#sclock').textContent = `${String(Math.floor(m)).padStart(2, '0')}:${String(Math.floor((m % 1) * 60)).padStart(2, '0')}`;
    const cur = A.segments.filter(s => s.start <= m).pop(); const due = cur && m > cur.start + cur.minutes; $('#sclock').className = 'pill ' + (m > A.minutes ? 'bad' : due ? 'warn' : 'ok'); };
  $('#sstart').onclick = () => { S.sess.t0 = Date.now(); clearInterval(S.sess.timer); S.sess.timer = setInterval(tick, 1000); tick(); };
  if (S.sess.t0) { clearInterval(S.sess.timer); S.sess.timer = setInterval(tick, 1000); tick(); }
};

// ---- Stakeholder challenge room
R.challenge = async () => {
  view().innerHTML = `<div class="card">${spin('Running S1 options')}</div>`;
  const d = await api('/api/warroom/S1');
  const P = S.meta.stakeholders;
  view().innerHTML = `<div class="card"><h3>Positions (the case's fictional executive positions)</h3><table>${Object.entries(P).map(([k, v]) => `<tr><td><b>${k}</b></td><td>${esc(v)}</td></tr>`).join('')}</table></div>
   <div class="card" style="margin-top:14px"><h3>Stakeholder stance (engine-derived)</h3><table><tr><th>Stakeholder</th>${d.options.map(o => `<th>${o.key} · ${esc(o.name)}</th>`).join('')}</tr>
   ${Object.keys(P).filter(k => d.options.some(o => (o.stakeholders || []).some(x => x.stakeholder === k))).map(k => `<tr><td><b>${k}</b></td>${d.options.map(o => { const x = (o.stakeholders || []).find(y => y.stakeholder === k); return `<td>${x ? `<span class="st ${x.stance}">${x.stance}</span><div class="small muted">${esc(x.reason)}</div>` : '-'}</td>`; }).join('')}</tr>`).join('')}</table></div>
   <div class="card" style="margin-top:14px"><h3>Challenge the plan</h3><div class="sugg">${['What does the CFO\'s 14,000 mean?', 'Can IRM keep spans of 6 and meet layer 7?', 'Is anything double counted in the savings?', 'What if redeployment is 60%?', 'Which notices drive the timeline?', 'How are keepers selected?'].map(q => `<button>${q}</button>`).join('')}</div><div id="chout" style="margin-top:10px"></div></div>`;
  view().querySelector('.sugg').onclick = async e => { const b = e.target.closest('button'); if (!b) return; $('#chout').innerHTML = spin(); const r = await api('/api/chat', { question: b.textContent }); $('#chout').innerHTML = `<pre class="ans">${esc(r.text)}</pre><div class="small">${r.citations.map(c => ref(c)).join(' · ')}</div>`; };
};

// ---- Finance
R.finance = async () => {
  const s = S.cur || await ensureBase();
  view().innerHTML = `<div class="grid g4" id="fk"></div><div class="grid g2" style="margin-top:14px"><div class="card"><h3>Savings bridge</h3><div id="f1" class="chart tall"></div></div>
    <div class="card"><h3>Monthly cash flow and cumulative net</h3><div id="f2" class="chart tall"></div></div><div class="card"><h3>Monte Carlo (600 draws, seed 7)</h3><div id="f3" class="chart"></div></div>
    <div class="card"><h3>Tornado: NPV sensitivity</h3><div id="f4" class="chart"></div></div></div>
    <div class="card" style="margin-top:14px"><h3>Savings attribution ledger · CFO: "already in the 2027 plan"</h3><div class="row small">Roles already in plan <input id="lr" value="14000" style="width:90px"><button class="btn ghost" id="lgo">Recompute</button></div><div id="led"></div></div>
    <div class="card" style="margin-top:14px"><h3>Revenue scenario (excluded from savings bridge)</h3><div id="f5" class="chart"></div></div>`;
  kpis(s, $('#fk')); waterfall('f1', s);
  const cf = s.cashflow_monthly;
  plot('f2', [{ type: 'bar', x: cf.map(c => c.month), y: cf.map(c => c.net / 1e6), name: 'net $m', marker: { color: cf.map(c => c.net < 0 ? '#f87171' : '#34d399') } },
    { type: 'scatter', x: cf.map(c => c.month), y: cf.map(c => c.cumulative_net / 1e6), name: 'cumulative $m', yaxis: 'y2', line: { color: '#22d3ee', width: 3 } }],
  { yaxis2: { overlaying: 'y', side: 'right', gridcolor: 'rgba(0,0,0,0)' }, title: `Payback ${s.finance.payback_month}`, shapes: [{ type: 'line', x0: '2027-12', x1: '2027-12', yref: 'paper', y0: 0, y1: 1, line: { color: '#fbbf24', dash: 'dash' } }] }, { calc: ['FIN-01', 'FIN-09'] });
  plot('f3', [{ type: 'histogram', x: s.monte_carlo.samples.map(v => v / 1e9), marker: { color: '#8b6cff' }, nbinsx: 40 }], { title: `NPV $bn · P10 ${fmt.usd(s.monte_carlo.npv.P10)} · P50 ${fmt.usd(s.monte_carlo.npv.P50)} · P90 ${fmt.usd(s.monte_carlo.npv.P90)}` }, { calc: ['FIN-11'], note: s.monte_carlo.caveat });
  const t = [...s.tornado].sort((a, b) => a.swing - b.swing);
  plot('f4', [{ type: 'bar', orientation: 'h', y: t.map(x => x.driver), x: t.map(x => x.low / 1e6), name: 'low', marker: { color: '#f87171' } }, { type: 'bar', orientation: 'h', y: t.map(x => x.driver), x: t.map(x => x.high / 1e6), name: 'high', marker: { color: '#34d399' } }],
    { barmode: 'overlay', title: 'Change in NPV ($m) vs base', margin: { l: 200, r: 10, t: 30, b: 40 } }, { calc: ['FIN-08'] });
  plot('f5', ['y2027', 'y2028'].map((y, i) => ({ type: 'bar', name: y, x: s.revenue.map(r => r.segment), y: s.revenue.map(r => r[y]), marker: { color: COLORS[i + 2] } })), { title: 'Segment revenue scenario, $m (assumed growth; revenue != contribution != profit)' }, { calc: ['FIN-08'], note: 'revenue from F08/F09; growth assumed (A-REV)' });
  const led = async () => { const L = await api('/api/ledger?planned_roles=' + (+$('#lr').value || 0), { overrides: S.curOv || {} });
    $('#led').innerHTML = `<table><tr><th>ID</th><th>Initiative</th><th>Population</th><th>Gross</th><th>Already in plan</th><th>Incremental</th><th>Category</th><th>Confidence</th><th>Owner</th><th>Evidence</th></tr>${L.rows.map(r => `<tr><td>${r.saving_id}</td><td>${r.initiative}</td><td>${r.population}</td><td>${fmt.usd(r.gross)}</td><td>${fmt.usd(r.in_plan)}</td><td>${fmt.usd(r.incremental)}</td><td>${r.category}</td><td>${r.confidence}</td><td>${r.owner}</td><td>${r.evidence.split(', ').map(x => ref(x)).join(' ')}</td></tr>`).join('')}
    <tr><th colspan="3">Total</th><th>${fmt.usd(L.totals.gross)}</th><th>${fmt.usd(L.totals.in_plan)}</th><th>${fmt.usd(L.totals.incremental)}</th><th colspan="4"></th></tr></table><p class="small muted">${esc(L.no_double_count)} Capacity not cash: ${fmt.int(L.capacity_not_cash_fte)} FTE. Plan input: ${fmt.int(L.plan_assumption.planned_roles)} roles x ${fmt.usd(L.plan_assumption.cost_per_role)}.</p>`; };
  $('#lgo').onclick = led; led();
};

// ---- People & fairness
R.people = async () => {
  const s = S.cur || await ensureBase();
  view().innerHTML = `<div class="grid g2"><div class="card"><h3>Layer pyramid</h3><div id="p1" class="chart tall"></div></div><div class="card"><h3>Span distribution</h3><div id="p2" class="chart tall"></div></div>
    <div class="card"><h3>Displaced managers flow</h3><div id="p3" class="chart tall"></div></div><div class="card"><h3>Top-rated manager retention after restructuring</h3><div id="p4" class="chart tall"></div></div></div>
    <div class="card" style="margin-top:14px"><h3>Adverse-impact screen · flags for counsel</h3><div class="tbl" id="pf"></div></div>
    <div class="card" style="margin-top:14px"><h3>Notice plan</h3><div id="pl" class="small"></div></div>
    <div class="card" style="margin-top:14px"><h3>Unit design</h3><div class="tbl" id="pu"></div></div>`;
  layers('p1', s);
  const sh = s.span_hist, ks = [...new Set([...Object.keys(sh.baseline), ...Object.keys(sh.future)])].map(Number).sort((a, b) => a - b).filter(k => k <= 30);
  plot('p2', [{ type: 'bar', x: ks, y: ks.map(k => sh.baseline[k] || 0), name: 'current', marker: { color: '#8b6cff' }, opacity: .7 }, { type: 'bar', x: ks, y: ks.map(k => sh.future[k] || 0), name: 'future', marker: { color: '#22d3ee' }, opacity: .7 }],
    { barmode: 'overlay', title: 'Managers by number of direct reports', xaxis: { title: 'direct reports' }, shapes: [6, 8].map(x => ({ type: 'line', x0: x - .5, x1: x - .5, yref: 'paper', y0: 0, y1: 1, line: { color: '#fbbf24', dash: 'dot' } })) }, { calc: ['ORG-02'] });
  sankey('p3', s);
  const sv = s.attrition.survival;
  plot('p4', Object.keys(sv).filter(k => k !== 'months').map((k, i) => ({ type: 'scatter', x: sv.months, y: sv[k], name: k, line: { color: COLORS[i + 2], width: 3 } })), { title: `~${fmt.int(s.attrition.expected_extra_regretted)} extra regretted departures in 12 months`, xaxis: { title: 'months after announcement' } }, { calc: ['PPL-01', 'ML-03'] });
  $('#pf').innerHTML = `<table><tr><th>Population</th><th>Characteristic</th><th>Groups (n, adverse rate)</th><th>Impact ratio</th><th>Fisher p</th><th>Flag</th></tr>${s.fairness.map(f => `<tr><td>${f.population}</td><td>${f.characteristic}</td><td class="small">${Object.entries(f.groups).map(([g, v]) => `${g}: ${fmt.int(v.n)}, ${fmt.pct(v.adverse_rate)}`).join('<br>')}</td><td>${ref('FAIR-01', f.impact_ratio.toFixed(3))}</td><td>${ref('FAIR-02', (+f.fisher_p).toPrecision(3))}</td><td>${f.flag_four_fifths || f.flag_significant ? '<span class="pill bad">review</span>' : '<span class="pill ok">none</span>'}</td></tr>`).join('')}</table>`;
  const L = s.legal; $('#pl').innerHTML = `Federal WARN sites ${ref('F22', L.sites_federal_warn)} · CA WARN sites ${ref('F25', L.sites_ca_warn)} · NY WARN sites ${ref('F26', L.sites_ny_warn)} · UK consultations ${ref('F27', L.uk_consultations)} · OWBPA 40+ exits ${ref('F23', fmt.int(L.owbpa_40plus_exits))} · Philippines exits ${ref('F28', L.ph_exits)} · India exits ${L.india_exits} (${ref('U06', 'rules unresolved')})<br>Earliest exit: ${L.earliest_exit}. Latest notice for a 2027 exit: ${L.latest_notice_for_2027_exit}.`;
  $('#pu').innerHTML = `<table><tr><th>Unit</th><th>Headcount</th><th>Managers now</th><th>Managers future</th><th>Removed</th><th>Exits</th><th>Redeployed</th><th>Max layer</th><th>Avg span</th><th>Layer feasible</th></tr>${s.units.map(u => `<tr><td>${u.unit}</td><td>${fmt.int(u.H)}</td><td>${fmt.int(u.M0)}</td><td>${fmt.int(u.M)}</td><td>${fmt.int(u.eliminated)}</td><td>${fmt.int(u.exits)}</td><td>${fmt.int(u.redeployed)}</td><td>${u.future_max_layer}</td><td>${fmt.f2(u.future_avg_span)}</td><td>${u.layer_feasible ? 'yes' : '<span class="notmet">NO</span>'}</td></tr>`).join('')}</table>`;
};

// ---- Exceptions
R.exceptions = async () => {
  view().innerHTML = `<div class="card"><h3>Exception register</h3><table><tr><th>ID</th><th>Unit</th><th>Rule excepted</th><th>Justification</th><th>Evidence</th><th>Approver</th><th>Review</th><th>Expires</th></tr>${S.meta.exceptions.map(e => `<tr><td>${e.exception_id}</td><td>${e.unit}</td><td>${esc(e.rule)}</td><td class="small">${esc(e.justification)}</td><td class="small">${esc(e.evidence)}</td><td>${esc(e.approver)}</td><td>${e.review}</td><td>${e.expires}</td></tr>`).join('')}</table></div>
   <div class="card" style="margin-top:14px"><h3>Raw compliance vs compliance with approved exceptions</h3><div class="row small">${S.meta.exceptions.map(e => `<label><input type="checkbox" data-ex="${e.exception_id}"> ${e.exception_id}</label>`).join(' ')}<button class="btn" id="exgo">Run with exceptions</button></div><div id="exout" style="margin-top:10px"></div>
   <p class="small muted">Exceptions shown separately · denominators fixed</p></div>`;
  $('#exgo').onclick = async () => {
    const ids = [...view().querySelectorAll('[data-ex]:checked')].map(x => x.dataset.ex); $('#exout').innerHTML = spin();
    const [a, b] = await Promise.all([api('/api/run', { overrides: {} }), api('/api/run', { overrides: expand({ __exceptions: ids }) })]);
    const row = (s, lab) => `<tr><td>${lab}</td>${s.compliance.map(c => `<td class="${c.met ? 'met' : 'notmet'}" title="${esc(c.value)}">${c.status || (c.met ? 'MET' : 'NOT MET')}<div class="small muted">${esc(c.value)}</div></td>`).join('')}<td>${fmt.usd(s.finance.npv_5yr)}</td></tr>`;
    $('#exout').innerHTML = `<table><tr><th></th>${a.summary.compliance.map(c => `<th>${c.id}</th>`).join('')}<th>NPV</th></tr>${row(a.summary, 'No exceptions')}${row(b.summary, 'With ' + (ids.join(', ') || 'none'))}</table>`;
  };
};

// ---- Feasibility & governance
R.feas = async () => {
  view().innerHTML = `<div class="card"><div class="row"><h3 style="margin:0">Transformation feasibility</h3><span class="small">Delay in design / legal review (weeks)</span><input type="range" id="dl" min="0" max="12" value="0" style="width:200px"><b id="dlv">0</b></div><div id="g1" class="chart tall"></div><div id="fs" class="small"></div></div>
    <div class="grid g2" style="margin-top:14px"><div class="card"><h3>Quarterly governance KPIs</h3><div id="gk" class="tbl"></div></div><div class="card"><h3>Quarterly operating cycle</h3><div id="gc"></div></div></div>
    <div class="card" style="margin-top:14px"><h3>Workstream tracking (synthetic Jira)</h3><div id="gj" class="chart"></div></div>`;
  const load = async d => { const f = await api('/api/feasibility?delay=' + d); if (!$('#fs')) return; gantt('g1', f);
    $('#fs').innerHTML = `<span class="pill ${f.feasible ? 'ok' : 'bad'}">${f.feasible ? 'FEASIBLE' : 'NOT FEASIBLE'}</span> exits complete ${f.exits_complete} · buffer ${f.buffer_weeks} weeks · ${esc(f.rule)}`; };
  $('#dl').oninput = e => { $('#dlv').textContent = e.target.value; load(e.target.value); }; load(0);
  const g = await api('/api/governance', { overrides: S.curOv || {} });
  $('#gk').innerHTML = `<table><tr><th>KPI</th><th>Target</th><th>Plan</th><th>Escalation trigger</th></tr>${g.kpis.map(k => `<tr><td>${k.kpi}</td><td>${esc(k.target)}</td><td>${esc(k.plan)}</td><td>${esc(k.trigger)}</td></tr>`).join('')}</table><p class="small">Roles: ${g.roles.map(r => `${r.role}: ${r.who}`).join(' · ')}</p><p class="small">Reviews: ${g.review_dates.join(', ')}</p>`;
  $('#gc').innerHTML = `<ol class="small">${g.quarterly_cycle.map(x => `<li>${x}</li>`).join('')}</ol>`;
  const c = await api('/api/connectors');
  plot('gj', [{ type: 'bar', x: c.jira.epics.map(e => e.epic), y: c.jira.epics.map(e => e.points), name: 'story points', marker: { color: '#4f8cff' } }, { type: 'bar', x: c.jira.epics.map(e => e.epic), y: c.jira.epics.map(e => e.blocked), name: 'blocked issues', marker: { color: '#f87171' } }], { title: 'Epics by task (SYNTHETIC issues)' }, { calc: ['DQ-02'], note: c.jira.note });
};

// ---- Evidence
R.evidence = async () => {
  const e = await api('/api/evidence');
  view().innerHTML = `<div class="row"><input id="ef" placeholder="Filter" style="flex:1"><span class="small muted">Accessed ${e.access_date}. UNRESOLVED items are shown, not hidden. Click any ID for its Fact Page.</span></div>
   <div class="card" style="margin-top:12px"><h3>Fact base (${e.facts.length})</h3><div class="tbl"><table id="et1"><tr><th>ID</th><th>Status</th><th>Claim</th><th>Value</th><th>Source</th><th>Location</th></tr>${e.facts.map(f => `<tr><td>${ref(f.fact_id)}</td><td><span class="pill ${f.status === 'VERIFIED' ? 'ok' : f.status === 'UNRESOLVED' ? 'bad' : 'warn'}">${f.status}</span></td><td>${esc(f.claim)}</td><td>${esc(f.value)} ${esc(f.units || '')}</td><td class="small">${f.url ? `<a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.source_title)}</a>` : esc(f.source_title || '-')}</td><td class="small">${esc(f.location || '')}</td></tr>`).join('')}</table></div></div>
   <div class="card" style="margin-top:12px"><h3>Assumption register (${e.assumptions.length})</h3><div class="tbl"><table id="et2"><tr><th>ID</th><th>Tag</th><th>Assumption</th><th>Value</th><th>Basis</th><th>Sensitivity</th></tr>${e.assumptions.map(a => `<tr><td>${ref(a.id)}</td><td>${a.tag}</td><td>${esc(a.name)}</td><td class="small">${esc(typeof a.value === 'object' ? JSON.stringify(a.value) : a.value)}</td><td class="small">${esc(a.source)}</td><td>${a.sensitivity}</td></tr>`).join('')}</table></div></div>
   <div class="card" style="margin-top:12px"><h3>Calculation registry (${e.calcs.length})</h3><div class="tbl"><table id="et3"><tr><th>ID</th><th>Name</th><th>Formula</th><th>Function</th><th>Test</th></tr>${e.calcs.map(c => `<tr><td>${ref(c.id)}</td><td>${c.name}</td><td class="small">${esc(c.formula)}</td><td class="small">${c.function}</td><td class="small">${c.test}</td></tr>`).join('')}</table></div></div>
   <div class="card" style="margin-top:12px"><h3>Model prices</h3><table>${e.prices.map(p => `<tr>${Object.values(p).map(v => `<td class="small">${esc(v)}</td>`).join('')}</tr>`).join('')}</table></div>`;
  $('#ef').oninput = ev => { const q = ev.target.value.toLowerCase(); view().querySelectorAll('#et1 tr, #et2 tr, #et3 tr').forEach((tr, i) => { if (tr.querySelector('th')) return; tr.style.display = tr.textContent.toLowerCase().includes(q) ? '' : 'none'; }); };
};

// ---- Data & ML lab
R.data = async () => {
  view().innerHTML = spin('Loading data catalog, models and connectors');
  const [L, M, C] = await Promise.all([api('/api/lake'), api('/api/ml'), api('/api/connectors')]);
  const a = M.attrition;
  view().innerHTML = `<div class="card"><h3>Data catalog · bronze -> silver -> gold</h3><div class="tbl"><table><tr><th>Dataset</th><th>Kind</th><th>Licence</th><th>Rows (bronze -> silver)</th><th>Use</th><th>SHA-256</th></tr>${L.catalog.map(c => `<tr><td>${c.name}</td><td class="small">${esc(c.kind || c.layer || '')}</td><td class="small">${esc(c.licence || '-')}</td><td>${fmt.int(c.rows_bronze)} -> ${fmt.int(c.rows_silver)}</td><td class="small">${esc(c.use || c.lineage || '')}</td><td class="small muted">${(c.bronze_sha256 || '').slice(0, 12)}</td></tr>`).join('')}</table></div>
    <h3 style="margin-top:12px">Data-quality checks</h3><div class="tbl"><table>${L.dq.map(d => `<tr><td>${d.dataset}</td><td>${d.rule}</td><td>${d.passed ? '<span class="pill ok">pass</span>' : `<span class="pill warn">${d.severity}</span>`}</td><td class="small">${esc(d.detail)}</td></tr>`).join('')}</table></div>
    <p class="small">Drift (PSI, IBM vs user-supplied derivative): ${L.drift.map(d => `${d.feature} ${d.psi}`).join(' · ')} - identical distributions confirm the upload duplicates the IBM data, so it is not co-trained (leakage).</p></div>
   <div class="grid g2" style="margin-top:14px"><div class="card"><h3>Attrition classifiers · 5-fold CV · ${esc(a.dataset)}</h3><div id="m1" class="chart"></div><table><tr><th>Model</th><th>AUC</th><th>Brier</th><th>ECE</th><th>Gate</th></tr>${Object.entries(a.candidates).map(([k, v]) => { const g = M.registry.find(r => r.model === 'ATT-' + k); return `<tr><td>${k}</td><td>${v.cv_auc_mean} ± ${v.cv_auc_sd}</td><td>${v.brier}</td><td>${v.ece}</td><td><span class="pill ${g.status === 'REJECTED' ? 'bad' : 'ok'}" title="${esc(g.reasons.join('; '))}">${g.status}</span></td></tr>`; }).join('')}</table><p class="small muted">${esc(a.note)} Gate: AUC >= ${M.gate.min_auc}, ECE <= ${M.gate.max_ece}, flag impact ratio >= ${M.gate.min_impact_ratio}. Rejected models are never deployed.</p></div>
    <div class="card"><h3>SHAP (TreeSHAP via LightGBM pred_contrib)</h3><div id="m2" class="chart"></div></div>
    <div class="card"><h3>Survival (Kaplan-Meier, voluntary exits, MFG 10-year)</h3><div id="m3" class="chart"></div></div>
    <div class="card"><h3>Segmentation (silhouette)</h3><div id="m4" class="chart"></div><p class="small muted">${esc(M.segmentation.note)}</p><p class="small">Mobility model (job change, CC0): AUC ${M.mobility.cv_auc}, ECE ${M.mobility.ece}</p></div></div>
   <div class="card" style="margin-top:14px"><h3>Enterprise connectors · ${esc(C.mode)}</h3><table><tr><th>System</th><th>Mode</th><th>Records</th><th>Latency</th><th>Status</th><th>Auth</th></tr>${C.health.map(h => `<tr><td>${h.system}</td><td>${h.mode}</td><td>${fmt.int(h.records)}</td><td>${h.latency_ms} ms</td><td><span class="pill ok">${h.status}</span></td><td class="small">${h.auth.mode} · secret ${h.auth.secret_reference}</td></tr>`).join('')}</table>
    <h3 style="margin-top:12px">Entity resolution (Workday-like extract)</h3><p class="small">${Object.entries(C.entity_resolution.counts).map(([k, v]) => `${k}: ${fmt.int(v)}`).join(' · ')}</p><p class="small">${esc(C.entity_resolution.rule)}</p><p class="small"><b>Finding:</b> ${esc(C.entity_resolution.finding)}</p>
    <p class="small muted">RBAC roles: ${Object.keys(C.rbac).join(', ')}. Every request is written to the audit log.</p></div>`;
  plot('m1', Object.entries(a.candidates).map(([k, v], i) => ({ type: 'scatter', mode: 'lines+markers', x: v.calibration.pred, y: v.calibration.obs, name: k, line: { color: COLORS[i] } })).concat([{ type: 'scatter', x: [0, .8], y: [0, .8], mode: 'lines', line: { dash: 'dot', color: '#555' }, name: 'perfect' }]), { title: 'Calibration (out-of-fold)', xaxis: { title: 'predicted' }, yaxis: { title: 'observed' } }, { calc: ['ML-01', 'ML-02'] });
  const sh = [...a.shap_top].reverse(); plot('m2', [{ type: 'bar', orientation: 'h', y: sh.map(x => x.feature), x: sh.map(x => x.mean_abs_shap), marker: { color: '#8b6cff' } }], { margin: { l: 190, r: 10, t: 20, b: 40 }, title: 'mean |SHAP|' }, { calc: ['ML-01'] });
  const sv = M.survival; plot('m3', [{ type: 'scatter', x: sv.grid_years, y: sv.km_overall, name: 'all', line: { width: 4, color: '#22d3ee' } }].concat(Object.entries(sv.km_by_unit).map(([k, v], i) => ({ type: 'scatter', x: sv.grid_years, y: v, name: k, line: { color: COLORS[i + 3] } }))), { title: `S(t), n=${fmt.int(sv.n)}`, xaxis: { title: 'years of service' } }, { calc: ['ML-03'] });
  plot('m4', [{ type: 'bar', x: Object.keys(M.segmentation.algorithms), y: Object.values(M.segmentation.algorithms).map(v => v.silhouette), marker: { color: '#34d399' } }], { title: 'Silhouette by algorithm (k=4)' }, { calc: ['ML-01'] });
};

// ---- Qwen performance lab
R.qwen = async () => {
  const b = await api('/api/benchmark');
  const c = b.qwen_comparison;
  if (!c) { view().innerHTML = `<div class="card"><h3>No benchmark results yet</h3><p>Run <code>python -m simplify.benchmark</code>.</p></div>`; return; }
  view().innerHTML = `<div class="card"><h3>What was actually executed</h3><p>${esc(c.execution_note)}</p></div>
   <div class="grid g4" style="margin-top:14px">${['A', 'B'].map(p => { const x = c.passes[p]; return x ? `<div class="card kpi"><h3>Pass ${p} · ${esc(x.label)}</h3><div class="v">${x.mean_score.toFixed(2)} / 5</div><div class="s">provider ${esc(x.provider)} · p50 ${x.latency_p50_ms} ms · p95 ${x.latency_p95_ms} ms · numeric accuracy ${fmt.pct(x.numeric_accuracy)}</div></div>` : ''; }).join('')}</div>
   <div class="grid g2" style="margin-top:14px"><div class="card"><h3>Score by category</h3><div id="q1" class="chart"></div></div><div class="card"><h3>Latency by question</h3><div id="q2" class="chart"></div></div></div>
   <div class="card" style="margin-top:14px"><h3>Per-question results</h3><div class="tbl"><table><tr><th>ID</th><th>Category</th><th>Question</th><th>A</th><th>B</th><th>B intent</th></tr>${b.qwen_optimized_results.results.map((r, i) => { const a = b.qwen_baseline_results.results[i]; return `<tr><td>${r.id}</td><td>${r.category}</td><td class="small">${esc(r.question)}</td><td>${a.score}</td><td>${r.score}</td><td class="small">${r.intent}</td></tr>`; }).join('')}</table></div></div>`;
  const cats = Object.keys(c.by_category);
  plot('q1', ['A', 'B'].map((p, i) => ({ type: 'bar', name: 'Pass ' + p, x: cats, y: cats.map(k => c.by_category[k][p]), marker: { color: COLORS[i] } })), { barmode: 'group', yaxis: { range: [0, 5] } }, { calc: ['DQ-01'], note: 'rubric 0-5, automated' });
  plot('q2', ['qwen_baseline_results', 'qwen_optimized_results'].map((k, i) => ({ type: 'scatter', mode: 'markers', name: i ? 'Pass B' : 'Pass A', x: b[k].results.map(r => r.id), y: b[k].results.map(r => r.latency_ms), marker: { color: COLORS[i] } })), { yaxis: { type: 'log', title: 'ms' } }, { calc: ['DQ-01'] });
};

// ---- Presentation mode
R.present = async () => {
  const s = S.cur || await ensureBase(); const f = s.feasibility;
  const slides = [
    `<div class="slide"><div class="muted">Simplify 2027 · decision for the Operating Committee</div><h1>Meet the mandate by redesigning, not by headcount targets</h1><p class="muted">Synthetic workforce calibrated to ${ref('F01', '194,369')} employees at 30 Sep 2026. Fictional executive positions from the case.</p></div>`,
    `<div class="slide"><h1>All five mandates are met in the base plan</h1><div class="grid g4" id="pk"></div></div>`,
    `<div class="slide"><h1>The CFO's 14,000 is a different denominator</h1><div class="big">${ref('D-OFFICERS', '14,092')}</div><p>= 25% of VP+ officers. 25% of managers is ${fmt.int(.25 * s.baseline.managers)}. The plan removes ${fmt.int(s.people.displaced)} manager roles to cut manager cost ${fmt.pct(s.manager_cost.reduction_pct)}.</p></div>`,
    `<div class="slide"><h1>The CRO's request cannot hold as stated</h1><div class="big">${ref('ORG-04', '9,331')} &lt; 15,549</div><p>Spans of 6 with a 7-layer limit cap one IRM line at 9,331 people. Choose: span up to 10, a second IRM head, or a time-bound layer exception.</p></div>`,
    `<div class="slide"><h1>Money</h1><div id="ps1" class="chart tall"></div></div>`,
    `<div class="slide"><h1>Timeline is tight: ${f.buffer_weeks} weeks of buffer</h1><div id="ps2" class="chart tall"></div></div>`,
    `<div class="slide"><h1>People</h1><p>${fmt.int(s.people.redeployed)} redeployed · ${fmt.int(s.people.exits)} exits · ${fmt.int(s.people.reassigned)} employees change manager · ~${fmt.int(s.attrition.expected_extra_regretted)} extra top-rated departures expected.</p><p class="muted">Span · rating · skills only · counsel review</p></div>`,
    `<div class="slide"><h1>Decision asked today</h1><ol><li>Approve the common framework with two controlled exceptions (IRM cost, branch depth) and expiry dates.</li><li>Approve legal review and notices plan (latest notice ${esc(s.legal.latest_notice_for_2027_exit)}).</li><li>Quarterly re-run of this model with real data under governance.</li></ol></div>`,
  ];
  let i = 0;
  const show = () => { view().innerHTML = `<div class="card fade">${slides[i]}</div><div class="row" style="margin-top:10px"><button class="btn ghost" id="pp">Prev</button><span class="muted">${i + 1} / ${slides.length}</span><button class="btn" id="pn">Next</button><span class="small muted">Arrow keys work</span></div>`;
    $('#pp').onclick = () => { i = Math.max(0, i - 1); show(); }; $('#pn').onclick = () => { i = Math.min(slides.length - 1, i + 1); show(); };
    if ($('#pk')) kpis(s, $('#pk')); if ($('#ps1')) waterfall('ps1', s); if ($('#ps2')) gantt('ps2', f); };
  document.onkeydown = e => { if (location.hash !== '#present') return; if (e.key === 'ArrowRight') { i = Math.min(slides.length - 1, i + 1); show(); } if (e.key === 'ArrowLeft') { i = Math.max(0, i - 1); show(); } };
  show();
};

// ---- Enterprise roadmap (last)
R.roadmap = async () => {
  const r = await api('/api/roadmap');
  const lg = Object.entries(r.legend).map(([k, v]) => `<span class="status-${k}">● ${k}</span> <span class="muted">${v}</span>`).join(' &nbsp; ');
  view().innerHTML = `<div class="card"><div class="small">${lg}</div><div class="small" style="margin-top:4px">Deadline always visible: <b class="notmet">${r.deadline}</b></div></div>
   <div class="grid g4" style="margin-top:14px">${r.phases.map(p => `<div class="card fade"><h3>${p.id} · ${p.window}</h3><b class="status-${p.status}">${p.name}</b><div class="small status-${p.status}">${p.status}</div><ul class="small">${p.scope.map(x => `<li>${esc(x)}</li>`).join('')}</ul><div class="small muted">Exit: ${esc(p.exit_criteria)}</div></div>`).join('')}</div>
   <div class="grid g2" style="margin-top:14px"><div class="card"><h3>10-step rollout</h3><table>${r.rollout.map(x => `<tr><td>${x.step}</td><td>${esc(x.name)}</td><td class="small">${esc(x.owner)}</td><td class="status-${x.status} small">${x.status}</td></tr>`).join('')}</table></div>
   <div class="card"><h3>Domain packs (config-driven workspaces)</h3><table>${r.domain_packs.map(d => `<tr><td>${d.name}</td><td class="small">${d.owner}</td><td class="small">${d.metrics.join(', ')}</td><td class="status-${d.status} small">${d.status}</td></tr>`).join('')}</table>
   <h3 style="margin-top:12px">Benefit categories</h3><table>${r.benefits.map(b => `<tr><td>${b.category}</td><td class="small">${b.examples}</td><td>${b.counted_in_bridge ? 'in bridge' : '<span class="muted">not in bridge</span>'}</td></tr>`).join('')}</table></div></div>
   <div class="card" style="margin-top:14px"><h3>Timeline to the deadline</h3><div id="rt" class="chart"></div></div>`;
  const ph = [['P1', '2026-12-01', '2027-01-31'], ['P2', '2027-01-01', '2027-03-31'], ['P3', '2027-04-01', '2027-12-31'], ['P4', '2028-01-01', '2028-06-30']];
  plot('rt', ph.map(([id, a, b], i) => ({ type: 'bar', orientation: 'h', y: [id + ' ' + r.phases[i].name], x: [(new Date(b) - new Date(a)) / 864e5], base: [a], marker: { color: ['#34d399', '#fbbf24', '#8d9bc0', '#64748b'][i] }, showlegend: false })),
    { xaxis: { type: 'date' }, yaxis: { autorange: 'reversed' }, margin: { l: 230, r: 10, t: 20, b: 40 }, shapes: [{ type: 'line', x0: r.deadline, x1: r.deadline, yref: 'paper', y0: 0, y1: 1, line: { color: '#f87171', width: 3 } }] }, { calc: ['DQ-02'], note: 'phase windows from roadmap config' });
};

// ------------------------------------------------------------------ boot
addEventListener('hashchange', () => { const p = location.hash.slice(1); if (p && p !== S.page) go(p); });
Story.initStory({ S, R, go, api, ensureBase, runScenario, expand, fmt, esc, ref, spin, plot, openModal, kpis, PAGES, get LEVERS() { return LEVERS; } });
(async function boot() {
  const rmb = $('#rm'); rmb.checked = S.rm; rmb.onchange = () => { S.rm = rmb.checked; document.body.classList.toggle('rm', S.rm); };
  document.body.classList.toggle('rm', S.rm);
  const tick = () => { const d = Math.ceil((new Date('2027-12-31T23:59:59') - new Date()) / 864e5); $('#deadline').textContent = `${d} days to 31 Dec 2027`; }; tick(); setInterval(tick, 36e5);
  buildNav(); Chat.init();
  const br = document.querySelector('#nav .brand'); if (br) { br.style.cursor = 'pointer'; br.title = 'Back to the front page'; br.onclick = () => go('home'); }
  if (!location.hash || location.hash === '#home') { S.page = 'home'; showHome(go); }   // front page paints before metadata loads
  S.meta = await api('/api/meta');
  S.ref = S.meta.reference_overrides || {}; if (!Object.keys(S.curOv || {}).length) S.curOv = { ...S.ref };
  $('#provpill').style.cursor = 'pointer'; $('#provpill').title = 'Open the System Observatory (model status, latency, health)'; $('#provpill').onclick = () => go('observatory');
  $('#provpill').textContent = `assistant: ${S.meta.provider.active}${S.meta.provider.model !== 'none' ? ' · ' + S.meta.provider.model : ' (deterministic)'}`;
  // The memo's reference scenario is the default everywhere; a live-mode version replaces it only once someone has activated a version other than V0.
  const dp = S.meta.decision || {}; $('#scnpill').textContent = `scenario: memo proposal ${dp.option || ''} (reference)`;
  try { const st = await api('/api/live/state'); if (st.active.id !== 'V0') { S.curOv = st.active.overrides || {}; $('#scnpill').textContent = `scenario: ${st.active.id} · ${st.active.scenario_id}`; } } catch (e) { }
  { const h = (location.hash || '#home').slice(1); if (h !== 'home') go(h); }
  ensureBase().catch(() => { });
})();
