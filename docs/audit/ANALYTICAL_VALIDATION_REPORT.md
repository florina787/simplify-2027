# Analytical validation report

Validated on 10 Dec 2026 against engine `simplify-engine 1.0.0`, parameters `2026.12.09-1`, baseline `BL-b91a341d22`, seed 2027. Every figure below was produced by a run in this session (`python -m simplify.reconcile`, `cli calibrate`, `cli export`, pytest) and is not copied from earlier documents.

## 1. Synthetic organisation (calibration)

**19 of 19 targets are within tolerance** (`outputs/calibration_table.csv`). Layers, spans and manager status are recomputed from `manager_id` and never read from stored columns. The graph is a single arborescence rooted at the CEO.

| Target | Given | Simulated |
|---|---|---|
| Headcount | 194,369 | 194,369 |
| Managers / employees | 15.8% | 15.8% |
| Span mix 1–3 / 4–7 / 8–14 / 15+ | 34 / 37 / 22 / 7% | 34 / 37 / 22 / 7% |
| Median / max layer | 8 / 16 | 8 / 16 |
| Share below layer 7 | 69% | 69% |
| Officers who manage | 44% | 44.1% |
| Median pay | $82,044 | $82,044 |

Limitation: the calibration matches each marginal distribution, not the joint distributions (for example, span by unit). The synthetic organisation is a plausible structure, not a copy of Wells Fargo.

## 2. Mandates for the five options (independent validator vs engine)

| Option | M1 | M2 | M3 | M4 | M5 | Managers < 6 | Buffer |
|---|---|---|---|---|---|---|---|
| A Radical flattening | PASS | PASS | PASS | PASS (32.1%) | CONDITIONAL | 0 | 3.6 wk |
| B People-first | PASS | PASS | PASS | PASS (25.1%) | CONDITIONAL | 0 | 3.6 wk |
| **C Differentiated (memo)** | PASS | **CONDITIONAL** | PASS (8.08) | PASS (25.05%) | CONDITIONAL | 191 (CIB, IRM) | 3.6 wk |
| D AI-led | PASS | PASS | PASS | PASS (25.0%) | CONDITIONAL | 0 | 3.6 wk |
| E Phased transformation | PASS | PASS | PASS | PASS (25.1%) | **FAIL** | 0 | −22.4 wk |

**Status rules**
- M2 is CONDITIONAL when every manager below 6 is in a unit with a requested exception (EX-01/EX-03, pending OpCo approval).
- M5 is CONDITIONAL when the buffer is under 4 weeks, because the task durations are assumed.

**How the M2 result was checked**
- M2 was recounted outside the engine (`reconcile.m2_independent`), and the engine and the recount agree for all five options.
- A test checks that the engine status equals the validator status.

**Sensitivity to note:** C (25.05%) and D (25.03%) clear M4 by less than 0.1 percentage point. A small change to pay or load assumptions could turn M4 to FAIL. The memo now states this. It was added on 10 Dec during this validation.

## 3. Finance

| Option | NPV (engine) | NPV (independent) | Difference | 2027 net | One-time | Payback |
|---|---|---|---|---|---|---|
| A | $7.466bn | $7.466bn | < $0.00001 | $373m | $542m | 2027-09 |
| B | $5.649bn | $5.649bn | < $0.00001 | $255m | $324m | 2027-09 |
| C | $5.961bn | $5.961bn | < $0.00001 | $302m | $426m | 2027-09 |
| D | $7.394bn | $7.394bn | < $0.00001 | $615m | $311m | 2027-02 |
| E | $5.473bn | $5.473bn | < $0.00001 | $8m | $365m | 2027-12 |

The NPV is recomputed as Σ net_t / (1 + 10%)^(t/12) over 60 months.

**Tested properties**
- Cash, cost avoidance and capacity are kept separate. Capacity is never counted as money.
- The revenue scenario is excluded from net.
- No saving occurs before the month after an exit.
- NPV falls as the discount rate rises.

## 4. People flows

For each option: displaced = redeployed + exits, and exits = voluntary + involuntary (tested).

| Option | Redeployed | Involuntary exits | IRM cut | CIB cut |
|---|---|---|---|---|
| A | 1,148 | 6,126 | 44% | 48% |
| B | 5,127 | 1,206 | 40% | 40% |
| C | 3,450 | 3,261 | 1% | 8% |
| D | 3,333 | 3,133 | 40% | 40% |

## 5. Recommendation consistency

- **One decision record.** `simplify/decision_record.py` names option C as the candidate's proposal, pending an Operating Committee decision. The memo, the CSV exports, the Copilot, the Strategy page, the Compare page and the app header all read it.
  - On 10 Dec the app header was found to default to the live-mode V0 (default plan) instead. That was fixed, so the app now boots on the reference scenario.
- **The model's ranking is shown separately.** A has the highest weighted score under the default weights (0.667 vs C 0.465). It ranks first under value-first, risk-first and equal weights, and B ranks first under people-first. C ranks first only when the value weight is at most 5% (1.1% of the weight grid).
- **Choosing C is a judgement.** It keeps IRM and CIB nearly intact (1% and 8% cuts vs 44% and 48% under A). The price is $1.51bn of NPV versus A, and the condition is the M2 exceptions. The fallback is D.
- **The earlier "$5.95bn C" came from a different calculation.** It was the War Room lever test S1-C, now labelled "S1-C (lever test)" in the app. See `RECOMMENDATION_RECONCILIATION.md`.

## 6. Known analytical limitations (found during validation)

1. **The operational risk index does not capture cut depth in control functions.** The rule-based sum gives A 33 and C a similar score, even though A cuts IRM by 44%. This is why the judgement departs from the model ranking. It is stated in the memo and the reconciliation report.
2. **Two manager-cost figures.**
   - The assumption register's top-down estimate D-MGRCOST is $6.88bn (all managers × mean pay × load).
   - The engine's bottom-up figure is $6.75bn: in-scope managers only, CEO excluded.
   - M4 uses the engine figure. The register row is labelled as a derived estimate.
3. **Two identifiers per scenario.** `SC-` is the hash of the inputs; `scenario_hash` is the hash of the resolved parameters. Both are deterministic. The reproducibility guide explains them.
4. **Seven facts are unresolved (U01–U07).** Where they matter, the model uses labelled assumptions; for example, statutory minimum severance is used because the plan terms (U07) are unknown.
5. **Monte Carlo and the tornado** vary the assumptions independently. Correlations are not modelled.

## 7. Charts tied to calculations

Every chart in the app is drawn from an API response computed by the engine for the active scenario ID. Each chart carries calculation references (for example ORG-01, FIN-10) that link to the metric definitions. The Studio "before → after" table was checked against the reconciliation JSON for C:

- in-scope employees 191,842 → 188,391
- managers 30,228 → 23,327
- average span 6.35 → 8.08
- maximum layer 16 → 7
- manager cost $6.75bn → $5.06bn

The 3D twin's block sizes are log-scaled headcounts from the same response. No figure on these pages is typed by hand.

## 8. Errors found and corrected during this validation

- **Memo in-scope headcount after option C.** The memo said 187,248. That figure is the whole workforce including Audit, after 3,670 AI non-backfill FTE (`workforce_after_program`). The in-scope figure after exits is 188,391. The memo row now gives both, each labelled.
- **M4 margin.** The memo did not say how thin the M4 margin is. A sentence was added.
- **App default scenario.** The app header and the what-if baseline defaulted to the live-mode V0 instead of the memo's reference scenario. Fixed.
- **CLI export.** The CLI export did not write three required CSVs. Fixed, and verified by a fresh clone.
