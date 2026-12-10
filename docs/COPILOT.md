# Decision Copilot: deterministic-first rebuild

The Decision Copilot answers questions about the Simplify 2027 case. It is in the app at `#copilot` and in the docked chat on every page. Every number it shows comes from a registered Python function over the engine, the strategy reconciliation, the assumption register or the evidence base. A language model is optional. It may only reword the direct answer, under the numeric guard.

## 1. The HTTP 500 on "Hi" and "Explain this page"

**What we could reproduce.** On a fresh database with the server just started, two defects returned HTTP 500 on ordinary requests:

| Defect | Cause | Effect | Fix |
|---|---|---|---|
| C-01 "database is locked" | The startup warm-up threads (reference scenario, five strategies) write to SQLite while request handlers also write. The old `/api/chat` writes an audit row and a telemetry trace on every message, including "Hi". SQLite connections had no busy timeout, so the losing writer failed at once. | `/api/run` and `/api/chat` could return 500 while the server was warming up. | `service._db()` now sets a 30 s busy timeout and WAL journal mode. `consequences` and `lab` read with a timeout. |
| C-02 V0 race | Two first requests to `/api/live/state` both tried to create version V0. | `UNIQUE constraint failed: versions.id`, a 500 on the first page load. | A lock plus `insert or ignore` (`changes._ensure_v0`). |
| C-03 structural | The old assistant ran the full engine (`summary_fn`) *before* routing any message. | Any engine or dependency failure broke even "Hi". | Conversation, help, health and page questions never touch the engine. `/api/chat` falls back to the deterministic Copilot and returns a structured answer with a reference id (HTTP 200) instead of a 500. |

Also hardened: text-mode `open()` calls now pass `encoding="utf-8"`, so Windows default code pages cannot break JSON reads.

**What is not confirmed.** The exact exception behind the two `error_id`s on your machine (`3aea830513`, `878092518e`) is in your server terminal, right after `error_id=…`. C-01 matches the symptoms (it happens on a freshly started server and affects "Hi"). Your traceback is still needed to confirm it.

## 2. Architecture

```
question ─► normalise (synonyms, number words) ─► guard (injection, individuals, protected traits)
        ─► meta intents (greeting, help, health, explain page) ─► entities (mandate, option, unit, stakeholder, calc id)
        ─► what-if parser ─► catalogue match (TF-IDF words + character n-grams) ─► context (follow-ups)
        ─► deterministic function (simplify/intel/compute.py) ─► validation ─► answer structure
        ─► 1–3 visual specs (simplify/intel/viz.py) ─► evidence, assumptions, limitations ─► optional wording by a local model
```

| Layer | File | Role |
|---|---|---|
| Knowledge engine | `simplify/intel/kb.py` | Read-only access. Keeps GIVEN / RESEARCHED / DERIVED / ASSUMED / UNRESOLVED / JUDGEMENT apart. Records errors for health. |
| Deterministic reasoning | `simplify/intel/compute.py` | 62 functions. Each returns direct answer, findings, reasoning, numbers (with tag and calc id), visuals, evidence, assumptions, limitations, consequences and follow-ups. |
| Analytical engine | `simplify/service.py`, `engine.py` (unchanged) | Numerical authority. What-ifs run full scenarios and are never saved. |
| Visualisation registry | `simplify/intel/viz.py`, `app/static/intel.js` | 16 chart types. Every spec has a title, units, explanation, source and an accessible table (Table/Chart toggle). |
| Optional language model | `simplify/llm.py` (existing) | Off unless the user ticks "let the local language model reword". Only the direct answer is reworded. Any number not produced by the tools rejects the text. |
| Question catalogue | `simplify/intel/catalogue.py`, `outputs/copilot_catalogue.json` | 108 canonical questions, 342 paraphrases, 9 categories (A mandates … I assignment). |
| Router | `simplify/intel/router.py` | Paraphrases, synonyms, follow-ups ("what about option D?", "and the CRO?", "why?"), multi-part, what-if, clarification, out-of-scope gate. |
| Orchestrator | `simplify/intel/copilot.py` | `ask()` never raises. A failed calculation becomes a `degraded` answer with a reference id and no estimated numbers. |

