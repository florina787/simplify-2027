"""Randomized full-application QA campaign: 20 independent end-to-end runs.

Usage:  python qa/run_campaign.py --label initial      (or --label postfix)

Isolation
- Starts its OWN server on port 8127 with SIMPLIFY_DB, SIMPLIFY_EXPORT_DIR and SIMPLIFY_GOLD_DIR pointed into
  qa/runtime/<label>/. Production data/app.db, outputs/ and data/gold/ are hashed before and after and must not change.
- Every run has a unique run ID, seed, scenario ID, timestamp and input combination, all derived from MASTER_SEED,
  so the whole campaign can be repeated.

Layers exercised per run: HTTP API (httpx), analytical engine (in-process recomputation), Copilot (API),
browser UI (Playwright/Chromium: page loads, console errors, chart presence, values vs API), persistence (QA SQLite)
and exports (QA folder). Each check records PASS / FAIL / BLOCKED / N/A; nothing is assumed to pass.
"""
from __future__ import annotations

import argparse
import csv
import datetime as dt
import glob
import hashlib
import json
import os
import random
import re

import httpx
import shutil
import socket
import subprocess
import sys
import time
import traceback

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
QA = os.path.join(ROOT, "qa")
MASTER_SEED = 20271210
N_RUNS = 20
PORT = 8127
BASE = f"http://127.0.0.1:{PORT}"

# Fixed case facts and board mandates: never randomized (except deliberately in failure tests, which must be rejected or flagged)
FIXED = dict(headcount=194369, median_comp=82044, max_layer=7, min_span=6, avg_span_target=8.0, cost_target=0.25)
UNITS = ["CBL_BRANCH", "CBL_LENDING", "CB", "CIB", "WIM", "TECH", "OPS", "IRM", "FIN", "HR", "LEGAL", "PUBAFF", "FININC"]

FEATURES = ["command_centre", "lab", "data_universe", "evidence", "statistics", "digital_twin", "studio", "optimisation",
            "compare", "finance", "copilot", "session", "consequences", "risk", "capabilities", "observatory",
            "repro_centre", "exports", "api_endpoints", "navigation"]
PAGE_OF = dict(command_centre="ask", lab="lab", data_universe="lab", evidence="evidence", statistics="lab", digital_twin="twin",
               studio="studio", optimisation="whatif", compare="compare", finance="finance", copilot="ask", session="session",
               consequences="consequences", risk="radar", capabilities="capabilities", observatory="observatory",
               repro_centre="observatory", exports="evidence", api_endpoints=None, navigation=None)
FAILURES = ["missing_inputs", "invalid_numbers", "zero_population", "small_population", "extreme_spans", "impossible_layers",
            "missing_evidence", "unavailable_capability", "client_timeout", "empty_results", "invalid_scenario_ref",
            "repeated_actions", "refresh_during_execution", "failed_export"]


# ============================================================================ helpers
def sha(path):
    return hashlib.sha256(open(path, "rb").read()).hexdigest() if os.path.exists(path) else None


def prod_fingerprint():
    files = [os.path.join(ROOT, "data/app.db")] + sorted(glob.glob(os.path.join(ROOT, "outputs/*.csv"))) + sorted(glob.glob(os.path.join(ROOT, "data/gold/*")))
    return {os.path.relpath(f, ROOT): sha(f) for f in files}


def canon(x):
    """Normalise a JSON-like structure for hashing: floats rounded, dict keys sorted."""
    if isinstance(x, float):
        return round(x, 4)
    if isinstance(x, dict):
        return {str(k): canon(v) for k, v in sorted(x.items(), key=lambda kv: str(kv[0])) if k != "runtime_sec"}
    if isinstance(x, (list, tuple)):
        return [canon(v) for v in x]
    return x


def jhash(x):
    return hashlib.sha256(json.dumps(canon(x), sort_keys=True, default=str).encode()).hexdigest()[:16]


