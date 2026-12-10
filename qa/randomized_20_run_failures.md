# Randomized 20-run QA campaign: failures and defects

This file lists every failure the campaign found and what happened to it. Nothing is deleted. The initial campaign's
results stay in `qa/campaigns/initial/` exactly as they were recorded. The post-fix campaign is in `qa/campaigns/postfix/`.
Both appear in `qa/randomized_20_run_results.csv`, where the `campaign` column says which is which.

There are three kinds of finding:

- **Application defects (D-xx).** These are real bugs in Simplify 2027. Each one was reproduced, its root cause found, fixed, covered by a
  regression test in `tests/test_qa_regressions.py`, and checked again in the post-fix campaign.
- **Runner defects (R-xx).** These are bugs in the test script `qa/run_campaign.py`, not in the application. They are listed so a reader
  can see which initial "Fail" lines were the tester's fault rather than the product's.
- **Isolation observations (I-xx).** These are findings from the before-and-after fingerprint of production files.

## Initial campaign (label `initial`, master seed 20271210)

Result: **2 Pass, 18 Fail, 0 Blocked**, with 39 defect observations across 20 runs in 12.5 minutes. In 10 runs the scenario engine
itself failed (D-01). In those runs the analytical, Copilot, visual and export layers could not be tested. They show as `BLOCKED` in
`calculation_status` and `N/A` elsewhere, and the run as a whole is marked Fail.

### Application defects

| ID | Severity | Seen in runs | Symptom | Root cause | Fix | Regression test |
|---|---|---|---|---|---|---|
| D-01 | High | 001, 004, 005, 006, 007, 008, 010, 017, 019, 020 | `POST /api/run` returned HTTP 500 for some organisation seeds (`AssertionError: (194368, 194369)`) | The integeriser in `simplify/generate.py` (it rounds the unit × layer table to whole people) had a "greedy fallback" step. That step could add a person to a cell with no support, meaning a layer deeper than the unit has. The tree builder stops at the first empty layer, so that person was never placed, and the total came out one or two short. The reference seed 2027 never reached that step, which is why it was not seen before. | The fallback now moves people only through supported cells, using a three-cell chain that keeps every row and column total exact. It raises a clear error if no such move exists. An assertion after integerisation forbids people outside a unit's layers. | `test_generator_survives_seeds_that_used_to_crash[36559, 15167]`; `test_reference_seed_org_is_unchanged_by_the_fix` regenerates the seed-2027 organisation from scratch and compares it, column by column, with the baseline stored before the fix |
| D-02 | Medium | 002, 003 | `GET /api/observatory/pipeline` returned 500: `no such table: connector_events` | `simplify/lab.py` read four tables that only `simplify/changes.py` creates, and only the first time the Live Change page is used. On a fresh database (any new clone) the Data Pipeline view failed. The developer's own database already had the tables, so this was missed. | `lab.py` opens the database through `changes._db()`, which creates the tables if they are missing | `test_lab_sources_work_on_a_fresh_database` |
| D-03 | Medium | 002, 003 | The Copilot's answer to "What are the severance plan terms?" quoted the fact as `Wells Fargo severance plan terms:  .` (an empty value) and never used the word UNRESOLVED | The retrieval index built each fact's text as `claim: value units`. For an unresolved fact the value is empty, so the status was lost. | An unresolved fact (or any fact with an empty value) is indexed as `UNRESOLVED (no verified value)` | `test_unresolved_fact_is_labelled_in_retrieval_text` |
| D-04 | High | 009, 014, 018 | Invalid inputs were accepted. `headcount: 0` returned 200 and silently used the full 194,369 organisation, labelled with the reference baseline ID, because the code treated 0 as "not given". `redeploy_rate: -0.5` returned 200 with a result. `discount_rate: "ten percent"` returned 500. Unknown parameter names were silently ignored. | `engine.merge_params` accepted any key and any value with no checks | New `simplify/validate.py` checks every override: the key must exist, the type must match the default, the number must be finite and within a documented range, unit names must be real, phasing must add up to 1, and severance min must not exceed max. `service.run` calls it before the engine runs. The API turns a failure into HTTP 422 with a plain-English reason. Malformed JSON in query parameters also gives 422. | `test_invalid_overrides_are_rejected_with_a_reason` (13 cases), `test_valid_overrides_pass_unchanged`, `test_every_default_parameter_is_valid`, `test_api_rejects_bad_overrides_before_running_the_engine` |
| D-05 | Low | every run after a 500 (see R-01) | After an unhandled error the server sent a bare `Internal Server Error`, and the client's next request on the same keep-alive connection was reset | No application-level exception handler existed, so the error went through the middleware stack and uvicorn closed the connection | A global handler returns a JSON 500 with a short `error_id`. The traceback goes to the server log only. Request bodies are not echoed. | `test_api_returns_json_for_unhandled_errors` |

All six defect tests fail on the pre-fix code (checked against commit `032da18` in the private repository) and pass after the
fix. The validator unit tests pass on both, because the validator module existed before it was wired in.

Fixed cases and fixed decisions are unaffected. Every built-in override set (the memo's reference overrides, the five strategy options,
every war-room option and all 13 consequence decisions) passes the new validation unchanged. The reference organisation
(seed 2027) is identical person for person.

### Runner defects (test script, not application)

| ID | Seen in runs | What the runner did wrong | Fix |
|---|---|---|---|
| R-01 | 001–008, 010, 017–020 | A dropped connection raised an unhandled exception that ended the run, so the checks after it never ran. This made D-01 look as if it blocked more than it did. | `api()` catches transport errors and records them as an API failure (status 599); the run continues |
| R-02 | 003, 009, 012, 015 | Called `GET /api/ledger`; the route is `POST` (it takes scenario overrides) | Uses `POST` with overrides |
| R-03 | 011 | Treated `403` from `/api/audit` as a failure. The executive role correctly lacks the lineage permission. It also called `GET /api/governance`, which is a `POST` route. | An explicit RBAC check now expects 403 for the executive and 200 for people analytics. The governance call was removed from the GET list. |
| R-04 | 012, 015 | Called `POST /api/consequences/run/{key}`; the route is `GET` | Uses `GET` |

### Isolation observation

| ID | Finding | Explanation |
|---|---|---|
| I-01 | The fingerprint check reported that the production database `data/app.db` changed during the initial campaign | The only production rows written in the campaign window are four request-telemetry rows and one audit row at 16:29:07 UTC: `/api/meta`, `/api/live/state`, `/api/studio` and `/api/run` for the reference scenario. That is exactly one Org Design Studio page load. It came from re-recording the Studio GIF against the production server (port 8027), which overlapped the campaign. The QA server (port 8127) used its own database in `qa/runtime/initial/`. No row in production carries a QA run ID. A read-only search of every production table for `QA-2027` and `8127` matched only the digits "8127" inside numbers in five scenario summaries, all created before the campaign (9 Dec and 15:22 on 10 Dec). The check worked as intended: it flagged a real change. For the post-fix campaign nothing else used the production server. |

## Post-fix campaign

See the section below, which is filled in after the post-fix run.
