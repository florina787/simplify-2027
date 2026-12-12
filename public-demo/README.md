# Simplify 2027 · public demo

A static, self-contained demonstration of the Simplify 2027 decision tool, published with GitHub Pages.

- **Everything is computed in the browser** by `assets/engine.js`, on a small fictional organisation generated from a fixed seed.
- **Nothing from the original case is included**: no names, figures, documents, data or private links. `audit.sh` checks every build for case wording and figures, credentials, data files and backend calls, and the deployment stops if it finds any.
- **No backend.** The full application's Python engine, optimiser, Copilot and fairness screens are not part of this site; pages that would need them say so.

## Run it locally

```bash
cd public-demo
python3 -m http.server 8000
```

Then open http://localhost:8000/.

## Files

| Path | What it is |
|---|---|
| `index.html` | The page shell |
| `assets/engine.js` | The demo engine: organisation generator, design rules, money, Monte Carlo, strategies |
| `assets/app.js` | Routing and the pages |
| `assets/charts.js` | Lightweight SVG charts |
| `assets/scenes.js` | Three.js globe and organisational twin (loaded only when visible) |
| `assets/explainers.js` | The ten "how it works" animations, drawn on canvas |
| `vendor/three.module.min.js` | Three.js r160 (MIT licence) |
| `audit.sh` | The confidentiality audit run before every deployment (not published) |
