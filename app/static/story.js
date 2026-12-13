// Simplify 2027 - Leadership Story.
// A guided narrative over the SAME screens, the SAME scenario state and the SAME engine as "Explore the Platform".
// Nothing in this file computes business numbers of its own: every figure is read from an engine response
// (/api/run, /api/strategy, /api/feasibility, /api/evidence, /api/session/agenda, /api/meta).
// Narration text is labelled EXPLANATION; engine figures are labelled CALCULATED, inputs ASSUMPTION,
// and the candidate's proposal JUDGEMENT.

let X; // context handed over by app.js: { S, R, go, api, ensureBase, runScenario, expand, fmt, esc, ref, spin, plot, openModal, LEVERS }
const $ = (s, el = document) => el.querySelector(s);

// ------------------------------------------------------------------ the eleven chapters
// screens: real pages of the platform (same renderers as Explore). 'lab/<tab>' opens a laboratory tab.
export const CHAPTERS = [
  { n: 1, id: 'decision', group: 'Briefing', title: 'The Decision in Front of Us',
    q: 'What has the board asked for, and what must leadership decide?',
    why: 'Five mandates arrive together with one deadline. They pull against each other: cost, control, people and time.',
    calc: 'The baseline organisation measured from the synthetic roster, the five mandate tests and the days left to the deadline.',
    means: 'Read the gap between today and the mandate before looking at any solution.',
    next: 'Are the facts behind these numbers sound?',
    screens: [['brief', 'Executive brief']] },
  { n: 2, id: 'facts', group: 'Evidence', title: 'Establish the Facts',
    q: 'Which numbers are researched, which are supplied by the case, which are derived and which are assumed?',
    why: 'A decision is only as strong as its weakest input. Leadership must know what is evidence and what is an assumption.',
    calc: 'Fact base, assumption register by tag, data pipeline and quality gates, calibration and hypothesis tests.',
    means: 'Every important metric can be opened to show its source, lineage and the calculations that use it.',
    next: 'What does the organisation look like today?',
    screens: [['facts', 'Provenance summary'], ['evidence', 'Evidence & Research'], ['datamap', 'Data Map'], ['lab/pipeline', 'Pipeline & Data Quality'], ['lab/observatory', 'Data Observatory'], ['lab/hypotheses', 'Hypothesis Tests'], ['data', 'Calibration · Data & ML']] },
  { n: 3, id: 'org', group: 'Organisation', title: 'Understand the Organisation',
    q: 'Where do layers, spans and manager cost come from today?',
    why: 'Layers, spans, the manager population and cost are one system: change one and the others move.',
    calc: 'Layer and span distributions, unit analysis, manager cost, and the digital twin of reporting lines.',
    means: 'The current structure is shown before any proposed future.',
    next: 'Which futures are possible within the mandates?',
    screens: [['lab/eda', 'Workforce EDA · layers & spans'], ['teams', 'Workforce & Org · units'], ['twin', 'Digital Twin'], ['studio', 'Org Design Studio']] },
  { n: 4, id: 'futures', group: 'Scenarios', title: 'Explore Possible Futures',
    q: 'What happens if we change an assumption?',
    why: 'Leaders need to see consequences, not just a single answer.',
    calc: 'A full engine run for every change: mandate status, layers, spans, manager roles, cost, workforce, timeline and exceptions.',
    means: 'The change summary shows what improved, what deteriorated and which approvals it triggers.',
    next: 'How do the five strategic options compare?',
    screens: [['change', 'Live assumption change'], ['lab/optimisation', 'Optimisation Lab · mandate engine'], ['whatif', 'What-if Studio'], ['consequences', 'Decision Simulator'], ['live', 'Live Change'], ['compare', 'Scenario Compare'], ['exceptions', 'Exceptions']] },
  { n: 5, id: 'strategy', group: 'Strategy', title: 'Five Strategies and Their Trade-offs',
    q: 'What does each option cost and what does it buy?',
    why: 'The highest model score is not automatically the right leadership decision: weights are a judgement.',
    calc: 'The strategy frontier for all five options, Pareto efficiency, and the price of choosing one option over another.',
    means: 'The proposal comes from the canonical decision record; the model ranking is shown beside it, never replaced by it.',
    next: 'Where does the money come from, and when?',
    screens: [['tradeoffs', 'Trade-offs & recommendation reconciliation'], ['strategy', 'Strategy Frontier'], ['compare', 'Scenario Compare'], ['war', 'War Room'], ['challenge', 'Executive Challenger']] },
  { n: 6, id: 'money', group: 'Impact', title: 'Follow the Money',
    q: 'How much of the saving is cash, when does it arrive, and how certain is it?',
    why: 'Gross savings, net cash, cost avoidance and released capacity are different things and must not be added together.',
    calc: 'The savings bridge by category, one-time costs, NPV, payback, Monte Carlo ranges, sensitivity and AI economics.',
    means: 'Only realised cash counts toward the cost mandate; avoidance and capacity are shown apart.',
    next: 'What does this mean for people?',
    screens: [['money', 'Money explained'], ['finance', 'Financial Impact · ledger & Monte Carlo']] },
  { n: 7, id: 'people', group: 'Impact', title: 'Understand the Human Impact',
    q: 'How many people are affected, and how?',
    why: 'Every removed manager role is a person: redeployed, leaving voluntarily, or leaving involuntarily.',
    calc: 'Aggregate workforce flows, redeployment, attrition, reskilling cost and manager transitions.',
    means: 'Displaced roles reconcile exactly into the three outcomes. No individual is named or selected.',
    next: 'What could stop the plan, and what must be approved?',
    screens: [['humanflow', 'Workforce flows & reconciliation'], ['people', 'People Impact'], ['teams', 'Workforce & Org']] },
  { n: 8, id: 'risk', group: 'Risk & Governance', title: 'Challenge the Plan Before Approval',
    q: 'What could prevent success, and what must be approved first?',
    why: 'A plan that needs approvals it will not get is not a plan.',
    calc: 'Approval dependencies derived from engine outputs, approval-delay test, sensitivity, fairness screen, legal notice calendar, control capacity, critical path.',
    means: 'Screening flags issues for counsel; it is not a legal determination.',
    next: 'What would you like to ask the decision system?',
    screens: [['approvals', 'Approvals & delay test'], ['radar', 'Risk & Controls'], ['feas', 'Transformation Roadmap · critical path'], ['exceptions', 'Exceptions'], ['newinfo', 'New Info']] },
  { n: 9, id: 'ask', group: 'Intelligence', title: 'Ask the Decision System',
    q: 'Can leadership question the numbers directly?',
    why: 'Confidence comes from being able to challenge the answer and see where it came from.',
    calc: 'The Copilot routes questions to registered engine calculations and retrieves evidence; every answer carries its citations.',
    means: 'The language model never replaces the deterministic engine; when it cannot answer it says so.',
    next: 'What exactly are we proposing to decide?',
    screens: [['copilot', 'Decision Copilot'], ['ask', 'Executive Copilot'], ['challenge', 'Executive Challenger']] },
  { n: 10, id: 'decide', group: 'Decisions', title: 'Make and Record the Decision',
    q: 'What is proposed, on what conditions, and who owns what?',
    why: 'A decision needs conditions, owners, deadlines and a fallback, recorded where it can be audited.',
    calc: 'The canonical decision record, conditions derived from the engine, critical-path owners and dates, and the session record.',
    means: 'The decision is PROPOSED until leadership records it in the Leadership Session.',
    next: 'Can we trust the system that produced this?',
    screens: [['decide', 'Decision summary'], ['session', 'Leadership Session'], ['feas', 'Transformation Roadmap']] },
  { n: 11, id: 'trust', group: 'Assurance', title: 'Can We Trust the System?',
    q: 'Is it reproducible, tested and honest about its limits?',
    why: 'A decision system has to earn trust with evidence about itself.',
    calc: 'Measured telemetry, a live reproducibility check, the capability map with tested status, and the platform roadmap.',
    means: 'Only measured values are shown; anything not measured is labelled UNAVAILABLE.',
    next: 'Return to the decision, or explore the platform freely.',
    screens: [['observatory', 'System Observatory'], ['capabilities', 'Capability Map'], ['roadmap', 'Platform Roadmap']] },
];
// existing recordings of the platform (app/static/media), shown inside the narration details only
const GIF = { 1: '01-product-overview.gif', 2: '03-data-pipeline.gif', 3: '04-org-design-studio.gif', 4: '05-scenario-compare.gif', 5: '06-strategy-frontier.gif', 6: '07-financial-impact.gif',
  7: '08-workforce.gif', 8: '09-risk-controls.gif', 9: '10-copilot.gif', 10: '11-leadership-session.gif', 11: '12-system-observatory.gif' };
const CH = Object.fromEntries(CHAPTERS.map(c => [c.n, c]));

