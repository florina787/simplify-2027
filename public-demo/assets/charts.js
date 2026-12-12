// Lightweight animated SVG charts for the public demo. Each chart is drawn from numbers passed in;
// nothing is pre-rendered. Every mark carries a <title> so values are readable on hover and by screen readers.
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const GOLD = '#d4b675', CHAMP = '#efe3c4', MUTE = '#8b8676', GREEN = '#7fc8a9', AMBER = '#e0b35a', RED = '#d9776b', BLUE = '#8fb3d9';
export const C = { GOLD, CHAMP, MUTE, GREEN, AMBER, RED, BLUE };
const W = 560, H = 260, M = { l: 54, r: 16, t: 14, b: 34 };
const svg = (inner, w = W, h = H, label = '') => `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}" preserveAspectRatio="xMidYMid meet">${inner}</svg>`;
const nice = v => { const p = Math.pow(10, Math.floor(Math.log10(Math.abs(v) || 1))), n = v / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p; };
function axisY(lo, hi, fmt, w = W, h = H) {
  const step = nice((hi - lo) / 4) || 1, ticks = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + 1e-9; v += step) ticks.push(v);
  const y = v => M.t + (h - M.t - M.b) * (1 - (v - lo) / ((hi - lo) || 1));
  return { y, g: ticks.map(v => `<line class="grid" x1="${M.l}" x2="${w - M.r}" y1="${y(v)}" y2="${y(v)}"/><text class="tick" x="${M.l - 8}" y="${y(v) + 4}" text-anchor="end">${esc(fmt(v))}</text>`).join('') };
}

export function bars(data, { fmt = v => v, label = '', color = GOLD, mark = null } = {}) {
  const hi = Math.max(...data.map(d => d.value), mark ? mark.value : 0) * 1.08 || 1, A = axisY(0, hi, fmt);
  const bw = (W - M.l - M.r) / data.length;
  const b = data.map((d, i) => { const x = M.l + i * bw + bw * .14, y = A.y(d.value), h0 = A.y(0) - y;
    return `<g class="bar" style="--i:${i}"><rect x="${x}" y="${y}" width="${bw * .72}" height="${Math.max(0, h0)}" rx="2" fill="${d.color || color}"><title>${esc(d.label)}: ${esc(fmt(d.value))}</title></rect>
      <text class="xl" x="${x + bw * .36}" y="${H - M.b + 16}" text-anchor="middle">${esc(d.label)}</text></g>`; }).join('');
  const mk = mark ? `<line class="mark" x1="${M.l}" x2="${W - M.r}" y1="${A.y(mark.value)}" y2="${A.y(mark.value)}"/><text class="markt" x="${W - M.r}" y="${A.y(mark.value) - 5}" text-anchor="end">${esc(mark.label)}</text>` : '';
  return svg(A.g + b + mk, W, H, label);
}

export function pairBars(cats, a, b, { fmt = v => v, label = '', names = ['Before', 'After'], vline = null } = {}) {
  const hi = Math.max(...a, ...b) * 1.1 || 1, A = axisY(0, hi, fmt), bw = (W - M.l - M.r) / cats.length;
  const g = cats.map((c, i) => { const x = M.l + i * bw;
    return `<g class="bar" style="--i:${i}"><rect x="${x + bw * .1}" y="${A.y(a[i])}" width="${bw * .38}" height="${A.y(0) - A.y(a[i])}" rx="2" fill="${MUTE}"><title>${esc(c)} ${names[0]}: ${esc(fmt(a[i]))}</title></rect>
      <rect x="${x + bw * .52}" y="${A.y(b[i])}" width="${bw * .38}" height="${A.y(0) - A.y(b[i])}" rx="2" fill="${GOLD}"><title>${esc(c)} ${names[1]}: ${esc(fmt(b[i]))}</title></rect>
      <text class="xl" x="${x + bw / 2}" y="${H - M.b + 16}" text-anchor="middle">${esc(c)}</text></g>`; }).join('');
  const vl = vline != null ? (() => { const i = cats.findIndex(c => +c > vline); const x = M.l + (i < 0 ? cats.length : i) * bw; return `<line class="mark" x1="${x}" x2="${x}" y1="${M.t}" y2="${H - M.b}"/><text class="markt" x="${x + 4}" y="${M.t + 10}">cap ${vline}</text>`; })() : '';
  const leg = `<g class="legend"><rect x="${W - 150}" y="2" width="10" height="10" fill="${MUTE}"/><text x="${W - 136}" y="11">${names[0]}</text><rect x="${W - 80}" y="2" width="10" height="10" fill="${GOLD}"/><text x="${W - 66}" y="11">${names[1]}</text></g>`;
  return svg(A.g + g + vl + leg, W, H, label);
}

