// Decision Copilot UI: answer renderer, visualisation registry renderer and the full-page Copilot workspace.
// Every number shown comes from /api/copilot (deterministic Python functions over the engine). Nothing is computed here.
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const $ = (s, el = document) => el.querySelector(s);
const GOLD = ['#d4af6a', '#7b5cff', '#5ec8d8', '#e07a5f', '#9bc995', '#f1d9a6', '#b7a4ff', '#8c6b33', '#c8102e', '#ffcd41'];
const TAGC = { GIVEN: '#d4af6a', RESEARCHED: '#5ec8d8', DERIVED: '#9bc995', ASSUMED: '#e0a85f', UNRESOLVED: '#e07a5f', JUDGEMENT: '#b7a4ff' };
const rm = () => document.body.classList.contains('rm') || matchMedia('(prefers-reduced-motion: reduce)').matches;
const LAY = () => ({ paper_bgcolor: 'rgba(0,0,0,0)', plot_bgcolor: 'rgba(0,0,0,0)', font: { color: '#cfc9bd', size: 11.5, family: 'Inter, Segoe UI, system-ui, sans-serif' },
  margin: { l: 60, r: 18, t: 12, b: 48 }, xaxis: { gridcolor: 'rgba(255,255,255,.06)', zerolinecolor: 'rgba(255,255,255,.15)', automargin: true },
  yaxis: { gridcolor: 'rgba(255,255,255,.06)', zerolinecolor: 'rgba(255,255,255,.15)', automargin: true }, legend: { orientation: 'h', y: -0.22 },
  hoverlabel: { bgcolor: '#1a1a20', bordercolor: '#d4af6a', font: { color: '#f4f1ea' } } });
const fmtv = (v, u) => typeof v !== 'number' ? esc(v) : (/USD/.test(u || '') && Math.abs(v) >= 1e6 ? (Math.abs(v) >= 1e9 ? `$${(v / 1e9).toFixed(2)}bn` : `$${(v / 1e6).toFixed(0)}m`) : (Math.abs(v) < 1 && v !== 0 ? (v * 100).toFixed(1) + '%' : v.toLocaleString('en-US', { maximumFractionDigits: 2 })));

function altTable(a) {
  if (!a || !a.columns) return '<p class="muted">No table available.</p>';
  return `<table><tr>${a.columns.map(c => `<th>${esc(c)}</th>`).join('')}</tr>${a.rows.map(r => `<tr>${r.map(c => `<td>${typeof c === 'number' ? c.toLocaleString('en-US', { maximumFractionDigits: 3 }) : esc(c)}</td>`).join('')}</tr>`).join('')}</table>`;
}

// Render one visual spec into a container. Returns nothing; failures show an honest message instead of a blank box.
export function renderVisual(host, v) {
  const id = 'v' + Math.random().toString(36).slice(2, 9);
  host.insertAdjacentHTML('beforeend', `<figure class="iv" role="group" aria-label="${esc(v.title)}">
    <figcaption><b>${esc(v.title)}</b>${v.units ? `<span class="u">${esc(v.units)}</span>` : ''}<button class="ivt" aria-pressed="false" title="Show the same numbers as a table">Table</button></figcaption>
    <div class="ivc" id="${id}" role="img" aria-label="${esc(v.title)}. ${esc(v.explanation || '')}"></div><div class="iva" hidden>${altTable(v.alt)}</div>
    <div class="ivm">${v.explanation ? esc(v.explanation) + ' · ' : ''}Source: ${esc(v.source)}</div></figure>`);
  const fig = host.lastElementChild, el = fig.querySelector('.ivc');
  fig.querySelector('.ivt').onclick = e => { const a = fig.querySelector('.iva'); const on = a.hidden; a.hidden = !on; el.hidden = on; e.target.setAttribute('aria-pressed', on); e.target.textContent = on ? 'Chart' : 'Table'; };
  try { draw(el, v); } catch (err) { el.innerHTML = `<p class="muted small">This chart could not be drawn (${esc(err.message)}). The table view has the same numbers.</p>`; fig.querySelector('.iva').hidden = false; }
}