// ------------------------------------------------------------------ the presentation routes (same screens, same state)
export const ROUTES = {
  full: { name: 'Full Leadership Story', mins: '11 chapters', steps: CHAPTERS.map(c => ({ ch: c.n })) },
  board: { name: 'Boardroom route', mins: '~7 minutes', steps: [
    { ch: 1, t: 'Executive mandate' }, { ch: 3, t: 'Current organisation', screens: ['lab/eda', 'twin'] },
    { ch: 5, t: 'Five strategies' }, { ch: 4, t: 'One live assumption change', screens: ['change'] },
    { ch: 6, t: 'Financial and workforce consequences', screens: ['money', 'humanflow'] },
    { ch: 8, t: 'Risk and approval conditions', screens: ['approvals', 'radar'] }, { ch: 10, t: 'Decision record' }] },
  work: { name: 'Executive working session', mins: '~20 minutes', steps: [2, 3, 4, 5, 6, 7, 8, 9, 10].map(ch => ({ ch })) },
  tech: { name: 'Technical architecture', mins: '~15 minutes', steps: [
    { ch: 2, t: 'Data ingestion', screens: ['lab/pipeline', 'live'], note: 'Files and connectors enter through the governed pipeline; Live Change shows document ingestion with review before any parameter changes.' },
    { ch: 2, t: 'Data quality', screens: ['lab/pipeline', 'datamap', 'lab/observatory'], note: 'Quality gates and lineage from source to metric.' },
    { ch: 2, t: 'Synthetic calibration', screens: ['data', 'lab/hypotheses', 'lab/eda'], note: 'The synthetic roster is calibrated to the researched totals; hypothesis tests check its shape.' },
    { ch: 4, t: 'Optimisation engine', screens: ['lab/optimisation', 'lab/registry', 'whatif'], note: 'The MILP chooses manager roles per unit under the mandate constraints; every run is registered with its hash.' },
    { ch: 6, t: 'Finance and workforce models', screens: ['finance', 'money', 'people'], note: 'Cash, avoidance, one-time cost, NPV, Monte Carlo; workforce flows reconcile to the plan.' },
    { ch: 9, t: 'Evidence-grounded Copilot', screens: ['copilot'], note: 'Questions route to registered calculations and evidence; the model never does the arithmetic.' },
    { ch: 8, t: 'Governance', screens: ['approvals', 'radar', 'exceptions'], note: 'Exceptions carry approvers and expiry; approvals are derived from engine outputs.' },
    { ch: 11, t: 'Observability', screens: ['observatory', 'capabilities'], note: 'Measured telemetry only; reproducibility re-run on demand.' }] },
};

// ------------------------------------------------------------------ navigation groups for Explore the Platform
export const GROUPS = [
  ['Briefing', ['brief', 'present']],
  ['Evidence', ['lab', 'facts', 'evidence', 'datamap', 'data']],
  ['Organisation', ['teams', 'studio', 'twin']],
  ['Scenarios', ['change', 'consequences', 'whatif', 'live', 'compare', 'exceptions', 'newinfo']],
  ['Strategy', ['strategy', 'tradeoffs', 'war', 'challenge']],
  ['Impact', ['finance', 'money', 'people', 'humanflow']],
  ['Risk & Governance', ['radar', 'approvals', 'feas']],
  ['Intelligence', ['copilot', 'ask', 'qwen']],
  ['Decisions', ['decide', 'session']],
  ['Assurance', ['observatory', 'capabilities', 'roadmap']],
];
export const NEW_PAGES = [['brief', 'Executive Brief', 'flag'], ['facts', 'Provenance Summary', 'book'], ['change', 'Live Assumption Change', 'sim'], ['tradeoffs', 'Strategy Trade-offs', 'target'],
  ['money', 'Money Explained', 'money'], ['humanflow', 'Workforce Flows', 'people'], ['approvals', 'Approvals & Delay Test', 'shield'], ['decide', 'Decision Summary', 'flag']];

// ------------------------------------------------------------------ state
const ST = { route: 'full', i: 0, sc: 0, active: false, open: true };
try { Object.assign(ST, JSON.parse(localStorage.getItem('s27.story') || '{}'), { active: false }); } catch (e) { }
const save = () => localStorage.setItem('s27.story', JSON.stringify({ route: ST.route, i: ST.i, sc: ST.sc, open: ST.open }));
const steps = () => ROUTES[ST.route].steps;
const stepScreens = s => { const c = CH[s.ch]; return s.screens ? s.screens.map(k => c.screens.find(x => x[0] === k) || [k, pageLabel(k)]) : c.screens; };
const pageLabel = k => { const p = X.PAGES.find(x => x[0] === k.split('/')[0]); return p ? p[1] + (k.includes('/') ? ' · ' + k.split('/')[1] : '') : k; };
const hashOf = () => `story/${ST.route}/${ST.i + 1}/${ST.sc + 1}`;

const dt = d => new Date(d + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const TAG = (c, t) => `<span class="sx-tag ${c}">${t || c}</span>`;

export function initStory(ctx) {
  X = ctx;
  definePages();
  buildBar();
  addEventListener('keydown', onKey);
  addEventListener('s27:scenario', e => { showChange(e.detail); if (ST.active) refreshLive(); });
  document.addEventListener('fullscreenchange', () => document.body.classList.toggle('sx-full', !!document.fullscreenElement));
}

// route('story'), route('story/board'), route('story/board/3'), route('story/board/3/2')
export function route(h) {
  const [, r, i, sc] = h.split('/');
  if (r && ROUTES[r]) { if (r !== ST.route) { ST.route = r; ST.i = 0; ST.sc = 0; } }
  if (i) ST.i = Math.max(0, Math.min(steps().length - 1, (+i || 1) - 1));
  const scr = stepScreens(steps()[ST.i]);
  ST.sc = sc ? Math.max(0, Math.min(scr.length - 1, (+sc || 1) - 1)) : (i ? 0 : Math.min(ST.sc, scr.length - 1));
  ST.active = true; save();
  const want = hashOf();
  X.S.page = want;
  if (location.hash.slice(1) !== want) history.replaceState(null, '', '#' + want);
  document.body.classList.add('story');
  renderBar();
  X.go(scr[ST.sc][0], true);
  $('#view').scrollTop = 0;
}
export function leave() { if (!ST.active) return; ST.active = false; document.body.classList.remove('story'); renderResume(); }
export const isActive = () => ST.active;
const move = (d) => { const n = ST.i + d; if (n < 0 || n >= steps().length) return; X.go(`story/${ST.route}/${n + 1}`); };

function onKey(e) {
  if (!ST.active) return;
  if (e.target.closest && e.target.closest('input,textarea,select,[contenteditable]')) return;
  if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); move(1); }
  else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); move(-1); }
  else if (e.key === 'c' || e.key === 'C') togglePanel();
  else if (e.key === 'Escape') { const p = $('#sxpanel'); if (p && p.classList.contains('on')) togglePanel(false); }
  else if (/^[1-9]$/.test(e.key)) { const sc = stepScreens(steps()[ST.i]); const k = +e.key - 1; if (k < sc.length) X.go(`story/${ST.route}/${ST.i + 1}/${k + 1}`); }
}

