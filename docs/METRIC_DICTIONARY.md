# Metric dictionary

Every metric shown in the memo, the CSVs or the app. Fields: meaning, formula, numerator, denominator, unit, population, period, source, classification, purpose, interpretation, example, limitations, code location. Examples are from the reference scenario (memo proposal C, `SC-fdf27712914e`) unless stated.

Classification: **Researched** (public source), **Given** (case fact sheet), **Derived** (computed from reporting lines or other data), **Modelled** (engine calculation using assumptions), **Assumed** (labelled assumption), **MEASURED** (telemetry from this process).

| # | Metric |
|---|---|
| 1 | Headcount |
| 2 | In-scope employees |
| 3 | People manager |
| 4 | Layer |
| 5 | Average span of control |
| 6 | Managers below minimum span |
| 7 | Share below layer 7 |
| 8 | People-manager cost |
| 9 | Manager cost reduction % |
| 10 | Benefit (cash) |
| 11 | Cost avoidance |
| 12 | Capacity released |
| 13 | One-time cost |
| 14 | Net operating benefit |
| 15 | NPV (5-year) |
| 16 | Payback month |
| 17 | Displaced / redeployed / exits / involuntary |
| 18 | Timeline buffer |
| 19 | Operational risk index |
| 20 | Weighted strategy score |
| 21 | Four-fifths impact ratio |
| 22 | Calibration gap |
| 23 | API availability |
| 24 | Copilot latency p50/p95 |

## 1. Headcount

| Field | Value |
|---|---|
| Meaning | Employees in the synthetic organisation |
| Formula | count(employee_id) |
| Numerator | employees |
| Denominator | — |
| Unit | people |
| Population | All employees incl. AUDIT and the CEO |
| Period | Baseline snapshot (calibrated to 30 Sep 2026) |
| Source | F01 Q3 2026 10-Q / supplement p.4 (194,369) |
| Classification | Researched target; simulated value |
| Purpose | Anchor the synthetic organisation to the published size |
| Interpretation | Equal to the researched figure by construction |
| Example | 194,369 |
| Limitations | Excludes 21,381 contingent workers (reported separately) |
| Code | simplify/cli.py calibrate; simplify/generate.py |

## 2. In-scope employees

| Field | Value |
|---|---|
| Meaning | Employees covered by the mandates |
| Formula | count(employee_id where unit != AUDIT) |
| Numerator | in-scope employees |
| Denominator | — |
| Unit | people |
| Population | All units except Internal Audit (independence) |
| Period | Baseline and future state |
| Source | Scope rule (assumption register) |
| Classification | Assumed scope rule |
| Purpose | Denominator for M1–M4 |
| Interpretation | Future value falls only by exits |
| Example | 191,842 → 188,391 (option C) |
| Limitations | Scope choice changes every ratio; stated, not hidden |
| Code | simplify/generate.py:323 in_scope |

## 3. People manager

| Field | Value |
|---|---|
| Meaning | Employee with at least one direct report |
| Formula | direct_reports(e) >= 1 |
| Numerator | — |
| Denominator | — |
| Unit | flag |
| Population | In-scope employees |
| Period | Snapshot |
| Source | Derived from manager_id |
| Classification | Derived |
| Purpose | Defines who counts for M2, M3, M4 |
| Interpretation | Titles are not used; only reporting lines |
| Example | 30,228 → 23,327 (option C) |
| Limitations | Matrix or dotted-line management is not represented |
| Code | simplify/orgmetrics.py derive |

## 4. Layer

| Field | Value |
|---|---|
| Meaning | Distance from the CEO |
| Formula | 1 + number of managers above e (CEO = 1) |
| Numerator | — |
| Denominator | — |
| Unit | level |
| Population | Every employee |
| Period | Snapshot |
| Source | Derived from manager_id by walking parents |
| Classification | Derived |
| Purpose | Test M1 (no one below layer 7) |
| Interpretation | Lower is closer to the CEO |
| Example | max 16 → 7 |
| Limitations | Assumes one CEO root; a cycle or second root raises an error |
| Code | simplify/orgmetrics.py derive |

## 5. Average span of control

| Field | Value |
|---|---|
| Meaning | Direct reports per manager |
| Formula | sum(direct_reports) / managers  (= (N−1)/M in a tree) |
| Numerator | in-scope direct reports |
| Denominator | in-scope people managers |
| Unit | reports per manager |
| Population | In-scope managers |
| Period | Snapshot |
| Source | Derived |
| Classification | Derived |
| Purpose | Test M3 (>= 8) |
| Interpretation | Higher means fewer managers per employee |
| Example | 6.35 → 8.08 (option C) |
| Limitations | An average hides small teams; M2 tests the minimum separately |
| Code | simplify/orgmetrics.py summary |