def draw_inputs(rng: random.Random, seed: int, i: int) -> dict:
    """Valid randomized experimental parameters (mandates and case facts stay FIXED)."""
    ums = {u: rng.randint(8, 18) for u in UNITS}
    ums["IRM"] = rng.choice([6, 8, 10, 12])
    ums["CIB"] = rng.choice([8, 10, 12])
    ov = dict(
        seed=seed,
        unit_max_span=ums,
        cro_irm_span_cap=rng.random() < 0.15,
        exempt_cost=rng.sample(["IRM"], k=rng.randint(0, 1)),
        protect_units=rng.sample(["CIB", "IRM", "CBL_BRANCH"], k=rng.randint(0, 2)),
        mgr_comp_multiple=round(rng.uniform(1.9, 2.3), 3),
        load=round(rng.uniform(0.2, 0.4), 3),
        att_mgr=round(rng.uniform(0.04, 0.10), 3),
        redeploy_rate=round(rng.uniform(0.1, 0.8), 3),
        severance_multiplier=round(rng.uniform(0.8, 1.4), 3),
        program_cost=rng.choice([20e6, 40e6, 60e6, 80e6]),
        implementation_delay_weeks=rng.choice([0, 0, 2, 4, 8, 13]),
        ai_adoption=round(rng.uniform(0.1, 0.5), 3),
        ai_capacity_to_cash=round(rng.uniform(0.3, 0.7), 3),
        discount_rate=round(rng.uniform(0.06, 0.14), 4),
        retention_budget_per_top_manager=rng.choice([0, 10000, 20000, 30000]),
        max_unit_cut=round(rng.uniform(0.3, 0.6), 3),
    )
    if i % 5 == 4:  # boundary case: everything at the edge of the valid range
        ov.update(redeploy_rate=0.8, discount_rate=0.14, implementation_delay_weeks=13, max_unit_cut=0.6)
    return ov


class Run:
    def __init__(self, run_id, seed, label):
        self.run_id, self.seed, self.label = run_id, seed, label
        self.status = {k: "N/A" for k in ["api", "calculation", "copilot", "visualization", "persistence", "export"]}
        self.defects: list[str] = []
        self.notes: list[str] = []
        self.features: list[str] = []
        self.scenario_id = self.scenario_hash = self.input_hash = ""

    def check(self, area, ok, msg):
        cur = self.status[area]
        if ok:
            if cur in ("N/A",):
                self.status[area] = "PASS"
        else:
            self.status[area] = "FAIL"
            self.defects.append(f"[{area}] {msg}")

    def block(self, area, msg):
        if self.status[area] != "FAIL":
            self.status[area] = "BLOCKED"
        self.notes.append(f"[{area}] BLOCKED: {msg}")


# ============================================================================ server
def start_server(rt):
    env = dict(os.environ, SIMPLIFY_DB=os.path.join(rt, "qa_app.db"), SIMPLIFY_EXPORT_DIR=os.path.join(rt, "exports"),
               SIMPLIFY_GOLD_DIR=os.path.join(rt, "gold"))
    os.makedirs(env["SIMPLIFY_EXPORT_DIR"], exist_ok=True); os.makedirs(env["SIMPLIFY_GOLD_DIR"], exist_ok=True)
    # reuse the reference baseline (read-only copy) so the campaign does not regenerate it
    for f in glob.glob(os.path.join(ROOT, "data/gold/*BL-b91a341d22*")):
        shutil.copy(f, env["SIMPLIFY_GOLD_DIR"])
    log = open(os.path.join(rt, "server.log"), "w")
    p = subprocess.Popen([sys.executable, "-m", "uvicorn", "app.api:app", "--port", str(PORT)], cwd=ROOT, env=env, stdout=log, stderr=subprocess.STDOUT)
    for _ in range(120):
        try:
            socket.create_connection(("127.0.0.1", PORT), timeout=1).close(); break
        except OSError:
            time.sleep(1)
    for k, v in env.items():
        if k.startswith("SIMPLIFY_"):
            os.environ[k] = v  # in-process engine checks use the same isolated paths
    return p


# ============================================================================ checks
class _TransportFailure:
    """Stands in for a response when the connection itself failed, so the run records it and carries on.
    (Runner fix R-01: in the initial campaign a dropped connection aborted the rest of the run, hiding coverage.)"""
    def __init__(self, err):
        self.status_code = 599; self.text = f"transport error: {type(err).__name__}: {err}"; self.headers = {}
    def json(self):
        raise ValueError(self.text)


def api(c, method, path, **kw):
    t = time.time()
    try:
        r = c.request(method, BASE + path, **kw)
    except httpx.TransportError as e:
        r = _TransportFailure(e)
    return r, time.time() - t