export function hbars(data, { fmt = v => v, label = '', color = GOLD } = {}) {
  const h = Math.max(140, data.length * 30 + 20), lw = 150, hi = Math.max(...data.map(d => d.value)) * 1.15 || 1;
  const g = data.map((d, i) => { const y = 10 + i * 30, w = (W - lw - 60) * d.value / hi;
    return `<g class="hbar" style="--i:${i}"><text class="yl" x="${lw - 8}" y="${y + 15}" text-anchor="end">${esc(d.label)}</text><rect x="${lw}" y="${y + 3}" width="${w}" height="18" rx="2" fill="${d.color || color}"><title>${esc(d.label)}: ${esc(fmt(d.value))}</title></rect><text class="vl" x="${lw + w + 6}" y="${y + 16}">${esc(fmt(d.value))}</text></g>`; }).join('');
  return svg(g, W, h, label);
}

export function line(series, { fmt = v => v, xfmt = v => v, label = '', zero = true, vline = null } = {}) {
  const all = series.flatMap(s => s.points.map(p => p[1])), xs = series[0].points.map(p => p[0]);
  const lo = Math.min(zero ? 0 : Infinity, ...all), hi = Math.max(...all) * 1.08, A = axisY(lo, hi, fmt);
  const x = v => M.l + (W - M.l - M.r) * (v - xs[0]) / ((xs[xs.length - 1] - xs[0]) || 1);
  const paths = series.map(s => `<path class="ln" d="${s.points.map((p, i) => `${i ? 'L' : 'M'}${x(p[0]).toFixed(1)},${A.y(p[1]).toFixed(1)}`).join('')}" stroke="${s.color || GOLD}" ${s.dash ? 'stroke-dasharray="4 4"' : ''}><title>${esc(s.name)}</title></path>`).join('');
  const xt = xs.filter((_, i) => i % Math.ceil(xs.length / 8) === 0).map(v => `<text class="tick" x="${x(v)}" y="${H - M.b + 16}" text-anchor="middle">${esc(xfmt(v))}</text>`).join('');
  const z = lo < 0 ? `<line class="zero" x1="${M.l}" x2="${W - M.r}" y1="${A.y(0)}" y2="${A.y(0)}"/>` : '';
  const vl = vline ? `<line class="mark" x1="${x(vline.x)}" x2="${x(vline.x)}" y1="${M.t}" y2="${H - M.b}"/><text class="markt" x="${x(vline.x) + 4}" y="${M.t + 10}">${esc(vline.label)}</text>` : '';
  const leg = series.length > 1 ? `<g class="legend">${series.map((s, i) => `<rect x="${M.l + 6 + i * 140}" y="2" width="10" height="3" fill="${s.color || GOLD}"/><text x="${M.l + 20 + i * 140}" y="8">${esc(s.name)}</text>`).join('')}</g>` : '';
  return svg(A.g + z + paths + xt + vl + leg, W, H, label);
}

