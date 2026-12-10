# Reproducibility guide

How to rebuild every number in the memo, the CSVs and the app from a clean checkout. Each step was run on 10 Dec 2026 in a fresh clone of the private repository, and the results below are the ones observed.

## 1. What is fixed

| Item | Value | Where it is set |
|---|---|---|
| Organisation seed | 2027 | `simplify/baseline.py` (`load(seed=2027)`) |
| Monte Carlo seed | 7 (600 draws in the engine run) | `simplify/finance.py` (`monte_carlo`) |
| Baseline ID | `BL-b91a341d22` | hash of headcount and seed |
| Parameter version | `2026.12.09-1` | `simplify/assumptions.py` |
| Engine version | `simplify-engine 1.0.0` | `simplify/engine.py` |
| Reference scenario (memo proposal C) | `SC-fdf27712914e` | `simplify/decision_record.py` → `strategy.OPTIONS["C"]` |
| Solver | SciPy `milp` (HiGHS) | `simplify/optimize.py` |

Two identifiers describe each scenario run:
- `SC-xxxxxxxxxxxx` is the hash of the merged inputs. It names the run in the app, the memo and the database.
- `scenario_hash` is the hash of the parameters after the engine has resolved them. It appears as `summary.scenario_hash` and in the output of `cli export`. `outputs/scenario_config.json` records the `SC-` ID.

Both are deterministic. For the reference scenario they are `SC-fdf27712914e` and `46a99035c5f8`.

## 2. Environment

- Python 3.13 on Linux (tested). Install the dependencies with `pip install -r requirements.txt`.
- No network access is needed to rebuild the analysis. The research facts are stored in `simplify/evidence.py` with their source URL, location and dates.
- The public SEC filings are not committed because of their size. `data/bronze/MANIFEST.json` lists each file's URL and SHA-256. To re-download them and check the hashes:

```bash
SEC_USER_AGENT="Your Name you@example.com" python scripts/fetch_public.py
```

The script refuses to overwrite a file whose hash differs. It keeps the download as `*.mismatch` instead.

## 3. Rebuild

Run each command from the repository root.

```bash
python -m simplify.cli calibrate
```

This generates the synthetic organisation (194,369 people) if it is absent and writes `outputs/calibration_table.csv`. It took 3.4 s in the fresh clone.

```bash
python -m simplify.cli export
```

This runs the reference scenario and writes all CSVs to `outputs/`. It took 24 s.

```bash
python -m simplify.reconcile
```

This re-runs options A–E, recomputes NPV and M2 independently, and writes `outputs/strategy_reconciliation.{csv,json}`. It takes about 2 min 45 s.

```bash
python -m pytest -q
```

This runs 58 tests. The result was 58 passed in 2 min 46 s.

```bash
python -m uvicorn app.api:app --port 8027
```

This starts the decision tool at http://localhost:8027.

## 4. Evidence that the rebuild is identical

| Check | Result (10 Dec 2026) |
|---|---|
| Fresh `git clone` → `calibrate` → `export`, SHA-256 of all 17 CSVs in `outputs/`, compared with the working copy | **17 of 17 identical** |
| Same scenario run twice from scratch in the app (Observatory → *Run reproducibility check*) | identical, result hash `8b5d9fd207efc679`, 28.2 s |
| `test_org_generation_reproducible_full_size` (two full-size generations) | pass |
| `test_scenario_reproducible_fixed_seed` | pass |
| NPV recomputed outside the engine (`reconcile.npv_independent`) | difference < $0.00001 for all five options |

The SHA-256 values of the reference CSVs are listed in `docs/audit/TEST_EXECUTION_REPORT.md`.

## 5. What is *not* reproducible, and why

- **Telemetry** (Observatory latency, request counts) measures this machine and this process. It will differ on every run by design.
- **Timestamps** in the experiment registry and the session log.
- **Copilot wording** stays deterministic only while the template provider is active. If a local Qwen model or (opt-in) Gemini is enabled, the phrasing can vary. The numbers cannot: the numeric guard rejects any figure that is not in the tool output.
- **Public sources** may be re-published. A hash mismatch from `fetch_public.py` reveals this; the stored evidence is not silently replaced.

## 6. Changing an assumption without losing the baseline

Assumptions live in `simplify/assumptions.py`. Each one has an ID, a value, a source class and a range.

To test a change, pass it as an override, either in the app or with `service.run({...})`. An override creates a new scenario ID and leaves the baseline and the reference scenario unchanged.

To change the memo's proposal itself, edit `PROPOSAL` in `simplify/decision_record.py`. Then re-run `cli export`, `reconcile` and the tests. The tests check that the memo, the CSVs and the Copilot name the same option.