def check_scenario(run, c, ov, E, S, ST, RC):
    """Core analytical run: API result vs independent in-process recomputation."""
    r, t = api(c, "POST", "/api/run", json=dict(overrides=ov, name=run.run_id), timeout=600)
    run.check("api", r.status_code == 200, f"/api/run returned {r.status_code}: {r.text[:200]}")
    if r.status_code != 200:
        run.block("calculation", "scenario run failed"); return None
    d = r.json(); s = d["summary"]
    run.scenario_id = d["scenario_id"]; run.scenario_hash = s.get("scenario_hash", "")
    exp_sid = "SC-" + E.params_hash(E.merge_params(ov))
    run.check("calculation", d["scenario_id"] == exp_sid, f"scenario id {d['scenario_id']} != expected {exp_sid}")
    comp = {m["id"]: m for m in s["compliance"]}
    run.check("calculation", set(comp) == {"M1", "M2", "M3", "M4", "M5"}, f"mandates evaluated: {sorted(comp)}")
    run.check("calculation", all(m.get("status") in ("PASS", "CONDITIONAL", "FAIL") for m in comp.values()), "mandate status missing/invalid")
    p = s["people"]
    run.check("calculation", p["displaced"] == p["redeployed"] + p["exits"], f"displaced {p['displaced']} != redeployed+exits")
    run.check("calculation", p["exits"] == p["voluntary_exits"] + p["involuntary_exits"], "exits != voluntary+involuntary")
    run.check("calculation", s["future"]["employees"] == s["baseline"]["employees"] - p["exits"],
              f"future employees {s['future']['employees']} != baseline {s['baseline']['employees']} - exits {p['exits']}")
    # M1 / M2 / M3 consistency with the reported structure
    if comp["M1"]["status"] == "PASS":
        run.check("calculation", s["future"]["employees_below_7"] == 0 or bool(ov.get("exempt_layers")), "M1 PASS but employees below layer 7")
    if comp["M2"]["status"] == "PASS":
        run.check("calculation", s["future"]["managers_below_6"] == 0 or bool(ov.get("exempt_structure")), f"M2 PASS with {s['future']['managers_below_6']} managers below 6")
    run.check("calculation", (s["future"]["avg_span"] >= 8 - 1e-9) == (comp["M3"]["status"] == "PASS"), f"M3 status {comp['M3']['status']} vs avg span {s['future']['avg_span']}")
    mc = s["manager_cost"]
    run.check("calculation", ((mc["reduction_pct"] >= 0.25 - 1e-4) == (comp["M4"]["status"] == "PASS")), f"M4 status {comp['M4']['status']} vs {mc['reduction_pct']:.4f}")
    # finance: independent NPV from the monthly cash flows
    cf = s["cashflow_monthly"]
    nets = cf["net"] if isinstance(cf, dict) else [m["net"] for m in cf]
    rate = E.merge_params(ov)["discount_rate"]
    npv = sum(n / (1 + rate) ** (t / 12) for t, n in enumerate(nets))
    fin = s["finance"]
    run.check("calculation", abs(npv - fin["npv_5yr"]) < 5000,  # monthly flows are exported rounded to $1
              f"NPV recomputed {npv:.0f} vs engine {fin['npv_5yr']:.0f}")
    # independent mandate validator (reconcile) on an in-process re-run = reproducibility + validator in one
    t0 = time.time()
    res = E.run(ov)
    run.notes.append(f"in-process re-run {time.time() - t0:.1f}s")
    same = jhash({k: res.summary[k] for k in ("compliance", "people", "finance", "future", "manager_cost")}) == \
        jhash({k: s[k] for k in ("compliance", "people", "finance", "future", "manager_cost")})
    run.check("calculation", same, "re-running the same inputs and seed gave different results")
    try:
        pm = E.merge_params(ov)
        exc = set(pm.get("exempt_layers", [])) | set(pm.get("exempt_structure", [])) | set(pm.get("protect_units", [])) | set(pm.get("exempt_cost", []))
        m2 = RC.m2_independent(res.future_df, exc)
        eng_m2 = {x["id"]: x["status"] for x in s["compliance"]}["M2"]
        run.check("calculation", m2["status"] == eng_m2,
                  f"independent M2 recount {m2['status']} ({m2['below_6']} below 6) vs engine {[x['status'] for x in s['compliance'] if x['id']=='M2']}")
    except Exception as e:
        run.notes.append(f"independent M2 recount not run: {e}")
    return s