export function hist(values, { bins = 24, fmt = v => v, label = '', marks = [] } = {}) {
  const lo = Math.min(...values), hi = Math.max(...values), w = (hi - lo) / bins || 1, c = Array(bins).fill(0);
  values.forEach(v => c[Math.min(bins - 1, Math.floor((v - lo) / w))]++);
  const top = Math.max(...c) * 1.12, A = axisY(0, top, v => v), bw = (W - M.l - M.r) / bins;
  const x = v => M.l + (W - M.l - M.r) * (v - lo) / ((hi - lo) || 1);
  const b = c.map((n, i) => `<rect class="hb" style="--i:${i}" x="${M.l + i * bw + 1}" y="${A.y(n)}" width="${bw - 2}" height="${A.y(0) - A.y(n)}" fill="${GOLD}" opacity=".85"><title>${esc(fmt(lo + i * w))} to ${esc(fmt(lo + (i + 1) * w))}: ${n} runs</title></rect>`).join('');
  const mk = marks.map(m => `<line class="mark" x1="${x(m.value)}" x2="${x(m.value)}" y1="${M.t}" y2="${H - M.b}"/><text class="markt" x="${x(m.value) + 3}" y="${M.t + 10}">${esc(m.label)}</text>`).join('');
  const xt = [lo, (lo + hi) / 2, hi].map(v => `<text class="tick" x="${x(v)}" y="${H - M.b + 16}" text-anchor="middle">${esc(fmt(v))}</text>`).join('');
  return svg(A.g + b + mk + xt, W, H, label);
}

export function waterfall(items, { fmt = v => v, label = '' } = {}) { // items: {label, value, total?}
  let run = 0; const steps = items.map(it => { const s = it.total ? { ...it, a: 0, b: it.value } : { ...it, a: run, b: run + it.value }; run = it.total ? it.value : run + it.value; return s; });
  const lo = Math.min(0, ...steps.map(s => Math.min(s.a, s.b))), hi = Math.max(...steps.map(s => Math.max(s.a, s.b))) * 1.1, A = axisY(lo, hi, fmt), bw = (W - M.l - M.r) / steps.length;
  const g = steps.map((s, i) => { const x = M.l + i * bw + bw * .15, y = A.y(Math.max(s.a, s.b)), h = Math.abs(A.y(s.a) - A.y(s.b)); const col = s.total ? CHAMP : s.value >= 0 ? GREEN : RED;
    return `<g class="bar" style="--i:${i}"><rect x="${x}" y="${y}" width="${bw * .7}" height="${Math.max(1, h)}" rx="2" fill="${col}"><title>${esc(s.label)}: ${esc(fmt(s.value))}</title></rect><text class="vl" x="${x + bw * .35}" y="${y - 5}" text-anchor="middle">${esc(fmt(s.value))}</text><text class="xl" x="${x + bw * .35}" y="${H - M.b + 16}" text-anchor="middle">${esc(s.label)}</text></g>`; }).join('');
  return svg(A.g + `<line class="zero" x1="${M.l}" x2="${W - M.r}" y1="${A.y(0)}" y2="${A.y(0)}"/>` + g, W, H, label);
}

export function scatter(points, { xfmt = v => v, yfmt = v => v, xl = '', yl = '', label = '', onKey = '' } = {}) {
  const xs = points.map(p => p.x), ys = points.map(p => p.y), xlo = Math.min(...xs) * .9, xhi = Math.max(...xs) * 1.08, ylo = Math.min(0, ...ys), yhi = Math.max(...ys) * 1.12;
  const A = axisY(ylo, yhi, yfmt), x = v => M.l + (W - M.l - M.r) * (v - xlo) / ((xhi - xlo) || 1);
  const g = points.map((p, i) => `<g class="pt${p.key === onKey ? ' on' : ''}" style="--i:${i}" data-key="${esc(p.key)}" tabindex="0" role="button" aria-label="${esc(p.name)}"><circle cx="${x(p.x)}" cy="${A.y(p.y)}" r="${p.r || 9}" fill="${p.color || GOLD}"><title>${esc(p.name)}: ${esc(yfmt(p.y))}, ${esc(xfmt(p.x))}</title></circle><text x="${x(p.x)}" y="${A.y(p.y) + 4}" text-anchor="middle" class="ptl">${esc(p.key)}</text></g>`).join('');
  const xt = [xlo, (xlo + xhi) / 2, xhi].map(v => `<text class="tick" x="${x(v)}" y="${H - M.b + 16}" text-anchor="middle">${esc(xfmt(v))}</text>`).join('');
  return svg(A.g + g + xt + `<text class="axl" x="${W - M.r}" y="${H - 4}" text-anchor="end">${esc(xl)}</text><text class="axl" x="${M.l}" y="${M.t - 2}">${esc(yl)}</text>`, W, H, label);
}