## 6. Managers below minimum span

| Field | Value |
|---|---|
| Meaning | Managers with fewer than 6 direct reports |
| Formula | count(managers where direct_reports < 6), excluding units with an approved structural exemption |
| Numerator | managers below 6 |
| Denominator | — |
| Unit | managers |
| Population | In-scope future managers |
| Period | Future state |
| Source | Engine compliance + independent recount (reconcile.m2_independent) |
| Classification | Derived |
| Purpose | Test M2 |
| Interpretation | 0 = PASS; >0 only in units with a requested exception = CONDITIONAL; otherwise FAIL |
| Example | 191 in CIB/IRM for option C → CONDITIONAL |
| Limitations | Exception approval is an OpCo decision outside the model |
| Code | simplify/engine.py compliance; simplify/reconcile.py |

## 7. Share below layer 7

| Field | Value |
|---|---|
| Meaning | Employees deeper than layer 7 |
| Formula | count(layer > 7) / in-scope employees |
| Numerator | employees with layer > 7 |
| Denominator | in-scope employees |
| Unit | share |
| Population | In-scope employees |
| Period | Snapshot |
| Source | Derived; target 69% from the case fact sheet |
| Classification | Given target; derived value |
| Purpose | Size the M1 problem |
| Interpretation | Must be 0 in the future state |
| Example | 69% → 0% |
| Limitations | — |
| Code | simplify/cli.py calibrate; engine compliance M1 |

## 8. People-manager cost

| Field | Value |
|---|---|
| Meaning | Loaded cost of in-scope people managers |
| Formula | sum(total_comp × (1 + G-LOAD)) over in-scope managers, excluding the CEO |
| Numerator | loaded cost |
| Denominator | — |
| Unit | USD per year |
| Population | In-scope managers, CEO excluded |
| Period | Annual run rate at snapshot |
| Source | Synthetic pay calibrated to proxy median $82,044 (F14); load 30% (G-LOAD, Given) |
| Classification | Derived from assumptions |
| Purpose | Test M4 |
| Interpretation | Reduction ≥ 25% passes M4 |
| Example | $6.75bn → $5.06bn (option C) |
| Limitations | The assumption register's top-down estimate (D-MGRCOST, $6.88bn) uses all managers × mean pay; the engine uses in-scope managers bottom-up. M4 uses the engine figure |
| Code | simplify/engine.py:156-158 |

## 9. Manager cost reduction %

| Field | Value |
|---|---|
| Meaning | Fall in people-manager cost |
| Formula | 1 − future cost / baseline cost |
| Numerator | baseline − future cost |
| Denominator | baseline cost |
| Unit | % |
| Population | As above |
| Period | Run rate after redesign |
| Source | Engine |
| Classification | Derived |
| Purpose | M4 (≥ 25%) |
| Interpretation | Redeployed managers' cost leaves the manager pool but not the payroll |
| Example | 25.05% (C); 32.1% (A) |
| Limitations | Not a cash figure: see net benefit |
| Code | simplify/engine.py manager_cost |

## 10. Benefit (cash)

| Field | Value |
|---|---|
| Meaning | Realised cash savings |
| Formula | cash_exits + cash_redeploy_pay + cash_ai_nonbackfill, per month; each starts the month after the event |
| Numerator | — |
| Denominator | — |
| Unit | USD per month |
| Population | Exited managers, redeployed managers after pay protection, AI non-backfill |
| Period | Oct 2026 – Sep 2031 (60 months) |
| Source | Engine aggregates × assumptions |
| Classification | Modelled |
| Purpose | Cash line of the business case |
| Interpretation | Zero before the first exit; no savings before the effective date |
| Example | Run rate Dec 2027 in outputs/cashflows_monthly.csv |
| Limitations | Depends on exit timing, pay protection and AI assumptions |
| Code | simplify/finance.py cashflows |

## 11. Cost avoidance

| Field | Value |
|---|---|
| Meaning | External hires not needed because redeployed managers fill openings |
| Formula | cumulative monthly cost of openings filled by redeployment |
| Numerator | — |
| Denominator | — |
| Unit | USD per month |
| Population | Redeployed managers |
| Period | 60 months |
| Source | Engine |
| Classification | Modelled; avoidance vs plan, not cash |
| Purpose | Shown separately from cash |
| Interpretation | Only real if the openings would have been filled externally |
| Example | See bridge FIN-04 |
| Limitations | Not added to cash; included in net as a stated choice |
| Code | simplify/finance.py |