// ------------------------------------------------------------------ story bar
function buildBar() {
  const ws = $('#ws');
  const bar = document.createElement('section'); bar.id = 'storybar'; bar.setAttribute('aria-label', 'Leadership Story');
  ws.insertBefore(bar, $('#view'));
  const panel = document.createElement('aside'); panel.id = 'sxpanel'; panel.setAttribute('aria-label', 'Chapters'); document.body.appendChild(panel);
  const chg = document.createElement('aside'); chg.id = 'sxchange'; chg.setAttribute('aria-live', 'polite'); document.body.appendChild(chg);
  bar.addEventListener('click', onBarClick); panel.addEventListener('click', onBarClick); chg.addEventListener('click', onBarClick);
  const hdr = $('header .grow');
  hdr.insertAdjacentHTML('beforebegin', `<span id="sxresume"></span>`);
}
function onBarClick(e) {
  const b = e.target.closest('[data-sx]'); if (!b) return;
  const a = b.dataset.sx, v = b.dataset.v;
  if (a === 'prev') move(-1);
  else if (a === 'next') move(1);
  else if (a === 'screen') X.go(`story/${ST.route}/${ST.i + 1}/${+v + 1}`);
  else if (a === 'step') { togglePanel(false); X.go(`story/${ST.route}/${+v + 1}`); }
  else if (a === 'route') { togglePanel(false); X.go(`story/${v}/1`); }
  else if (a === 'restart') X.go(`story/${ST.route}/1`);
  else if (a === 'explore') { const k = stepScreens(steps()[ST.i])[ST.sc][0]; X.go(k); }
  else if (a === 'resume') X.go(hashOf());
  else if (a === 'panel') togglePanel();
  else if (a === 'fold') { ST.open = !ST.open; save(); renderBar(); }
  else if (a === 'full') { if (document.fullscreenElement) document.exitFullscreen(); else (document.documentElement.requestFullscreen ? document.documentElement.requestFullscreen().catch(() => document.body.classList.toggle('sx-full')) : document.body.classList.toggle('sx-full')); }
  else if (a === 'closechg') $('#sxchange').classList.remove('on');
  else if (a === 'open') X.go(v);
}
function togglePanel(on) {
  const p = $('#sxpanel'); const show = on ?? !p.classList.contains('on');
  if (show) {
    p.innerHTML = `<div class="sx-ph"><b>Leadership Story</b><button class="sx-b" data-sx="panel" aria-label="Close chapters">✕</button></div>
      <div class="sx-lbl">Presentation route</div>
      ${Object.entries(ROUTES).map(([k, r]) => `<button class="sx-route ${k === ST.route ? 'on' : ''}" data-sx="route" data-v="${k}"><b>${X.esc(r.name)}</b><small>${r.mins} · ${r.steps.length} steps</small></button>`).join('')}
      <div class="sx-lbl">Steps in this route</div>
      <ol class="sx-steps">${steps().map((s, i) => `<li><button data-sx="step" data-v="${i}" class="${i === ST.i ? 'on' : ''}"><span>${String(CH[s.ch].n).padStart(2, '0')}</span>${X.esc(s.t || CH[s.ch].title)}</button></li>`).join('')}</ol>
      <div class="sx-lbl">Keyboard</div><div class="sx-keys">← → previous / next · 1-9 screens · C chapters · Esc close</div>`;
    p.classList.add('on'); p.querySelector('button').focus();
  } else p.classList.remove('on');
}
function renderResume() {
  const r = $('#sxresume'); if (!r) return;
  r.innerHTML = !ST.active && localStorage.getItem('s27.story') ? `<button class="pill sx-resume" data-sx="resume" title="Return to the Leadership Story where you left it">▶ Resume story · ${String(CH[steps()[ST.i].ch].n).padStart(2, '0')}</button>` : '';
  r.onclick = onBarClick;
}
function renderBar() {
  renderResume();
  const s = steps()[ST.i], c = CH[s.ch], scr = stepScreens(s), N = steps().length;
  const bar = $('#storybar');
  bar.innerHTML = `
   <div class="sx-top">
     <button class="sx-b" data-sx="panel" aria-label="Chapters and routes (C)">☰ Chapters</button>
     <span class="sx-route-n">${X.esc(ROUTES[ST.route].name)} · ${ROUTES[ST.route].mins}</span>
     <div class="sx-prog" role="progressbar" aria-valuemin="1" aria-valuemax="${N}" aria-valuenow="${ST.i + 1}" aria-label="Story progress">${steps().map((x, i) => `<button data-sx="step" data-v="${i}" class="${i < ST.i ? 'done' : i === ST.i ? 'on' : ''}" title="${X.esc(x.t || CH[x.ch].title)}" aria-label="Step ${i + 1}: ${X.esc(x.t || CH[x.ch].title)}"></button>`).join('')}</div>
     <span class="sx-count">Step ${ST.i + 1} / ${N}</span>
     <button class="sx-b" data-sx="prev" ${ST.i === 0 ? 'disabled' : ''} aria-label="Previous step">← Previous</button>
     <button class="sx-b gold" data-sx="next" ${ST.i === N - 1 ? 'disabled' : ''} aria-label="Next step">Next →</button>
     <button class="sx-b" data-sx="restart" title="Restart the story">↺ Restart</button>
     <button class="sx-b" data-sx="full" title="Full-screen presentation" aria-label="Full-screen presentation">⛶</button>
     <button class="sx-b" data-sx="explore" title="Open this screen in Explore the Platform">Explore platform ↗</button>
   </div>
   <div class="sx-head">
     <div class="sx-num">${String(c.n).padStart(2, '0')}</div>
     <div class="sx-tt"><div class="sx-grp">Chapter ${c.n} of 11 · ${X.esc(c.group)}${s.t ? ` · ${X.esc(s.t)}` : ''}</div><h2>${X.esc(c.title)}</h2><p class="sx-q">${X.esc(c.q)}</p></div>
     <button class="sx-b sx-fold" data-sx="fold" aria-expanded="${ST.open}">${ST.open ? 'Hide narration ▴' : 'Show narration ▾'}</button>
   </div>
   ${ST.open ? `<div class="sx-body">
     <div class="sx-narr">${TAG('EXPLANATION')}
       ${s.note ? `<p><b>${X.esc(s.note)}</b></p>` : ''}
       <p><b>Why it matters.</b> ${X.esc(c.why)}</p>
       <details><summary>What the tool calculates · what it means · what follows</summary>
         ${GIF[c.n] ? `<img loading="lazy" src="/media/${GIF[c.n]}" alt="Recording of the ${X.esc(c.screens[0][1])} screen in use">` : ''}
         <p><b>Calculates or displays:</b> ${X.esc(c.calc)}</p><p><b>What the result means:</b> ${X.esc(c.means)}</p><p><b>Next question:</b> ${X.esc(c.next)}</p></details></div>
     <div class="sx-live">${TAG('LIVE ENGINE OUTPUT', 'LIVE ENGINE OUTPUT')}<div class="sx-chips" id="sxlive"><span class="muted small">reading the engine…</span></div></div>
   </div>` : ''}
   <div class="sx-screens" role="tablist" aria-label="Screens in this chapter">${scr.map(([k, l], i) => `<button role="tab" aria-selected="${i === ST.sc}" class="${i === ST.sc ? 'on' : ''}" data-sx="screen" data-v="${i}"><span>${i + 1}</span>${X.esc(l)}</button>`).join('')}</div>`;
  if (ST.open) refreshLive();
}
function refreshLive() {
  const c = CH[steps()[ST.i].ch]; if (!ST.open || !$('#sxlive')) return;
  live(c).then(h => { const el = $('#sxlive'); if (el) el.innerHTML = h; }).catch(err => { const el = $('#sxlive'); if (el) el.innerHTML = `<span class="sx-tag UNAVAILABLE">UNAVAILABLE</span> <span class="small">the engine did not respond (${X.esc(err.message.slice(0, 80))})</span>`; });
}

// live figures for the bar: read from engine output only
const chip = (label, value, cls, refId) => `<div class="sx-chip"><small>${label}</small><b>${refId ? X.ref(refId, value) : value}</b>${TAG(cls)}</div>`;
async function live(c) {
  const { S, fmt } = X; const s = S.cur || await X.ensureBase(); const b = s.baseline, f = s.future;
  const days = Math.ceil((new Date(s.feasibility.deadline + 'T23:59:59') - new Date()) / 864e5);
  const st = s.compliance.map(m => `<span class="mchip st-${m.status}" title="${X.esc(m.id + ' ' + m.status + ': ' + m.value)}">${m.id}</span>`).join(' ');
  switch (c.n) {
    case 1: return chip('Employees in scope', fmt.int(b.employees), 'CALCULATED', 'ORG-01') + chip('Deepest layer today', b.max_layer, 'CALCULATED', 'ORG-01') + chip('Below layer 7 today', fmt.pct(b.employees_below_7 / b.employees), 'CALCULATED', 'ORG-01') + chip('Average span today', fmt.f2(b.avg_span), 'CALCULATED', 'ORG-03') + chip('Days to deadline', fmt.int(days), 'CALCULATED');
    case 2: { const e = S.evid || (S.evid = await X.api('/api/evidence')); const tags = {}; e.assumptions.forEach(a => tags[a.tag] = (tags[a.tag] || 0) + 1);
      const unres = e.facts.filter(x => x.status === 'UNRESOLVED').length;
      return chip('Facts verified', `${e.facts.filter(x => x.status === 'VERIFIED').length} / ${e.facts.length}`, 'CALCULATED') + Object.entries(tags).map(([k, v]) => chip(`Register · ${k}`, v, 'ASSUMPTION')).join('') + chip('Unresolved facts', unres, 'CALCULATED') + chip('Registered calculations', e.calcs.length, 'CALCULATED'); }
    case 3: return chip('Managers today', fmt.int(b.managers), 'CALCULATED', 'ORG-02') + chip('Manager share', fmt.pct(b.manager_share), 'CALCULATED') + chip('Average span', fmt.f2(b.avg_span), 'CALCULATED', 'ORG-03') + chip('Manager cost', fmt.usd(s.manager_cost.baseline), 'CALCULATED', 'FIN-10') + chip('Layers deep', b.max_layer, 'CALCULATED', 'ORG-01');
    case 4: return chip('Mandates (current scenario)', st, 'CALCULATED') + chip('Max layer after', f.max_layer, 'CALCULATED', 'ORG-01') + chip('Average span after', fmt.f2(f.avg_span), 'CALCULATED', 'ORG-03') + chip('Manager cost cut', fmt.pct(s.manager_cost.reduction_pct), 'CALCULATED', 'FIN-10') + chip('Scenario', X.esc(S.curId || s.scenario_hash), 'CALCULATED');
    case 5: { const d = S.strat || (S.strat = await X.api('/api/strategy')); const r = d.recommendation;
      return chip('Model top score', `${r.recommended} · ${X.esc(r.name)}`, 'CALCULATED') + chip('Proposed', `${r.proposal.option} · ${X.esc(r.proposal.name)}`, 'JUDGEMENT') + chip('Options on Pareto frontier', d.frontier.points.filter(p => p.pareto).map(p => p.key).join(', '), 'CALCULATED') + chip('Options failing a mandate', d.frontier.points.filter(p => p.fails.length).map(p => `${p.key} (${p.fails.join(',')})`).join(', ') || 'none', 'CALCULATED'); }
    case 6: return chip('5-yr NPV', fmt.usd(s.finance.npv_5yr), 'CALCULATED', 'FIN-11') + chip('NPV P10-P90', `${fmt.usd(s.monte_carlo.npv.P10)} – ${fmt.usd(s.monte_carlo.npv.P90)}`, 'CALCULATED', 'FIN-11') + chip('Run-rate cash Dec 2027', fmt.usd(s.finance.run_rate_cash_dec2027), 'CALCULATED', 'FIN-08') + chip('One-time cost', fmt.usd(s.finance.one_time_cost), 'CALCULATED', 'FIN-05') + chip('Payback', X.esc(s.finance.payback_month), 'CALCULATED');
    case 7: { const p = s.people; return chip('Roles removed', fmt.int(p.displaced), 'CALCULATED', 'PPL-02') + chip('Redeployed', fmt.int(p.redeployed), 'CALCULATED', 'PPL-02') + chip('Voluntary exits', fmt.int(p.voluntary_exits), 'CALCULATED', 'PPL-02') + chip('Involuntary exits', fmt.int(p.involuntary_exits), 'CALCULATED', 'PPL-02') + chip('People with a new manager', fmt.int(p.reassigned), 'CALCULATED'); }
    case 8: { const A = approvals(s, S.curOv); return chip('Approvals required', A.length, 'CALCULATED') + chip('Schedule buffer', `${s.feasibility.buffer_weeks} weeks`, 'CALCULATED', 'DQ-02') + chip('High risks', s.risks.filter(r => r.level === 'High').length, 'CALCULATED') + chip('Sites needing state WARN notice', fmt.int(s.legal.sites_ca_warn + s.legal.sites_ny_warn), 'CALCULATED') + chip('Fairness/legal screen', 'not a legal determination', 'JUDGEMENT'); }
    case 9: return chip('Assistant', X.esc(S.meta.provider.active), S.meta.provider.model !== 'none' ? 'CALCULATED' : 'CALCULATED') + chip('Numbers come from', 'deterministic engine', 'CALCULATED') + chip('Engine', X.esc(s.model_version), 'CALCULATED');
    case 10: { const d = S.meta.decision; return chip('Proposed option', `${d.option} · ${X.esc(d.name)}`, 'JUDGEMENT') + chip('Status', 'PROPOSED, not approved', 'JUDGEMENT') + chip('Conditions derived', approvals(s, S.curOv).length, 'CALCULATED'); }
    case 11: return chip('Engine version', X.esc(s.model_version), 'CALCULATED') + chip('Parameter version', X.esc(s.param_version), 'CALCULATED') + chip('Scenario hash', X.esc(s.scenario_hash), 'CALCULATED') + chip('Live telemetry', 'measured only', 'CALCULATED');
  }
  return '';
}

