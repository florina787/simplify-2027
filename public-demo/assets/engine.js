// Simplify 2027 public demo: the in-browser calculation engine.
// Everything here runs on a small FICTIONAL organisation generated from a fixed seed.
// No figure in this file comes from the case study, a real bank or any real person.
// All results are computed by the functions below; nothing is hard-coded as a result.

export function rng(seed) { // mulberry32: same seed -> same numbers on every machine
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const ri = (r, a, b) => a + Math.floor(r() * (b - a + 1));
const tri = (r, a, m, b) => { const u = r(), c = (m - a) / (b - a); return u < c ? a + Math.sqrt(u * (b - a) * (m - a)) : b - Math.sqrt((1 - u) * (b - a) * (b - m)); };
export const pct = (xs, p) => { const s = [...xs].sort((a, b) => a - b); const i = (s.length - 1) * p, lo = Math.floor(i); return s[lo] + (s[Math.ceil(i)] - s[lo]) * (i - lo); };

// Demo units. "control" units carry a span cap for control reasons, which creates a deliberate tension.
export const UNITS = [
  { id: 'RET', name: 'Retail Network', size: 620, span: [4, 9], chain: .06, pay: 72 },
  { id: 'LEN', name: 'Lending', size: 380, span: [3, 8], chain: .08, pay: 88 },
  { id: 'MKT', name: 'Markets', size: 300, span: [3, 7], chain: .1, pay: 140 },
  { id: 'OPS', name: 'Operations', size: 520, span: [4, 10], chain: .05, pay: 64 },
  { id: 'TEC', name: 'Technology', size: 410, span: [3, 8], chain: .08, pay: 118 },
  { id: 'CTL', name: 'Risk & Control', size: 270, span: [3, 6], chain: .1, pay: 112, control: true },
];

export const DEFAULTS = { layerCap: 6, minSpan: 6, avgSpan: 7.5, costCut: 0.20, deadline: 15, redeploy: 0.45, controlSpanCap: 5, exemptControl: true, delay: 0, aiShare: 0, seed: 2027 };

// ---------------------------------------------------------------- 1. generate the organisation
export function generate(seed = 2027) {
  const r = rng(seed), people = [];
  let id = 0;
  const add = (unit, layer, mgr, isMgr) => {
    const u = UNITS.find(x => x.id === unit) || { pay: 260 };
    const base = (u.pay || 100) * 1000 * Math.pow(1.17, Math.max(0, 9 - layer));
    const p = { id: id++, unit, layer, manager: mgr, reports: 0, isManager: isMgr, pay: Math.round(base * (0.85 + r() * 0.3)), tenure: +(r() * r() * 28 + 0.5).toFixed(1) };
    people.push(p); if (mgr != null) people[mgr].reports++; return p;
  };
  const ceo = add(null, 1, null, true);
  for (const u of UNITS) {
    const head = add(u.id, 2, ceo.id, true);
    let left = u.size - 1, frontier = [head];
    while (left > 0) {
      const next = [];
      for (const m of frontier) {
        if (left <= 0) break;
        // narrow spans and occasional single-report chains make the organisation deep
        let k = r() < u.chain ? 1 : ri(r, u.span[0], u.span[1]);
        k = Math.min(k, left);
        for (let j = 0; j < k; j++) { const c = add(u.id, m.layer + 1, m.id, false); next.push(c); left--; }
      }
      // a share of the new layer become managers of the next one
      next.forEach(c => { c.isManager = r() < 0.36; });
      frontier = next.filter(c => c.isManager);
      if (!frontier.length && left > 0) { const c = next[next.length - 1] || head; c.isManager = true; frontier = [c]; }
    }
  }
  people.forEach(p => { p.isManager = p.reports > 0; });
  return people;
}

// ---------------------------------------------------------------- 2. measure it
export function measure(people) {
  const mgrs = people.filter(p => p.isManager), byUnit = {};
  for (const u of UNITS) {
    const ps = people.filter(p => p.unit === u.id), ms = ps.filter(p => p.isManager);
    byUnit[u.id] = { headcount: ps.length, managers: ms.length, maxLayer: Math.max(...ps.map(p => p.layer)), avgSpan: ms.reduce((s, m) => s + m.reports, 0) / ms.length,
      mgrCost: ms.reduce((s, m) => s + m.pay * 1.3, 0), mgrPay: ms.reduce((s, m) => s + m.pay, 0) / ms.length, icPay: ps.filter(p => !p.isManager).reduce((s, p) => s + p.pay, 0) / Math.max(1, ps.length - ms.length) };
  }
  const layers = {}, spans = {};
  people.forEach(p => { layers[p.layer] = (layers[p.layer] || 0) + 1; });
  mgrs.forEach(m => { const k = Math.min(m.reports, 15); spans[k] = (spans[k] || 0) + 1; });
  return { employees: people.length, managers: mgrs.length, maxLayer: Math.max(...people.map(p => p.layer)),
    avgSpan: mgrs.reduce((s, m) => s + m.reports, 0) / mgrs.length, mgrCost: mgrs.reduce((s, m) => s + m.pay * 1.3, 0), layers, spans, byUnit };
}

// ---------------------------------------------------------------- 3. design the flatter organisation (unit level)
// For each unit, the smallest number of managers that keeps every rule; then a balanced tree shows the depth.
export function levelSizes(n, managers) { // people per level of the balanced tree used for the depth (level 0 = unit head)
  const span = managers <= 1 ? n - 1 : Math.ceil((n - 1) / managers), out = [1]; let placed = 1, level = 1;
  while (placed < n) { level *= Math.max(1, span); const take = Math.min(level, n - placed); out.push(take); placed += take; }
  return out;
}
function treeDepth(n, managers) { // depth of a balanced tree of n people led by `managers` managers (unit head = depth 1)
  if (managers <= 1) return n > 1 ? 2 : 1;
  const span = Math.ceil((n - 1) / managers);
  let depth = 1, level = 1, placed = 1;
  while (placed < n) { level *= span; placed += level; depth++; }
  return depth;
}
export function design(base, P) {
  const units = {}, notes = [];
  let removed = 0, mgrAfter = 0, belowMin = 0, belowExempt = 0, costAfter = 0;
  for (const u of UNITS) {
    const b = base.byUnit[u.id];
    let target = P.avgSpan, cap = 99;
    // an exempt control unit keeps its own span cap; otherwise it gets the same target as everyone else
    if (u.control && P.exemptControl) { cap = P.controlSpanCap; target = Math.min(target, cap); }
    // managers needed so that the average span reaches the target: (n - 1) / M >= target
    let M = Math.max(1, Math.floor((b.headcount - 1) / target));
    M = Math.min(M, b.managers);
    const span = (b.headcount - 1) / M, depth = treeDepth(b.headcount, M) + 1; // +1 for the top layer above the unit head
    // balanced tree: r managers get q + 1 reports and the other M - r get q
    const q = Math.floor((b.headcount - 1) / M), rem0 = (b.headcount - 1) % M;
    const below = (q < P.minSpan ? M - rem0 : 0) + (q + 1 < P.minSpan ? rem0 : 0), minOk = below === 0;
    belowMin += below; if (u.control && P.exemptControl) belowExempt += below;
    const rem = b.managers - M; removed += rem; mgrAfter += M;
    costAfter += M * b.mgrPay * 1.3;
    units[u.id] = { ...b, managersAfter: M, removed: rem, spanAfter: span, depthAfter: depth, layerOk: depth <= P.layerCap, minOk };
    if (u.control && (!minOk || span < P.avgSpan)) notes.push(`${u.name}: the control span cap of ${cap} pulls against the span targets.`);
  }
  const avgAfter = (base.employees - 1) / (mgrAfter + 1);
  return { units, removed, mgrAfter, avgAfter, belowMin, belowExempt, costAfterMgr: costAfter, notes };
}

// ---------------------------------------------------------------- 4. people, money, time
export function evaluate(base, P) {
  const d = design(base, P);
  const cutCost = Object.values(d.units).reduce((s, u) => s + u.removed * u.mgrPay * 1.3, 0);
  const mgrCostCut = cutCost / base.mgrCost;
  const redeployed = Math.round(d.removed * P.redeploy), exits = d.removed - redeployed;
  const voluntary = Math.round(exits * 0.12), involuntary = exits - voluntary;
  const avgMgrPay = Object.values(d.units).reduce((s, u) => s + u.removed * u.mgrPay, 0) / Math.max(1, d.removed);
  const avgIcPay = Object.values(d.units).reduce((s, u) => s + u.removed * u.icPay, 0) / Math.max(1, d.removed);
  // cash: an exit removes the whole loaded cost; a redeployed manager is still paid, at an individual-contributor rate
  const exitSave = exits * avgMgrPay * 1.3, redeploySave = redeployed * (avgMgrPay - avgIcPay) * 1.3, runRate = exitSave + redeploySave;
  const severance = involuntary * avgMgrPay * (26 / 52), redeployCost = redeployed * 18000, programme = 2.2e6 + d.removed * 4000;
  const capacity = P.aiShare * base.employees * 0.06 * 70000; // released capacity: NOT cash, shown apart
  const months = 60, start = 3 + P.delay, ramp = 9;
  const flow = [];
  let cum = 0, payback = null;
  for (let m = 1; m <= months; m++) {
    const share = Math.min(1, Math.max(0, (m - start) / ramp));
    const save = runRate / 12 * share;
    const cost = (m === start ? programme : 0) + (m > start && m <= start + ramp ? (severance + redeployCost) / ramp : 0);
    const net = save - cost; cum += net; if (payback == null && cum > 0 && m > start) payback = m;
    flow.push({ m, save, cost, net, cum });
  }
  const rate = 0.10, npv = flow.reduce((s, f) => s + f.net / Math.pow(1 + rate / 12, f.m), 0);
  const finishMonth = start + ramp;
  const touched = Math.round(d.removed * 7.4); // people whose manager changes (avg reports of removed managers)
  const units = d.units;
  const risk = riskIndex(units, P, exits, base);
  return { P, design: d, removed: d.removed, redeployed, exits, voluntary, involuntary, touched, mgrCostCut, runRate, exitSave, redeploySave, severance, redeployCost, programme,
    oneTime: severance + redeployCost + programme, capacity, flow, npv, payback, finishMonth, risk,
    mandates: mandates(d, P, mgrCostCut, finishMonth) };
}
export function mandates(d, P, cut, finish) {
  const maxDepth = Math.max(...Object.values(d.units).map(u => u.depthAfter));
  const ok = (c, cond) => c ? 'PASS' : cond ? 'CONDITIONAL' : 'FAIL';
  return [
    { id: 'R1', name: `No one below layer ${P.layerCap}`, status: ok(maxDepth <= P.layerCap, maxDepth <= P.layerCap + 1), value: `deepest layer ${maxDepth}` },
    { id: 'R2', name: `Every manager has at least ${P.minSpan} reports`, status: ok(d.belowMin === 0, d.belowMin === d.belowExempt), value: d.belowMin === 0 ? 'none below' : d.belowMin === d.belowExempt ? `${d.belowMin} below, all in the exempt control unit` : `${d.belowMin} managers below` },
    { id: 'R3', name: `Average span at least ${P.avgSpan}`, status: ok(d.avgAfter >= P.avgSpan - 0.05, d.avgAfter >= P.avgSpan - 0.6), value: `span ${d.avgAfter.toFixed(2)}` },
    { id: 'R4', name: `Manager cost down ${Math.round(P.costCut * 100)}%`, status: ok(cut >= P.costCut, cut >= P.costCut - 0.03), value: `down ${(cut * 100).toFixed(1)}%` },
    { id: 'R5', name: `Done by month ${P.deadline}`, status: ok(finish <= P.deadline - 1, finish <= P.deadline), value: `exits end month ${finish}` },
  ];
}
function riskIndex(units, P, exits, base) {
  const ctl = units.CTL, ctlCut = ctl.removed / ctl.managers;
  const stretch = Object.values(units).reduce((s, u) => s + Math.max(0, u.spanAfter / u.avgSpan - 1), 0) / UNITS.length;
  return Math.round(Math.min(100, 20 + ctlCut * 90 + stretch * 25 + exits / base.employees * 120 + (P.delay ? -4 : 0)));
}

// ---------------------------------------------------------------- 5. strategies (no automatic winner)
export const STRATEGIES = [
  { key: 'A', name: 'Radical flattening', idea: 'Widest spans, fastest, least redeployment', o: { avgSpan: 9, redeploy: 0.15, exemptControl: false, controlSpanCap: 9 } },
  { key: 'B', name: 'People-first', idea: 'Modest spans, heavy redeployment, retention', o: { avgSpan: 7, redeploy: 0.7, delay: 2 } },
  { key: 'C', name: 'Differentiated redesign', idea: 'Control unit protected, balanced spans', o: { avgSpan: 8, redeploy: 0.5, exemptControl: true } },
  { key: 'D', name: 'AI-led operating model', idea: 'Wide spans supported by AI tooling', o: { avgSpan: 8.5, redeploy: 0.45, aiShare: 0.5 } },
  { key: 'E', name: 'Phased transformation', idea: 'Pilot first, exits back-loaded', o: { avgSpan: 8, redeploy: 0.5, delay: 6 } },
];
export function strategies(base, P) {
  return STRATEGIES.map(s => ({ ...s, r: evaluate(base, { ...P, ...s.o }) }));
}
export function rank(list, w) { // weights: value, people, risk, time; each scored 0..1 across the options
  const norm = (f, inv) => { const v = list.map(f), lo = Math.min(...v), hi = Math.max(...v); return v.map(x => hi === lo ? 1 : inv ? (hi - x) / (hi - lo) : (x - lo) / (hi - lo)); };
  const V = norm(s => s.r.npv), Pp = norm(s => s.r.involuntary, true), R = norm(s => s.r.risk, true), T = norm(s => s.r.finishMonth, true);
  const tot = w.value + w.people + w.risk + w.time || 1;
  return list.map((s, i) => ({ key: s.key, score: (w.value * V[i] + w.people * Pp[i] + w.risk * R[i] + w.time * T[i]) / tot })).sort((a, b) => b.score - a.score);
}

// ---------------------------------------------------------------- 6. uncertainty
export function monteCarlo(base, P, n = 400, seed = 7) {
  const r = rng(seed), out = [], finish = [];
  for (let i = 0; i < n; i++) {
    const q = { ...P, redeploy: Math.min(0.9, Math.max(0, P.redeploy + (r() - 0.5) * 0.2)), delay: P.delay + Math.round(tri(r, -1, 0, 4)) };
    const e = evaluate(base, q);
    const payShock = 0.9 + r() * 0.2;
    out.push(e.npv * payShock); finish.push(e.finishMonth + tri(r, -1, 0, 3));
  }
  return { npv: out, finish, P10: pct(out, .1), P50: pct(out, .5), P90: pct(out, .9), lateShare: finish.filter(f => f > P.deadline).length / n };
}
export function tornado(base, P) {
  const b = evaluate(base, P).npv;
  const t = [['Redeployment rate ±15 pts', { redeploy: P.redeploy - .15 }, { redeploy: P.redeploy + .15 }],
    ['Target span ±1', { avgSpan: P.avgSpan - 1 }, { avgSpan: P.avgSpan + 1 }],
    ['Three-month delay', { delay: P.delay + 3 }, { delay: P.delay }],
    ['Control unit exempt / not', { exemptControl: true }, { exemptControl: false }]];
  return t.map(([name, lo, hi]) => { const a = evaluate(base, { ...P, ...lo }).npv - b, c = evaluate(base, { ...P, ...hi }).npv - b; return { name, lo: Math.min(a, c), hi: Math.max(a, c) }; })
    .sort((x, y) => (y.hi - y.lo) - (x.hi - x.lo));
}

// ---------------------------------------------------------------- 7. data quality (the generator plants known defects, the checks find them)
export function quality(people, seed = 11) {
  const r = rng(seed), raw = people.map(p => ({ ...p }));
  const planted = { missingManager: 0, duplicate: 0, badPay: 0 };
  for (let i = 0; i < 18; i++) { raw[ri(r, 1, raw.length - 1)].manager = null; planted.missingManager++; }
  for (let i = 0; i < 9; i++) { raw.push({ ...raw[ri(r, 1, raw.length - 1)] }); planted.duplicate++; }
  for (let i = 0; i < 6; i++) { raw[ri(r, 1, raw.length - 1)].pay = -1; planted.badPay++; }
  const seen = new Set(); let dup = 0, miss = 0, bad = 0;
  const clean = raw.filter(p => { if (seen.has(p.id)) { dup++; return false; } seen.add(p.id); return true; });
  clean.forEach(p => { if (p.manager == null && p.layer > 1) miss++; if (p.pay <= 0) bad++; });
  return { landed: raw.length, duplicates: dup, missingManager: miss, badPay: bad, planted, passed: clean.length - miss - bad };
}

// ---------------------------------------------------------------- 8. risk map
export function riskMap(base, e) {
  const cats = ['Span stretch', 'Depth change', 'Exit share', 'Control pressure', 'Timeline'];
  const rows = UNITS.map(u => { const x = e.design.units[u.id];
    return { unit: u.name, v: [Math.min(3, Math.max(1, Math.round(x.spanAfter / x.avgSpan * 1.4))), Math.min(3, Math.max(1, Math.round((x.maxLayer - x.depthAfter) / 2))),
      Math.min(3, Math.max(1, Math.round(x.removed * (1 - e.P.redeploy) / x.headcount * 60))), u.control ? (e.P.exemptControl ? 2 : 3) : 1, e.finishMonth > e.P.deadline ? 3 : e.finishMonth >= e.P.deadline - 1 ? 2 : 1] }; });
  return { cats, rows };
}

export function fmtMoney(x) { const a = Math.abs(x), s = x < 0 ? '−' : ''; return a >= 1e9 ? `${s}$${(a / 1e9).toFixed(2)}bn` : a >= 1e6 ? `${s}$${(a / 1e6).toFixed(1)}m` : `${s}$${Math.round(a / 1e3)}k`; }
export const fmtInt = x => Math.round(x).toLocaleString('en-US');