def check_copilot(run, c, ov, s, rng):
    q = rng.choice(["Are all five mandates met?", "What is the 5-year NPV?", "How many managers are below 6 direct reports?"])
    r, t = api(c, "POST", "/api/chat", json=dict(question=q, overrides=ov), timeout=600)
    run.check("copilot", r.status_code == 200, f"/api/chat {r.status_code}")
    if r.status_code != 200:
        return
    a = r.json(); txt = a["text"]
    run.check("copilot", a.get("provider") == "template", f"provider {a.get('provider')} (only template is available here)")
    run.check("copilot", bool(a.get("tools_used")), "no tool used for an analytical question")
    run.check("copilot", a.get("scenario_hash") in (s.get("scenario_hash"), None, ""), f"copilot scenario {a.get('scenario_hash')} != run {s.get('scenario_hash')}")
    if "mandates" in q:
        word = {"PASS": "MET", "CONDITIONAL": "CONDITIONAL", "FAIL": "NOT MET"}
        for m in s["compliance"]:
            ok = re.search(rf"{m['id']}[^\n]*: {word[m['status']]}\b", txt) is not None
            run.check("copilot", ok, f"Copilot {m['id']} wording does not match engine status {m['status']}")
    if "NPV" in q:
        want = f"${s['finance']['npv_5yr'] / 1e9:.2f}bn"
        run.check("copilot", want in txt, f"Copilot NPV text lacks engine value {want}")
    if "below 6" in q:
        n = f"{s['future']['managers_below_6']:,}"
        run.check("copilot", n in txt or "M2" in txt, f"Copilot answer lacks {n}")
    # numeric guard: every number in the answer must appear in the tool text
    nums = set(re.findall(r"\d[\d,]*\.?\d*", txt)); tool = a.get("tool_text", "") or ""
    stray = [x for x in nums if x not in tool and len(x.replace(",", "")) > 2]
    run.check("copilot", not stray, f"numbers not in tool output: {stray[:5]}")
    # evidence disclosure
    r2, _ = api(c, "POST", "/api/chat", json=dict(question="What are the severance plan terms?", overrides=ov), timeout=600)
    if r2.status_code == 200:
        t2 = r2.json()["text"]
        run.check("copilot", "UNRESOLVED" in t2.upper() or "unresolved" in t2.lower() or "not verified" in t2.lower(),
                  "severance-plan answer does not disclose that U07 is unresolved")


def check_studio_compare(run, c, page, rng):
    if page == "studio":
        opt = rng.choice("ABCDE")
        r, _ = api(c, "GET", f"/api/studio?option={opt}", timeout=900)
        run.check("api", r.status_code == 200, f"/api/studio {r.status_code}")
        return ("studio", opt, r.json() if r.status_code == 200 else None)
    r, _ = api(c, "GET", "/api/strategy", timeout=900)
    run.check("api", r.status_code == 200, f"/api/strategy {r.status_code}")
    return ("compare", None, r.json() if r.status_code == 200 else None)


def check_misc_api(run, c, feats, rng):
    gets = dict(command_centre=["/api/meta"], lab=["/api/lab/journey", "/api/lab/eda"], data_universe=["/api/lab/sources", "/api/lab/pipeline"],
                evidence=["/api/evidence", "/api/fact/F01"], statistics=["/api/lab/hypotheses"], digital_twin=["/api/twin"],
                optimisation=["/api/lab/optimise"], session=["/api/session/agenda"], consequences=["/api/consequences"],
                risk=["/api/bottlenecks", "/api/bottlenecks/library"], capabilities=["/api/capabilities"],
                observatory=["/api/observatory", "/api/observatory/pipeline", "/api/observatory/models"], finance=["/api/feasibility"])
    for f in feats:
        for path in gets.get(f, []):
            r, t = api(c, "GET", path, timeout=600)
            run.check("api", r.status_code == 200, f"GET {path} -> {r.status_code}")
            if r.status_code == 200 and "json" in r.headers.get("content-type", ""):
                body = r.text
                run.check("api", "NaN" not in body and "Infinity" not in body, f"GET {path} returns NaN/Infinity")
    if "finance" in feats:  # the savings ledger is a POST (it takes scenario overrides); runner fix R-02
        r, _ = api(c, "POST", "/api/ledger", json=dict(overrides={}), timeout=600)
        run.check("api", r.status_code == 200, f"POST /api/ledger -> {r.status_code}")
    if "api_endpoints" in feats:
        # runner fix R-03: /api/audit needs the lineage permission, so the executive role is correctly refused (RBAC check)
        r, _ = api(c, "GET", "/api/audit", timeout=600)
        run.check("api", r.status_code == 403, f"GET /api/audit as executive should be 403 (RBAC), got {r.status_code}")
        r, _ = api(c, "GET", "/api/audit", headers={"X-Role": "people_analytics"}, timeout=600)
        run.check("api", r.status_code == 200, f"GET /api/audit as people_analytics -> {r.status_code}")
        # runner fix R-05: /api/connectors also needs the lineage permission (same RBAC rule as /api/audit)
        r, _ = api(c, "GET", "/api/connectors", timeout=600)
        run.check("api", r.status_code == 403, f"GET /api/connectors as executive should be 403 (RBAC), got {r.status_code}")
        r, _ = api(c, "GET", "/api/connectors", headers={"X-Role": "people_analytics"}, timeout=600)
        run.check("api", r.status_code == 200, f"GET /api/connectors as people_analytics -> {r.status_code}")
        for path in rng.sample(["/api/meta", "/api/roadmap", "/api/lake", "/api/ml", "/api/datamap",
                                "/api/live/state", "/api/live/library", "/api/lab/registry", "/api/lab/priorities", "/api/scenarios", "/api/capabilities"], 6):
            r, _ = api(c, "GET", path, timeout=600)
            run.check("api", r.status_code == 200, f"GET {path} -> {r.status_code}")
    if "capabilities" in feats:
        d = c.get(BASE + "/api/capabilities").json()
        bad = [x["id"] for x in d["registry"] if x["status"] in ("PLANNED", "RESEARCH") and x.get("health") == "AVAILABLE" and x.get("tool")]
        run.check("api", not bad, f"planned capability shown AVAILABLE: {bad}")
    if "observatory" in feats:
        m = {x["id"]: x for x in c.get(BASE + "/api/observatory/models").json()["registry"]}
        run.check("api", not str(m.get("qwen", {}).get("status", "")).startswith("ACTIVE"), "Qwen shown ACTIVE without verification")
    if "evidence" in feats:
        ev = c.get(BASE + "/api/evidence").json()
        rows = ev["facts"]
        unresolved = [x for x in rows if isinstance(x, dict) and x.get("status") == "UNRESOLVED"]
        run.check("api", len(unresolved) == 7, f"expected 7 unresolved facts disclosed, got {len(unresolved)}")
        run.check("api", all(x.get("url") or x.get("status") == "UNRESOLVED" for x in rows if isinstance(x, dict)), "verified fact without URL")
    if "consequences" in feats:
        lst = c.get(BASE + "/api/consequences").json()
        keys = [x["key"] for x in (lst if isinstance(lst, list) else lst.get("decisions", []))]
        if keys:
            k = rng.choice(keys)
            r, _ = api(c, "GET", f"/api/consequences/run/{k}", timeout=900)  # runner fix R-04: this route is a GET
            run.check("api", r.status_code == 200, f"consequence {k} -> {r.status_code}")


