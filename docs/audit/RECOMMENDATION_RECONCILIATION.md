# Recommendation reconciliation

**Generated:** 10 Dec 2026 by `python -m simplify.reconcile`.

**Run identity:**
- Engine `simplify-engine 1.0.0`, parameters `2026.12.09-1`, seed 2027, baseline `BL-b91a341d22`.
- Raw results: `outputs/strategy_reconciliation.csv` and `outputs/strategy_reconciliation.json`.

## 1. The conflict

The 9 Dec memo recommended "option C, NPV $5.95bn". The Strategy Frontier ranked option A first. Both statements came from the engine, but they described **different scenarios scored by different methods**.

| | 9 Dec memo "option C" | Strategy Frontier option C |
|---|---|---|
| Where it lives | War Room S1 (lever test) | Strategy page (five futures) |
| Design | default design, redeployment 60% | IRM cost-exempt, CIB protected, branch span cap 12, redeployment 50%, retention awards |
| Scenario | `SC-b42949bba351` | `SC-fdf27712914e` |
| 5-year NPV | $5.948bn | $5.961bn |
| Scored against | S1-A consolidate, S1-B preserve, S1-Q status quo | A, B, D, E |
| Scoring | 6 criteria (`decisions.DEFAULT_WEIGHTS`) | 4 criteria (`strategy.WEIGHTS`), FAIL options excluded |
| Rank | 1st (0.805) | 3rd (0.465) |

Both methods normalise each criterion against the other options being compared (min-max). The same option can therefore rank differently in a different comparison set.

**Fix:**
- The War Room scenario is now labelled "lever test", and its options are named S1-A to S1-Q.
- One decision record (`simplify/decision_record.py`) holds the memo's proposal.
- The Strategy page, the Copilot, the executive pages and the CSV exports all read the proposal from that record.
- The Strategy page shows the model's highest score and the memo proposal side by side.

## 2. Re-run of the five options (one baseline, one engine)

| | A | B | C | D | E |
|---|---|---|---|---|---|
| Scenario | SC-3ab8908740b7 | SC-afb1670e03ae | SC-fdf27712914e | SC-72555da6dfcf | SC-fd4a0e1e1e5a |
| M1 layers ≤ 7 | PASS | PASS | PASS | PASS | PASS |
| M2 every manager ≥ 6 | PASS | PASS | CONDITIONAL | PASS | PASS |
| M3 average span ≥ 8 | PASS | PASS | PASS | PASS | PASS |
| M4 manager cost −25% | PASS (32.1%) | PASS (25.1%) | PASS (25.1%) | PASS (25.0%) | PASS (25.1%) |
| M5 by 31 Dec 2027 | CONDITIONAL | CONDITIONAL | CONDITIONAL | CONDITIONAL | **FAIL** |
| Gross manager-cost saving | $2.16bn | $1.70bn | $1.69bn | $1.69bn | $1.69bn |
| Cash run-rate, Dec 2027 | $2.02bn | $0.71bn | $1.13bn | $1.57bn | $0.59bn |
| 2027 net | $373m | $255m | $302m | $615m | $8m |
| 5-year net, undiscounted | $9.90bn | $7.53bn | $7.93bn | $9.76bn | $7.39bn |
| 5-year NPV at 10% | $7.466bn | $5.649bn | $5.961bn | $7.394bn | $5.473bn |
| NPV recomputed independently: difference | < $0.00001 | < $0.00001 | < $0.00001 | < $0.00001 | < $0.00001 |
| One-time cost | $542m | $324m | $426m | $311m | $365m |
| Payback | Sep 2027 | Sep 2027 | Sep 2027 | Feb 2027 | Dec 2027 |
| Critical-path buffer | 3.6 wk | 3.6 wk | 3.6 wk | 3.6 wk | −22.4 wk |
| Displaced / redeployed / exits | 7,657 / 1,148 / 6,509 | 6,409 / 5,127 / 1,282 | 6,901 / 3,450 / 3,451 | 6,666 / 3,333 / 3,333 | 6,801 / 2,380 / 4,421 |
| Flow reconciles (displaced = redeployed + exits) | yes | yes | yes | yes | yes |
| Involuntary exits | 6,126 | 1,206 | 3,261 | 3,133 | 4,111 |
| Risk index (High flags) | 33 (6) | 35 (6) | 34 (6) | 35 (7) | 32 (6) |
| IRM / CIB manager roles cut | 44% / 48% | 40% / 40% | 1% / 8% | 40% / 40% | 40% / 40% |
| California WARN sites | 5 | 0 | 0 | 2 | 5 |

**NPV check.** `reconcile.npv_independent` discounts each month's net cash flow as `net_t / 1.10^(t/12)`. This is code separate from `finance.summarise`. The two agree to within a fraction of a cent for every option.

**M2 check.** `reconcile.m2_independent` counts direct reports by grouping employee rows on `manager_id`. For option C it finds 191 managers below 6, all in IRM and CIB. Those are the units with requested exceptions (EX-01, EX-03), so the status is CONDITIONAL. This agrees with `strategy.validate_mandates`, which counts the same rule a different way. The other options have none.

**M5.** Every option except E finishes exits on 6 Dec 2027, with a buffer under 4 weeks. Task durations are assumed, so M5 is CONDITIONAL rather than PASS.

## 3. Rankings under different leadership priorities

| Priority (value / risk / disruption / timing) | A | B | C | D | Top |
|---|---|---|---|---|---|
| Default (35 / 25 / 25 / 15) | 0.667 | 0.431 | 0.465 | 0.639 | A |
| Value-first, CFO (60 / 15 / 15 / 10) | 0.800 | 0.303 | 0.384 | 0.769 | A |
| Risk-first, CRO (20 / 50 / 20 / 10) | 0.633 | 0.318 | 0.432 | 0.415 | A |
| People-first, CHRO (20 / 20 / 50 / 10) | 0.433 | 0.618 | 0.507 | 0.597 | B |
| Equal (25 each) | 0.667 | 0.522 | 0.540 | 0.643 | A |

E fails M5 and is not scored.

On a grid over every weight combination (5% steps):
- A ranks first on 51% of combinations.
- D ranks first on 24%.
- C ranks first on 1.1%, and only where value carries at most 5%.

**Why risk-first weights still pick A.** The risk index is a count of bottleneck severities. It is lowest for A (33) and does not measure how much independent-risk capacity each option removes. A removes 44% of IRM manager roles; C removes 1%. This is a limitation of the measure, not evidence that A is lower-risk for the CRO.

## 4. Conclusion

- **The model's highest weighted score is A** under the default weights and under three of the four alternative priority sets. People-first weights favour B.
- **The memo proposes C as a judgement.** It is labelled that way in the memo, on the Strategy page and in the Copilot. The proposal is priced at $1.51bn of NPV against A, about $0.53m per avoided involuntary exit.
- **C depends on two OC exceptions,** for 191 managers (EX-01, EX-03). If the OC refuses them, the memo falls back to D with IRM spans up to 10.
- **The candidate must confirm the proposal before submission.** If the candidate prefers the model's ranking, change `simplify/decision_record.py` to "A" and re-export. Every page, the Copilot and the CSVs then follow.
