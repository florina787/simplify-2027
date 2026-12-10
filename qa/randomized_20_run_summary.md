# Randomized 20-run QA campaign: summary

**What this is.** This is a repeatable stress test of the whole Simplify 2027 application. Twenty independent end-to-end runs (QA-2027-001 … 020)
each use their own random seed, scenario and inputs. All of them derive from one master seed (20271210), so anyone can rerun the identical campaign:

```bash
python qa/run_campaign.py --label mine     # starts its own isolated server on port 8127; about 22 minutes
python qa/build_qa_report.py               # rebuilds the combined CSV and config from qa/campaigns/*/
```

**Fixed vs randomized.** The case facts and board mandates never change. These are the 194,369 headcount, $82,044 median pay, max 7 layers,
min span 6, average span 8 and a 25% manager-cost cut. Only the experimental parameters are randomized: unit span limits, the IRM exemption, CIB
exceptions, pay multiple, overhead load, attrition, redeployment, severance, programme cost, delays, AI adoption, discount rate, retention
budget and the organisation seed. One run in five uses boundary values. Details are in `randomized_20_run_config.json`.

## Results

Three campaigns were run with the same 20 seeds and inputs. None was overwritten. All three are in `randomized_20_run_results.csv`, marked by the `campaign` column.

| Campaign | When (UTC, 10 Dec 2026) | Code | Pass | Fail | Blocked | Defect observations | Run time |
|---|---|---|---|---|---|---|---|
| `initial` | 16:26–16:39 | before fixes | **2** | **18** | 0 | 39 | 12.5 min |
| `postfix` | 16:44–17:08 | D-01…D-05 fixed | **16** | **4** | 0 | 4 | 23.7 min |
| `final` | 17:08–17:30 | D-01…D-05 + runner fix R-05 | **20** | **0** | 0 | 0 | 22.0 min |

**Final post-fix pass rate: 20 / 20 (100%)** in the `final` campaign. Every run executed. In each one, the scenario engine ran, the result was
recomputed independently in-process, and the browser step ran. No run is counted as a pass that crashed or was blocked.

The initial campaign's 18 failures came from five application defects and four runner defects. The worst was D-01, which crashed the scenario engine in 10 of
the 20 runs. The post-fix campaign's 4 failures were all one runner defect (R-05). See `randomized_20_run_failures.md` for every
failure, its root cause and its fix.

## What every run checks

| Layer | What is verified | How |
|---|---|---|
| Application / API | Every endpoint for the run's features answers correctly. Deliberate bad inputs get a 4xx with a reason, never a 500 or silent acceptance. RBAC refusals are correct. | HTTP calls to the isolated QA server |
| Analytical | Scenario ID recomputed. All five mandates evaluated with valid statuses. People-flow identities add up. M2/M3/M4 consistent with the future organisation. NPV recomputed from monthly cash flows (within $5,000). The same inputs rerun in-process give an identical hash. The independent M2 validator agrees with the engine. | In-process engine and `simplify.reconcile` |
| Copilot | Mandate wording matches the engine. Every number in an answer appears in the tool output. An unresolved fact is called UNRESOLVED. An unavailable model (Qwen) falls back and says so. | `/api/chat` |
| Visualization | Pages render, with no blank page and no `undefined`/`NaN`/`[object Object]`. Charts are present where expected. Nothing overflows. The Studio shows the API's manager count. Repeated clicks, refresh mid-run and back navigation all work. | Real Chromium via Playwright (`qa/browser_check.js`) |
| Persistence / reproducibility | The scenario is saved once (no duplicates on repeated runs). The reproducibility button reports identical. | API + SQLite in the QA folder |
| Export | Required CSVs written for the run's scenario, with one root and layer sums matching | `compliance.export_required` into the QA folder |

## Coverage

All 20 modules required by the brief were exercised in every campaign. Each was used at least twice, in random order:

| Module | Runs | Module | Runs |
|---|---|---|---|
| Command Centre | 5 | Digital Twin | 4 |
| Data Science Lab | 2 | Org Design Studio | 7 |
| Data Universe / pipeline | 3 | Optimization | 7 |
| Evidence | 5 | Scenario Compare | 3 |
| Statistical Analysis | 6 | Finance | 6 |
| Copilot | 4 | Leadership Session | 4 |
| Consequence Simulator | 4 | Risk / Governance | 2 |
| Capability Map | 5 | Observatory | 6 |
| Submission / Reproducibility Centre | 3 | CSV exports | 6 |
| API endpoints | 7 | Navigation | 3 |

All 14 deliberate-failure tests were run (20 failure cases in total): missing inputs, invalid numbers, zero and small population, extreme spans,
impossible layers, missing evidence, unavailable capability, client timeout, empty results, invalid scenario references, repeated actions,
refresh during execution and failed export, plus path traversal. In the final campaign, every one was handled correctly.

## Browser-level testing (reported separately from API and back-end checks)

A passing API test does not prove the UI works, so the browser results are counted on their own.

| Campaign | Runs with a browser step | Browser assertions | Failed | Page visits | Distinct pages | Viewports | JS errors |
|---|---|---|---|---|---|---|---|
| initial | 7 (13 runs never reached it: D-01 / R-01) | 202 | 0 | 32 | 16 | 390×844 ×4, 1280×800 ×2, 1440×900 ×1 | 0 |
| postfix | 20 | 544 | 0 | 84 | 17 | 390×844 ×8, 1280×800 ×8, 1440×900 ×4 | 0 |
| final | 20 | 539 | 0 | 83 | 17 | 390×844 ×8, 1280×800 ×8, 1440×900 ×4 | 0 |

**Fresh-install sweep (after the campaigns).** The campaign's browser step ran against a server started from the developer's working copy.
A separate check cloned the private repository into an empty folder and ran only the documented setup steps. It then loaded all 27 pages
(`qa/page_sweep.js`) and called all 37 parameterless GET routes. This found D-06 (the front page failed on a fresh clone) and D-07
(console errors when leaving a page mid-load). After the fixes, two consecutive sweeps loaded **27/27 pages with 0 JavaScript errors,
0 failed API calls and no `undefined`/`NaN` text**, and **37/37 GET routes returned 200**.

Browser limits: headless Chromium only (no Firefox, Safari or real mobile devices); 3 viewport sizes; no screen-reader testing.
The 3D views are checked for rendering and overflow, not for visual correctness frame by frame.

## Production isolation

The QA server runs on port 8127 with its own database, exports and gold folder under `qa/runtime/<campaign>/`. It never uses port 8027.

| Check | initial | postfix | final |
|---|---|---|---|
| Runner fingerprint (`data/app.db`, `outputs/*.csv`, `data/gold/*`) | `data/app.db` changed (I-01) | unchanged | unchanged |
| Independent SHA-256 of all 69 files under `data/` and `outputs/` | not taken | not taken | **identical before and after** |

I-01 was investigated before any further work. The change was four telemetry rows and one audit row at 16:29:07 UTC, from re-recording the
Studio GIF on the production server while the initial campaign ran. No production row carries a QA run ID. See the failures file.

## Defects

| | Count |
|---|---|
| Application defects found | 7 (D-01 … D-07) |
| Fixed, each with a regression test or re-check | 7 |
| Outstanding | 0 known |
| Runner (test-script) defects found and fixed | 5 (R-01 … R-05) |

## Other release checks (after the final campaign)

| Check | Result |
|---|---|
| `python -m pytest -q` (after all fixes) | **81 passed, 0 failed, 0 skipped** in 154 s |
| 17 reproducible CSVs from a fresh clone (documented steps) | **17/17 byte-identical** to the recorded reference SHA-256 values |
| Features not exercised by the campaign | Live model inference (Qwen/Gemini), which is not available in the build environment and is shown as unavailable, never as active. Document upload ingestion, which is covered by the API but not randomized. |