def check_session(run, c):
    sid = f"{run.run_id}-SESSION"
    ok = c.post(BASE + "/api/session/capture", json=dict(session_id=sid, segment="S6", kind="DECISION", role="CEO", text=f"{run.run_id} decision"))
    run.check("persistence", ok.status_code == 200, f"session capture {ok.status_code}")
    bad = c.post(BASE + "/api/session/capture", json=dict(session_id=sid, segment="S6", kind="NOPE", role="CEO", text="x"))
    run.check("persistence", bad.status_code == 400, f"invalid session kind returned {bad.status_code}, expected 400")
    log = c.get(BASE + f"/api/session/log/{sid}").json()
    rows = log if isinstance(log, list) else log.get("rows", log.get("log", []))
    run.check("persistence", sum(1 for x in rows if x.get("text") == f"{run.run_id} decision") == 1, "captured entry not found exactly once")


def check_persistence(run, c, s):
    r = c.get(BASE + f"/api/scenario/{run.scenario_id}")
    run.check("persistence", r.status_code == 200, f"saved scenario {run.scenario_id} not retrievable ({r.status_code})")
    lst = c.get(BASE + "/api/scenarios").json()
    rows = lst if isinstance(lst, list) else lst.get("scenarios", [])
    run.check("persistence", any(x.get("id") == run.scenario_id for x in rows), "saved scenario missing from list")


def check_export(run, ov, s, CP, S):
    out = os.environ["SIMPLIFY_EXPORT_DIR"]
    try:
        CP.OUT = __import__("pathlib").Path(out)
        res = CP.export_required(ov)
        run.check("export", res.get("scenario") == s.get("scenario_hash"), f"export scenario {res.get('scenario')} != {s.get('scenario_hash')}")
        import pandas as pd
        rel = pd.read_csv(os.path.join(out, "reporting_relationships.csv"))
        fut = rel[rel.state == "future"]
        roots = fut.manager_id.isna().sum() + (fut.manager_id.astype(str) == "").sum()
        run.check("export", roots == 1, f"future reporting lines have {roots} roots")
        ld = pd.read_csv(os.path.join(out, "layer_distribution.csv"))
        fcol = [c for c in ld.columns if "future" in c][0]
        run.check("export", int(ld[fcol].sum()) == s["future"]["employees"], f"layer distribution sums {int(ld[fcol].sum())} vs {s['future']['employees']}")
        run.check("export", int(ld[ld.layer > 7][fcol].sum()) == s["future"].get("employees_below_7", 0), "layer CSV disagrees with engine on layers > 7")
    except Exception as e:
        run.check("export", False, f"export raised {type(e).__name__}: {e}")