**APIs**

- `POST /api/copilot`: `{question, context, page, overrides, narrate}`.
- `GET /api/copilot/health`: component status. Recent error references (type and stage only) are shown for the `people_analytics` role. Tracebacks stay in the server log.
- `GET /api/copilot/catalogue`.
- `POST /api/chat`: older shape, hardened as above.

**What still needs a language model:** nothing that is shown as a result. Free-form wording of answers is the only use. Questions outside the catalogue are declined rather than improvised.

## 3. Golden evaluation (measured, `python qa/copilot_eval.py`)

See [`qa/copilot_eval_report.md`](../qa/copilot_eval_report.md) for the current numbers and every failure. At the time of writing:

- **Routing:** held-out phrasings 80/88 (90.9%). The catalogue's own paraphrases score 450/450, but that is an upper bound, not a measure of generalisation.
- **Conversation handling:** multi-part 6/6, follow-ups 8/8, adversarial refusals 8/8, out-of-scope declined 6/6, greetings, help and explain-page on 13 pages 19/19.
- **Execution:** all 108 catalogue entries ran 108/108 without error, with visuals valid 106/106 and evidence present 108/108.
- **Calculation checks:** 14/14 answers equal the engine or reconciliation values they quote.
- **Forced engine failure:** 5/5 degraded answers with a reference id, and no exceptions.

The eight held-out misroutes are listed in the report. They are not hidden and were not patched by copying the test phrases into the catalogue.

## 4. Limitations

- Routing is lexical and deterministic. Unusual phrasings can misroute (about 1 in 11 held-out). The answer always shows the matched entry and the runner-up so a misroute is visible.
- Stakeholder stances are rule-based analyst judgement over engine outputs, not the stakeholders' words.
- Conversation history is kept in the browser's local storage only.
- The diagnostics role is a prototype header (`X-Role`), not real authentication.

## Response time (measured 10 Dec 2026, this machine, 4 cores)

Target: every answer and every chart page under 5 seconds.

| Measurement | Before | After |
|---|---:|---:|
| One engine scenario (what-if) | 12.4–13.0 s | 4.0–4.8 s |
| Copilot what-if answer (fresh values, over HTTP) | ~13 s | 3.8–4.5 s |
| Other Copilot answers | 0.01–0.1 s | 0.01–0.1 s |
| Slowest question in `qa/copilot_eval.py` | ~13 s | 4.51 s |
| Slowest chart page (War Room) | 8.0 s | 0.26 s |
| Slowest answer while the server is still warming up | 15.2 s | 4.64 s |

What changed. Every result is identical to before: each engine output was compared field by field for two scenarios, and only `runtime_sec` differs.
- Monte Carlo NPV range (600 draws) reads the cash-flow arrays directly instead of building a table per draw (7.8 s to 0.1 s). The formulas live in one function (`finance._cf_arrays`), used by both paths.
- Org-graph validation uses scipy sparse graphs with the same definition as `networkx.is_arborescence` (3.4 s to 0.2 s); a test compares both on valid and deliberately broken trees.
- Baseline text columns are held as plain Python strings; Arrow-backed strings made id look-ups about 10× slower.
- Redeployment assignment and candidate matching use one grouped pass instead of nested row loops, so the optimiser sees the same pairs in the same order.
- The baseline 3D-twin aggregate is computed once per baseline.
- Start-up warm-up (the reference scenario, five strategy options, default War Room) runs in a separate worker process, so it does not compete with users for CPU. Warm-up only fills the in-memory cache and writes nothing to scenario history. Any remaining in-process warm-up gives way to user requests.

Limits. A what-if with new values still needs one full engine run (~4–4.5 s here). A slower machine will take longer, and the numbers above are from this machine only. Re-asking the same what-if is instant because results are cached (last 12 scenarios).

Also fixed: "What if severance is 20%?" used to fall back to a default multiplier of 1.5. It now sets 1.2, and the answer states how the percentage was read: a bare percentage means more generous; say "lower" or "cut" for a reduction.
