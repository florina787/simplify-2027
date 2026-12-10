# Assignment compliance matrix

Checked against the repository on 10 Dec 2026. Each status was checked by running the code or reading the files, not from memory.

**Status key**
- **VERIFIED:** run in this session and the output checked.
- **IMPLEMENTED (not verified):** code exists, no fresh check.
- **PARTIAL:** some of it is done.
- **MISSING:** not built.
- **STALE:** exists but contradicts current outputs.

## A. The six mandate tensions (from the initial plan)

| # | Lead from the brief | Status | Evidence in the repo |
|---|---|---|---|
| T1 | CFO "14,000 roles" counts VP+ titles, not managers | VERIFIED | 25% of VP+ ≈ 14,092 vs 25% of managers = 7,557 (`strategy.tensions`, Copilot `cfo_14000`) |
| T2 | Span 8 alone gives most of the 25% | VERIFIED | Engine: 30,228 → 23,427 managers (−22.5%), cost −25.1% (default plan V0) |
| T3 | CRO "spans ≤ 6" locks IRM and pushes others above 8 | VERIFIED | `lab.risk_exception_math`: others must average **8.24** with IRM at 6. The MILP with the IRM cap reports **M1 + M2 violations for IRM** (cannot fit 15,549 people in 7 layers at span 6; capacity 9,331) |
| T4 | Layer 7 is hardest; 69% below layer 7, 16 deep | VERIFIED | 132,623 below layer 7. Engine reaches max layer 7, and layer capacity is checked per unit |
| T5 | CHRO "redesign, not exits" can't deliver by Dec 2027 | VERIFIED | Hypothesis H5: 7%/yr manager attrition gives ≈ 2,285 leavers by Dec 2027 (90% interval 2,207–2,364) = 34% of the 6,801 roles. The top-rated 1.8× attrition multiplier is in the engine (retention lever) |
| T6 | Contingent workers hide management load | VERIFIED | 21,381 contingent, 8,552 directed by managers → average span including contingent is 8.44 |

## B. Initial work packages (A–E)

| Package | Status | Evidence | Gap |
|---|---|---|---|
| **A. Research fact base** (15+ facts, page, as-of and access dates) | VERIFIED, with 7 gaps | `outputs/fact_base.csv`: 36 rows; 28 VERIFIED, 1 SECONDARY, 7 UNRESOLVED; every row has location, publication and retrieval date. Q3-26 headcount 194,369 (10-Q / supplement p.4). Median pay $82,044 (proxy p.83). Federal, California and New York WARN | **UNRESOLVED:** U01 EEO-1 PDF (HTTP 404), U02 non-US by country, U03 segment headcount, U04 title vs people management, U05 US by state, U06 India retrenchment rules, U07 severance plan terms. UK notice rules: 1 row only. Philippines: named, not sourced |
| **B. Fixed-seed generator + calibration** | VERIFIED | `simplify/generate.py`, seed 2027. Calibration table: all 15+ targets within tolerance. Repeat run gives identical hash `61cf1eedd622b723`; a different seed gives a different hash | none |
| **C. Future-state model** (unit redesign, exits vs redeployment, cost, attrition, 4/5ths) | VERIFIED | `engine.py` + MILP. People, finance, fairness (four-fifths and significance flags) and legal outputs | Revenue and customer effects are proxies only |
| **D. Decision tool** | VERIFIED | FastAPI + browser app. The Data Science Lab is now the landing page. The browser test opened every Lab tab with 0 console errors | Strategy page cold start ≈ 90 s. Each consequence decision takes ≈ 30 s |
| **E. Memo, register, AI log** | PARTIAL | `docs/submission/ASSUMPTION_REGISTER.csv`: 61 rows. `docs/AI_LOG.md`: 567 words (≤ 1 page). `docs/DECISION_MEMO.md` regenerated 10 Dec 2026 from current engine runs: compares A, C and D; states that the default-weight frontier ranks A first and that recommending C is the candidate's judgement, with its price ($1.51bn NPV) and its M2 exception condition | `RESEARCH_AND_AI_LOG.md` and `REPRODUCIBILITY_GUIDE.md` are not written. The candidate must confirm the memo's recommendation |

## C. Data Science Laboratory directive (P0)

| P0 item | Status | Evidence |
|---|---|---|
| 1. First-layer navigation and landing | VERIFIED | Lab is the default route and first nav item. 8 primary destinations; other pages under "More workspaces" |
| 2. Data Observatory | VERIFIED | 28 sources with schema, sample, normalised form, validation, destination, dependent metrics and limitations. 3D Data Universe (click a planet to open the source); 2D table fallback |
| 3. Pipeline and governance | VERIFIED | 12 stages with live counts; graph checks 7/7; public-data rules; null analysis; entity resolution (2,991 of 3,000 unresolved, so never guessed); conflicts; lifecycle from collect to dispose; RBAC; outcome definitions |
| 4. Workforce EDA | VERIFIED | 12 charts with filters (unit, layer, job family). Each chart has metric, unit, population, period, source and classification. Headline totals match the engine (191,842; 30,228; $6.745bn) |
| 5. Hypothesis testing | VERIFIED | H1–H6 with H₀/H₁, test, n, statistic, effect size, CI, interpretation, implication, limitation and the data still needed. Synthetic artefacts are labelled as such: H3 ρ = −0.99 and H4 template skills are called **not evidence** |
| 6. Optimisation lab | VERIFIED | Live MILP (≈ 0.2 s) with sliders. Violations reported, never hidden. CRO arithmetic chart. Five strategies under the independent validator |
| 7. Five Flattening Experiments | VERIFIED | S1–S5 from real engine, strategy, finance, AI and bottleneck outputs. The tornado uses engine deltas |
| 8. Experiment registry | VERIFIED | SQLite `experiments`: dataset version, assumption version, seed, method, parameters, result and validation |
| 9. Data-driven visuals | VERIFIED | Dark chart panels and white text panels; GIFs in `docs/readme/` |
| 10. Copilot tools | VERIFIED (template provider) | "Average span to ten" goes through decomposition → MILP → IRM arithmetic → chart from the actual run (18,415 managers, −38.5% cost) |
| Decision priorities | VERIFIED | 21 items: 9 P0, 7 P1, 5 P2, from a stated rule (not a learned one) |
| Team and employee dashboards | VERIFIED | Structural metrics only. Synthetic records only; protected attributes, performance and exact pay withheld |

## D. Still missing or partial (honest list)

- **Automated tests:** no `tests/` folder exists. No pytest results are claimed.
- **Audit documents:** `REPOSITORY_DISCOVERY`, `GAP_CLOSURE_REPORT`, `ANALYTICAL_VALIDATION_REPORT` and `TEST_EXECUTION_REPORT` are not written.
- **Leadership Session Mode:** there is no 2-hour agenda or capture log. The existing Present page is a slideshow only.
- **Qwen:** not run. The model-runtime install was blocked, so the app uses the deterministic template assistant.
- **Governance tower, team network analysis, banking cycles, LSTM forecasting:** not implemented (deprioritised).
- **Data Universe:** live WebGL only, no recorded GIF yet. Reduced motion stops the animation.

## E. Confidentiality check

- The original brief (`.docx`) is **not** committed.
- **However, `florina787/Data-sets` is a PUBLIC GitHub repository.** The code, README and docs restate the mandates and given figures from the brief, which the brief asks not to share. Making the repository private is recommended. This session has not pushed since this was found.