## 12. Capacity released

| Field | Value |
|---|---|
| Meaning | Hours freed by AI that are not converted to cash |
| Formula | hours freed / standard FTE hours |
| Numerator | hours |
| Denominator | FTE hours |
| Unit | FTE |
| Population | AI-affected roles |
| Period | Run rate |
| Source | AI adoption assumptions |
| Classification | Assumed |
| Purpose | Show capacity without pretending it is money |
| Interpretation | Not money; never added to net |
| Example | Reported in FTE on the Finance page |
| Limitations | Directional |
| Code | simplify/finance.py docstring; tests/test_finance.py::test_capacity_is_not_cash |

## 13. One-time cost

| Field | Value |
|---|---|
| Meaning | Cost of making the change |
| Formula | severance + transition + reskilling + programme |
| Numerator | — |
| Denominator | — |
| Unit | USD |
| Population | Exits and redeployments |
| Period | Incurred Oct 2026 – Dec 2027 |
| Source | Severance rules by country (statutes, F-rows) + assumptions |
| Classification | Modelled |
| Purpose | Investment side of payback and ROI |
| Interpretation | Higher with more involuntary exits |
| Example | $426m (C); $542m (A) |
| Limitations | Severance plan terms unresolved (U07); statutory minimums used |
| Code | simplify/finance.py severance_usd, cashflows |

## 14. Net operating benefit

| Field | Value |
|---|---|
| Meaning | Monthly net effect |
| Formula | cash + avoidance − one-time − AI run cost − reinvestment + incremental contribution |
| Numerator | — |
| Denominator | — |
| Unit | USD per month |
| Population | Programme |
| Period | 60 months |
| Source | Engine |
| Classification | Modelled |
| Purpose | Basis of NPV, payback and 2027 net |
| Interpretation | Negative early (severance), positive later |
| Example | 2027 net $302m (C) |
| Limitations | Revenue scenario excluded by default |
| Code | simplify/finance.py cashflows |

## 15. NPV (5-year)

| Field | Value |
|---|---|
| Meaning | Present value of net benefit |
| Formula | Σ net_t / (1 + rate)^(t/12), t = 0..59 months |
| Numerator | — |
| Denominator | — |
| Unit | USD |
| Population | Programme |
| Period | Oct 2026 – Sep 2031 |
| Source | Engine; recomputed independently in reconcile.py |
| Classification | Modelled |
| Purpose | Value axis of the strategy frontier |
| Interpretation | Higher is better, all else equal |
| Example | $5.961bn (C); $7.466bn (A) |
| Limitations | Point estimate; P10–P90 from Monte Carlo shown alongside |
| Code | simplify/finance.py summarise; simplify/reconcile.py npv_independent |

## 16. Payback month

| Field | Value |
|---|---|
| Meaning | Month after which cumulative net never falls below zero again |
| Formula | first month m with cumulative_net[t] ≥ 0 for all t ≥ m |
| Numerator | — |
| Denominator | — |
| Unit | month |
| Population | Programme |
| Period | 60 months |
| Source | Engine |
| Classification | Modelled |
| Purpose | Timing of value |
| Interpretation | Earlier is better |
| Example | 2027-09 (C); 2027-02 (D) |
| Limitations | Sustained definition (corrected after an earlier dip) |
| Code | simplify/finance.py summarise |

## 17. Displaced / redeployed / exits / involuntary

| Field | Value |
|---|---|
| Meaning | What happens to managers whose role is removed |
| Formula | displaced = redeployed + exits; exits = voluntary + involuntary |
| Numerator | — |
| Denominator | — |
| Unit | people |
| Population | In-scope managers whose role is eliminated |
| Period | Oct 2026 – Dec 2027 |
| Source | Engine redeployment LP |
| Classification | Modelled |
| Purpose | People impact; disruption axis (involuntary) |
| Interpretation | Flows must reconcile (tested) |
| Example | C: 6,901 roles removed, 3,450 redeployed, 3,451 exits, 3,261 involuntary |
| Limitations | Synthetic people; matches are illustrative, not placements |
| Code | simplify/engine.py; tests::test_people_flow_reconciles |

## 18. Timeline buffer

