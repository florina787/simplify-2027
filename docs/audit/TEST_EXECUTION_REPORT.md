# Test execution report

Run on 10 Dec 2026, Python 3.13.18, pytest 9.1.1, Linux container. Command: `python -m pytest -q`.

**Result: 113 passed, 0 failed, 0 skipped. Run time 162 s.** (58 before the QA campaign; 23 regression tests added for the defects it and the fresh-install sweep found; 32 added with the Decision Copilot rebuild, `tests/test_copilot_intel.py`.) Warnings are `datetime.utcnow()` deprecation notices only.

## Suites

| File | Tests | What it proves |
|---|---|---|
| `test_hierarchy_and_calibration.py` | 6 | One CEO root, unique IDs, every manager exists, reporting graph is a tree, layers and spans recomputed from `manager_id` equal the stored ones, 19/19 calibration targets within tolerance |
| `test_mandates_optimisation.py` | 10 | MILP meets span and cost, Lab optimiser has no violations, layer-capacity formula, reference scenario mandate statuses, independent validator agrees with the engine, future layers ≤ 7 with one root, people flows reconcile, statuses disjoint |
| `test_finance.py` | 8 | NPV equals an independent recomputation, net identity (no double counting), revenue scenario excluded, capacity is not cash, no savings before the first exit, totals consistent, manager-cost formula, NPV falls as the discount rate rises |
| `test_exports_reproducibility_consistency.py` | 20 | 11 required CSVs present and non-empty, one root in current and future CSVs, future layers ≤ 7, layer distribution sums to in-scope headcount, exports come from the reference scenario, reconciliation matches the reference, memo names the decision-record option, full-size org generation and scenario runs reproducible with a fixed seed |
| `test_copilot_and_disclosure.py` | 14 | Refuses individual ranking and prompt injection, declines unsupported questions, every number in an answer comes from tool output, numeric guard rejects invented numbers, template provider used when no model is reachable, model ranking vs proposal disclosed, external LLM off by default, Copilot mandate status matches the memo, session capture validated, no question text stored in telemetry, Qwen never shown active unless verified, router respects capability health, planned capabilities never routed |
| `test_qa_regressions.py` | 23 | One test per defect found by the randomized QA campaign (`qa/randomized_20_run_failures.md`): generator survives seeds that crashed it and leaves the seed-2027 organisation identical person for person; 13 invalid-override cases rejected with a reason; valid and default parameters accepted; API answers 422 before running the engine; Data Pipeline works on a fresh database; unresolved facts labelled UNRESOLVED in retrieval; unhandled errors return a JSON 500; the Data Science Lab builds the data-lake catalogue when a fresh clone lacks it. Every defect test fails on the pre-fix code. |

The write tests (session log and telemetry) use a temporary SQLite file through the `tmp_db` fixture, so test rows never enter the application's own data.

## Reproducibility runs (outside pytest)

| Check | Result |
|---|---|
| Fresh `git clone` of the private repository, then `python -m simplify.cli calibrate` and `python -m simplify.cli export` | Organisation generated in 3.4 s, exports in 24 s; **all 17 CSVs byte-identical** to the working copy (SHA-256 below) |
| App reproducibility button (reference scenario, run twice from scratch) | identical, hash `8b5d9fd207efc679`, 28.2 s |

Before the fresh-clone check, `cli export` did not write three required CSVs (`synthetic_employees`, `synthetic_managers`, `reporting_relationships`); only the app's export path did. It now calls `compliance.export_required()`, and the re-run was identical.

### SHA-256 of reference outputs (scenario `SC-fdf27712914e`)

```
5a213e0c4796c1b4…  assumption_register.csv
112a79f81917e5a8…  business_unit_summary.csv
411766e00612ffe0…  calibration_table.csv
957251a301f7859d…  cashflows_monthly.csv
73c04479ac16aaea…  contingent_workers.csv
3f52fc908ff9a5bc…  current_state.csv
aa0e8e80d8218b8d…  fact_base.csv
26b630e6f78f5d4c…  future_state.csv
f9e6ea09fc1fbe9a…  future_state_exits.csv
740eebf5dde5fd86…  layer_distribution.csv
7a24b7ce23086eb6…  org_graph_current_edges.csv
a17f0602b5fe41ff…  org_graph_future_edges.csv
640e0c99b61462f9…  reporting_relationships.csv
7428e812ce12e79e…  span_distribution.csv
e4c9a8957a2ffed7…  strategy_reconciliation.csv
d19bbde9a8d67e63…  synthetic_employees.csv
ce3c23c00159768f…  synthetic_managers.csv
```

## Browser checks (Playwright, headless Chromium, 1440×900)

Pages opened from the running app, with console errors collected:

| Page | Console errors |
|---|---|
| Org Design Studio, Scenario Compare, Leadership Session, System Observatory, Capability Map | 0 |

The first pass found one error: the Observatory wrote to the page after the user had navigated away. A guard was added and the re-check showed 0 errors. Two layout defects were also fixed: Compare values hidden behind their bars, and the Studio twin squeezed into a narrow column.

## Not covered by automated tests

- Visual correctness of the 3D views. These were checked by eye against engine output only.
- Executive Copilot answers beyond the tested intents.
- Live Change document ingestion end to end. A unit check exists, but there is no test file.
- ML model training (`cli train`). It is not re-run in the suite because it takes minutes.
- Load and concurrency.
