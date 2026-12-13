# Deployment and capability limits

## What runs where

- **Full application** (`app/`, `simplify/`):
  - Needs the Python server (FastAPI and the engine).
  - Every Leadership Story chapter and every Explore page works only when that server is running.
  - It is **not** a GitHub Pages application.
- **Public static demo** (`public-demo/`):
  - A separate, fictional, synthetic organisation with its own browser engine.
  - It is unchanged by this work, and it does not contain the full application, its data or case-specific figures.

## Boundaries kept by the Leadership Story

- No new API, model, agent, integration or database. The story calls only existing endpoints, and a test enforces this (`tests/test_leadership_story.py`).
- No static or mock values. Every figure is read from an engine response, and a missing value is shown as UNAVAILABLE.
- The proposal comes from the canonical decision record (`meta.decision`). The model ranking is shown beside it, never in place of it.
- Decisions are shown as PROPOSED until leadership records them in the Leadership Session.
- Fairness and legal results are screening, not a legal determination. No individual is named, ranked or selected.

## Capability status

Statuses are defined in `/api/capabilities` and shown on the Capability Map:

| Status | Meaning |
|---|---|
| IMPLEMENTED_TESTED | Code plus an automated test. |
| IMPLEMENTED | Code runs in the app, with no dedicated test. |
| PROTOTYPE | A demo path only. |
| PLANNED | Designed, not built. |
| RESEARCH | An open question. |
| BLOCKED | Cannot run here; the reason is given. |

## Publishing

The source repository holds case-specific assessment material. Before pushing it anywhere public, check the repository's visibility and confirm that the destination is approved. GitHub Pages publishes only the audited `public-demo/`, through `.github/workflows/deploy-pages.yml`, and that workflow runs `public-demo/audit.sh`, which fails closed.
