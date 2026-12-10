# Research and AI log (1 page)

**Disclosure.** I built this prototype with an AI coding assistant (Claude Code) in a cloud container on 9–10 Dec 2026. I set the scope, made the judgements (including the memo's proposal of option C over the model's top score, A) and checked the outputs. The assistant wrote most of the code and first drafts. I can explain every number from the code, the registries and the tests without the assistant.

## Research: what was found and what was not

- **Facts.** 36 facts are in `outputs/fact_base.csv`: 28 VERIFIED, 1 SECONDARY, 7 UNRESOLVED. Each row records the URL, page or section, publication date and access date.
- **Sources.** Primary sources were Wells Fargo's 10-K 2025, its Q3 2026 10-Q and 8-K supplement, the 2026 proxy, and US, UK, Philippine and Indian statutes and regulations. The one secondary source is Banking Dive (CEO remarks).
- **Unresolved facts (U01–U07)** are not filled in or estimated. Each says what was tried:
  - EEO-1 PDF: HTTP 404.
  - Non-US workforce by country, headcount by segment, title-to-manager mapping, US headcount by state: not published.
  - India retrenchment rules: Industrial Disputes Act s.2(s) and s.25F read from the official PDF. The Industrial Relations Code 2020's commencement on 21 Nov 2025 is reported only by secondary sources; the official notification returned 403.
  - Severance plan terms: no plan document on EDGAR.
- **Not used:** search-engine snippets, forum posts and any URL I could not open.

## What the AI did, and how I checked it

| Step | AI role | Check |
|---|---|---|
| Research | Fetched and read the filings; extracted values with their locations | Values were re-read from saved copies, which are hash-pinned in `data/bronze/MANIFEST.json`. Unverifiable items are marked UNRESOLVED. |
| Synthetic organisation | Wrote the seeded generator | 19 of 19 calibration targets are within tolerance. Layers and spans are derived from `manager_id`. There is one CEO root, and the reporting lines form a tree (tested). |
| Engine (MILP, rebuild, redeployment, finance) | Wrote the code | 58 automated tests. NPV is recomputed independently. M2 is recounted outside the engine. People flows reconcile. A fresh clone gives byte-identical CSVs. |
| Recommendation | Drafted the comparison | The first memo cited "C, $5.95bn", which was a different lever test (War Room S1-C) from the frontier. I reconciled it (`docs/audit/RECOMMENDATION_RECONCILIATION.md`). The memo now states that the model ranks A first, that C is my judgement, its price ($1.51bn NPV) and its M2 exception condition. |
| Copilot and Observatory | Wrote the router, tools, numeric guard, telemetry and capability registry | Tests: refusal tests, numeric guard, Qwen never shown as active unless verified, no question text stored in telemetry, routing respects dependency health. |
| Writing | Drafted the memo and docs | Every figure was re-read from engine output before commit. Draft errors were corrected and recorded in the reconciliation report. |

## Boundaries kept

- **Public information only.** Nothing was taken from any real bank or employer system. The connectors are synthetic and labelled as such. No confidential employer information was used.
- **The assessment brief is not in any repository.** The work was pushed only to a private repository; visibility was verified before each push. The original repository is public, so nothing further was pushed to it.
- **No model training is claimed.** Qwen was **not run**: the session's safety policy blocked installing the local model runtime.
  - The Copilot runs on deterministic templates over engine outputs and says so in the interface.
  - The external Gemini path is off unless `SIMPLIFY_ALLOW_EXTERNAL_LLM=1` is set.
  - Billing for language models is $0. The Observatory's cost figure is an estimate and is labelled ESTIMATED.
- **No individual-level decisions.** The tool refuses to rank named individuals. The fairness screens are flags for counsel review, not findings. Human leadership makes the final decisions.
