# Decision memo: Simplify 2027

**To:** CEO and Operating Committee · **From:** Head of People Analytics (candidate) · **Date:** 10 Dec 2026 · **Decision needed by:** 31 Jan 2027

*Synthetic workforce calibrated to public filings and the case fact sheet; nothing here is real Wells Fargo employee data. Executive positions are the case's fictional positions. Engine seed 2027; option scenarios A `SC-3ab8908740b7`, C `SC-fdf27712914e` (re-run on the Strategy page or with `simplify.strategy.view()`). IDs refer to the fact base (F/U), assumption register (G/D/A) and calculation registry (ORG/FIN/PPL/DQ). Regenerated 10 Dec 2026; the 9 Dec version quoted superseded figures.*

## 1. Recommendation and the choice behind it

All five options were run on one engine, one baseline and one set of definitions. Four of the five meet the mandate; **E (phased) fails M5**, finishing exits in June 2028. The real choice is between three of them:

| | A Radical flattening | C Differentiated redesign | D AI-led |
|---|---|---|---|
| Manager-cost cut (M4 ≥ 25%) | 32.1% | 25.1% | 25.0% |
| 5-year NPV at 10% (P10–P90) | $7.47bn ($6.68–7.74bn) | $5.96bn ($5.28–6.18bn) | $7.39bn ($6.22–7.88bn) |
| 2027 net of one-time costs | $373m | $302m | $615m |
| Involuntary exits | 6,126 | 3,261 | 3,133 |
| IRM / CIB manager roles cut | 44% / 48% | 1% / 8% | 40% / 40% |
| Mandate status | M5 conditional | M2, M5 conditional | M5 conditional |
| Weighted score (default weights) | **0.667 (1st)** | 0.465 (3rd) | 0.639 (2nd) |

**My recommendation is option C. It is a judgement, not the model's output.** On the default weights (value 35%, risk 25%, disruption 25%, timing 15%) the frontier ranks A first and C third. C only ranks first if value carries about 5% of the weight. I recommend C anyway, for three reasons the score does not price:

1. **Independent risk.** A removes 44% of IRM manager roles. That is exactly the CRO's objection, and the risk index (33 for A, 34 for C) barely registers it. C keeps IRM at about 6 reports per manager and cuts 1% of its manager roles.
2. **Evidence.** D's extra value comes from 55% AI adoption, which has no public evidence (A-AI-01..03). A's comes from overshooting the target (32% against 25%) and redeploying only 15% of displaced managers, below our 35% history (G-REDEP).
3. **Exits.** C has 2,865 fewer involuntary exits than A, and no California WARN sites against five.

**How the ranking changes with leadership priorities** (all five options re-run on one baseline, `BL-b91a341d22`; see `docs/audit/RECOMMENDATION_RECONCILIATION.md`):

| Priority (value / risk / disruption / timing) | A | B | C | D | Top score |
|---|---|---|---|---|---|
| Default (35 / 25 / 25 / 15) | **0.667** | 0.431 | 0.465 | 0.639 | A |
| Value-first, CFO (60 / 15 / 15 / 10) | **0.800** | 0.303 | 0.384 | 0.769 | A |
| Risk-first, CRO (20 / 50 / 20 / 10) | **0.633** | 0.318 | 0.432 | 0.415 | A |
| People-first, CHRO (20 / 20 / 50 / 10) | 0.433 | **0.618** | 0.507 | 0.597 | B |
| Equal (25 each) | **0.667** | 0.522 | 0.540 | 0.643 | A |

Even risk-first weights pick A. The model's risk index counts bottleneck severities (33 for A, 34 for C) and does not measure how much independent-risk capacity each option removes.

The earlier memo's "option C, $5.95bn" was a different scenario: War Room lever test S1-C, which is the default design with 60% redeployment, scored on six other criteria. It is now labelled S1-C in the app.

**The price is explicit.** C gives up **$1.51bn of NPV** against A, about **$0.53m per avoided exit**. C is also conditional on the OC approving exceptions for **191 managers** in IRM and CIB who stay below 6 reports (EX-01, EX-03).

**If the OC declines those exceptions, C fails M2.** My fallback is then D with IRM spans up to 10 (§3, CRO). It is not A.

**Asks today:**

1. Choose between A, C and D. I recommend C.
2. Decide the IRM and CIB exceptions (EX-01, EX-03).
3. Commission legal and adverse-impact review of the unit designs by 15 Mar 2027.
4. Fund a redeployment office for 50% redeployment, against 35% historically.

## 2. What the mandate means in numbers (option C)

| Test (30 Sep 2026 base) | Today (synthetic, calibrated) | After option C | Calc |
|---|---|---|---|
| In-scope employees | 191,842 of 194,369 (F01) | 188,391 after 3,451 exits (whole workforce incl. Audit 187,248 once 3,670 AI non-backfill FTE leave) | ORG-01 |
| M1: none below layer 7 | 132,623 below layer 7 (69%); maximum 16 | maximum 7, 0 below | ORG-01 |
| M2: every manager ≥ 6 | 17,640 managers below 6 | 191 below 6, all in IRM/CIB, pending OC | ORG-02 |
| M3: average span ≥ 8 | 6.35 (median 5) | 8.08 (median 8) | ORG-03 |
| M4: manager cost −25% | $6.75bn loaded, excluding the CEO | −25.05% ($1.69bn) | FIN-10 |
| M5: by 31 Dec 2027 | — | exits end 6 Dec 2027; **3.6 weeks buffer** | DQ-02 |

