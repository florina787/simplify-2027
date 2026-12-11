# Instructions for GitHub Copilot: Simplify 2027

You are helping someone run, test and explain **Simplify 2027**. It is a decision tool for flattening a bank's management structure. All employee data is **synthetic**, and only public information is used.

## 1. Run it locally (do these steps in order)

Requirements: **Python 3.13** (tested on 3.13.18; older versions are untested). Measured: the running server uses about 1.7 GB of RAM, and the generated data plus outputs take about 210 MB (plus the Python libraries; torch alone is about 1 GB and is optional). No internet connection is needed after the libraries are installed.

```bash
# from the repository root
python -m venv .venv
# Windows:  .venv\Scripts\activate
# macOS/Linux:
source .venv/bin/activate
pip install -r requirements.txt

python -m simplify.cli calibrate       # builds the synthetic bank (194,369 people) – ~5 s
python -m simplify.cli export          # runs the reference scenario, writes outputs/*.csv – ~25 s
python -m uvicorn app.api:app --port 8027
```

Then open **http://localhost:8027**. That is the front page; the feature showcase is at **http://localhost:8027/#features**, the Lab at **/#lab** and the Decision Copilot at **http://localhost:8027/#copilot**.

**Already cloned it before?** Get the latest version first: `git pull`, then restart the server (Ctrl+C, then the `uvicorn` line again).
The latest version (glossary, page names, basic-question fixes) is commit `4f00b2a` or later (`git log --oneline -1`).

- After the server starts, it pre-computes the main scenarios in a background worker process (about 40 s). Pages and answers work during that time. Afterwards, each chart page draws in under 2 s and a Copilot what-if with new values takes about 4 s. Measured on a 4-core machine; slower machines take longer.
- If port 8027 is busy, use `--port 8028` and open that port instead.
- If `pip install` fails on `torch` or `lightgbm`, the app still runs without them. Torch is not used, and LightGBM is only needed for `python -m simplify.cli train`. Install the rest with:
  `pip install pandas numpy scipy networkx scikit-learn pyarrow fastapi uvicorn httpx pydantic pytest python-multipart pypdf openpyxl python-docx pdfplumber reportlab statsmodels`

## 2. Check it works

```bash
python -m pytest -q                    # ~1.5 min; expect 128 passed
python -m simplify.reconcile           # ~3 min; re-checks options A–E and writes outputs/strategy_reconciliation.json
python qa/run_campaign.py --label mine  # 20-run randomized QA campaign; starts its own isolated server on :8127 (~15-25 min)
```

## 2a. Connect a locally installed Qwen (optional)

The app already has a local-Qwen provider (`simplify/llm.py`, class `Ollama`). No code change is needed. It is used automatically
when Ollama answers on `OLLAMA_HOST` and the model named in `SIMPLIFY_QWEN_MODEL` is installed. Do these steps in order:

1. Confirm Ollama is running and list the installed models: `ollama list` (or open http://localhost:11434/api/tags).
   If Ollama is not running, start it with `ollama serve`.
2. Note the exact name of the Qwen model, e.g. `qwen2.5:7b-instruct`, `qwen2.5:14b` or `qwen3:8b`. The default the app looks for is
   `qwen2.5:7b-instruct`. Only if no Qwen model is installed, pull one: `ollama pull qwen2.5:7b-instruct`.
3. Stop the server (Ctrl+C), set the variables in the same terminal, and start it again:
   - macOS/Linux: `export SIMPLIFY_QWEN_MODEL=<exact name>` and `export OLLAMA_HOST=http://localhost:11434`
   - Windows PowerShell: `$env:SIMPLIFY_QWEN_MODEL="<exact name>"` and `$env:OLLAMA_HOST="http://localhost:11434"`
   - then `python -m uvicorn app.api:app --port 8027`
4. Verify: open http://localhost:8027. The top-bar pill should read `assistant: ollama · <model>` instead of
   `assistant: template (deterministic)`. `curl http://localhost:8027/api/meta` shows `provider.active` = `ollama`.
   In the Decision Copilot (`#copilot`), the "let the local language model reword the answer" checkbox appears only when the model is reachable.
   Tick it and ask "Are all five mandates met?". The answer shows a "Language-model wording" box with the guard result. The deterministic answer stays alongside it.
5. Report what happened honestly. If the pill still says `template`, the model name did not match: the check is a prefix match on the
   part before `:`, so `qwen3` will not match a default of `qwen2.5`. Do not edit code to force it on.

Rules that stay in force with Qwen connected:
- Qwen only **rephrases** the engine's tool output. The Python engine calculates every number. A numeric guard discards any model answer
  containing a number the tools did not produce, and the deterministic template answer is shown instead (with the reason). This is expected, not a bug.
- Everything stays on the machine. External models (Gemini) remain off unless `SIMPLIFY_ALLOW_EXTERNAL_LLM=1` is set deliberately.
- Do not describe the result as "trained" or "fine-tuned". Qwen is used by prompting only.
- The README and audit reports record that Qwen was **not run in the build environment**. If you run it locally, you may add a dated
  note saying so, with the model name and what you observed. Do not rewrite the earlier statement.

## 2b. Run and check the Decision Copilot

The Copilot is deterministic-first. Python functions in `simplify/intel/` calculate every number. No language model is needed.

1. Start the server (section 1) and open http://localhost:8027/#copilot. Leave it about 15 s after startup: the first
   analytical question computes the reference scenario.
2. Health check: `curl http://localhost:8027/api/copilot/health`. Expect `"status":"ok"`. `Scenario engine` reads `warming` for the first ~15 s.
   `Language model (optional): unavailable` is normal without Ollama.
3. Try these questions in the Copilot page and in the chat panel on any page:
   - `Hi` → a greeting (does not use the engine)
   - `Explain this page` → explains the page you are on
   - `Is the CFO right about 14,000 roles?` → denominator comparison with a chart, evidence chips and a Table view
   - `Compare the five strategies` → three charts
   - follow-up `what about option D?` → uses the previous answer as context
   - `what are the mandates?` → names M1–M5, then their status (3 pass, M2 and M5 conditional)
   - `NPV stands for` → "NPV: Net present value: …" plus the plan's NPV ($5.96bn)
   - `data map` (on the Data Map page) → record counts by source, not stakeholder stances
   - `what is the calculation registry?` → the 30 registered formulas
4. API check without the browser:
   - macOS/Linux: `curl -X POST http://localhost:8027/api/copilot -H "Content-Type: application/json" -d '{"question":"Hi"}'`
   - Windows PowerShell (do not use `curl.exe` with inline JSON; PowerShell strips the quotes and the server returns 422):
     `Invoke-RestMethod -Method Post -Uri http://localhost:8027/api/copilot -ContentType 'application/json' -Body (@{question='Hi'} | ConvertTo-Json)`
5. Tests and evaluation:
   ```bash
   python -m pytest -q tests/test_copilot_intel.py   # 32 tests, ~30 s
   python qa/copilot_eval.py                         # golden evaluation, ~2 min; writes qa/copilot_eval_report.md
   node qa/copilot_browser.js http://127.0.0.1:8027 qa   # optional; needs Node + Playwright (npm i playwright; npx playwright install chromium)
   ```
   Report the numbers from `qa/copilot_eval_report.md` exactly as written. Do not round them up or restate them.

**If a chat answer shows an error or HTTP 500:**
- The answer, or the JSON response, shows a reference such as `reference 3aea830513` or `error_id`. Find that id in the terminal running
  `uvicorn`. The full traceback is printed right after `error_id=<id>`. Copy that traceback, plus the output of `python --version` and the OS, into the report.
  Do not guess the cause.
- Health details with recent error references: `curl -H "X-Role: people_analytics" http://localhost:8027/api/copilot/health`.
- An old database is not deleted automatically. If errors mention the database, stop the server and rename `data/app.db` to `data/app.db.bak`
  (do not delete it), then start again. Tell the owner you did this.

## 3. Where things are

| Need | File |
|---|---|
| Web server and all `/api/...` routes | `app/api.py` |
| Screens | `app/static/app.js`, `style.css`, `twin3d.js` |
| Synthetic bank | `simplify/generate.py`, `simplify/baseline.py` |
| Layers and spans from reporting lines | `simplify/orgmetrics.py` |
| Future org, people flows, mandates M1–M5 | `simplify/engine.py` |
| Money (cash, avoidance, NPV, payback, Monte Carlo) | `simplify/finance.py` |
| Five strategy options, independent validator, ranking | `simplify/strategy.py` |
| The memo's proposal (single source of truth) | `simplify/decision_record.py` |
| Assumptions with ranges | `simplify/assumptions.py` |
| Decision Copilot: knowledge, 67 functions, catalogue (112 questions), glossary, router, orchestrator, charts | `simplify/intel/` (`kb.py`, `compute.py`, `catalogue.py`, `router.py`, `copilot.py`, `viz.py`) |
| Copilot screen and chart renderer | `app/static/intel.js`, `intel.css` |
| Copilot design, root cause of the chat 500, evaluation | `docs/COPILOT.md`, `qa/copilot_eval_report.md` |
| Older assistant (still behind `/api/chat`), numeric guard, capability registry | `simplify/assistant.py`, `simplify/llm.py`, `simplify/capabilities.py` |
| Metric definitions | `docs/METRIC_DICTIONARY.md` |
| How to reproduce every number | `docs/REPRODUCIBILITY_GUIDE.md` |

## 4. Rules you must follow when changing or explaining this project

1. **Never invent numbers.** Take every figure from engine output, `outputs/`, or by running the code. If you cannot run it, say so.
2. **Do not edit baseline assumptions to test an idea.** Pass an override instead, for example `service.run({"discount_rate": 0.08})`, which creates a new scenario ID. Changing `simplify/assumptions.py` requires bumping `PARAM_VERSION`.
3. **The memo's proposal lives only in `simplify/decision_record.py`.** If you change it, re-run `python -m simplify.cli export`, `python -m simplify.reconcile` and `pytest`.
4. **Never hard-code a winning strategy or a PASS.** A mandate that passes only through an exception is `CONDITIONAL`.
5. **No real people.** Do not add real employee data, credentials or confidential information. Do not build features that rank or recommend firing named individuals.
6. **Do not claim a model ran when it did not.** The Copilot answers deterministically. A language model only rewords, and only when a local Qwen (Ollama) is installed and connected (section 2a). External Gemini stays off unless `SIMPLIFY_ALLOW_EXTERNAL_LLM=1` is set.
7. **Do not deploy** anything in `infra/` (Terraform/AWS) unless the owner asks explicitly.
8. **Keep tests green.** Add a test for every bug fix. Tests that write data must use the `tmp_db` fixture.

## 5. Useful prompts

- "Set up and start the app, then tell me the URL."
- "Run the tests and summarise any failures."
- "Explain how M2 (minimum 6 direct reports) is calculated, with file and line references."
- "Run option D with IRM spans up to 10 as an override and compare its NPV and mandate status with the reference scenario."
- "Run the QA campaign and summarise `qa/randomized_20_run_summary.md`."
- "Pull the latest code, restart the server, open the Decision Copilot and check `Hi`, `Explain this page` and `Is the CFO right about 14,000 roles?` (section 2b). Report what each returned."
- "Run `python qa/copilot_eval.py` and summarise `qa/copilot_eval_report.md` using its exact numbers."
- "The Copilot showed reference <id>. Find the traceback for that id in the server terminal and explain the cause, without changing code yet."
- "Connect my locally installed Qwen to Simplify 2027 by following section 2a, then show me the provider pill and one Copilot answer."