function draw(el, v) {
  const d = v.data, L = Object.assign(LAY(), v.layout || {}), T = [];
  const ink = getComputedStyle(el).color; if (ink) L.font.color = ink;
  const cfg = { displaylogo: false, responsive: true, modeBarButtonsToRemove: ['lasso2d', 'select2d'] };
  const ytitle = v.units ? { title: { text: v.units, font: { size: 11 } } } : {};
  switch (v.type) {
    case 'kpi':
      el.classList.add('kpis'); el.removeAttribute('role');
      el.innerHTML = d.items.map(i => `<div class="ik"><small>${esc(i.label)}</small><div class="v">${esc(i.value)}</div>${i.cls ? `<span class="tag" style="--c:${TAGC[i.cls] || '#888'}">${esc(i.cls)}</span>` : ''}${i.ref ? `<span class="ref" data-ref="${esc(i.ref)}">${esc(i.ref)}</span>` : ''}</div>`).join('');
      return;
    case 'table':
      el.classList.add('itab'); el.removeAttribute('role'); el.innerHTML = altTable(d); return;
    case 'bar': T.push({ type: 'bar', x: d.x, y: d.y, marker: { color: d.x.map((_, i) => GOLD[i % GOLD.length]) }, hovertemplate: '%{x}: %{y:,}<extra></extra>' }); Object.assign(L.yaxis, ytitle); break;
    case 'hbar': T.push({ type: 'bar', orientation: 'h', y: d.labels, x: d.values, marker: { color: GOLD[0] }, hovertemplate: '%{y}: %{x:,}<extra></extra>' });
      L.yaxis.autorange = 'reversed'; L.margin.l = 10; L.height = Math.max(260, 26 * d.labels.length + 70); Object.assign(L.xaxis, ytitle);
      if (d.ref != null) L.shapes = [{ type: 'line', x0: d.ref, x1: d.ref, yref: 'paper', y0: 0, y1: 1, line: { color: '#e07a5f', dash: 'dash' } }]; break;
    case 'grouped': case 'stacked':
      d.series.forEach((s, i) => T.push({ type: 'bar', name: s.name, x: d.x, y: s.y, marker: { color: GOLD[i % GOLD.length] } })); L.barmode = v.type === 'stacked' ? 'stack' : 'group'; Object.assign(L.yaxis, ytitle); break;
    case 'line': d.series.forEach((s, i) => T.push({ type: 'scatter', mode: 'lines', name: s.name, x: d.x, y: s.y, line: { color: GOLD[i % GOLD.length], width: 2.4 } })); Object.assign(L.yaxis, ytitle); break;
    case 'histogram': T.push({ type: 'bar', x: d.bins, y: d.counts, marker: { color: GOLD[1] }, hovertemplate: '%{x}: %{y:,}<extra></extra>' }); L.bargap = 0.04; Object.assign(L.yaxis, { title: { text: 'count' } }); break;
    case 'waterfall': {
      const cat = d.categories || [], col = { 'Realised cash': '#9bc995', 'Cost avoidance': '#5ec8d8', 'Recurring cost': '#e0a85f', 'One-time cost': '#e07a5f' };
      T.push({ type: 'bar', x: d.labels, y: d.values, marker: { color: d.values.map((x, i) => col[cat[i]] || (x >= 0 ? '#9bc995' : '#e07a5f')) }, customdata: cat, hovertemplate: '%{x}<br>%{y:$,.0f}<br>%{customdata}<extra></extra>' });
      L.xaxis.tickangle = -25; Object.assign(L.yaxis, ytitle); break; }
    case 'sankey': T.push({ type: 'sankey', arrangement: 'snap', node: { label: d.nodes, pad: 14, thickness: 14, color: d.nodes.map((_, i) => GOLD[i % GOLD.length]), line: { width: 0 } },
      link: { source: d.links.map(l => l.source), target: d.links.map(l => l.target), value: d.links.map(l => l.value), color: 'rgba(212,175,106,.22)' } }); L.height = 380; break;
    case 'heatmap': {
      const status = d.colorscale === 'status';
      T.push({ type: 'heatmap', x: d.x, y: d.y, z: d.z, text: d.text || null, texttemplate: d.text ? '%{text}' : '%{z}', hoverongaps: false,
        colorscale: status ? [[0, '#5a2320'], [0.5, '#6b5523'], [1, '#2e5a3a']] : [[0, '#121216'], [1, '#d4af6a']], showscale: !status, zmin: status ? 0 : undefined, zmax: status ? 1 : undefined });
      L.yaxis.autorange = 'reversed'; L.margin.l = 10; L.height = Math.max(260, 34 * d.y.length + 90); break; }
    case 'radar': d.series.forEach((s, i) => T.push({ type: 'scatterpolar', r: [...s.r, s.r[0]], theta: [...d.axes, d.axes[0]], name: s.name, fill: 'toself', opacity: 0.55, line: { color: GOLD[i % GOLD.length] } }));
      L.polar = { bgcolor: 'rgba(0,0,0,0)', radialaxis: { range: [0, 1], gridcolor: 'rgba(255,255,255,.1)' }, angularaxis: { gridcolor: 'rgba(255,255,255,.1)' } }; L.height = 400; break;
    case 'scatter': T.push({ type: 'scatter', mode: 'markers+text', x: d.points.map(p => p.x), y: d.points.map(p => p.y), text: d.points.map(p => p.label), textposition: 'top center',
      marker: { size: 14, color: d.points.map((_, i) => GOLD[i % GOLD.length]), line: { color: '#000', width: 1 } } }); L.xaxis.title = { text: d.xlab || '' }; L.yaxis.title = { text: d.ylab || '' }; break;
    case 'tornado': T.push({ type: 'bar', orientation: 'h', name: 'low', y: d.drivers, x: d.low, marker: { color: '#e07a5f' } }, { type: 'bar', orientation: 'h', name: 'high', y: d.drivers, x: d.high, marker: { color: '#9bc995' } });
      L.barmode = 'overlay'; L.yaxis.autorange = 'reversed'; L.margin.l = 10; Object.assign(L.xaxis, ytitle); L.height = Math.max(280, 30 * d.drivers.length + 80); break;
    case 'timeline': {
      const t = d.tasks; T.push({ type: 'bar', orientation: 'h', y: t.map(x => x.name), base: t.map(x => x.start), x: t.map(x => (new Date(x.end) - new Date(x.start))), marker: { color: t.map(x => x.critical ? '#d4af6a' : '#5b5648') },
        hovertemplate: '%{y}<br>%{base} → %{customdata}<extra></extra>', customdata: t.map(x => x.end) });
      L.xaxis.type = 'date'; L.yaxis.autorange = 'reversed'; L.margin.l = 10; L.height = Math.max(300, 26 * t.length + 80);
      if (d.deadline) { L.shapes = [{ type: 'line', x0: d.deadline, x1: d.deadline, yref: 'paper', y0: 0, y1: 1, line: { color: '#c8102e', dash: 'dash' } }]; L.annotations = [{ x: d.deadline, yref: 'paper', y: 1.02, text: 'deadline', showarrow: false, font: { color: '#e07a5f' } }]; }
      break; }
    case 'sunburst': T.push({ type: 'sunburst', ids: d.ids, labels: d.labels, parents: d.parents, values: d.values, branchvalues: 'total' }); L.height = 400; break;
    default: throw new Error('unknown chart type ' + v.type);
  }
  if (!L.height) L.height = 300;
  if (!rm()) L.transition = { duration: 400, easing: 'cubic-in-out' };
  Plotly.newPlot(el, T, L, cfg);
}

