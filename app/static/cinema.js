// Cinematic landing page (#home) and the transition into the Data Science Lab.
// The globe is drawn from real application data: /api/home returns today's synthetic baseline by unit, and each
// gold cluster is one business unit sized by its headcount. Status comes from /api/copilot/health; nothing is simulated.
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const rm = () => document.body.classList.contains('rm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmt = n => Number(n).toLocaleString('en-US');

let built = false, raf = 0, G = null, nav = null;

const ICON_CHAT = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/><circle cx="9" cy="10.5" r=".8" fill="currentColor"/><circle cx="12" cy="10.5" r=".8" fill="currentColor"/><circle cx="15" cy="10.5" r=".8" fill="currentColor"/></svg>';

function build() {
  const root = document.createElement('div');
  root.id = 'cine';
  root.setAttribute('aria-label', 'Simplify 2027 landing page');
  root.innerHTML = `<canvas class="bg" id="cxg" aria-hidden="true"></canvas>
  <div class="scroller" id="cxs">
    <header class="cx-head">
      <div class="cx-brand">
        <img class="cx-logo" id="cxlogo" alt="Wells Fargo" hidden>
        <span class="cx-logo-fallback" id="cxlogofb">WELLS FARGO</span>
        <div class="cx-word"><b>SIMPLIFY 2027</b><span>The Flattening</span></div>
        <span class="cx-proto" title="Built by a candidate as an assessment exercise. Not a Wells Fargo product. All workforce data is synthetic.">Independent case study prototype</span>
      </div>
      <button class="cx-menu" id="cxmenu" aria-label="Menu" aria-expanded="false">☰</button>
      <nav class="cx-nav" id="cxnav" aria-label="Main">
        <button data-go="about">About</button><button data-go="features">Explore Features</button><button data-go="lab">Data Science Lab</button>
        <button data-go="studio">Decision Studio</button><button data-go="copilot">Copilot</button>
      </nav>
    </header>
    <section class="home-hero">
      <span class="cx-status" id="cxstat" role="status"><i></i><span>Checking the engine…</span></span>
      <h1>Reshape the organization. <em>Understand every consequence.</em></h1>
      <p class="lede">A decision platform for the board's flattening mandate: seven layers, spans of eight, a quarter off manager cost by 31 December 2027.
        Every figure is computed by a deterministic engine, with its evidence and assumptions in view.</p>
      <div class="cx-ctas"><button class="cx-btn gold" data-go="story">BEGIN THE LEADERSHIP STORY</button><button class="cx-btn ghost" data-go="lab">EXPLORE THE PLATFORM</button><button class="cx-btn ghost" data-go="features">FEATURE TOUR</button></div>
      <div class="globe-cap" id="cxcap">Loading the organization twin…</div>
    </section>
    <section class="home-about" id="cxabout">
      <div class="eyebrow">About the case</div>
      <h2>A fictional board mandate, tested against a synthetic bank of ${'<span id="cxemp">191,842</span>'} people.</h2>
      <div class="mandates">
        <div><b>M1</b>No employee below layer 7</div><div><b>M2</b>Every manager has at least 6 direct reports</div>
        <div><b>M3</b>Average span of control of at least 8</div><div><b>M4</b>People-manager cost down 25%</div><div><b>M5</b>All of it by 31 December 2027</div>
      </div>
      <div class="about-grid" style="margin-top:22px">
        <div><h4>Deterministic engine</h4><p>An optimiser sets manager numbers per unit; finance, fairness, legal notice and timing are recalculated for every scenario.</p></div>
        <div><h4>Five strategies, no automatic winner</h4><p>Radical flattening, people-first, differentiated redesign, AI-led and phased, compared on value, people, risk and timing.</p></div>
        <div><h4>Evidence you can open</h4><p>Given case facts, public research, derived figures and assumptions are labelled separately; unresolved facts are shown as unresolved.</p></div>
      </div>
      <p class="cx-foot">Independent case study prototype built for an assessment. Not affiliated with, endorsed by or a product of Wells Fargo. All employee records are synthetic;
        only public information is used. Human leadership retains every employment and restructuring decision.</p>
    </section>
  </div>
  <div class="globe-tip" id="cxtip" role="tooltip"></div>
  <button class="cx-fab" data-go="copilot" aria-label="Open the Decision Copilot" title="Ask the Decision Copilot">${ICON_CHAT}</button>`;
  document.body.appendChild(root);
  const logo = $('#cxlogo');  // an official logo file is used only if the owner places it at app/static/media/brand-logo.svg
  logo.onload = () => { logo.hidden = false; $('#cxlogofb').hidden = true; };
  logo.onerror = () => logo.remove();
  root.addEventListener('click', e => {
    if (e.target.closest('#cxf')) return;   // the feature showcase has its own handler
    const b = e.target.closest('[data-go]'); if (!b) return;
    const to = b.dataset.go;
    $('#cxnav').classList.remove('open');
    if (to === 'about') { $('#cxabout').scrollIntoView({ behavior: rm() ? 'auto' : 'smooth' }); return; }
    if (to === 'lab') { enterLab(); return; }
    nav(to);
  });
  $('#cxmenu').onclick = () => { const n = $('#cxnav'); n.classList.toggle('open'); $('#cxmenu').setAttribute('aria-expanded', n.classList.contains('open')); };
  built = true;
  globe(); status();
}

async function status() {
  const el = $('#cxstat');
  try {
    const h = await fetch('/api/copilot/health').then(r => r.json());
    const eng = h.components.find(c => c.name === 'Scenario engine');
    const ok = h.status === 'ok';
    el.className = 'cx-status ' + (ok ? 'ok' : 'down');
    el.querySelector('span').textContent = ok ? `Live · engine ${eng.status === 'ok' ? 'ready' : eng.status} · synthetic workforce` : `Degraded · ${h.components.filter(c => c.status === 'error').map(c => c.name).join(', ')}`;
  } catch { el.className = 'cx-status down'; el.querySelector('span').textContent = 'Server not reachable'; }
}

// ------------------------------------------------------------------ dotted globe (canvas 2D)
async function globe() {
  const cv = $('#cxg'), ctx = cv.getContext('2d');
  let data = null;
  try { data = await fetch('/api/home').then(r => r.json()); } catch { /* globe still renders without unit clusters */ }
  const logo = $('#cxlogo');
  if (data && data.brand_logo) logo.src = '/media/brand-logo.svg'; else if (logo) logo.remove();
  const small = innerWidth < 700;
  const N = small ? 1400 : 2600, pts = [];
  const ga = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < N; i++) { const y = 1 - (i / (N - 1)) * 2, r = Math.sqrt(1 - y * y), th = ga * i; pts.push([Math.cos(th) * r, y, Math.sin(th) * r, 0]); }
  const units = [];
  if (data) {
    $('#cxemp').textContent = fmt(data.employees);
    $('#cxcap').textContent = `Organization twin: ${data.units.length} business units of the synthetic baseline (${fmt(data.employees)} people, ${fmt(data.managers)} managers, up to ${data.max_layer} layers). Gold clusters sized by headcount. Synthetic data.`;
    const maxH = data.units[0].headcount;
    data.units.forEach((u, i) => {
      const lat = 0.25 + 0.95 * ((i * 0.618) % 1), lon = i * 2.39996;            // deterministic spread over the visible cap
      const c = [Math.cos(lat) * Math.cos(lon), Math.sin(lat), Math.cos(lat) * Math.sin(lon)];
      const k = Math.max(6, Math.round(70 * Math.sqrt(u.headcount / maxH)));
      const spread = 0.05 + 0.13 * Math.sqrt(u.headcount / maxH);
      const members = [];
      for (let j = 0; j < k; j++) {
        const a = j * ga, rr = spread * Math.sqrt((j + 0.5) / k);
        const v = [c[0] + rr * Math.cos(a) * -Math.sin(lon), c[1] + rr * Math.sin(a), c[2] + rr * Math.cos(a) * Math.cos(lon)];
        const L = Math.hypot(...v); members.push([v[0] / L, v[1] / L, v[2] / L]);
      }
      units.push({ u, c, members });
    });
  } else $('#cxcap').textContent = 'Organization data unavailable right now; the globe shows no units.';
  let W = 0, H = 0, dpr = 1, rot = 0.6, mx = 0, my = 0, tmx = 0, tmy = 0, hover = null, last = 0;
  const size = () => { dpr = Math.min(2, devicePixelRatio || 1); W = cv.clientWidth; H = cv.clientHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
  const proj = (p, R, cx, cy, ry, rx) => {
    const cr = Math.cos(ry), sr = Math.sin(ry); let x = p[0] * cr + p[2] * sr, z = -p[0] * sr + p[2] * cr, y = p[1];
    const ct = Math.cos(rx), st = Math.sin(rx); const y2 = y * ct - z * st; z = y * st + z * ct; y = y2;
    return [cx + x * R, cy - y * R, z];
  };
  const frame = t => {
    if (!document.body.classList.contains('cine-on') || document.body.classList.contains('feat-on') || document.hidden) { raf = 0; return; }
    const dt = last ? Math.min(50, t - last) : 16; last = t;
    if (!rm()) rot += dt * 0.00006;
    mx += (tmx - mx) * 0.05; my += (tmy - my) * 0.05;
    ctx.clearRect(0, 0, W, H);
    const R = Math.min(W * 0.62, H * 1.05), cx = W / 2 + mx * 18, cy = H + R * 0.42 + my * 10;
    const rx = 0.32 + my * 0.04, ry = rot + mx * 0.12;
    const glow = ctx.createRadialGradient(cx, cy - R, 10, cx, cy - R * 0.6, R * 0.9);
    glow.addColorStop(0, 'rgba(241,217,166,.20)'); glow.addColorStop(0.45, 'rgba(212,175,106,.06)'); glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
    for (const p of pts) {
      const [x, y, z] = proj(p, R, cx, cy, ry, rx); if (z < 0 || y > H + 4) continue;
      ctx.fillStyle = `rgba(200,192,176,${0.22 + 0.6 * z})`; ctx.fillRect(x, y, 1.7, 1.7);
    }
    const scr = [];
    units.forEach((U, i) => {
      const [x, y, z] = proj(U.c, R, cx, cy, ry, rx); if (z < 0.05) return;
      const on = hover === i;
      for (const m of U.members) { const [a, b, zz] = proj(m, R, cx, cy, ry, rx); if (zz < 0) continue;
        ctx.fillStyle = on ? `rgba(255,230,180,${0.5 + 0.5 * zz})` : `rgba(212,175,106,${0.25 + 0.6 * zz})`; ctx.beginPath(); ctx.arc(a, b, on ? 1.9 : 1.5, 0, 6.283); ctx.fill(); }
      scr.push([i, x, y]);
    });
    G.scr = scr;
    if (!rm()) raf = requestAnimationFrame(frame); else raf = 0;
  };
  G = { start: () => { size(); if (!raf) raf = requestAnimationFrame(frame); }, scr: [] };
  addEventListener('resize', () => { if (document.body.classList.contains('cine-on')) { size(); if (!raf) raf = requestAnimationFrame(frame); } });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && document.body.classList.contains('cine-on') && !raf) raf = requestAnimationFrame(frame); });
  const tip = $('#cxtip');
  $('#cine').addEventListener('pointermove', e => {
    if (document.body.classList.contains('feat-on')) { tip.classList.remove('on'); return; }
    tmx = (e.clientX / innerWidth - 0.5); tmy = (e.clientY / innerHeight - 0.5);
    let best = null, bd = 34;
    for (const [i, x, y] of G.scr) { const d = Math.hypot(e.clientX - x, e.clientY - y); if (d < bd) { bd = d; best = i; } }
    if (best !== hover) { hover = best; if (rm() && !raf) raf = requestAnimationFrame(frame); }
    if (best == null || e.target.closest('button, a, h1, p, .cx-head')) { tip.classList.remove('on'); return; }
    const u = units[best].u;
    tip.innerHTML = `<b>${esc(u.label)}</b>${fmt(u.headcount)} people · ${fmt(u.managers)} managers<br>avg span ${u.avg_span ?? '-'} · deepest layer ${u.max_layer}<br>${Math.round(u.share_below_7 * 100)}% below layer 7 today<br><span style="opacity:.6">synthetic baseline</span>`;
    tip.style.left = Math.min(innerWidth - 230, e.clientX + 14) + 'px'; tip.style.top = Math.max(10, e.clientY - 90) + 'px'; tip.classList.add('on');
  });
  G.start();
}