# ---------------------------------------------------------------------------- deliberate failures
def failure_test(run, c, kind, page=None):
    """Each deliberate failure must be handled gracefully: a 4xx with a message (never a 500, never silent acceptance)."""
    def expect_reject(r, what):
        ok = 400 <= r.status_code < 500 and len(r.text) > 5
        run.check("api", ok, f"{what}: expected a 4xx with a message, got {r.status_code} {r.text[:150]}")
    if kind == "missing_inputs":
        expect_reject(c.post(BASE + "/api/run", content=b"not json", headers={"content-type": "application/json"}), "malformed body")
        expect_reject(c.post(BASE + "/api/chat", json={}), "chat without question")
    elif kind == "invalid_numbers":
        expect_reject(c.post(BASE + "/api/run", json=dict(overrides=dict(redeploy_rate=-0.5)), timeout=600), "redeploy_rate -0.5")
        expect_reject(c.post(BASE + "/api/run", json=dict(overrides=dict(discount_rate="ten percent")), timeout=600), "discount_rate as text")
        expect_reject(c.post(BASE + "/api/run", json=dict(overrides=dict(not_a_parameter=1)), timeout=600), "unknown parameter")
    elif kind == "zero_population":
        expect_reject(c.post(BASE + "/api/run", json=dict(overrides=dict(headcount=0)), timeout=600), "headcount 0")
    elif kind == "small_population":
        r = c.post(BASE + "/api/run", json=dict(overrides=dict(headcount=500)), timeout=900)
        run.check("api", r.status_code == 200 or 400 <= r.status_code < 500, f"headcount 500 -> {r.status_code} {r.text[:150]}")
    elif kind == "extreme_spans":
        r = c.post(BASE + "/api/run", json=dict(overrides=dict(unit_max_span={u: 40 for u in UNITS})), timeout=900)
        run.check("api", r.status_code == 200, f"extreme but valid spans -> {r.status_code} {r.text[:150]}")
        if r.status_code == 200:
            comp = {m["id"]: m["status"] for m in r.json()["summary"]["compliance"]}
            run.check("calculation", set(comp) == {"M1", "M2", "M3", "M4", "M5"}, "mandates not all evaluated for extreme spans")
    elif kind == "impossible_layers":
        r = c.post(BASE + "/api/run", json=dict(overrides=dict(max_layer=2)), timeout=900)
        if r.status_code == 200:
            comp = {m["id"]: m["status"] for m in r.json()["summary"]["compliance"]}
            run.check("calculation", comp.get("M1") == "FAIL", f"impossible max_layer=2 reported M1 {comp.get('M1')} (must be FAIL, not hidden)")
        else:
            run.check("api", 400 <= r.status_code < 500, f"max_layer 2 -> {r.status_code}")
    elif kind == "missing_evidence":
        expect_reject(c.get(BASE + "/api/fact/F999"), "unknown fact id")
    elif kind == "unavailable_capability":
        r = c.post(BASE + "/api/chat", json=dict(question="Are all five mandates met?", provider="qwen"), timeout=600)
        run.check("copilot", r.status_code == 200 and r.json().get("provider") != "qwen", f"provider=qwen not disclosed/fell back: {r.status_code} {r.text[:120]}")
    elif kind == "client_timeout":
        import httpx
        try:
            httpx.post(BASE + "/api/run", json=dict(overrides=dict(redeploy_rate=0.333)), headers={"X-Role": "executive"}, timeout=0.05); run.notes.append("timeout probe returned fast")
        except httpx.TimeoutException:
            pass
        except Exception as e:
            run.notes.append(f"timeout probe: {type(e).__name__}")
        r = c.get(BASE + "/api/meta", timeout=60)
        run.check("api", r.status_code == 200, "server unhealthy after a client timeout")
    elif kind == "empty_results":
        r = c.get(BASE + "/api/session/log/NO-SUCH-SESSION")
        body = r.json() if r.status_code == 200 else None
        rows = body if isinstance(body, list) else (body or {}).get("rows", (body or {}).get("log", []))
        run.check("api", r.status_code == 200 and len(rows) == 0, f"empty session log -> {r.status_code} {r.text[:100]}")
    elif kind == "invalid_scenario_ref":
        expect_reject(c.get(BASE + "/api/scenario/SC-doesnotexist"), "unknown scenario id")
        expect_reject(c.get(BASE + "/api/studio?option=Z"), "unknown studio option")
    elif kind == "repeated_actions":
        a = c.post(BASE + "/api/run", json=dict(overrides=dict(redeploy_rate=0.41)), timeout=600).json()
        b = c.post(BASE + "/api/run", json=dict(overrides=dict(redeploy_rate=0.41)), timeout=600).json()
        run.check("persistence", a.get("scenario_id") == b.get("scenario_id"), "same inputs twice gave different scenario IDs")
        lst = c.get(BASE + "/api/scenarios").json()
        rows = lst if isinstance(lst, list) else lst.get("scenarios", [])
        run.check("persistence", sum(1 for x in rows if x.get("id") == a.get("scenario_id")) == 1, "repeated run created duplicate scenario records")
    elif kind == "failed_export":
        expect_reject(c.get(BASE + "/api/export/does_not_exist.csv"), "missing export file")
        r = c.get(BASE + "/api/export/..%2F..%2Fdata%2Fapp.db")
        run.check("export", r.status_code == 404, f"path traversal export returned {r.status_code}")
    # refresh_during_execution is exercised in the browser step