M5 is CONDITIONAL in every option. The buffer is under 4 weeks, and the task durations are assumed. M4 is met by a thin margin: C clears 25% by 0.05 points (D by 0.03), so a small rise in assumed pay or load for retained managers would turn M4 to FAIL. Option A clears it by 7 points. All 19 calibration targets are met (`outputs/calibration_table.csv`). Layers and spans are recomputed from `manager_id` by a validator that runs separately from the optimiser.

## 3. Answers to the Operating Committee

- **CFO: "25% of managers is roughly 14,000 roles."** 14,092 is 25% of **VP+ officers** (29% × 194,369; D-OFFICERS), not of people managers. We have 30,228 people managers, so 25% would be 7,557. M4 is a **cost** target. C meets it by removing 6,901 roles, because the cut falls on higher-cost layers. Savings already in the 2027 plan are netted out once, through the savings ledger (DQ-03).
- **CRO: IRM exempt from cost, IRM spans ≤ 6, and layer 7.** These three cannot all hold. With spans capped at 6, one IRM leader can reach at most 6⁰+…+6⁵ = **9,331 people** within the layers (ORG-04). IRM has 15,549. To keep IRM spans at 6, every other unit must average about **8.24**; at an IRM cap of 4 they must average 8.77. C exempts IRM from the cost target and holds its spans near 6. In return, 191 managers need a named exception, shown as "raw versus with approved exceptions" (the denominator never changes silently). If the exception is refused, the choices in order are: IRM spans up to 10; a second IRM head at layer 2; a time-bound layer exception.
- **CIB: exemption and more senior bankers.** Only **manager** roles are in scope; coverage bankers who are individual contributors are untouched. C cuts CIB manager roles from 1,739 to 1,608. A would cut them to 901.
- **Consumer: "branches are deepest; uniform targets don't fit."** In C, branches reach layer 7 by re-parenting. C uses a branch span cap of 12 and cuts 11% of branch manager roles. Branches carry a service-level KPI in governance instead of a layer exception (EX-04 is not needed).
- **CHRO: redesign and keep the best mid-career managers.** Who keeps a role depends only on span need, rating and critical skills. No protected characteristic and no model score is used. C funds $115m of retention awards, which cuts the modelled extra regretted leavers from 307 (A) to 161.
- **Tech and Ops: contingent workers.** 8,552 of 21,381 contingent workers are directed by managers. Counting them, C's average span is 8.44. We report spans both ways.

## 4. Money (option C)

| | $ |
|---|---|
| Manager-cost reduction | $1.69bn (25.05%) |
| Run-rate saving used in the NPV | $1.13bn |
| One-time cost (severance $180m, retention $115m, transition, reskilling, programme) | $426m |
| 2027 net, after one-time costs | $302m |
| 5-year NPV at 10% | $5.96bn (Monte Carlo P10 $5.28bn, P50 $5.73bn, P90 $6.18bn) |
| Payback | Sep 2027 |

The P10–P90 range comes from 600 draws over the assumption ranges. It is not a confidence interval. NPV is most sensitive to:

1. the discount rate (±$0.6–0.7bn);
2. AI adoption (±$0.65bn);
3. the number of roles removed (±$0.6bn).

**Released capacity is not cash.** AI frees about 7,340 FTE of capacity. Only the half that is not backfilled (about 3,670 FTE) becomes cash, and that depends on assumptions with no public evidence. The other half is time, not money. Revenue scenarios stay out of the savings bridge.

## 5. Risks and controls

1. **Timeline.** A slip of about 4 weeks on the critical path (design, legal review, board approval) breaks M5. Notices for 90-day sites must go out by **2 Oct 2027**.
2. **Legal.**
   - C triggers no federal, California or New York WARN sites (A has 5 in California).
   - 2,531 exits are of people aged 40+, which needs OWBPA disclosures.
   - Philippines notice and separation-pay rules apply to 83 exits.
   - India retrenchment rules for 501 exits are **unresolved (U06)**.
   - Adverse-impact screens (four-fifths rule plus Fisher exact test) show no flags within the manager pool. The all-employee screen is statistically significant but small: impact ratios 0.98–1.00, reflecting who holds manager roles. Statistical significance is not business or legal significance; counsel reviews before any notice.
3. **Redeployment.** 50% means 3,450 matched moves. The matching model finds at most 6,796 within the same country and family, out of 18,736 openings. The trigger is below 25% at Q2 2027, at which point we re-run C at the historical rate.
4. **Models.** The attrition classifiers trained on public data failed our approval gate, and they are not used. No model scores individuals for exit.
5. **Data.** Every figure here comes from a synthetic, calibrated organisation. Before any decision touches a person, the baseline must be rebuilt from the HR system and reconciled to payroll (U03: real reporting lines).

## 6. What would change this recommendation

- **OC refuses the IRM/CIB exceptions:** switch to D with IRM spans up to 10.
- **Credible AI adoption evidence (pilot telemetry):** D overtakes C on value with fewer exits than A.
- **Severance more than 25% above plan, or redeployment below 25%:** re-check NPV and M5.
- **Critical-path buffer below 2 weeks:** phase the work or descope.

## 7. Governance

- **Decision owner:** CEO. **Accountable executive:** COO. **Independent sign-off:** CRO and General Counsel.
- **Quarterly cycle:** refresh data, re-run the same engine with a fixed seed, compare forecast to actual, review exceptions and their expiry, then the OC approves.
- Every decision is stored with its scenario ID, weights and the options rejected.
- **Human leaders make every employment decision;** the platform only computes consequences.
