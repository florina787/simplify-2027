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

Then open **http://localhost:8027**.

- The first visit to *Strategy Frontier*, *Scenario Compare* or *Org Design Studio* takes about 90 s, because it runs five full futures. After that the results are cached.
- If port 8027 is busy, use `--port 8028` and open that port instead.
- If `pip install` fails on `torch` or `lightgbm`, the app still runs without them. Torch is not used, and LightGBM is only needed for `python -m simplify.cli train`. Install the rest with:
  `pip install pandas numpy scipy networkx scikit-learn pyarrow fastapi uvicorn httpx pydantic pytest python-multipart pypdf openpyxl python-docx pdfplumber reportlab statsmodels`

## 2. Check it works

```bash
python -m pytest -q                    # ~3 min; expect all tests to pass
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
   Ask the Executive Copilot "Are all five mandates met?". The answer footer shows the provider, and the System Observatory lists the model.
5. Report what happened honestly. If the pill still says `template`, the model name did not match: the check is a prefix match on the
   part before `:`, so `qwen3` will not match a default of `qwen2.5`. Do not edit code to force it on.

Rules that stay in force with Qwen connected:
- Qwen only **rephrases** the engine's tool output. The Python engine calculates every number. A numeric guard discards any model answer
  containing a number the tools did not produce, and the deterministic template answer is shown instead (with the reason). This is expected, not a bug.
- Everything stays on the machine. External models (Gemini) remain off unless `SIMPLIFY_ALLOW_EXTERNAL_LLM=1` is set deliberately.
- Do not describe the result as "trained" or "fine-tuned". Qwen is used by prompting only.
- The README and audit reports record that Qwen was **not run in the build environment**. If you run it locally, you may add a dated
  note saying so, with the model name and what you observed. Do not rewrite the earlier statement.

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
| Copilot router, numeric guard, capability registry | `simplify/assistant.py`, `simplify/capabilities.py` |
| Metric definitions | `docs/METRIC_DICTIONARY.md` |
| How to reproduce every number | `docs/REPRODUCIBILITY_GUIDE.md` |

## 4. Rules you must follow when changing or explaining this project

1. **Never invent numbers.** Take every figure from engine output, `outputs/`, or by running the code. If you cannot run it, say so.
2. **Do not edit baseline assumptions to test an idea.** Pass an override instead, for example `service.run({"discount_rate": 0.08})`, which creates a new scenario ID. Changing `simplify/assumptions.py` requires bumping `PARAM_VERSION`.
3. **The memo's proposal lives only in `simplify/decision_record.py`.** If you change it, re-run `python -m simplify.cli export`, `python -m simplify.reconcile` and `pytest`.
4. **Never hard-code a winning strategy or a PASS.** A mandate that passes only through an exception is `CONDITIONAL`.
5. **No real people.** Do not add real employee data, credentials or confidential information. Do not build features that rank or recommend firing named individuals.
6. **Do not claim a model ran when it did not.** The Copilot runs in template mode unless a local Qwen (Ollama) is installed and connected (section 2a). External Gemini stays off unless `SIMPLIFY_ALLOW_EXTERNAL_LLM=1` is set.
7. **Do not deploy** anything in `infra/` (Terraform/AWS) unless the owner asks explicitly.
8. **Keep tests green.** Add a test for every bug fix. Tests that write data must use the `tmp_db` fixture.

## 5. Useful prompts

- "Set up and start the app, then tell me the URL."
- "Run the tests and summarise any failures."
- "Explain how M2 (minimum 6 direct reports) is calculated, with file and line references."
- "Run option D with IRM spans up to 10 as an override and compare its NPV and mandate status with the reference scenario."
- "Run the QA campaign and summarise `qa/randomized_20_run_summary.md`."
- "Connect my locally installed Qwen to Simplify 2027 by following section 2a, then show me the provider pill and one Copilot answer."
