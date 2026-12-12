// Ten small canvas animations that explain what the system does, one step each.
// Drawn in code (no GIF files): sharp at any size, a few kilobytes in total, paused when off screen,
// and shown as a still final frame when the visitor prefers reduced motion.
const G = '#d4b675', CH = '#efe3c4', MU = 'rgba(239,227,196,.28)', GR = '#7fc8a9', AM = '#e0b35a', RD = '#d9776b';
const ease = x => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
const R = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(42);
const seeds = Array.from({ length: 80 }, () => [R(), R(), R()]);
const dot = (c, x, y, r, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); };
const ln = (c, a, b, x, y, col, w = 1) => { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(a, b); c.lineTo(x, y); c.stroke(); };
const txt = (c, s, x, y, col = CH, size = 11, al = 'left') => { c.fillStyle = col; c.font = `${size}px Inter, system-ui, sans-serif`; c.textAlign = al; c.fillText(s, x, y); };

export const STEPS = [
  { t: 'Enterprise data ingestion', s: 'Records from many sources stream into one landing zone, each tagged with where it came from.',
    d(c, w, h, t) { const bins = ['HR roster', 'Org chart', 'Finance', 'Filings']; bins.forEach((b, i) => { const y = 30 + i * (h - 50) / 3; txt(c, b, 8, y + 4, MU, 10); });
      ln(c, w - 60, 20, w - 60, h - 20, G, 2); txt(c, 'landing zone', w - 66, 14, G, 10, 'right');
      seeds.slice(0, 40).forEach(([a, b, s], i) => { const lane = i % 4, y0 = 30 + lane * (h - 50) / 3, p = (t * 1.6 + a) % 1; const x = 70 + p * (w - 140), y = y0 + (h / 2 - y0) * p * p * .3; dot(c, x, y, 2.2, p > .92 ? CH : G); }); } },
  { t: 'Raw data becomes structured', s: 'Scattered, messy records are typed, de-duplicated and checked, then snap into a clean table.',
    d(c, w, h, t) { const k = ease(t * 1.4); seeds.slice(0, 60).forEach(([a, b], i) => { const gx = 40 + (i % 12) * (w - 80) / 11, gy = 30 + Math.floor(i / 12) * (h - 60) / 4; const rx = a * w, ry = b * h;
      const bad = i % 17 === 5; dot(c, rx + (gx - rx) * k, ry + (gy - ry) * k, 3, bad ? (k > .9 ? RD : G) : (k > .9 ? CH : G)); });
      if (k > .95) txt(c, 'red = failed a quality rule, held back', 10, h - 6, RD, 10); } },
  { t: 'Knowledge graph forms', s: 'Facts, assumptions and calculations link up, so every number knows what it depends on.',
    d(c, w, h, t) { const n = 14, P = seeds.slice(0, n).map(([a, b]) => [30 + a * (w - 60), 20 + b * (h - 40)]); const k = t * 1.3;
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const o = (i * 7 + j * 3) % 11; if (o < 3 && k > (i + j) / (2 * n)) ln(c, ...P[i], ...P[j], MU, 1); }
      P.forEach((p, i) => dot(c, ...p, i % 4 === 0 ? 6 : 4, i % 4 === 0 ? CH : G)); } },
  { t: 'Constraints are evaluated', s: 'Each rule is tested against the design; bars turn green when the rule holds and amber when it needs an exception.',
    d(c, w, h, t) { const rules = ['Layer cap', 'Minimum span', 'Average span', 'Cost target', 'Deadline'], goal = [.8, .7, .75, .72, .8], val = [.92, .62, .79, .76, .84];
      rules.forEach((r, i) => { const y = 18 + i * (h - 26) / 5, v = val[i] * ease(t * 1.5 - i * .1); txt(c, r, 8, y + 12, MU, 10);
        c.fillStyle = v >= goal[i] ? GR : v > goal[i] * .85 && t > .8 ? AM : G; c.fillRect(110, y + 3, (w - 130) * v, 12); ln(c, 110 + (w - 130) * goal[i], y, 110 + (w - 130) * goal[i], y + 18, CH, 1.5); }); } },
  { t: 'Scenario simulations run', s: 'Each option branches into hundreds of possible futures; the spread shows how sure the answer is.',
    d(c, w, h, t) { const k = ease(t * 1.2); for (let i = 0; i < 46; i++) { const [a, b] = seeds[i]; c.strokeStyle = i % 9 ? 'rgba(212,182,117,.35)' : CH; c.lineWidth = i % 9 ? 1 : 1.6; c.beginPath(); c.moveTo(20, h / 2);
      for (let x = 0; x <= k; x += .04) { const y = h / 2 - (a - .5) * x * h * .9 - Math.sin(x * 8 + b * 6) * 6 * x; c.lineTo(20 + x * (w - 40), y); } c.stroke(); } } },
  { t: 'Financial impact is built up', s: 'Savings and costs stack into a bridge, and only real cash counts; freed-up capacity is shown apart.',
    d(c, w, h, t) { const it = [['Exits', .55, GR], ['Redeploy', .2, GR], ['Severance', -.28, RD], ['Programme', -.1, RD], ['Net', .37, CH]]; let run = 0; const bw = (w - 40) / 5, base = h - 22, sc = h * .95;
      it.forEach(([n, v, col], i) => { const k = ease(t * 1.6 - i * .18); const a = n === 'Net' ? 0 : run, b = n === 'Net' ? v : run + v; if (n !== 'Net') run += v;
        c.fillStyle = col; const y0 = base - Math.max(a, a + (b - a) * k) * sc, hh = Math.abs(b - a) * k * sc; c.fillRect(24 + i * bw, y0, bw * .66, hh); txt(c, n, 24 + i * bw + bw * .33, h - 6, MU, 10, 'center'); }); } },
  { t: 'Organisation transforms', s: 'Deep chains of single-report managers fold into fewer, wider layers.',
    d(c, w, h, t) { const k = ease((t - .15) * 1.4); const before = 8, after = 4; const L = Math.round(before + (after - before) * k);
      for (let l = 0; l < L; l++) { const n = Math.min(26, Math.round(Math.pow(1.55 + k * 1.4, l))); const y = 16 + l * (h - 30) / (L - 1 || 1);
        for (let j = 0; j < n; j++) dot(c, w / 2 + (j - (n - 1) / 2) * Math.min(18, (w - 40) / n), y, l === 0 ? 5 : 3, l === 0 ? CH : G); }
      txt(c, `${L} layers`, w - 8, h - 6, CH, 11, 'right'); } },
  { t: 'Risk and governance assessed', s: 'Every unit is scanned for fairness, legal notice, control and deadline risk before approval.',
    d(c, w, h, t) { const cx = w / 2, cy = h / 2, r = Math.min(w, h) * .42, a = t * Math.PI * 4;
      [1, .66, .33].forEach(f => { c.strokeStyle = MU; c.beginPath(); c.arc(cx, cy, r * f, 0, 7); c.stroke(); });
      c.fillStyle = 'rgba(212,182,117,.16)'; c.beginPath(); c.moveTo(cx, cy); c.arc(cx, cy, r, a - .5, a); c.fill();
      seeds.slice(0, 12).forEach(([p, q], i) => { const ang = p * 6.28, rr = r * (.25 + q * .7), lit = ((a - ang) % 6.28 + 6.28) % 6.28 < 2.4; dot(c, cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr, 4, lit ? (i % 5 === 0 ? RD : i % 3 === 0 ? AM : GR) : MU); }); } },
  { t: 'Evidence links to the recommendation', s: 'Each claim in the recommendation is traced back to a cited source and a tested calculation.',
    d(c, w, h, t) { const src = 6; for (let i = 0; i < src; i++) { const y = 18 + i * (h - 36) / (src - 1); dot(c, 30, y, 5, CH); txt(c, `source ${i + 1}`, 40, y + 4, MU, 9);
      const k = ease(t * 1.5 - i * .1); const mx = 30 + (w - 90) * k, my = y + (h / 2 - y) * k; ln(c, 30, y, mx, my, G, 1.2); }
      dot(c, w - 50, h / 2, 10 * ease(t * 1.3 - .4) + 1, G); txt(c, 'recommendation', w - 50, h / 2 + 26, CH, 10, 'center'); } },
  { t: 'Decision intelligence output', s: 'One page leadership can act on: the options, their price, the evidence and the open risks. People decide.',
    d(c, w, h, t) { const rows = ['Options compared', 'Price of each choice', 'Evidence and assumptions', 'Open risks and owners', 'Decision: leadership']; c.strokeStyle = G; c.strokeRect(20, 10, w - 40, h - 20);
      rows.forEach((r, i) => { const k = ease(t * 1.8 - i * .2); if (k <= 0) return; c.globalAlpha = k; dot(c, 38, 30 + i * (h - 40) / 5, 4, i === 4 ? CH : GR); txt(c, r, 50, 34 + i * (h - 40) / 5, i === 4 ? G : CH, 11); c.globalAlpha = 1; }); } },
];

export function mount(canvas, step) {
  const c = canvas.getContext('2d'), red = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let raf = 0, vis = false, t0 = performance.now();
  const size = () => { const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio); canvas.width = r.width * d; canvas.height = r.height * d; c.setTransform(d, 0, 0, d, 0, 0); };
  const draw = t => { const r = canvas.getBoundingClientRect(); c.clearRect(0, 0, r.width, r.height); STEPS[step].d(c, r.width, r.height, t); };
  const frame = now => { raf = 0; if (!vis || document.hidden) return; draw(((now - t0) / 6000) % 1 * 1.15); raf = requestAnimationFrame(frame); };
  const io = new IntersectionObserver(es => { vis = es[0].isIntersecting; if (vis) { size(); if (red) draw(1); else if (!raf) raf = requestAnimationFrame(frame); } }, { threshold: .05 });
  io.observe(canvas); document.addEventListener('visibilitychange', () => { if (!document.hidden && vis && !red && !raf) raf = requestAnimationFrame(frame); });
  return () => { io.disconnect(); if (raf) cancelAnimationFrame(raf); };
}