// ------------------------------------------------------------------ approvals derived from engine output (rule-based, shown with its rule)
export function approvals(s, ov = {}) {
  const A = [], M = X.S.meta;
  s.compliance.forEach(m => {
    if (m.status === 'CONDITIONAL') A.push({ id: 'AP-' + m.id, what: `Accept ${m.id} as conditional`, why: m.value, owner: 'Board / Operating Committee', rule: 'a mandate whose status is CONDITIONAL' });
    if (m.status === 'FAIL') A.push({ id: 'AP-' + m.id, what: `${m.id} fails: waiver or plan change required`, why: m.value, owner: 'Board', rule: 'a mandate whose status is FAIL', fail: true });
  });
  activeExceptions(ov).forEach(e => A.push({ id: e.exception_id, what: `Exception ${e.exception_id} · ${e.unit}: ${e.rule}`, why: `${e.justification} Review ${e.review}, expires ${e.expires}.`, owner: e.approver, rule: 'an exception active in the scenario' }));
  const L = s.legal;
  if (L.sites_ca_warn + L.sites_ny_warn + L.sites_federal_warn > 0) A.push({ id: 'AP-WARN', what: 'Notice plan for WARN sites', why: `${L.sites_federal_warn} federal, ${L.sites_ca_warn} California, ${L.sites_ny_warn} New York sites; ${L.latest_notice_for_2027_exit ? 'latest notice for a 2027 exit: ' + L.latest_notice_for_2027_exit : ''}`, owner: 'General Counsel', rule: 'any site over a WARN threshold' });
  if (L.uk_consultations > 0) A.push({ id: 'AP-UK', what: 'Collective consultation', why: `${L.uk_consultations} UK consultations`, owner: 'General Counsel', rule: 'UK consultation threshold met' });
  if (s.risks.some(r => /counsel/i.test(r.detail))) A.push({ id: 'AP-FAIR', what: 'Counsel review of the adverse-impact screen before notices', why: s.risks.filter(r => /counsel/i.test(r.detail)).map(r => r.risk).join('; '), owner: 'General Counsel', rule: 'a risk flag that requires counsel review' });
  if (s.feasibility.buffer_weeks < 4) A.push({ id: 'AP-TIME', what: s.feasibility.feasible ? 'Accept a schedule buffer under 4 weeks' : 'Timeline misses the deadline: re-plan or waiver', why: `exits complete ${s.feasibility.exits_complete}; buffer ${s.feasibility.buffer_weeks} weeks`, owner: 'Programme sponsor', rule: 'critical-path buffer below 4 weeks', fail: !s.feasibility.feasible });
  if (s.attrition.retention_cost > 0) A.push({ id: 'AP-RET', what: 'Retention budget', why: X.fmt.usd(s.attrition.retention_cost), owner: 'Finance', rule: 'a retention budget in the scenario' });
  return A;
}
function activeExceptions(ov) {
  return (X.S.meta.exceptions || []).filter(e => Object.entries(e.params).every(([k, v]) => Array.isArray(v) ? v.every(x => (ov[k] || []).includes(x)) : ov[k] === v));
}

// ------------------------------------------------------------------ live change summary (critical requirement)
const DIFF = [
  ['Manager cost reduction', s => s.manager_cost.reduction_pct, 'pct', 1, 'FIN-10'], ['Average span', s => s.future.avg_span, 'f2', 1, 'ORG-03'], ['Max layer', s => s.future.max_layer, 'int', -1, 'ORG-01'],
  ['Managers after', s => s.future.managers, 'int', 0, 'ORG-02'], ['Roles removed', s => s.people.displaced, 'int', 0, 'PPL-02'], ['Redeployed', s => s.people.redeployed, 'int', 1, 'PPL-02'],
  ['Involuntary exits', s => s.people.involuntary_exits, 'int', -1, 'PPL-02'], ['Voluntary exits', s => s.people.voluntary_exits, 'int', 0, 'PPL-02'],
  ['5-yr NPV', s => s.finance.npv_5yr, 'usd', 1, 'FIN-11'], ['NPV P10 (downside)', s => s.monte_carlo.npv.P10, 'usd', 1, 'FIN-11'], ['2027 in-year net', s => s.finance.in_year_2027_net, 'usd', 1, 'FIN-08'],
  ['Run-rate cash Dec 2027', s => s.finance.run_rate_cash_dec2027, 'usd', 1, 'FIN-08'], ['One-time cost', s => s.finance.one_time_cost, 'usd', -1, 'FIN-05'], ['Severance', s => s.finance.severance, 'usd', -1, 'FIN-05'],
  ['Schedule buffer (weeks)', s => s.feasibility.buffer_weeks, 'f1', 1, 'DQ-02'], ['Extra regretted departures', s => s.attrition.expected_extra_regretted, 'int', -1], ['Exits aged 40+', s => s.legal.owbpa_40plus_exits, 'int', -1],
];
const F = (v, f) => f === 'f1' ? (+v).toFixed(1) : X.fmt[f](v);
const dF = (d, f) => (d > 0 ? '+' : d < 0 ? '−' : '±') + (f === 'pct' ? (Math.abs(d) * 100).toFixed(1) + ' pts' : f === 'usd' ? X.fmt.usd(Math.abs(d)) : f === 'int' ? X.fmt.int(Math.abs(d)) : Math.abs(d).toFixed(f === 'f1' ? 1 : 2));
export function changeSummary(prev, next, prevOv = {}, nextOv = {}) {
  const lev = Object.fromEntries((X.LEVERS || []).map(l => [l[0], l]));
  const keys = [...new Set([...Object.keys(prevOv), ...Object.keys(nextOv)])].filter(k => JSON.stringify(prevOv[k]) !== JSON.stringify(nextOv[k]));
  const pv = (k, v) => v === undefined ? `default (${lev[k] ? X.fmt[lev[k][5]](X.S.meta.params[k]) : X.esc(JSON.stringify(X.S.meta.params[k] ?? '-'))})` : lev[k] ? X.fmt[lev[k][5]](v) : X.esc(JSON.stringify(v));
  const inputs = keys.map(k => ({ k, label: lev[k] ? lev[k][1] : k, a: pv(k, prevOv[k]), b: pv(k, nextOv[k]) }));
  const rows = DIFF.map(([l, g, f, dir, ref]) => { let a, b; try { a = g(prev); b = g(next); } catch (e) { return { l, na: true }; } let d = b - a; if (Math.abs(d) < ({ pct: 5e-4, f2: 5e-3, f1: 5e-2, int: 0.5, usd: 5e5 }[f] || 0)) d = 0; return { l, a, b, d, f, dir, ref, tone: d === 0 || dir === 0 ? 0 : Math.sign(d) * dir }; });
  const mand = next.compliance.map(m => ({ id: m.id, a: (prev.compliance.find(x => x.id === m.id) || {}).status, b: m.status })).filter(m => m.a !== m.b);
  const rk = r => r.risk, ra = new Set(prev.risks.map(rk)), rb = new Set(next.risks.map(rk));
  const ap = approvals(prev, prevOv).map(a => a.id), bp = approvals(next, nextOv);
  return { inputs, rows, mand, newRisks: next.risks.filter(r => !ra.has(r.risk)), goneRisks: prev.risks.filter(r => !rb.has(r.risk)),
    newAppr: bp.filter(a => !ap.includes(a.id)), goneAppr: approvals(prev, prevOv).filter(a => !bp.some(b => b.id === a.id)), allAppr: bp, unchanged: rows.every(r => r.na || r.d === 0) };
}
export function changeHTML(c, compact) {
  const { esc } = X;
  const imp = c.rows.filter(r => !r.na && r.tone > 0), det = c.rows.filter(r => !r.na && r.tone < 0), neu = c.rows.filter(r => !r.na && r.tone === 0 && r.d !== 0);
  const li = r => `<li>${r.ref ? X.ref(r.ref, esc(r.l)) : esc(r.l)}: ${F(r.a, r.f)} → <b>${F(r.b, r.f)}</b> <span class="small">(${dF(r.d, r.f)})</span></li>`;
  const na = c.rows.filter(r => r.na);
  return `<div class="sx-chg">
    <div class="sx-cg"><h4>Input changed ${TAG('ASSUMPTION')}</h4>${c.inputs.length ? `<ul>${c.inputs.map(i => `<li>${esc(i.label)}: ${i.a} → <b>${i.b}</b></li>`).join('')}</ul>` : '<p class="small">No input differs from the previous run (re-run of the same scenario).</p>'}
      <p class="small">Recalculated by a full engine run ${TAG('CALCULATED')}: organisation design, mandates, cost, workforce, finance, Monte Carlo, timeline, legal and fairness screens.</p></div>
    <div class="sx-cg good"><h4>Improved</h4>${imp.length ? `<ul>${imp.map(li).join('')}</ul>` : '<p class="small">nothing</p>'}</div>
    <div class="sx-cg bad"><h4>Deteriorated</h4>${det.length ? `<ul>${det.map(li).join('')}</ul>` : '<p class="small">nothing</p>'}</div>
    ${compact ? '' : `<div class="sx-cg"><h4>Changed, no direction</h4>${neu.length ? `<ul>${neu.map(li).join('')}</ul>` : '<p class="small">nothing</p>'}</div>`}
    <div class="sx-cg"><h4>Mandates that changed</h4>${c.mand.length ? `<ul>${c.mand.map(m => `<li>${m.id}: ${m.a || '-'} → <b class="st-${m.b}">${m.b}</b></li>`).join('')}</ul>` : '<p class="small">no mandate status changed</p>'}</div>
    <div class="sx-cg"><h4>Risks</h4>${c.newRisks.length ? `<ul>${c.newRisks.map(r => `<li>new · <b>${esc(r.level)}</b>: ${esc(r.risk)}</li>`).join('')}</ul>` : '<p class="small">no new risk flag</p>'}${c.goneRisks.length ? `<ul>${c.goneRisks.map(r => `<li>cleared: ${esc(r.risk)}</li>`).join('')}</ul>` : ''}</div>
    <div class="sx-cg"><h4>Approvals now required</h4>${c.newAppr.length ? `<ul>${c.newAppr.map(a => `<li><b>${esc(a.what)}</b> · ${esc(a.owner)}</li>`).join('')}</ul>` : '<p class="small">no new approval</p>'}${c.goneAppr.length ? `<ul>${c.goneAppr.map(a => `<li>no longer needed: ${esc(a.what)}</li>`).join('')}</ul>` : ''}<p class="small muted">${c.allAppr.length} in total. Derived by rule from engine outputs; not a governance determination.</p></div>
    ${na.length ? `<div class="sx-cg"><h4>Unavailable</h4><p class="small">${na.map(r => esc(r.l)).join(', ')}: not returned by the engine for this run ${TAG('UNAVAILABLE')}</p></div>` : ''}
  </div>`;
}
function showChange(d) {
  if (!d.prev || !d.next) return;
  const c = changeSummary(d.prev, d.next, d.prevOv, d.nextOv);
  X.S.lastChange = c;
  if (X.S.page === 'change' || /\/change$/.test(location.hash) || (ST.active && stepScreens(steps()[ST.i])[ST.sc][0] === 'change')) return; // that page shows it inline
  const el = $('#sxchange');
  el.innerHTML = `<div class="sx-ph"><b>What changed · scenario ${X.esc(d.id || '')}</b><button class="sx-b" data-sx="closechg" aria-label="Close change summary">✕</button></div>${changeHTML(c, true)}`;
  el.classList.add('on');
}