// ------------------------------------------------------------------ transition into the Lab
function enterLab() {
  if (rm()) { nav('lab'); return; }
  const t = document.createElement('div'); t.className = 'cx-trans'; t.innerHTML = '<canvas></canvas><div class="t-cap">Entering the Data Science Lab</div>'; document.body.appendChild(t);
  const cv = t.querySelector('canvas'), ctx = cv.getContext('2d'), W = cv.width = innerWidth, H = cv.height = innerHeight;
  const P = Array.from({ length: 260 }, (_, i) => ({ a: i * 2.39996, r: Math.max(W, H) * (0.55 + (i % 7) / 10) }));
  const t0 = performance.now(); let swapped = false;
  requestAnimationFrame(() => t.classList.add('cap'));
  const step = now => {
    const k = Math.min(1, (now - t0) / 1100), e = 1 - Math.pow(1 - k, 3);
    ctx.fillStyle = `rgba(7,7,10,${Math.min(1, k * 1.6)})`; ctx.fillRect(0, 0, W, H);
    for (const p of P) { const r = p.r * (1 - e); ctx.fillStyle = `rgba(241,217,166,${0.25 + 0.6 * e})`; ctx.fillRect(W / 2 + Math.cos(p.a + e * 2) * r, H / 2 + Math.sin(p.a + e * 2) * r, 2, 2); }
    if (k >= 0.7 && !swapped) { swapped = true; nav('lab'); }
    if (k < 1) requestAnimationFrame(step); else { t.style.transition = 'opacity .5s'; t.style.opacity = 0; setTimeout(() => t.remove(), 520); }
  };
  requestAnimationFrame(step);
}