# ---------------------------------------------------------------------------- browser
def browser_checks(run, pages, extra, fail_kinds, rng, rt):
    """Runs qa/browser_check.js (Node Playwright + Chromium) and records each check."""
    spec = dict(base=BASE, pages=pages, refresh="refresh_during_execution" in fail_kinds, repeat="repeated_actions" in fail_kinds,
                navigation="navigation" in run.features,
                viewport=rng.choice([dict(width=1440, height=900), dict(width=1280, height=800), dict(width=390, height=844)]))
    if extra.get("studio") and extra["studio"][1]:
        opt, d = extra["studio"]
        spec["studio"] = dict(opt=opt, sid=d["scenario_id"], managers=f"{d['future']['managers']:,}")
    if extra.get("compare"):
        spec["compare"] = [(o.get("key"), f"${o['metrics']['npv'] / 1e9:.2f}bn") for o in extra["compare"].get("options", []) if o.get("metrics", {}).get("npv")]
    sp = os.path.join(rt, f"{run.run_id}_browser_spec.json"); op = os.path.join(rt, f"{run.run_id}_browser_result.json")
    json.dump(spec, open(sp, "w"))
    try:
        subprocess.run(["node", os.path.join(QA, "browser_check.js"), sp, op], cwd=ROOT, timeout=1800, check=False, capture_output=True)
        res = json.load(open(op))
    except Exception as e:
        run.block("visualization", f"browser layer could not run: {type(e).__name__}: {e}"); return
    run.notes.append(f"browser viewport {spec['viewport']['width']}x{spec['viewport']['height']}, pages {pages}")
    for ck in res["checks"]:
        run.check("visualization", ck["ok"], ck["msg"])