| Field | Value |
|---|---|
| Meaning | Slack between the critical-path finish and 31 Dec 2027 |
| Formula | (31 Dec 2027 − exits complete) / 7 days |
| Numerator | days |
| Denominator | 7 |
| Unit | weeks |
| Population | Programme plan |
| Period | — |
| Source | Critical-path model with assumed task durations |
| Classification | Assumed durations |
| Purpose | Test M5 |
| Interpretation | < 0 = FAIL; 0–4 = CONDITIONAL; ≥ 4 = PASS |
| Example | 3.6 weeks for A–D; −22.4 for E |
| Limitations | Task durations are assumptions |
| Code | simplify/decisions.py feasibility |

## 19. Operational risk index

| Field | Value |
|---|---|
| Meaning | Sum of bottleneck severities |
| Formula | Σ severity (High 3, Medium 2, Low 1) over triggered bottlenecks |
| Numerator | — |
| Denominator | — |
| Unit | index points |
| Population | Scenario |
| Period | — |
| Source | Rule library (bottlenecks) |
| Classification | Rule-based, not a probability |
| Purpose | Risk axis of the frontier |
| Interpretation | Lower is better; ordinal only |
| Example | 33 (A); 35 (B) |
| Limitations | Weights are judgemental; it does not reflect IRM/CIB cut depth (stated in reconciliation) |
| Code | simplify/strategy.py frontier |

## 20. Weighted strategy score

| Field | Value |
|---|---|
| Meaning | Ranking of options that pass mandates |
| Formula | Σ weight × min-max-normalised component (value, 1−risk, 1−disruption, timing) |
| Numerator | — |
| Denominator | — |
| Unit | 0–1 |
| Population | Options A–E not failing a mandate |
| Period | — |
| Source | Engine metrics + stated weights (35/25/25/15) |
| Classification | Model ranking, not a decision |
| Purpose | Compare options transparently |
| Interpretation | Relative to the option set; changes if options change |
| Example | A 0.667; C 0.465 |
| Limitations | Min-max scaling over five options; weights are a choice |
| Code | simplify/strategy.py frontier |

## 21. Four-fifths impact ratio

| Field | Value |
|---|---|
| Meaning | Adverse-impact screen |
| Formula | lowest group retention rate / highest group retention rate; flag if < 0.8; Fisher exact p reported |
| Numerator | retention rate of disadvantaged group |
| Denominator | retention rate of advantaged group |
| Unit | ratio |
| Population | In-scope managers below layer 2 |
| Period | Programme |
| Source | 29 CFR 1607.4(D) |
| Classification | Screening statistic |
| Purpose | Flag for counsel review |
| Interpretation | < 0.8 flags; significance does not prove business or legal significance |
| Example | See Risk & Controls page |
| Limitations | Synthetic attributes; not a legal finding |
| Code | simplify/fairness.py screen |

## 22. Calibration gap

| Field | Value |
|---|---|
| Meaning | Difference between target and simulated value |
| Formula | /simulated − target/ ≤ tolerance |
| Numerator | — |
| Denominator | — |
| Unit | metric unit |
| Population | Synthetic organisation |
| Period | Baseline |
| Source | Case fact sheet and researched facts |
| Classification | Derived |
| Purpose | Show the synthetic org matches the brief |
| Interpretation | 19 of 19 within tolerance |
| Example | Span 1–3 share 0.34 vs 0.34 |
| Limitations | Matches marginals, not joint distributions |
| Code | simplify/cli.py calibrate |

## 23. API availability

| Field | Value |
|---|---|
| Meaning | Requests served without a server error |
| Formula | 1 − requests with status ≥ 500 / requests |
| Numerator | non-5xx requests |
| Denominator | requests |
| Unit | % |
| Population | API requests to this process |
| Period | Last 24 h |
| Source | obs_requests (measured) |
| Classification | MEASURED |
| Purpose | Platform health SLO (target 99.5%, prototype target, not an SLA) |
| Interpretation | Local process only |
| Example | 100.00% over 17 requests |
| Limitations | Small samples; one machine |
| Code | simplify/observe.py health |

## 24. Copilot latency p50/p95

| Field | Value |
|---|---|
| Meaning | Time to answer |
| Formula | percentile of total_ms over recorded answers |
| Numerator | — |
| Denominator | — |
| Unit | ms |
| Population | Copilot answers |
| Period | Last 24 h |
| Source | obs_copilot (measured; question text never stored) |
| Classification | MEASURED |
| Purpose | SLO-LAT (95% under 3 s) |
| Interpretation | Engine cold start dominates |
| Example | see Observatory |
| Limitations | Cold runs ~30 s |
| Code | simplify/observe.py copilot |