export function showHome(go) {
  nav = go;
  if (!built) build();
  document.body.classList.add('cine-on'); document.body.classList.remove('feat-on');
  $('#cxs').scrollTop = 0;
  document.title = 'Simplify 2027 · Reshape the organization';
  status();
  if (G) G.start();
}
export function hideHome() {
  document.body.classList.remove('cine-on', 'feat-on');
  document.title = 'Simplify 2027 - Decision Platform';
  const tip = document.getElementById('cxtip'); if (tip) tip.classList.remove('on');
}

// ------------------------------------------------------------------ feature showcase (#features)
// Each slide shows a real recording of that screen from this app, the capability's status exactly as the
// capability registry (/api/capabilities) reports it, and a link that opens the working page.
const SLIDES = [
  { p: 'lab', cap: 'CAP-LAB', img: '02-data-universe.gif', t: 'Data Science Lab', m: 'Start from the data, not the conclusion.', ring: 'SYNTHETIC DATA · REAL ENGINE · ',
    x: 'Profile the synthetic workforce, test hypotheses about layers and spans, and run the span what-if through the optimiser before anyone argues about it.', sym: 'lab' },
  { p: 'datamap', cap: 'CAP-LAB', img: '03-data-pipeline.gif', t: 'Data pipeline', m: 'Every number has a lineage.', ring: 'SOURCE · CHECK · TRACE · ',
    x: 'Source files, quality checks and transforms are traced end to end, so a figure on any screen can be followed back to where it came from.', sym: 'flow' },
  { p: 'studio', cap: 'CAP-MANDATE', img: '04-org-design-studio.gif', t: 'Org Design Studio', m: 'Redraw the bank, layer by layer.', ring: 'SEVEN LAYERS · SPANS OF EIGHT · ',
    x: 'Change span targets, layer caps and exceptions per unit and watch the five mandates recalculate against the deterministic engine.', sym: 'layers' },
  { p: 'compare', cap: 'CAP-BRANCH', img: '05-scenario-compare.gif', t: 'Scenario Compare', m: 'Two futures, side by side.', ring: 'BRANCH · COMPARE · DECIDE · ',
    x: 'Branch a scenario, change one assumption and compare cost, people and mandate status against the reference proposal.', sym: 'split' },
  { p: 'strategy', cap: 'CAP-STRAT', img: '06-strategy-frontier.gif', t: 'Strategy Frontier', m: 'Five strategies. No automatic winner.', ring: 'VALUE · PEOPLE · RISK · TIME · ',
    x: 'Radical, people-first, differentiated, AI-led and phased options on one frontier. Change the weights and the ranking moves; the choice stays with leadership.', sym: 'star' },
  { p: 'finance', cap: 'CAP-FIN', img: '07-financial-impact.gif', t: 'Financial Impact', m: 'Savings only when they are real.', ring: 'CASH · NPV · MONTE CARLO · ',
    x: 'Cash savings, one-time costs and NPV ranges with uncertainty. Released capacity is kept apart from cash, and savings appear only from their effective dates.', sym: 'coin' },
  { p: 'teams', cap: 'CAP-PEOPLE', img: '08-workforce.gif', t: 'Workforce & redeployment', m: 'Count the people, not just the boxes.', ring: 'REDEPLOY · RESKILL · RETAIN · ',
    x: 'Who is affected, where managers are redeployed and how many exits remain, shown as aggregates for the synthetic workforce, never as individual recommendations.', sym: 'people' },
  { p: 'radar', cap: 'CAP-FAIR', img: '09-risk-controls.gif', t: 'Risk & Controls', m: 'Fairness and law, checked early.', ring: 'FOUR-FIFTHS · NOTICE · CONTROLS · ',
    x: 'Adverse-impact screens, notice calendars and the CRO layer-capacity concerns, raised before a plan is approved rather than after.', sym: 'shield' },
  { p: 'copilot', cap: 'CAP-RAG', img: 'decision-copilot.png', t: 'Decision Copilot', m: 'Ask in plain words. Get the evidence.', ring: 'ASK · COMPUTE · CITE · ',
    x: 'Questions are routed to deterministic calculations; answers carry the numbers, the evidence and the assumptions behind them. The optional language model only rewords.', sym: 'chat', still: true },
  { p: 'session', cap: 'CAP-SESSION', img: '11-leadership-session.gif', t: 'Leadership Session', m: 'Decide together, on the record.', ring: 'CAPTURE · CHALLENGE · AGREE · ',
    x: 'A guided working session for the leadership team that captures questions, challenges and decisions in a log that can be reviewed later.', sym: 'flag' },
  { p: 'observatory', cap: 'CAP-OBS', img: '12-system-observatory.gif', t: 'System Observatory', m: 'Measured, never imagined.', ring: 'MEASURED · HONEST · AUDITED · ',
    x: 'Latency, model availability and health come from real telemetry. Anything unavailable is shown as unavailable.', sym: 'pulse' },
];
const SYM = {
  lab: '<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3"/>', flow: '<circle cx="5" cy="6" r="2"/><circle cx="19" cy="6" r="2"/><circle cx="12" cy="18" r="2"/><path d="M7 6h10M6 8l5 8M18 8l-5 8"/>',
  layers: '<path d="M12 3 3 8l9 5 9-5z"/><path d="m3 13 9 5 9-5"/>', split: '<path d="M6 3v6a6 6 0 0 0 6 6h0a6 6 0 0 1 6 6M18 3v6"/>',
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>', coin: '<circle cx="12" cy="12" r="8"/><path d="M14.5 9.5c-.5-1-1.5-1.5-2.5-1.5-1.4 0-2.5.8-2.5 2s1 1.6 2.5 2 2.5.8 2.5 2-1.1 2-2.5 2c-1 0-2-.5-2.5-1.5M12 6.5v11"/>',
  people: '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6M15 14.5c3 0 6 2 6 5.5"/>', shield: '<path d="M12 3 4 6v6c0 4.5 3.4 8 8 9 4.6-1 8-4.5 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
  chat: '<path d="M4 5h16v11H9l-5 4z"/>', flag: '<path d="M5 21V4h11l-2 4 2 4H5"/>', pulse: '<path d="M3 12h4l2-6 4 12 2-6h6"/>',
};
const sym = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${SYM[k]}</svg>`;
const ring = (txt, i) => `<svg class="sc-ring" viewBox="0 0 132 132" aria-hidden="true"><defs><path id="rp${i}" d="M66 66m-48 0a48 48 0 1 1 96 0a48 48 0 1 1-96 0"/></defs><circle cx="66" cy="66" r="30"/><text><textPath href="#rp${i}" textLength="298" lengthAdjust="spacingAndGlyphs">${esc(txt)}</textPath></text></svg>`;
const LABEL = { IMPLEMENTED_TESTED: 'Working · tested', IMPLEMENTED: 'Working', PROTOTYPE: 'Prototype', PLANNED: 'Planned', RESEARCH: 'Research', BLOCKED: 'Blocked here' };

let fbuilt = false, fobs = null;
function buildFeatures() {
  const f = document.createElement('div');
  f.className = 'feat-wrap'; f.id = 'cxf';
  f.innerHTML = `<div class="sc-blob b1" aria-hidden="true"></div><div class="sc-blob b2" aria-hidden="true"></div><div class="sc-blob b3" aria-hidden="true"></div>
  <div class="scroller sc-scroll" id="cxfs" tabindex="-1">
    <header class="cx-head">
      <div class="cx-brand"><button class="sc-home" data-go="home" aria-label="Back to the front page">← SIMPLIFY 2027</button><span class="cx-proto">Independent case study prototype</span></div>
      <nav class="cx-nav" aria-label="Features"><button data-go="home">Home</button><button data-go="lab">Data Science Lab</button><button data-go="studio">Decision Studio</button><button data-go="copilot">Copilot</button><button data-go="capabilities">Capability Map</button></nav>
    </header>
    <section class="sc-intro">
      <div class="sc-num">THE INTELLIGENCE PLATFORM · 11 CAPABILITIES</div>
      <h1>Explore<br>the <span>features.</span></h1>
      <p>Each slide shows a recording of that screen in this app, its status from the capability registry, and a link that opens the working page. Every workforce figure in the recordings is synthetic.</p>
      <div class="sc-tags" id="cxfsum"><span class="sc-tag">Reading the capability registry…</span></div>
    </section>
    ${SLIDES.map((s, i) => `<section class="sc-slide" data-i="${i}" aria-label="${i + 1} of ${SLIDES.length}: ${esc(s.t)}">
      <div class="sc-copy">
        <div class="sc-num">${String(i + 1).padStart(2, '0')} / ${SLIDES.length}</div>
        <h2>${esc(s.t)}</h2><p class="msg">${esc(s.m)}</p><p class="ex">${esc(s.x)}</p>
        <div class="sc-tags"><span class="sc-tag" data-cap="${s.cap}">status: checking</span><span class="sc-tag">${s.cap}</span></div>
        <button class="sc-open" data-go="${s.p}">Open ${esc(s.t)} →</button>
      </div>
      <div class="sc-art">
        ${ring(s.ring, i)}
        <div class="sc-card"><div class="sc-frame"><img data-src="/media/${s.img}" alt="${s.still ? 'Screenshot' : 'Screen recording'} of the ${esc(s.t)} screen in this app"><span class="cap">${s.still ? 'Screenshot' : 'Recording'} from this app · synthetic data</span></div>
          <div class="sc-sym-big">${sym(s.sym)}</div></div>
        <div class="sc-sticker"><span class="sym">${sym(s.sym)}</span>${esc(s.t)}</div>
      </div>
    </section>`).join('')}
    <section class="sc-intro sc-end">
      <h1>Ready to<br><span>decide?</span></h1>
      <p>The engine computes; leadership decides. Open the Lab to start from the data.</p>
      <div class="sc-tags"><button class="sc-enter" data-go="lab">ENTER THE DATA SCIENCE LAB</button><button class="sc-enter ghost" data-go="home">BACK TO THE FRONT PAGE</button></div>
    </section>
  </div>
  <div class="sc-prog" role="tablist" aria-label="Slides">${SLIDES.map((s, i) => `<button role="tab" data-to="${i}" aria-label="Slide ${i + 1}: ${esc(s.t)}"></button>`).join('')}</div>
  <div class="sc-count" id="cxfcount" aria-live="polite"></div>
  <div class="sc-ctrl"><button class="nb" data-step="-1" aria-label="Previous slide">↑</button><button class="nb" data-step="1" aria-label="Next slide">↓</button><button class="sc-enter" data-go="lab">ENTER THE LAB</button></div>`;
  $('#cine').appendChild(f);
  const sc = $('#cxfs'), slides = [...f.querySelectorAll('.sc-slide')];
  let cur = -1;
  const setCur = i => {
    cur = i;
    f.querySelectorAll('.sc-prog button').forEach((b, j) => { b.classList.toggle('on', j === i); b.setAttribute('aria-selected', j === i); });
    $('#cxfcount').textContent = i >= 0 ? `${String(i + 1).padStart(2, '0')} — ${SLIDES[i].t.toUpperCase()}` : '';
  };
  const to = i => { i = Math.max(0, Math.min(slides.length - 1, i)); slides[i].scrollIntoView({ behavior: rm() ? 'auto' : 'smooth', block: 'start' }); };
  fobs = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const s = e.target; s.classList.add('in');
    const img = s.querySelector('img[data-src]'); if (img) { img.src = img.dataset.src; img.removeAttribute('data-src'); }   // load recordings lazily
    setCur(+s.dataset.i);
  }), { root: sc, threshold: 0.45 });
  slides.forEach(s => fobs.observe(s));
  new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) setCur(-1); }), { root: sc, threshold: 0.6 }).observe(f.querySelector('.sc-intro'));
  f.addEventListener('click', e => {
    const st = e.target.closest('[data-step]'); if (st) { to(cur + +st.dataset.step); return; }
    const t = e.target.closest('[data-to]'); if (t) { to(+t.dataset.to); return; }
    const b = e.target.closest('[data-go]'); if (!b) return;
    if (b.dataset.go === 'lab') { enterLab(); return; }
    nav(b.dataset.go);
  });
  f.addEventListener('keydown', e => {
    if (!document.body.classList.contains('feat-on')) return;
    if (['ArrowDown', 'PageDown'].includes(e.key)) { e.preventDefault(); to(cur + 1); }
    if (['ArrowUp', 'PageUp'].includes(e.key)) { e.preventDefault(); cur <= 0 ? sc.scrollTo({ top: 0 }) : to(cur - 1); }
  });
  fbuilt = true;
  capStatus();
}

async function capStatus() {
  try {
    const d = await fetch('/api/capabilities').then(r => r.json());
    const by = Object.fromEntries(d.registry.map(c => [c.id, c]));
    document.querySelectorAll('#cxf [data-cap]').forEach(el => {
      const c = by[el.dataset.cap];
      el.textContent = c ? LABEL[c.status] || c.status : 'status unavailable';
      el.title = c ? `${c.name}: ${d.legend[c.status] || c.status}` : 'Not found in the capability registry';
      el.classList.toggle('live', !!c && /^IMPLEMENTED/.test(c.status));
    });
    const n = SLIDES.filter(s => by[s.cap] && /^IMPLEMENTED/.test(by[s.cap].status)).length;
    $('#cxfsum').innerHTML = `<span class="sc-tag live">${n} of ${SLIDES.length} working in this build</span><span class="sc-tag">status from the capability registry</span>`;
  } catch {
    document.querySelectorAll('#cxf [data-cap]').forEach(el => { el.textContent = 'status unavailable'; });
    $('#cxfsum').innerHTML = '<span class="sc-tag">Capability registry unavailable; statuses not shown</span>';
  }
}

export function showFeatures(go) {
  nav = go;
  if (!built) build();
  if (!fbuilt) buildFeatures();
  document.body.classList.add('cine-on', 'feat-on');
  $('#cxfs').scrollTop = 0; $('#cxfs').focus({ preventScroll: true });
  document.title = 'Simplify 2027 · Explore the features';
}