const TAGLINE = { answer: '', degraded: 'degraded', refused: 'declined', unsupported: 'outside scope', clarify: 'clarification', greeting: '', help: '', health: '', page: '', thanks: '' };

// Build the HTML of one answer and render its visuals into it. opts.compact = dock mode.
export function renderAnswer(host, r, opts = {}) {
  const parts = r.parts && r.parts.length ? r.parts : [r];
  host.innerHTML = '';
  parts.forEach((p, i) => {
    const sec = document.createElement('div'); sec.className = 'ia'; host.appendChild(sec);
    const tagged = n => `<span class="tag" style="--c:${TAGC[n.tag] || '#888'}">${esc(n.tag)}</span>`;
    const fu = (p.follow_ups || []).slice(0, opts.compact ? 3 : 4);
    const ev = (p.evidence || []);
    const lim = [...(p.assumptions || []).map(a => ['Assumption', a]), ...(p.limitations || []).map(a => ['Limitation', a])];
    sec.innerHTML = `${parts.length > 1 ? `<div class="ipq">Part ${i + 1}: ${esc(p.question)}</div>` : ''}
      ${TAGLINE[p.kind] ? `<span class="ikind k-${esc(p.kind)}">${esc(TAGLINE[p.kind])}</span>` : ''}
      <p class="idir s1">${esc(p.direct)}</p>
      ${p.narration ? `<details class="inar s1"><summary>Language-model wording (guard: ${esc(p.guard)})</summary><p>${esc(p.narration)}</p></details>` : ''}
      ${p.findings && p.findings.length ? `<div class="s2"><h5>Key findings</h5><ul>${p.findings.slice(0, opts.compact ? 4 : 8).map(f => `<li>${esc(f)}</li>`).join('')}</ul></div>` : ''}
      <div class="ivs s3"></div>
      ${(p.reasoning || []).length || (p.numbers || []).length ? `<details class="icalc s4"><summary>How this was worked out</summary>${(p.reasoning || []).map(x => `<p>${esc(x)}</p>`).join('')}
        ${(p.numbers || []).length ? `<table><tr><th>Figure</th><th>Value</th><th>Class</th><th>Calc</th></tr>${p.numbers.map(n => `<tr><td>${esc(n.label)}</td><td>${fmtv(n.value, n.unit)} ${esc(n.unit && !/USD|%/.test(n.unit) ? n.unit : '')}</td><td>${tagged(n)}</td><td>${n.ref ? `<span class="ref" data-ref="${esc(n.ref)}">${esc(n.ref)}</span>` : ''}</td></tr>`).join('')}</table>` : ''}</details>` : ''}
      ${ev.length ? `<div class="iev s4"><h5>Evidence</h5>${ev.map(e => `<span class="ichip" data-ref="${esc(e.id)}" title="${esc(e.label)}"><i style="--c:${TAGC[e.tag] || '#888'}"></i>${esc(e.id)}<em>${esc(e.tag)}</em></span>`).join('')}</div>` : ''}
      ${lim.length ? `<details class="ilim s5" ${opts.compact ? '' : 'open'}><summary>Assumptions &amp; limitations (${lim.length})</summary><ul>${lim.map(([k, x]) => `<li><b>${k}:</b> ${esc(x)}</li>`).join('')}</ul></details>` : ''}
      ${(p.consequences || []).length ? `<div class="icons s5"><h5>Consequences</h5><ul>${p.consequences.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
      <div class="imeta s6">${p.route && p.route.entry ? `<span title="Matched catalogue entry">route ${esc(p.route.entry)}${p.route.score != null ? ' · ' + (+p.route.score).toFixed(2) : ''}</span>` : ''}
        ${p.scenario ? `<span>${esc(p.scenario)}</span>` : ''}<span>${esc(r.provider || 'deterministic')}</span>${p.confidence && p.confidence !== 'n/a' ? `<span>confidence ${esc(p.confidence)}</span>` : ''}
        ${i === 0 && r.latency_ms != null ? `<span>${r.latency_ms} ms</span>` : ''}${p.error_id ? `<span class="err">reference ${esc(p.error_id)}</span>` : ''}</div>
      ${fu.length ? `<div class="ifu s6">${fu.map(f => `<button data-ask="${esc(f)}">${esc(f)}</button>`).join('')}</div>` : ''}`;
    const vs = sec.querySelector('.ivs');
    (p.visuals || []).slice(0, opts.compact ? 1 : 3).forEach(v => renderVisual(vs, v));
    if (opts.compact && (p.visuals || []).length > 1) vs.insertAdjacentHTML('beforeend', `<button class="imore" data-open-copilot>+${p.visuals.length - 1} more chart(s) in the full Copilot</button>`);
  });
  if (!rm()) host.querySelectorAll('.s1,.s2,.s3,.s4,.s5,.s6').forEach((el, i) => { el.style.animationDelay = (Math.min(i, 10) * 70) + 'ms'; el.classList.add('reveal'); });
}

// ------------------------------------------------------------------ API
export async function askCopilot(question, ctx = {}) {
  const r = await fetch('/api/copilot', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(Object.assign({ question }, ctx)) });
  const txt = await r.text();
  try { return JSON.parse(txt); } catch { return { kind: 'degraded', direct: `The server answered HTTP ${r.status} without a readable body. Nothing was computed.`, follow_ups: [] }; }
}

// ------------------------------------------------------------------ full-page Copilot workspace
const KEY = 'cp.conversations.v1';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
const save = cs => { for (let n = cs.length; n > 0; n--) { try { localStorage.setItem(KEY, JSON.stringify(cs.slice(0, n))); return; } catch { /* quota: keep fewer */ } } };

export async function copilotPage(view, env) {
  document.body.classList.add('cp-on');
  env.onLeave(() => document.body.classList.remove('cp-on'));
  let convs = load(), cur = null, busy = false, role = 'executive';
  view.innerHTML = `<div class="cp">
    <aside class="cp-side"><button class="new" id="cpnew">＋ New conversation</button><div class="cp-hist" id="cphist" aria-label="Conversation history"></div>
      <div class="note">History is stored in this browser only. Answers are recomputed by the engine; nothing here is sent anywhere else.</div></aside>
    <section class="cp-main"><div class="cp-top"><b>SIMPLIFY COPILOT</b><span>deterministic-first · engine-calculated · cited</span><span class="pv" id="cppv">checking…</span></div>
      <div class="cp-thread" id="cpth" aria-live="polite"></div>
      <div class="cp-comp"><div class="cp-sugg" id="cpsugg"></div>
        <div class="cp-box"><textarea id="cpq" rows="1" placeholder="Ask about the mandates, workforce, finance, stakeholders, risk or the five strategies…" aria-label="Question"></textarea>
          <button id="cpsend" aria-label="Send" title="Send (Enter)">↑</button></div>
        <div class="cp-hint"><label id="cpnarl" hidden><input type="checkbox" id="cpnar"> let the local language model reword the answer (numbers are guarded)</label>
          <span>Numbers come from the deterministic engine; the Copilot never ranks or selects individuals.</span></div></div></section>
    <aside class="cp-ctx" id="cpctx"></aside></div>`;
  const th = $('#cpth', view), q = $('#cpq', view), send = $('#cpsend', view);
  let health = null, cat = null;
  const ctxPanel = (last) => {
    const comps = health ? health.components.map(c => `<div class="kv"><span>${esc(c.name)}</span><b class="st-${esc(c.status)}" title="${esc(c.note)}">${esc(c.status)}</b></div>`).join('') : '<p class="muted">checking…</p>';
    const rt = last && last.route ? last.route : null;
    $('#cpctx', view).innerHTML = `<section><h4>System health</h4>${comps}${health && health.last_success ? `<div class="kv"><span>Last successful answer</span><b>${esc(health.last_success.slice(11, 19))} UTC</b></div>` : ''}
        <div class="kv"><span>View as</span><b><select id="cprole" aria-label="Role for diagnostics"><option value="executive">executive</option><option value="people_analytics">people analytics</option></select></b></div>
        <div id="cpdiag"></div></section>
      <section><h4>Scenario in context</h4><div class="kv"><span>Scenario</span><b>${env.overrides() && Object.keys(env.overrides()).length ? 'your what-if' : 'reference (option C)'}</b></div>
        <div class="kv"><span>Synthetic workforce</span><b>yes</b></div></section>
      <section><h4>Why this answer</h4>${rt && rt.entry ? `<div class="kv"><span>Catalogue entry</span><b>${esc(rt.entry)}</b></div><div class="kv"><span>Function</span><b>${esc(rt.function)}</b></div>
        <div class="kv"><span>Match score</span><b>${rt.score != null ? (+rt.score).toFixed(2) : '-'}</b></div>${rt.note ? `<div class="kv"><span>Note</span><b>${esc(rt.note)}</b></div>` : ''}
        ${(rt.alternatives || []).map(a => `<div class="kv"><span>Runner-up</span><b>${esc(a.entry)} ${(+a.score).toFixed(2)}</b></div>`).join('')}` : '<p class="muted small">Ask a question to see how it was routed.</p>'}</section>
      <section><h4>Question catalogue</h4>${cat ? `<p class="small">${cat.stats.canonical} canonical questions · ${cat.stats.paraphrases} paraphrases · ${cat.stats.functions} functions</p>
        ${Object.entries(cat.stats.categories).map(([k, n]) => `<details class="cpcat"><summary>${esc(k)} (${n})</summary>${cat.entries.filter(e => e.category === k).map(e => `<button data-ask="${esc(e.canonical)}">${esc(e.canonical)}</button>`).join('')}</details>`).join('')}` : ''}</section>`;
    const sel = $('#cprole', view); sel.value = role; sel.onchange = async () => { role = sel.value; await diag(); };
    diag();
  };
  const diag = async () => {
    const el = $('#cpdiag', view); if (!el) return;
    if (role !== 'people_analytics') { el.innerHTML = '<p class="small muted">Error references are shown to the people-analytics role only.</p>'; return; }
    try { const h = await fetch('/api/copilot/health', { headers: { 'X-Role': 'people_analytics' } }).then(x => x.json());
      el.innerHTML = `<p class="small muted">Prototype role header, not real authentication. Types and stages only; traces stay in the server log.</p>${(h.recent_errors || []).length ? h.recent_errors.map(e => `<div class="kv"><span>${esc(e.at.slice(11, 19))} ${esc(e.stage)}</span><b>${esc(e.type)} · ${esc(e.error_id)}</b></div>`).join('') : '<p class="small">No errors recorded since the server started.</p>'}`;
    } catch { el.innerHTML = '<p class="small">Diagnostics unavailable.</p>'; }
  };
  const refreshHealth = async () => {
    try { health = await fetch('/api/copilot/health').then(x => x.json()); } catch { health = null; }
    const llm = health && health.components.find(c => c.name.startsWith('Language'));
    $('#cppv', view).textContent = health ? `engine: ${health.components.find(c => c.name === 'Scenario engine').status} · language model: ${llm ? llm.status : 'unavailable'}` : 'health unavailable';
    $('#cpnarl', view).hidden = !(llm && llm.status === 'ok');
  };
  const hist = () => { $('#cphist', view).innerHTML = convs.map(c => `<button data-c="${c.id}" class="${cur && c.id === cur.id ? 'on' : ''}" title="${esc(c.title)}">${esc(c.title)}</button>`).join('') || '<span class="note">No conversations yet.</span>'; };
  const welcome = () => {
    const ex = [['Mandates', 'Are all five mandates met?'], ['CFO', 'Is the CFO right about 14,000 roles?'], ['Strategies', 'Compare the five strategies'],
      ['What-if', 'What happens if implementation slips 8 weeks?'], ['Stakeholders', "Is the CRO's IRM request feasible?"], ['People', 'How many people are affected and how?']];
    th.innerHTML = `<div class="cp-welcome"><h2>What would you like to understand?</h2><p>Every answer is computed by the Simplify engine, with its evidence, assumptions and charts. Ask in your own words.</p>
      <div class="cp-ex">${ex.map(([k, x]) => `<button data-ask="${esc(x)}"><small>${k}</small>${esc(x)}</button>`).join('')}</div></div>`;
    $('#cpsugg', view).innerHTML = '';
  };
  const turn = (qq, r) => {
    const t = document.createElement('div'); t.className = 'cp-turn';
    t.innerHTML = `<div class="cp-q">${esc(qq)}</div><div class="cp-a"><div class="cp-av" aria-hidden="true"></div><div class="cp-body"></div></div>`;
    th.appendChild(t);
    const body = t.querySelector('.cp-body');
    if (r) renderAnswer(body, r); else body.innerHTML = '<span class="cp-typing" aria-label="Working"><i></i><i></i><i></i></span> <span class="muted small">Routing the question and running the calculation…</span>';
    return body;
  };
  const open = c => { cur = c; th.innerHTML = ''; if (!c) { welcome(); hist(); ctxPanel(null); return; } c.turns.forEach(x => turn(x.q, x.r)); hist(); const last = c.turns[c.turns.length - 1]; ctxPanel(last && last.r); setSugg(last && last.r); th.scrollTop = th.scrollHeight; };
  const setSugg = r => { $('#cpsugg', view).innerHTML = (r && r.follow_ups || []).slice(0, 4).map(f => `<button data-ask="${esc(f)}">${esc(f)}</button>`).join(''); };
  const ask = async text => {
    text = (text || '').trim(); if (!text || busy) return;
    busy = true; send.disabled = true; q.value = ''; q.style.height = '';
    if (!cur) { cur = { id: Date.now().toString(36), title: text.slice(0, 60), turns: [], context: {} }; convs.unshift(cur); th.innerHTML = ''; }
    const body = turn(text, null); th.scrollTop = th.scrollHeight;
    let r;
    try { r = await askCopilot(text, { context: cur.context, page: 'copilot', overrides: env.overrides(), narrate: !!($('#cpnar', view) || {}).checked }); }
    catch (e) { r = { kind: 'degraded', direct: 'The server could not be reached. Nothing was computed; check that the API is running and try again.', follow_ups: [] }; }
    renderAnswer(body, r);
    cur.context = r.context || cur.context; cur.turns.push({ q: text, r }); save(convs); hist(); ctxPanel(r); setSugg(r);
    busy = false; send.disabled = false; q.focus();
    body.closest('.cp-turn').scrollIntoView({ behavior: rm() ? 'auto' : 'smooth', block: 'start' });
    refreshHealth().then(() => ctxPanel(r));
  };
  view.addEventListener('click', e => {
    const b = e.target.closest('[data-ask]'); if (b) { ask(b.dataset.ask); return; }
    const c = e.target.closest('[data-c]'); if (c) open(convs.find(x => x.id === c.dataset.c));
  });
  $('#cpnew', view).onclick = () => open(null);
  send.onclick = () => ask(q.value);
  q.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); ask(q.value); } });
  q.addEventListener('input', () => { q.style.height = 'auto'; q.style.height = Math.min(180, q.scrollHeight) + 'px'; });
  open(null);
  try { cat = await fetch('/api/copilot/catalogue').then(x => x.json()); } catch { cat = null; }
  await refreshHealth(); ctxPanel(null);
  if (env.initial) ask(env.initial);
}