export function heat(rows, cols, { label = '', names = ['Low', 'Medium', 'High'] } = {}) {
  const lw = 140, cw = (W - lw - 10) / cols.length, h = rows.length * 30 + 44, col = [null, GREEN, AMBER, RED];
  const head = cols.map((c, j) => `<text class="xl" x="${lw + j * cw + cw / 2}" y="14" text-anchor="middle">${esc(c)}</text>`).join('');
  const g = rows.map((r, i) => `<text class="yl" x="${lw - 8}" y="${40 + i * 30}" text-anchor="end">${esc(r.unit)}</text>` + r.v.map((v, j) => `<rect class="cell" style="--i:${i * cols.length + j}" x="${lw + j * cw + 2}" y="${24 + i * 30}" width="${cw - 4}" height="26" rx="3" fill="${col[v]}" opacity=".85" tabindex="0"><title>${esc(r.unit)} · ${esc(cols[j])}: ${names[v - 1]}</title></rect>`).join('')).join('');
  return svg(head + g, W, h, label);
}

export function tornadoChart(rows, { fmt = v => v, label = '' } = {}) {
  const lw = 190, h = rows.length * 34 + 30, m = Math.max(...rows.flatMap(r => [Math.abs(r.lo), Math.abs(r.hi)])) * 1.15 || 1, cx = lw + (W - lw - 20) / 2, s = (W - lw - 20) / 2 / m;
  const g = rows.map((r, i) => { const y = 10 + i * 34;
    return `<g class="hbar" style="--i:${i}"><text class="yl" x="${lw - 8}" y="${y + 16}" text-anchor="end">${esc(r.name)}</text><rect x="${cx + r.lo * s}" y="${y + 4}" width="${Math.max(1, -r.lo * s)}" height="18" fill="${RED}" rx="2"><title>${esc(fmt(r.lo))}</title></rect><rect x="${cx}" y="${y + 4}" width="${Math.max(1, r.hi * s)}" height="18" fill="${GREEN}" rx="2"><title>${esc(fmt(r.hi))}</title></rect></g>`; }).join('');
  return svg(`<line class="zero" x1="${cx}" x2="${cx}" y1="4" y2="${h - 20}"/><text class="tick" x="${cx}" y="${h - 4}" text-anchor="middle">change in NPV vs base</text>` + g, W, h, label);
}

// Flow diagram: one source splitting into outcomes, with travelling particles (CSS animated).
export function flows(src, outs, { fmt = v => v, label = '' } = {}) {
  const total = outs.reduce((s, o) => s + o.value, 0) || 1, h = 240, x0 = 120, x1 = W - 150; let y = 20;
  const g = outs.map((o, i) => { const th = Math.max(6, (h - 60) * o.value / total), yy = y; y += th + 18; const sy = 40 + (h - 80) * (outs.slice(0, i).reduce((s, q) => s + q.value, 0) + o.value / 2) / total;
    const d = `M${x0},${sy} C${(x0 + x1) / 2},${sy} ${(x0 + x1) / 2},${yy + th / 2} ${x1},${yy + th / 2}`;
    return `<path class="flow" d="${d}" stroke="${o.color || GOLD}" stroke-width="${th}" opacity=".35"><title>${esc(o.label)}: ${esc(fmt(o.value))}</title></path><path class="flowdot" d="${d}" stroke="${o.color || GOLD}" style="--i:${i}"/>
      <text class="yl" x="${x1 + 8}" y="${yy + th / 2 + 4}">${esc(o.label)} · ${esc(fmt(o.value))}</text>`; }).join('');
  return svg(`<rect x="${x0 - 14}" y="30" width="14" height="${h - 60}" fill="${CHAMP}" rx="2"/><text class="yl" x="${x0 - 20}" y="${h / 2}" text-anchor="end">${esc(src)}</text>` + g, W, h, label);
}