// ------------------------------------------------------------------ story-native pages (read engine outputs; registered as normal platform pages)
function definePages() {
  const { R, S, api, fmt, esc, ref, spin, plot } = X;
  const view = () => $('#view');
  const cls = c => TAG(c);

  // 01 Executive brief
  R.brief = async () => {
    view().innerHTML = `<div class="card">${spin('Reading the baseline and the mandates')}</div>`;
    const [s, ag, d] = await Promise.all([S.cur || X.ensureBase(), api('/api/session/agenda'), S.strat || api('/api/strategy').then(x => (S.strat = x))]);
    const b = s.baseline, days = Math.ceil((new Date(s.feasibility.deadline + 'T23:59:59') - new Date()) / 864e5), below = b.employees_below_7 / b.employees;
    view().innerHTML = `
     <section class="sx-hero"><div class="sx-kick">Chapter 01 · The decision in front of us ${cls('CALCULATED')}</div>
       <h1>${fmt.pct(below)} of ${fmt.int(b.employees)} people sit below layer 7 today.<br>The board wants none by ${dt(s.feasibility.deadline)}, with people-manager cost down ${fmt.pct(s.params.cost_target)}.</h1>
       <p>Today the organisation is ${b.max_layer} layers deep with an average span of ${fmt.f2(b.avg_span)}; ${fmt.int(b.managers)} people managers cost ${ref('FIN-10', fmt.usd(s.manager_cost.baseline))} a year. ${fmt.int(days)} days remain.</p></section>
     <h3 class="sx-h">The five mandates · status in the active scenario</h3>
     <div class="sx-mand">${s.compliance.map(m => `<div class="card"><div class="row"><b>${m.id}</b><span class="pill ${m.status === 'PASS' ? 'ok' : m.status === 'FAIL' ? 'bad' : 'warn'}">${m.status}</span></div><div class="sx-mt">${esc(m.target)}</div><div class="small muted">${esc(m.value)}</div></div>`).join('')}</div>
     <div class="grid g2" style="margin-top:14px">
       <div class="card"><h3>The tensions ${cls('CALCULATED')}</h3><ul class="bul">${d.tensions.map(t => `<li><b>${esc(t.title)}</b><div class="small muted">${esc(t.conflict)}</div></li>`).join('')}</ul></div>
       <div class="card"><h3>Decisions leadership must make ${cls('JUDGEMENT')}</h3><ol class="bul">${ag.segments.map(g => `<li>${esc(g.decision)}</li>`).join('')}</ol><div class="small muted">From the leadership session agenda.</div></div></div>`;
  };

  // 02 Provenance summary
  R.facts = async () => {
    view().innerHTML = `<div class="card">${spin('Loading the evidence base')}</div>`;
    const e = S.evid || (S.evid = await api('/api/evidence'));
    const by = {}; e.assumptions.forEach(a => (by[a.tag] = by[a.tag] || []).push(a));
    const fst = {}; e.facts.forEach(f => fst[f.status] = (fst[f.status] || 0) + 1);
    const EXPL = { Researched: 'found in a public source and cited', Given: 'supplied by the case', Derived: 'calculated from other inputs', Assumed: 'a stated assumption; change it in the scenario levers' };
    view().innerHTML = `<div class="grid g4">${Object.entries(by).map(([t, a]) => `<div class="card kpi"><h3>${esc(t)}</h3><div class="v">${a.length}</div><div class="s">${esc(EXPL[t] || '')}</div></div>`).join('')}</div>
     <div class="grid g2" style="margin-top:14px"><div class="card"><h3>Facts by verification status ${cls('CALCULATED')}</h3><table>${Object.entries(fst).map(([k, v]) => `<tr><td><span class="pill ${k === 'VERIFIED' ? 'ok' : k === 'UNRESOLVED' ? 'bad' : 'warn'}">${esc(k)}</span></td><td>${v}</td></tr>`).join('')}</table>
       <h3 style="margin-top:12px">Unresolved · not used as facts</h3>${e.facts.filter(f => f.status === 'UNRESOLVED').map(f => `<div class="small">${ref(f.fact_id)} ${esc(f.claim)}</div>`).join('') || '<div class="small muted">none</div>'}</div>
      <div class="card"><h3>Modelled · registered calculations</h3><div class="small muted">Click an id to open its formula, inputs and lineage.</div><div style="max-height:300px;overflow:auto"><table>${e.calcs.map(c => `<tr><td>${ref(c.id)}</td><td>${esc(c.name)}</td><td class="small muted">${esc(c.formula).slice(0, 90)}</td></tr>`).join('')}</table></div></div></div>
     <div class="card" style="margin-top:14px"><h3>Assumption register</h3><div style="max-height:360px;overflow:auto"><table><tr><th>Id</th><th>Assumption</th><th>Value</th><th>Tag</th><th>Source</th><th>Sensitivity</th></tr>${e.assumptions.map(a => `<tr><td>${ref(a.id)}</td><td>${esc(a.name)}</td><td>${esc(a.value)} ${esc(a.unit || '')}</td><td><span class="sx-tag ${a.tag === 'Assumed' ? 'ASSUMPTION' : 'CALCULATED'}">${esc(a.tag)}</span></td><td class="small">${esc(a.source)}</td><td class="small">${esc(a.sensitivity)}</td></tr>`).join('')}</table></div></div>`;
  };

  // 04 Live assumption change
  const CL = ['cost_target', 'avg_span_target', 'redeploy_rate', 'att_mgr', 'implementation_delay_weeks', 'ai_adoption', 'discount_rate'];
  R.change = async () => {
    const p = S.meta.params, ov = S.curOv || {}, L = X.LEVERS.filter(l => CL.includes(l[0]));
    view().innerHTML = `<div class="grid g3">
      <div class="card"><h3>Change an assumption ${cls('ASSUMPTION')}</h3>
        ${L.map(([k, l, a, b, st, f]) => { const v = ov[k] ?? p[k]; return `<label class="sx-lev"><span>${esc(l)} <b id="cv_${k}">${fmt[f](v)}</b> <small class="muted">default ${fmt[f](p[k])}</small></span><input type="range" min="${a}" max="${b}" step="${st}" value="${v}" data-k="${k}" data-f="${f}" aria-label="${esc(l)}"></label>`; }).join('')}
        <div class="small" style="margin:8px 0 4px">Exceptions requested</div><div class="small">${S.meta.exceptions.map(e => `<label title="${esc(e.unit + ': ' + e.rule)}" style="margin-right:8px"><input type="checkbox" data-ex="${e.exception_id}" ${activeExceptions(ov).some(x => x.exception_id === e.exception_id) ? 'checked' : ''}> ${e.exception_id} ${esc(e.unit)}</label>`).join('')}</div>
        <div class="row" style="margin-top:10px"><button class="btn" id="cgo">Recalculate with the engine</button><button class="btn ghost" id="creset">Reset to the proposal</button></div>
        <div class="small muted" style="margin-top:6px">Each run is a full engine run on the synthetic roster (several seconds). The previous scenario is kept for the comparison.</div></div>
      <div style="grid-column:span 2"><div class="grid g4" id="ck"></div>
        <div class="card" style="margin-top:12px"><h3>What changed</h3><div id="cchg"><p class="small muted">Move a lever and recalculate. The summary compares the new run with the previous one.</p></div></div>
        <div class="grid g2" style="margin-top:12px"><div class="card"><h3>Layer distribution · employees by layer</h3><div id="clay" class="chart"></div></div><div class="card"><h3>Span distribution · managers by direct reports</h3><div id="cspan" class="chart"></div></div></div></div></div>`;
    view().querySelectorAll('[data-k]').forEach(sl => sl.oninput = () => $('#cv_' + sl.dataset.k).textContent = fmt[sl.dataset.f](+sl.value));
    const draw = s => {
      X.kpis(s, $('#ck'));
      const lb = s.layer_dist.baseline, lf = s.layer_dist.future, ks = [...new Set([...Object.keys(lb), ...Object.keys(lf)])].map(Number).sort((a, b) => a - b);
      plot('clay', [{ type: 'bar', name: 'today', x: ks, y: ks.map(k => lb[k] || 0), marker: { color: '#94a3b8' } }, { type: 'bar', name: 'scenario', x: ks, y: ks.map(k => lf[k] || 0), marker: { color: '#c9a86a' } }],
        { barmode: 'group', xaxis: { title: 'layer', dtick: 1 }, yaxis: { title: 'employees' }, shapes: [{ type: 'line', x0: s.params.max_layer + .5, x1: s.params.max_layer + .5, yref: 'paper', y0: 0, y1: 1, line: { color: '#f87171', dash: 'dot' } }] }, { calc: ['ORG-01'], note: 'dotted line = layer limit' });
      const sb = s.span_hist.baseline, sf = s.span_hist.future, ss = [...new Set([...Object.keys(sb), ...Object.keys(sf)])].map(Number).sort((a, b) => a - b).filter(k => k <= 30);
      plot('cspan', [{ type: 'bar', name: 'today', x: ss, y: ss.map(k => sb[k] || 0), marker: { color: '#94a3b8' } }, { type: 'bar', name: 'scenario', x: ss, y: ss.map(k => sf[k] || 0), marker: { color: '#c9a86a' } }],
        { barmode: 'group', xaxis: { title: 'direct reports (≤30 shown)' }, yaxis: { title: 'managers' } }, { calc: ['ORG-02'] });
    };
    const collect = () => { const o = { ...(S.ref || {}) }; view().querySelectorAll('[data-k]').forEach(sl => { const v = +sl.value; if (Math.abs(v - p[sl.dataset.k]) > 1e-9) o[sl.dataset.k] = v; else delete o[sl.dataset.k]; });
      // exceptions: start from the proposal's levers, then apply the boxes
      S.meta.exceptions.forEach(e => Object.keys(e.params).forEach(k => { if (!(S.ref || {})[k]) delete o[k]; }));
      return X.expand({ ...o, __exceptions: [...view().querySelectorAll('[data-ex]:checked')].map(x => x.dataset.ex) }); };
    const runIt = async o => { const btn = $('#cgo'); btn.disabled = true; $('#cchg').innerHTML = spin('Full engine run'); try {
        const prev = S.cur, prevOv = S.curOv; const r = await X.runScenario(o, 'Story live change'); if (!$('#cchg')) return;
        draw(r.summary); $('#cchg').innerHTML = prev ? changeHTML(changeSummary(prev, r.summary, prevOv, o)) : '';
      } catch (err) { $('#cchg').innerHTML = `${TAG('UNAVAILABLE')} The engine did not return a result: ${esc(err.message.slice(0, 200))}. Nothing was recalculated.`; } finally { if ($('#cgo')) btn.disabled = false; } };
    $('#cgo').onclick = () => runIt(collect());
    $('#creset').onclick = () => runIt({ ...(S.ref || {}) }).then(() => R.change());
    const s = S.cur || await X.ensureBase(); draw(s);
    if (S.lastChange) $('#cchg').innerHTML = `<div class="small muted">Last change in this session:</div>` + changeHTML(S.lastChange);
  };

  // 05 Trade-offs and recommendation reconciliation
  R.tradeoffs = async () => {
    view().innerHTML = `<div class="card">${spin('Running all five options through the engine')}</div>`;
    const d = S.strat || (S.strat = await api('/api/strategy'));
    const O = d.options, keys = (Array.isArray(O) ? O : Object.values(O)).map(o => o.key);
    const opt = k => (Array.isArray(O) ? O.find(o => o.key === k) : O[k]);
    const runs = S.optRuns || (S.optRuns = Object.fromEntries(await Promise.all(keys.map(async k => [k, (await api('/api/run', { overrides: opt(k).overrides, name: 'Option ' + k })).summary]))));
    const P = Object.fromEntries(d.frontier.points.map(p => [p.key, p])), rec = d.recommendation, prop = rec.proposal.option, dec = S.meta.decision;
    const met = s => s.compliance.map(m => `<span class="mchip st-${m.status}" title="${esc(m.id + ': ' + m.value)}">${m.id}</span>`).join(' ');
    const rows = [['5-yr NPV', k => P[k].x_value, 'usd', 1, 'FIN-11'], ['NPV P10 – P90', null], ['Run-rate cash Dec 2027', k => runs[k].finance.run_rate_cash_dec2027, 'usd', 1, 'FIN-08'], ['One-time cost', k => runs[k].finance.one_time_cost, 'usd', -1, 'FIN-05'],
      ['Involuntary exits', k => runs[k].people.involuntary_exits, 'int', -1, 'PPL-02'], ['Redeployed', k => runs[k].people.redeployed, 'int', 1, 'PPL-02'], ['Risk index', k => P[k].y_risk, 'int', -1], ['Exits complete', k => runs[k].feasibility.exits_complete, 'txt', 0, 'DQ-02'], ['Weighted score', k => P[k].score, 'f2', 1]];
    const cell = (r, k) => r[1] == null ? `${fmt.usd(P[k].p10)} – ${fmt.usd(P[k].p90)}` : r[2] === 'txt' ? esc(r[1](k)) : fmt[r[2]](r[1](k));
    const delta = (r, k) => { if (!r[1] || r[2] === 'txt' || k === prop) return ''; const v = r[1](k) - r[1](prop); if (Math.abs(v) < 1e-9) return ''; const good = Math.sign(v) * r[3] > 0; return `<div class="small ${good ? 'met' : 'notmet'}">${dF(v, r[2])} vs ${prop}</div>`; };
    const top = rec.recommended, dn = P[top].x_value - P[prop].x_value, de = runs[top].people.involuntary_exits - runs[prop].people.involuntary_exits;
    view().innerHTML = `
     <div class="grid g2"><div class="card reco"><h3>Proposed: option ${esc(prop)} · ${esc(rec.proposal.name)} ${cls('JUDGEMENT')}</h3><div class="small">${esc(dec.status)}</div><ul class="bul">${dec.why.map(w => `<li>${esc(w)}</li>`).join('')}</ul><div class="small muted">From the canonical decision record (${esc(dec.memo)}). Not computed by the ranking.</div></div>
      <div class="card"><h3>Why the top score is not automatically the decision ${cls('CALCULATED')}</h3>
       <p>Highest weighted score: <b>${esc(top)} · ${esc(rec.name)}</b> (${fmt.f2(rec.score)}). ${esc(rec.label)}.</p>
       <p>Choosing ${esc(prop)} instead of ${esc(top)} gives up <b>${fmt.usd(dn)}</b> of 5-year NPV and avoids <b>${fmt.int(de)}</b> involuntary exits: about <b>${de > 0 ? '$' + (dn / de / 1e6).toFixed(2) + 'm' : 'n/a'}</b> per avoided involuntary exit.</p>
       <table class="small"><tr><th>Weighting</th><th>Top option</th></tr>${Object.entries(dec.model_top || {}).map(([w, k]) => `<tr><td>${esc(w)}</td><td><b>${esc(k)}</b></td></tr>`).join('')}</table>
       <div class="small muted" style="margin-top:6px">${esc(dec.basis)}</div></div></div>
     <div class="card" style="margin-top:14px"><h3>All five options · same engine, same baseline ${cls('CALCULATED')}</h3><div style="overflow:auto"><table class="sx-opt"><tr><th></th>${keys.map(k => `<th class="${k === prop ? 'sx-prop' : ''}">${k} · ${esc(opt(k).name)}${k === prop ? '<div class="small">proposed</div>' : k === top ? '<div class="small">top score</div>' : ''}</th>`).join('')}</tr>
       <tr><td>Mandates</td>${keys.map(k => `<td>${met(runs[k])}</td>`).join('')}</tr>
       ${rows.map(r => `<tr><td>${r[4] ? ref(r[4], r[0]) : r[0]}</td>${keys.map(k => `<td class="${k === prop ? 'sx-prop' : ''}">${cell(r, k)}${delta(r, k)}</td>`).join('')}</tr>`).join('')}
       <tr><td>Pareto-efficient</td>${keys.map(k => `<td>${P[k].pareto ? 'yes' : 'dominated by ' + esc(P[k].dominated_by.join(', '))}</td>`).join('')}</tr></table></div>
       <div class="small muted" style="margin-top:6px">Green / red deltas compare each option with the proposal. Each option is a full engine run of its levers; the frontier NPV comes from /api/strategy.</div></div>
     <div class="card" style="margin-top:14px"><h3>Fallback</h3><p>${esc(dec.fallback)}</p><p class="small">${esc(dec.condition)}</p></div>`;
  };

  // 06 Money explained
  R.money = async () => {
    const s = S.cur || await X.ensureBase(), fi = s.finance, B = s.bridge;
    const sum = c => B.filter(x => x.category === c).reduce((a, x) => a + x.value, 0);
    const cash = sum('Realised cash'), avoid = sum('Cost avoidance'), rec = sum('Recurring cost'), one = sum('One-time cost');
    const ok = (a, b) => Math.abs(a - b) <= Math.max(1, Math.abs(b) * 1e-6);
    const checks = [['Σ realised-cash lines = run-rate cash Dec 2027', cash, fi.run_rate_cash_dec2027], ['Σ cost-avoidance lines = run-rate avoidance', avoid, fi.run_rate_avoidance_dec2027], ['Σ one-time lines = one-time cost', -one, fi.one_time_cost], ['AI run cost line = AI run-rate cost', -rec, fi.run_rate_ai_cost],
      ['Σ monthly cumulative = last cumulative', s.cashflow_monthly.reduce((a, m) => a + m.net, 0), s.cashflow_monthly[s.cashflow_monthly.length - 1].cumulative_net]];
    const card = (t, v, sub, c, r) => `<div class="card kpi"><h3>${t}</h3><div class="v">${r ? ref(r, fmt.usd(v)) : fmt.usd(v)}</div><div class="s">${sub}</div>${TAG(c)}</div>`;
    view().innerHTML = `<div class="grid g4">
      ${card('Gross recurring cash', cash, 'manager roles removed + AI non-backfill, annual run-rate Dec 2027', 'CALCULATED', 'FIN-01')}
      ${card('Net recurring cash', cash + rec, 'gross cash minus AI run cost, per year', 'CALCULATED', 'FIN-08')}
      ${card('Cost avoidance', avoid, 'external hires not needed: real, but not a budget cut', 'CALCULATED', 'FIN-04')}
      ${card('One-time cost', -one, 'severance, transition and reskilling, programme', 'CALCULATED', 'FIN-05')}
      ${card('Released capacity (NOT cash)', s.ai.capacity_value_usd_not_cash, `${fmt.int(s.ai.capacity_fte)} FTE of AI-released time; never added to savings`, 'ASSUMPTION')}
      ${card('2027 in-year net', fi.in_year_2027_net, 'cash in the 2027 calendar year after one-time costs', 'CALCULATED', 'FIN-08')}
      ${card('5-yr NPV (expected)', fi.npv_5yr, `P10 ${fmt.usd(s.monte_carlo.npv.P10)} · P50 ${fmt.usd(s.monte_carlo.npv.P50)} · P90 ${fmt.usd(s.monte_carlo.npv.P90)}`, 'CALCULATED', 'FIN-11')}
      <div class="card kpi"><h3>Payback</h3><div class="v">${esc(fi.payback_month)}</div><div class="s">first month cumulative net is positive</div>${TAG('CALCULATED')}</div></div>
     <div class="grid g2" style="margin-top:14px"><div class="card"><h3>Savings bridge by category · USD per year (one-time: total)</h3><div id="mb" class="chart"></div></div>
      <div class="card"><h3>Cumulative net cash by month · USD</h3><div id="mc" class="chart"></div></div></div>
     <div class="grid g2" style="margin-top:14px"><div class="card"><h3>What drives the uncertainty · NPV swing</h3><div id="mt" class="chart"></div></div>
      <div class="card"><h3>Reconciliation checks ${TAG('CALCULATED')}</h3><table>${checks.map(([l, a, b]) => `<tr><td>${esc(l)}</td><td>${fmt.usd(a)}</td><td>${fmt.usd(b)}</td><td>${ok(a, b) ? '<span class="pill ok">reconciles</span>' : '<span class="pill bad">does not reconcile</span>'}</td></tr>`).join('')}</table>
       <h3 style="margin-top:12px">Read this way</h3><ul class="bul small"><li><b>Gross vs net:</b> net subtracts the recurring AI run cost; one-time costs are paid once and drive payback.</li><li><b>Cash vs avoidance:</b> only realised cash counts toward the cost mandate.</li><li><b>Capacity vs cash:</b> released hours become cash only if roles are not backfilled.</li><li><b>Expected vs uncertain:</b> the P10-P90 range comes from ${fmt.int(s.monte_carlo.n)} Monte Carlo draws (seed ${s.monte_carlo.seed}).</li></ul></div></div>`;
    plot('mb', [{ type: 'bar', x: B.map(x => x.label), y: B.map(x => x.value), marker: { color: B.map(x => x.category === 'Realised cash' ? '#34d399' : x.category === 'Cost avoidance' ? '#22d3ee' : x.category === 'One-time cost' ? '#f87171' : '#fbbf24') }, text: B.map(x => x.category), textposition: 'none', hovertemplate: '%{x}<br>%{y:$,.0f}<br>%{text}<extra></extra>' }],
      { margin: { l: 70, r: 10, t: 10, b: 120 }, yaxis: { title: 'USD' } }, { calc: B.map(x => x.calc_id) });
    plot('mc', [{ type: 'scatter', mode: 'lines', x: s.cashflow_monthly.map(m => m.month), y: s.cashflow_monthly.map(m => m.cumulative_net), line: { color: '#c9a86a', width: 3 }, name: 'cumulative net' }],
      { yaxis: { title: 'USD' }, xaxis: { title: 'month' }, shapes: [{ type: 'line', xref: 'paper', x0: 0, x1: 1, y0: 0, y1: 0, line: { color: '#94a3b8', dash: 'dot' } }] }, { calc: ['FIN-08'] });
    const T = s.tornado.slice(0, 8).reverse();
    plot('mt', [{ type: 'bar', orientation: 'h', y: T.map(t => t.driver), x: T.map(t => t.low), name: 'low', marker: { color: '#f87171' } }, { type: 'bar', orientation: 'h', y: T.map(t => t.driver), x: T.map(t => t.high), name: 'high', marker: { color: '#34d399' } }],
      { barmode: 'overlay', margin: { l: 200, r: 10, t: 10, b: 40 }, xaxis: { title: 'change in 5-yr NPV, USD' } }, { calc: ['FIN-11'], note: 'one driver at a time' });
  };

  // 07 Workforce flows
  R.humanflow = async () => {
    const s = S.cur || await X.ensureBase(), p = s.people, ok = p.displaced === p.redeployed + p.voluntary_exits + p.involuntary_exits, ok2 = p.exits === p.voluntary_exits + p.involuntary_exits;
    const tr = s.bridge.find(x => x.calc_id === 'FIN-06');
    view().innerHTML = `<div class="card sx-note">Aggregate only. The system never names, ranks or selects an individual for exit; who is affected is a leadership and HR decision under counsel review.</div>
     <div class="grid g4" style="margin-top:12px">
      <div class="card kpi"><h3>Manager roles removed</h3><div class="v">${ref('PPL-02', fmt.int(p.displaced))}</div><div class="s">people in those roles</div></div>
      <div class="card kpi"><h3>Redeployed</h3><div class="v">${fmt.int(p.redeployed)}</div><div class="s">${fmt.pct(p.redeployed / p.displaced)} of displaced</div></div>
      <div class="card kpi"><h3>Voluntary exits</h3><div class="v">${fmt.int(p.voluntary_exits)}</div><div class="s">natural manager attrition before notice</div></div>
      <div class="card kpi"><h3>Involuntary exits</h3><div class="v">${fmt.int(p.involuntary_exits)}</div><div class="s">${fmt.int(s.legal.owbpa_40plus_exits)} aged 40+ · OWBPA notice rules</div></div></div>
     <div class="grid g2" style="margin-top:14px"><div class="card"><h3>Where displaced managers go · people</h3><div id="hf" class="chart"></div></div>
      <div class="card"><h3>Reconciliation ${TAG('CALCULATED')}</h3><table>
        <tr><td>Displaced = redeployed + voluntary + involuntary</td><td>${fmt.int(p.displaced)} = ${fmt.int(p.redeployed)} + ${fmt.int(p.voluntary_exits)} + ${fmt.int(p.involuntary_exits)}</td><td>${ok ? '<span class="pill ok">reconciles</span>' : '<span class="pill bad">does not reconcile</span>'}</td></tr>
        <tr><td>Exits = voluntary + involuntary</td><td>${fmt.int(p.exits)}</td><td>${ok2 ? '<span class="pill ok">reconciles</span>' : '<span class="pill bad">does not reconcile</span>'}</td></tr>
        <tr><td>Managers before → after</td><td>${fmt.int(s.baseline.managers)} → ${fmt.int(s.future.managers)}</td><td class="small muted">includes redeployed managers moving into IC roles</td></tr>
        <tr><td>People who get a new manager</td><td>${fmt.int(p.reassigned)}</td><td class="small muted">workload and transition effort</td></tr>
        <tr><td>Workforce after the programme</td><td>${fmt.int(p.workforce_after_program)}</td><td></td></tr></table>
       <h3 style="margin-top:12px">Attrition, skills and retention</h3><ul class="bul small">
        <li>Extra regretted departures expected in 12 months: <b>${fmt.int(s.attrition.expected_extra_regretted)}</b> among ${fmt.int(s.attrition.top_rated_kept)} top-rated managers kept (attrition multiplier ${s.attrition.effective_top_mult}) ${TAG('ASSUMPTION')}</li>
        <li>Transition and reskilling budget: <b>${tr ? ref(tr.calc_id, fmt.usd(-tr.value)) : '<span class="sx-tag UNAVAILABLE">UNAVAILABLE</span>'}</b></li>
        <li>Redeployment capacity: ${Object.entries(p.redeploy_info || {}).map(([k, v]) => `${esc(k.replace(/_/g, ' '))} ${typeof v === 'number' ? fmt.int(v) : esc(JSON.stringify(v))}`).join(' · ')}</li>
        <li>Skills match at role level: ${TAG('NOT COMPUTED')} the synthetic roster carries no skills data.</li></ul></div></div>`;
    const fl = {}; s.sankey.forEach(x => fl[x.type] = (fl[x.type] || 0) + x.value);
    plot('hf', [{ type: 'bar', x: ['Redeployed', 'Voluntary exit', 'Involuntary exit'], y: [p.redeployed, p.voluntary_exits, p.involuntary_exits], marker: { color: ['#34d399', '#fbbf24', '#f87171'] }, text: [p.redeployed, p.voluntary_exits, p.involuntary_exits].map(fmt.int), textposition: 'outside' }],
      { yaxis: { title: 'people' } }, { calc: ['PPL-02'] });
  };

  // 08 Approvals and delay test
  R.approvals = async () => {
    const s = S.cur || await X.ensureBase(), A = approvals(s, S.curOv || {});
    view().innerHTML = `<div class="card sx-note">Fairness and legal results are <b>screening</b> to direct counsel's attention. They are not a legal determination.</div>
     <div class="card" style="margin-top:12px"><h3>What must be approved before notices · active scenario ${TAG('CALCULATED')}</h3>
      <table><tr><th>Id</th><th>Approval</th><th>Why (engine output)</th><th>Approver</th><th class="small">Rule</th></tr>${A.map(a => `<tr class="${a.fail ? 'sx-fail' : ''}"><td>${esc(a.id)}</td><td><b>${esc(a.what)}</b></td><td class="small">${esc(a.why)}</td><td>${esc(a.owner)}</td><td class="small muted">${esc(a.rule)}</td></tr>`).join('') || '<tr><td colspan="5">none derived</td></tr>'}</table></div>
     <div class="grid g2" style="margin-top:14px"><div class="card"><h3>What happens if approvals are delayed? ${TAG('CALCULATED')}</h3><div id="adl">${spin('Re-planning the critical path')}</div><div class="small muted">Delay is applied to the approval-dependent start of the plan; same task durations (assumed).</div></div>
      <div class="card"><h3>Most sensitive assumptions · NPV swing</h3><table>${s.tornado.slice(0, 6).map(t => `<tr><td>${esc(t.driver)}</td><td>${fmt.usd(t.swing)}</td></tr>`).join('')}</table>
       <h3 style="margin-top:12px">Risk flags</h3>${s.risks.map(r => `<div class="small"><span class="pill ${r.level === 'High' ? 'bad' : 'warn'}">${esc(r.level)}</span> <b>${esc(r.risk)}</b> ${esc(r.detail)}</div>`).join('')}
       <div class="row" style="margin-top:10px"><button class="btn ghost" data-sx-go="newinfo">If new information arrives → New Info</button><button class="btn ghost" data-sx-go="radar">Risk & Controls</button></div></div></div>`;
    view().querySelectorAll('[data-sx-go]').forEach(b => b.onclick = () => X.go(b.dataset.sxGo));
    const D = [0, 2, 4, 6, 8, 12]; const R2 = [];
    for (const d of D) { try { R2.push([d, await api('/api/feasibility?delay=' + d)]); } catch (e) { R2.push([d, null]); } }
    if (!$('#adl')) return;
    $('#adl').innerHTML = `<table><tr><th>Approval delay</th><th>Exits complete</th><th>Buffer</th><th>Meets ${esc(s.feasibility.deadline)}?</th></tr>${R2.map(([d, f]) => f ? `<tr><td>${d} weeks</td><td>${esc(f.exits_complete)}</td><td>${f.buffer_weeks} wks</td><td>${f.feasible ? '<span class="pill ok">yes</span>' : '<span class="pill bad">no</span>'}</td></tr>` : `<tr><td>${d} weeks</td><td colspan="3">${TAG('UNAVAILABLE')}</td></tr>`).join('')}</table>`;
  };

  // 10 Decision summary
  R.decide = async () => {
    view().innerHTML = `<div class="card">${spin('Loading the decision record')}</div>`;
    const dec = S.meta.decision;
    const [r, recs] = await Promise.all([api('/api/run', { overrides: dec.overrides, name: 'Decision record reference' }), api('/api/decisions').catch(() => [])]);
    const s = r.summary, A = approvals(s, dec.overrides), crit = s.feasibility.tasks.filter(t => t.critical);
    const differs = JSON.stringify(S.curOv || {}) !== JSON.stringify(dec.overrides);
    const ex = activeExceptions(dec.overrides);
    const md = briefMd(dec, s, A, crit, ex);
    view().innerHTML = `<div class="card sx-status"><span class="sx-stamp">PROPOSED</span><div><b>Option ${esc(dec.option)} · ${esc(dec.name)}</b><div class="small">${esc(dec.status)}</div><div class="small muted">Not an approved decision. Approval is recorded only by leadership in the Leadership Session. ${recs.length ? `${recs.length} decision record(s) captured.` : 'No approved decision has been recorded.'}</div></div>
       <div class="grow" style="flex:1"></div><button class="btn" id="dmd">Download decision summary (Markdown)</button><button class="btn ghost" data-sx-go="session">Record in Leadership Session</button></div>
     ${differs ? `<div class="card sx-note" style="margin-top:10px">Your active scenario differs from the decision record. The summary below is evaluated on the record's reference scenario (${esc(r.scenario_id)}); your scenario is kept.</div>` : ''}
     <div class="grid g2" style="margin-top:12px">
      <div class="card"><h3>Reasons ${TAG('JUDGEMENT')}</h3><ul class="bul">${dec.why.map(w => `<li>${esc(w)}</li>`).join('')}</ul><h3>Key trade-off</h3><p>${esc(dec.price)}</p><div class="small muted">${esc(dec.basis)}</div></div>
      <div class="card"><h3>Mandates on the reference scenario ${TAG('CALCULATED')}</h3><table>${s.compliance.map(m => `<tr><td><b>${m.id}</b></td><td>${esc(m.target)}</td><td><span class="pill ${m.status === 'PASS' ? 'ok' : m.status === 'FAIL' ? 'bad' : 'warn'}">${m.status}</span></td></tr>`).join('')}</table>
       <div class="small" style="margin-top:6px">NPV ${ref('FIN-11', fmt.usd(s.finance.npv_5yr))} · involuntary exits ${fmt.int(s.people.involuntary_exits)} · redeployed ${fmt.int(s.people.redeployed)} · exits complete ${esc(s.feasibility.exits_complete)}</div></div></div>
     <div class="card" style="margin-top:14px"><h3>Conditions that must be satisfied ${TAG('CALCULATED')}</h3><table><tr><th>Condition</th><th>Approver</th><th>Basis</th></tr>${A.map(a => `<tr><td><b>${esc(a.what)}</b></td><td>${esc(a.owner)}</td><td class="small">${esc(a.why)}</td></tr>`).join('')}</table></div>
     <div class="grid g2" style="margin-top:14px"><div class="card"><h3>Exceptions requiring approval</h3><table>${ex.map(e => `<tr><td>${esc(e.exception_id)}</td><td>${esc(e.unit)}: ${esc(e.rule)}</td><td class="small">${esc(e.approver)} · review ${esc(e.review)} · expires ${esc(e.expires)}</td></tr>`).join('') || '<tr><td>none</td></tr>'}</table>
       <h3 style="margin-top:12px">Risks accepted</h3>${s.risks.map(x => `<div class="small"><span class="pill ${x.level === 'High' ? 'bad' : 'warn'}">${esc(x.level)}</span> ${esc(x.risk)}: ${esc(x.detail)}</div>`).join('')}</div>
      <div class="card"><h3>Owners and deadlines · critical path</h3><table>${crit.map(t => `<tr><td>${esc(t.id)}</td><td>${esc(t.name)}</td><td class="small">${esc(t.owner)}</td><td class="small">${esc(t.end)}</td></tr>`).join('')}</table><div class="small muted">Role owners from the roadmap plan; task durations are assumed.</div></div></div>
     <div class="card" style="margin-top:14px"><h3>Fallback if conditions are rejected ${TAG('JUDGEMENT')}</h3><p>${esc(dec.fallback)}</p></div>`;
    $('#dmd').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([md], { type: 'text/markdown' })); a.download = `decision-summary-${dec.option}-${r.scenario_id}.md`; a.click(); };
    view().querySelectorAll('[data-sx-go]').forEach(b => b.onclick = () => X.go(b.dataset.sxGo));
  };
}

function briefMd(dec, s, A, crit, ex) {
  const f = X.fmt;
  return [`# Executive decision summary (PROPOSED, not approved)`, '', `Option ${dec.option}: ${dec.name}. ${dec.status}.`, `Engine ${s.model_version} · parameters ${s.param_version} · scenario hash ${s.scenario_hash} · synthetic workforce.`, '',
    '## Reasons (judgement)', ...dec.why.map(w => `- ${w}`), '', '## Key trade-off', dec.price, '', dec.basis, '',
    '## Mandates (calculated)', ...s.compliance.map(m => `- ${m.id} ${m.status}: ${m.target} (${m.value})`), '',
    `## Money (calculated)`, `- 5-yr NPV ${f.usd(s.finance.npv_5yr)} (P10 ${f.usd(s.monte_carlo.npv.P10)}, P90 ${f.usd(s.monte_carlo.npv.P90)})`, `- Run-rate cash Dec 2027 ${f.usd(s.finance.run_rate_cash_dec2027)}; one-time cost ${f.usd(s.finance.one_time_cost)}`, '',
    `## People (calculated, aggregate)`, `- ${f.int(s.people.displaced)} roles removed: ${f.int(s.people.redeployed)} redeployed, ${f.int(s.people.voluntary_exits)} voluntary, ${f.int(s.people.involuntary_exits)} involuntary exits`, '',
    '## Conditions to satisfy', ...A.map(a => `- ${a.what} · approver: ${a.owner} · ${a.why}`), '', '## Exceptions requiring approval', ...(ex.length ? ex.map(e => `- ${e.exception_id} ${e.unit}: ${e.rule} (review ${e.review}, expires ${e.expires})`) : ['- none']), '',
    '## Risks accepted', ...s.risks.map(r => `- ${r.level}: ${r.risk}. ${r.detail}`), '', '## Owners and deadlines (critical path)', ...crit.map(t => `- ${t.id} ${t.name}: ${t.owner}, by ${t.end}`), '',
    '## Fallback', dec.fallback, '', 'Fairness and legal results are screening, not a legal determination. No individual is named or selected by this system.', ''].join('\n');
}