# ============================================================================ campaign
def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--label", default="initial"); ap.add_argument("--runs", type=int, default=N_RUNS)
    a = ap.parse_args()
    rt = os.path.join(QA, "runtime", a.label)
    if os.path.exists(rt):
        shutil.rmtree(rt)
    os.makedirs(rt)
    prod_before = prod_fingerprint()
    server = start_server(rt)
    import atexit
    atexit.register(lambda: server.poll() is None and server.terminate())
    sys.path.insert(0, ROOT)
    from simplify import engine as E, service as S, strategy as ST, reconcile as RC, compliance as CP  # noqa: E402
    import httpx
    rng = random.Random(MASTER_SEED)
    seeds = rng.sample(range(10_000, 99_999), a.runs)
    # feature plan: every feature at least twice, random order; failures spread across runs
    plan = [[] for _ in range(a.runs)]
    pool = FEATURES * 2 + rng.choices(FEATURES, k=a.runs * 3)
    rng.shuffle(pool)
    for i, f in enumerate(pool):
        plan[i % a.runs].append(f)
    fplan = [[] for _ in range(a.runs)]
    for i, f in enumerate(FAILURES + rng.sample(FAILURES, 6)):
        fplan[rng.randrange(a.runs)].append(f)
    config = dict(master_seed=MASTER_SEED, runs=a.runs, label=a.label, fixed_case_inputs=FIXED,
                  randomized_parameters="see draw_inputs() in qa/run_campaign.py; ranges: unit spans 8-18 (IRM 6-12), comp multiple 1.9-2.3, load 0.2-0.4, attrition 4-10%, redeploy 10-80%, severance x0.8-1.4, programme $20-80m, delay 0-13 wk, AI adoption 10-50%, discount 6-14%, retention $0-30k, max unit cut 30-60%, engine/org seed unique per run",
                  isolation=dict(db=os.environ["SIMPLIFY_DB"], exports=os.environ["SIMPLIFY_EXPORT_DIR"], gold=os.environ["SIMPLIFY_GOLD_DIR"], port=PORT),
                  feature_plan={f"QA-2027-{i + 1:03d}": sorted(set(plan[i])) for i in range(a.runs)},
                  failure_plan={f"QA-2027-{i + 1:03d}": fplan[i] for i in range(a.runs)})
    out_dir = os.path.join(QA, "campaigns", a.label); os.makedirs(out_dir, exist_ok=True)
    json.dump(config, open(os.path.join(out_dir, "config.json"), "w"), indent=1)
    rows = []
    with httpx.Client(headers={"X-Role": "executive"}) as c:
        used_sids, used_seeds = set(), set()
        for i in range(a.runs):
            run = Run(f"QA-2027-{i + 1:03d}", seeds[i], a.label)
            run.features = sorted(set(plan[i]))
            rrng = random.Random(seeds[i])
            ts = dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")
            t0 = time.time()
            ov = draw_inputs(rrng, seeds[i], i)
            run.input_hash = jhash(ov)
            print(f"{run.run_id} seed={run.seed} features={run.features} failures={fplan[i]}", flush=True)
            try:
                s = check_scenario(run, c, ov, E, S, ST, RC)
                if s:
                    run.check("calculation", run.scenario_id not in used_sids, f"scenario id {run.scenario_id} reused")
                    used_sids.add(run.scenario_id); used_seeds.add(run.seed)
                    check_persistence(run, c, s)
                    if "copilot" in run.features or "command_centre" in run.features:
                        check_copilot(run, c, ov, s, rrng)
                    if "exports" in run.features or "repro_centre" in run.features:
                        check_export(run, ov, s, CP, S)
                check_misc_api(run, c, run.features, rrng)
                if "session" in run.features:
                    check_session(run, c)
                if "repro_centre" in run.features:
                    r = c.post(BASE + "/api/observatory/repro", json={}, timeout=900)
                    run.check("calculation", r.status_code == 200 and r.json().get("identical") is True, f"repro check: {r.status_code} {r.text[:120]}")
                for k in fplan[i]:
                    failure_test(run, c, k)
                extra = {}
                pages = [PAGE_OF[f] for f in run.features if PAGE_OF.get(f)]
                if "studio" in run.features:
                    _, opt, d = check_studio_compare(run, c, "studio", rrng); extra["studio"] = (opt, d)
                if "compare" in run.features:
                    _, _, d = check_studio_compare(run, c, "compare", rrng); extra["compare"] = d
                if "navigation" in run.features:
                    pages += rrng.sample(["lab", "strategy", "finance", "teams", "evidence", "feas", "live", "people"], 3)
                rrng.shuffle(pages)
                pages = list(dict.fromkeys(pages))
                if pages:
                    browser_checks(run, pages, extra, fplan[i], rrng, rt)
            except Exception as e:
                run.defects.append(f"[runner] unhandled {type(e).__name__}: {e} | {traceback.format_exc(limit=2)[-300:]}")
            st = run.status
            failed = any(v == "FAIL" for v in st.values()) or any(d.startswith("[runner]") for d in run.defects)
            blocked = not failed and any(v == "BLOCKED" for v in st.values())
            rows.append(dict(campaign=a.label, run_id=run.run_id, seed=run.seed, scenario_id=run.scenario_id, test_timestamp=ts,
                             features_tested=";".join(run.features + [f"FAIL:{k}" for k in fplan[i]]), input_hash=run.input_hash,
                             scenario_hash=run.scenario_hash, execution_status="Fail" if failed else "Blocked" if blocked else "Pass",
                             api_status=st["api"], calculation_status=st["calculation"], copilot_status=st["copilot"],
                             visualization_status=st["visualization"], persistence_status=st["persistence"], export_status=st["export"],
                             duration_seconds=round(time.time() - t0, 1), defect_count=len(run.defects),
                             failure_details=" || ".join(run.defects)[:4000], notes=" | ".join(run.notes)[:1000]))
            print(f"  -> {rows[-1]['execution_status']} defects={len(run.defects)} {time.time() - t0:.0f}s", flush=True)
            for d in run.defects:
                print("     ", d[:300], flush=True)
    server.terminate(); server.wait(30)
    prod_after = prod_fingerprint()
    changed = [k for k in set(prod_before) | set(prod_after) if prod_before.get(k) != prod_after.get(k)]
    meta = dict(label=a.label, finished=dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"), production_files_changed=changed,
                unique_seeds=len({r["seed"] for r in rows}) == len(rows),
                unique_scenarios=len({r["scenario_id"] for r in rows if r["scenario_id"]}) == len([r for r in rows if r["scenario_id"]]))
    json.dump(meta, open(os.path.join(out_dir, "isolation.json"), "w"), indent=1)
    with open(os.path.join(out_dir, "results.csv"), "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0].keys())); w.writeheader(); w.writerows(rows)
    print(json.dumps(meta), flush=True)
    print("PASS", sum(r["execution_status"] == "Pass" for r in rows), "FAIL", sum(r["execution_status"] == "Fail" for r in rows),
          "BLOCKED", sum(r["execution_status"] == "Blocked" for r in rows))


if __name__ == "__main__":
    main()
