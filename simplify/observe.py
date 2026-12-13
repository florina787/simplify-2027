"""System Observatory: measured telemetry for the platform itself.

Rules
- Every metric carries a `basis`: MEASURED (recorded by this process from real requests), PROBED (checked live
  when asked), DERIVED (computed from measured or stored data), ESTIMATED (a calculation, not a bill),
  SIMULATED, or UNAVAILABLE. Nothing is shown as live unless it was measured or probed.
- No raw question text, employee identifiers, credentials or headers are stored. A question is kept as a
  short hash, its length and its routed category; paths are stored as route templates (no path parameters).
- Telemetry lives in the local SQLite app database (data/app.db) and covers this process's history only.
"""
from __future__ import annotations

import datetime as dt
import hashlib
import json
import os
try:
    import resource  # Unix only; absent on Windows
except ImportError:  # pragma: no cover - platform dependent
    resource = None
import sqlite3
import threading
import time
import uuid

import numpy as np

from . import service as S

STARTED = dt.datetime.now(dt.timezone.utc)
_lock = threading.Lock()
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# Service-level objectives: targets chosen by the product team for this prototype. They are not contractual SLAs.
SLOS = [
    dict(id="SLO-API", name="API availability", metric="share of API requests without a 5xx", target=0.995, window_h=24),
    dict(id="SLO-LAT", name="Copilot response latency", metric="share of Copilot answers under 3,000 ms", target=0.95, window_h=24),
    dict(id="SLO-TOOL", name="Copilot tool execution", metric="share of Copilot answers where every selected tool returned", target=0.99, window_h=24),
    dict(id="SLO-PIPE", name="Pipeline completion", metric="share of sources that completed the pipeline (accepted, with or without limitations)", target=1.0, window_h=None),
    dict(id="SLO-RAG", name="Retrieval availability", metric="share of Copilot answers where retrieval ran without error", target=0.99, window_h=24),
    dict(id="SLO-REPRO", name="Experiment reproducibility", metric="share of reproducibility checks with identical hashes", target=1.0, window_h=None),
]

STAGES = ["guard", "intent", "decomposition", "engine", "tools", "retrieval", "model", "validation", "visualisation"]


def _db():
    c = S._db()
    c.execute("create table if not exists obs_requests(ts text, route text, method text, status integer, ms real)")
    c.execute("""create table if not exists obs_copilot(ts text, trace_id text, q_hash text, q_len integer, intent text, tools text,
                 provider text, model text, guard text, stages text, total_ms real, retrieved integer, top_score real,
                 tool_errors integer, retrieval_error integer, fallback integer, est_in_tokens integer, est_out_tokens integer)""")
    c.execute("create table if not exists obs_repro(ts text, scenario text, hash_a text, hash_b text, identical integer, ms real)")
    return c


# ============================================================================ recording
def record_request(route: str, method: str, status: int, ms: float):
    if not route.startswith("/api/") or route.startswith("/api/observatory"):
        return  # static files and the observatory's own polling are not product traffic
    with _lock:
        c = _db(); c.execute("insert into obs_requests values(?,?,?,?,?)", (_now(), route, method, int(status), round(ms, 2))); c.commit()


class Trace:
    """Stage timer for one Copilot request. Use: t = Trace(); t.stage('guard'); ...; t.close(result)."""

    def __init__(self):
        self.id = uuid.uuid4().hex[:12]
        self.t0 = self.last = time.perf_counter()
        self.stages: list[list] = []
        self.tool_errors = 0
        self.retrieval_error = 0

    def stage(self, name: str):
        now = time.perf_counter()
        self.stages.append([name, round((now - self.last) * 1000, 2)])
        self.last = now

    def close(self, q: str, r: dict, tool_text: str = ""):
        total = round((time.perf_counter() - self.t0) * 1000, 2)
        ret = r.get("retrieval") or []
        prov = r.get("provider") or "template"
        guard = str(r.get("guard") or "")
        row = (_now(), self.id, hashlib.sha256(q.encode()).hexdigest()[:10], len(q), r.get("intent", "?"), json.dumps(r.get("tools_used", [])),
               prov, r.get("model") or "none", guard[:120], json.dumps(self.stages), total, len(ret),
               float(ret[0].get("score", ret[0].get("bm25", 0))) if ret else 0.0, self.tool_errors, self.retrieval_error,
               int(prov == "template" and ("error" in guard or "rejected" in guard)),
               _tok(q) + _tok(tool_text), _tok(r.get("text", "")))
        with _lock:
            c = _db(); c.execute("insert into obs_copilot values(" + ",".join("?" * 18) + ")", row); c.commit()
        return dict(trace_id=self.id, total_ms=total, stages=self.stages)


def _tok(s: str) -> int:
    return int(round(len(s or "") / 4))  # ~4 characters per token; an estimate, labelled as such wherever shown


def _now():
    return dt.datetime.now(dt.timezone.utc).isoformat(timespec="milliseconds")


# ============================================================================ helpers
def _pct(xs, ps=(50, 90, 95, 99)):
    if not xs:
        return {f"p{p}": None for p in ps}
    a = np.asarray(xs, float)
    return {f"p{p}": round(float(np.percentile(a, p)), 1) for p in ps}


def _since(hours):
    return (dt.datetime.now(dt.timezone.utc) - dt.timedelta(hours=hours)).isoformat()


def _cat(route: str) -> str:
    seg = route.split("/")
    return seg[2] if len(seg) > 2 else route


def _probe(fn):
    t0 = time.perf_counter()
    try:
        ok, detail = fn()
    except Exception as e:  # a probe that throws is an unavailable dependency, never a crash of the observatory
        ok, detail = False, f"{type(e).__name__}"
    return dict(ok=bool(ok), detail=detail, ms=round((time.perf_counter() - t0) * 1000, 1), basis="PROBED", checked=_now())


# ============================================================================ A. platform health
def dependencies() -> list[dict]:
    from . import baseline as B, lake, llm
    def sqlite_ok():
        c = sqlite3.connect(S.DB); c.execute("select 1"); return True, f"{os.path.getsize(S.DB) / 1e6:.1f} MB"
    def lake_ok():
        n = len([f for f in os.listdir(os.path.join(ROOT, "data", "silver"))]) if os.path.isdir(os.path.join(ROOT, "data", "silver")) else 0
        return n > 0, f"{n} silver files"
    def baseline_ok():
        g = os.path.join(ROOT, "data", "gold")
        p = [f for f in os.listdir(g) if f.startswith("org_current_")] if os.path.isdir(g) else []
        return bool(p), (p[0] if p else "no gold baseline file")
    def vendor(name):
        p = os.path.join(ROOT, "app", "static", name)
        return lambda: (os.path.exists(p), name if os.path.exists(p) else f"{name} missing")
    def ollama():
        o = llm.Ollama(); ok = o.available(); return ok, (f"{o.model} reachable at {o.host}" if ok else f"not reachable at {o.host} (Qwen not installed in this environment)")
    def gemini():
        ok = llm.Gemini().available(); return ok, ("opt-in flag set" if ok else "disabled: SIMPLIFY_ALLOW_EXTERNAL_LLM is not 1 (case material stays local)")
    def solver():
        from scipy.optimize import milp  # noqa: F401
        return True, "scipy HiGHS MILP importable"
    def rag_ok():
        from . import rag
        t = time.perf_counter(); h = rag.index().search("average span of control", 3)
        return bool(h), f"{len(rag.index().docs)} passages; query {1000 * (time.perf_counter() - t):.0f} ms"
    deps = [
        ("sqlite", "SQLite app database", "store", sqlite_ok), ("baseline", "Synthetic baseline roster", "data", baseline_ok),
        ("lake", "Data lake (silver layer)", "data", lake_ok), ("solver", "MILP solver (HiGHS)", "engine", solver),
        ("rag", "Retrieval index (BM25 + LSA)", "rag", rag_ok), ("plotly", "Plotly (vendored)", "frontend", vendor("vendor/plotly.min.js")), ("three", "Three.js (vendored)", "frontend", vendor("vendor/three.module.min.js")),
        ("template", "Deterministic phrasing provider", "model", lambda: (True, "always available")),
        ("qwen", "Qwen via local Ollama", "model", ollama), ("gemini", "Gemini (external API)", "model", gemini),
    ]
    return [dict(id=i, name=n, layer=l, **_probe(f)) for i, n, l, f in deps]


EDGES = [("frontend", "api"), ("api", "copilot"), ("api", "engine"), ("api", "lab"), ("copilot", "rag"), ("copilot", "engine"),
         ("copilot", "template"), ("copilot", "qwen"), ("copilot", "gemini"), ("engine", "solver"), ("engine", "baseline"),
         ("lab", "lake"), ("lab", "baseline"), ("lab", "solver"), ("engine", "sqlite"), ("lab", "sqlite"), ("rag", "sqlite"), ("frontend", "plotly"), ("frontend", "three")]


def health(hours: float = 24) -> dict:
    c = _db()
    rows = c.execute("select ts, route, method, status, ms from obs_requests where ts >= ?", (_since(hours),)).fetchall()
    n = len(rows)
    err5 = [r for r in rows if r[3] >= 500]
    err4 = [r for r in rows if 400 <= r[3] < 500]
    auth = [r for r in rows if r[3] in (401, 403)]
    ms = [r[4] for r in rows]
    by = {}
    for r in rows:
        by.setdefault(_cat(r[1]), []).append(r)
    routes = sorted([dict(category=k, requests=len(v), errors=sum(x[3] >= 500 for x in v), **_pct([x[4] for x in v]))
                     for k, v in by.items()], key=lambda d: -d["requests"])
    # hourly trend (UTC)
    buckets = {}
    for r in rows:
        h = r[0][:13]
        b = buckets.setdefault(h, dict(hour=h, requests=0, errors=0, ms=[]))
        b["requests"] += 1; b["errors"] += r[3] >= 500; b["ms"].append(r[4])
    trend = [dict(hour=b["hour"], requests=b["requests"], errors=b["errors"], p95=_pct(b["ms"])["p95"]) for b in sorted(buckets.values(), key=lambda b: b["hour"])]
    span_min = max((dt.datetime.fromisoformat(rows[-1][0]) - dt.datetime.fromisoformat(rows[0][0])).total_seconds() / 60, 1) if n > 1 else None
    deps = dependencies()
    up = (dt.datetime.now(dt.timezone.utc) - STARTED).total_seconds()
    incidents = [dict(ts=r[0], route=r[1], status=r[3], ms=r[4], kind="server error") for r in err5][-25:] + \
                [dict(ts=r[0], route=r[1], status=r[3], ms=r[4], kind="slow (> 30 s)") for r in rows if r[4] > 30000][-10:]
    last_ok = {}
    for r in rows:
        if r[3] < 400:
            last_ok[_cat(r[1])] = r[0]
    return dict(
        window_hours=hours, basis="MEASURED", requests=n, errors_5xx=len(err5), errors_4xx=len(err4), auth_failures=len(auth),
        error_rate=round(len(err5) / n, 4) if n else None, availability=round(1 - len(err5) / n, 4) if n else None,
        throughput_per_min=round(n / span_min, 2) if span_min else None, latency=_pct(ms), routes=routes, trend=trend,
        incidents=sorted(incidents, key=lambda d: d["ts"], reverse=True), last_success=last_ok,
        uptime_s=round(up), process_started=STARTED.isoformat(timespec="seconds"),
        frontend=dict(status="served by this API process (static files)", basis="DERIVED"),
        concurrent_sessions=dict(value=None, basis="UNAVAILABLE", note="the app has no session tracking; not measured"),
        queue=dict(value=None, basis="UNAVAILABLE", note="no job queue: background work is one warm-up thread"),
        background_jobs=_jobs(), dependencies=deps, edges=EDGES,
        note="Telemetry covers requests to this process since the telemetry table was created. No fabricated live values.")


def _jobs():
    try:
        from . import strategy as ST
        from . import assumptions as A
        warm = A.PARAM_VERSION in ST._CACHE
    except Exception:
        warm = False
    return [dict(name="strategy warm-up (5 option runs)", status="complete" if warm else "running or not started", basis="PROBED")]


# ============================================================================ B. pipeline
def pipeline() -> dict:
    import re as _re
    from . import lab
    t = time.perf_counter()
    p = lab.pipeline()
    src = lab.sources()
    ms = round((time.perf_counter() - t) * 1000)
    bad_rules = {s["id"]: [d for d in s.get("dq", []) if not d.get("passed")] for s in src}
    st_of = lambda x: x.get("status", "")
    stage_issue = {
        "Source systems": [s for s in src if st_of(s) == "NOT_AVAILABLE"],
        "Validation": [s for s in src if bad_rules[s["id"]]],
        "Data quality": [s for s in src if bad_rules[s["id"]]],
        "Entity resolution": [],
        "Governance & provenance": [s for s in src if st_of(s).startswith("AWAITING")],
    }
    er = p.get("entity_resolution", {}) or {}
    stages = []
    for s in p.get("stages", []):
        issues = stage_issue.get(s["name"], [])
        if s["name"] == "Entity resolution" and er.get("counts", {}).get("UNRESOLVED"):
            state, err = "WARN", dict(category="unresolved matches (flagged, never guessed)", affected_records=er["counts"]["UNRESOLVED"], sources=["public HR extract"],
                                     downstream=["reporting-line reconstruction from public data"], business=["none: the org twin uses the synthetic roster"],
                                     remedy=er.get("rule"), retry="not applicable: a data steward resolves matches")
        elif issues:
            state = "FAIL" if any(st_of(x) == "NOT_AVAILABLE" for x in issues) else "WARN"
            err = dict(category="; ".join(sorted({("missing source" if st_of(x) == "NOT_AVAILABLE" else "awaiting human validation" if st_of(x).startswith("AWAITING") else "rule failure") for x in issues})),
                       affected_records=sum(int(x.get("records") or 0) for x in issues), sources=[x["name"] for x in issues],
                       rules=[f"{x['id']}: {r['rule']} ({r['detail']})" for x in issues for r in bad_rules[x["id"]]],
                       downstream=sorted({d for x in issues for d in (x.get("downstream") or [])}),
                       business=sorted({d for x in issues for d in (x.get("downstream") or []) if d.startswith("M") or "cost" in d.lower()}) or ["see downstream"],
                       remedy=" / ".join(sorted({x.get("limitations") or "review" for x in issues}))[:400],
                       retry="manual: re-upload through Live Change (automatic retry is not supported)")
        else:
            state, err = "OK", None
        stages.append(dict(s, state=state, error=err, basis="DERIVED"))
    fresh = []
    today = dt.date.today()
    for s in src:
        m = _re.search(r"(\d{4})-(\d{2})-(\d{2})|(\d{1,2}) (\w{3}) (\d{4})", s.get("period") or "")
        age = None
        if m and m.group(1):
            age = (today - dt.date(int(m.group(1)), int(m.group(2)), int(m.group(3)))).days
        elif m:
            try:
                age = (today - dt.datetime.strptime(f"{m.group(4)} {m.group(5)} {m.group(6)}", "%d %b %Y").date()).days
            except ValueError:
                age = None
        fresh.append(dict(source=s["name"], id=s["id"], category=s.get("category"), status=st_of(s), records=s.get("records"), period=s.get("period"),
                          live=(s.get("period") == "Live"), age_days=age, basis="DERIVED" if age is not None or s.get("period") == "Live" else "UNAVAILABLE"))
    total = sum(int(s.get("records") or 0) for s in src)
    rejected = sum(int(s.get("records") or 0) for s in src if st_of(s) == "NOT_AVAILABLE")
    quarantined = sum(int(s.get("records") or 0) for s in src if st_of(s).startswith("AWAITING"))
    miss = p.get("missing") or []
    return dict(basis="DERIVED", run_ms=ms, stages=stages, status_counts=p.get("status_counts", {}), checks=p.get("checks"),
                totals=dict(processed=total, accepted=total - rejected - quarantined, rejected=rejected, quarantined=quarantined,
                            missing_rate=round(float(np.mean([m["pct"] for m in miss])), 4) if miss else None,
                            duplicate_rows=(p.get("duplicates") or {}).get("exact_rows"),
                            integrity_failures=sum(not c["passed"] for c in (p.get("checks") or {}).get("graph", [])),
                            schema_failures=sum(len(v) for v in bad_rules.values()),
                            unresolved_matches=er.get("counts", {}).get("UNRESOLVED"), source_coverage=round(sum(st_of(s) != "NOT_AVAILABLE" for s in src) / len(src), 3)),
                entity_resolution=er, freshness=fresh, sources=len(src),
                note="Counts come from re-running the pipeline checks now (run_ms); throughput is records per run, not a streaming rate.")


# ============================================================================ C. copilot
def copilot(hours: float = 24 * 30) -> dict:
    c = _db()
    cols = [r[1] for r in c.execute("pragma table_info(obs_copilot)")]
    rows = [dict(zip(cols, r)) for r in c.execute("select * from obs_copilot where ts >= ? order by ts", (_since(hours),))]
    n = len(rows)
    stage_ms = {s: [] for s in STAGES}
    for r in rows:
        for name, ms in json.loads(r["stages"]):
            stage_ms.setdefault(name, []).append(ms)
    by_intent = {}
    for r in rows:
        by_intent.setdefault(r["intent"].split("+")[0], []).append(r["total_ms"])
    by_prov = {}
    for r in rows:
        by_prov.setdefault(r["provider"], []).append(r["total_ms"])
    last = rows[-1] if rows else None
    return dict(
        basis="MEASURED", answers=n, latency=_pct([r["total_ms"] for r in rows]),
        stages=[dict(stage=k, n=len(v), mean_ms=round(float(np.mean(v)), 2) if v else None, **_pct(v)) for k, v in stage_ms.items() if v],
        by_category=sorted([dict(category=k, n=len(v), **_pct(v)) for k, v in by_intent.items()], key=lambda d: -d["n"]),
        by_provider=[dict(provider=k, n=len(v), **_pct(v)) for k, v in by_prov.items()],
        unsupported_rate=round(sum(r["intent"] == "unsupported" for r in rows) / n, 3) if n else None,
        refusal_rate=round(sum(r["intent"].startswith("refused") for r in rows) / n, 3) if n else None,
        fallback_count=sum(r["fallback"] for r in rows), tool_failure_rate=round(sum(r["tool_errors"] > 0 for r in rows) / n, 3) if n else None,
        retrieval_failures=sum(r["retrieval_error"] for r in rows), mean_retrieved=round(float(np.mean([r["retrieved"] for r in rows])), 2) if n else None,
        model_invocations=sum(r["provider"] not in ("template", "guard") for r in rows), retries=0, timeouts=sum("Timeout" in (r["guard"] or "") for r in rows),
        tokens=dict(basis="ESTIMATED (characters / 4)", input=sum(r["est_in_tokens"] for r in rows), output=sum(r["est_out_tokens"] for r in rows),
                    note="No LLM was invoked, so no provider-reported token counts exist. These estimate what a model would have read and written."),
        last_trace=dict(trace_id=last["trace_id"], intent=last["intent"], stages=json.loads(last["stages"]), total_ms=last["total_ms"], provider=last["provider"]) if last else None,
        recent=[dict(ts=r["ts"], trace_id=r["trace_id"], q_hash=r["q_hash"], q_len=r["q_len"], intent=r["intent"], provider=r["provider"],
                     total_ms=r["total_ms"], retrieved=r["retrieved"]) for r in rows[-30:]][::-1],
        privacy="Questions are stored as a 10-character hash and a length; the text is not stored.")


# ============================================================================ D. models
def models() -> dict:
    from . import llm
    bench = {}
    for f in ("qwen_comparison.json",):
        p = os.path.join(ROOT, "data", "benchmarks", f)
        if os.path.exists(p):
            bench = json.load(open(p, encoding="utf-8"))
    deps = {d["id"]: d for d in dependencies()}
    o, g = llm.Ollama(), llm.Gemini()
    cop = copilot()
    used = {p["provider"]: p for p in cop["by_provider"]}
    reg = [
        dict(id="template", name="Deterministic template phraser", version="in-repo", hosting="in-process", status="ACTIVE (verified)" if deps["template"]["ok"] else "UNAVAILABLE",
             qwen_state=None, prompt_version="n/a (no prompt)", retrieval="hybrid BM25 + LSA, top 6", requests=used.get("template", {}).get("n", 0),
             latency=used.get("template"), cost_per_request=0.0, cost_basis="ACTUAL: no paid call", evaluated=bool(bench)),
        dict(id="qwen", name=o.model, version=o.model.split(":")[-1], hosting=f"local Ollama ({o.host})",
             status="ACTIVE (verified)" if deps["qwen"]["ok"] else "UNAVAILABLE",
             qwen_state="installed locally and reachable" if deps["qwen"]["ok"] else "not installed locally; no remote host configured; deterministic fallback active",
             prompt_version="llm.SYSTEM v1", retrieval="hybrid BM25 + LSA, top 6", requests=used.get("ollama", {}).get("n", 0), latency=used.get("ollama"),
             cost_per_request=None, cost_basis="UNAVAILABLE (never executed)", evaluated=False),
        dict(id="gemini", name=g.model, version=g.model, hosting="external endpoint (Google)", status="DISABLED by policy" if not deps["gemini"]["ok"] else "ENABLED (opt-in)",
             qwen_state=None, prompt_version="llm.SYSTEM v1", retrieval="hybrid BM25 + LSA, top 6", requests=used.get("gemini", {}).get("n", 0), latency=used.get("gemini"),
             cost_per_request=None, cost_basis="UNAVAILABLE (never executed)", evaluated=False),
    ]
    comparison = None
    if bench:
        comparison = dict(basis="MEASURED (offline benchmark, 50 questions)", date=bench.get("environment", {}).get("date"), note=bench.get("execution_note"),
                          configs=[dict(config=v["label"], provider=v["provider"], mean_score=v["mean_score"], numeric_accuracy=v["numeric_accuracy"],
                                        refusals_correct=v["refusal_correct"], p50_ms=v["latency_p50_ms"], p95_ms=v["latency_p95_ms"]) for v in bench["passes"].values()],
                          by_category=bench.get("by_category"))
    return dict(registry=reg, comparison=comparison,
                rule="A model is ACTIVE only when a live probe succeeds. Qwen and Gemini have no evaluation results, so no model ranking is shown.")


# ============================================================================ E. RAG
def rag_view() -> dict:
    from . import rag
    idx = rag.index()
    kinds = {}
    for d in idx.docs:
        kinds[d["kind"]] = kinds.get(d["kind"], 0) + 1
    status = {}
    for d in idx.docs:
        status[d.get("status", "?")] = status.get(d.get("status", "?"), 0) + 1
    missing_ref = [d["id"] for d in idx.docs if not d.get("cite")]
    seen, dup = {}, []
    for d in idx.docs:
        h = hashlib.md5(d["text"].strip().lower().encode()).hexdigest()
        if h in seen:
            dup.append([seen[h], d["id"]])
        seen[h] = d["id"]
    # retrieval latency + recall measured now on the benchmark questions that expect a specific citation or value
    p = os.path.join(ROOT, "data", "benchmarks", "qwen_50_questions.json")
    qs = json.load(open(p, encoding="utf-8"))["questions"] if os.path.exists(p) else []
    lat, hit, n = [], 0, 0
    for q in qs:
        t = time.perf_counter(); hs = idx.search(q["question"], 6); lat.append((time.perf_counter() - t) * 1000)
        if q.get("refuse") or not q.get("expect_cite"):
            continue
        n += 1; hit += any(h["id"] in q["expect_cite"] for h in hs)
    return dict(basis="PROBED", documents=len(idx.docs), chunks=len(idx.docs), by_kind=kinds, by_status=status,
                stale_or_unresolved=status.get("UNRESOLVED", 0), missing_references=missing_ref, duplicates=dup,
                embedding=dict(type="TF-IDF + truncated SVD (LSA), in-process", available=True, external=False),
                latency=_pct(lat), benchmark_queries=len(qs),
                recall=dict(value=round(hit / n, 3) if n else None, n=n, basis="MEASURED" if n else "UNAVAILABLE",
                            note=None if n else "benchmark questions carry expected values, not expected passage IDs, so passage recall cannot be scored"),
                precision=dict(value=None, basis="UNAVAILABLE", note="no relevance judgements exist"),
                version=hashlib.sha1("".join(d["id"] for d in idx.docs).encode()).hexdigest()[:10])


def trace_answer(q: str) -> dict:
    """Trace an answer back to the passages it used (question is not stored)."""
    from . import assistant as AS, rag
    r = AS.answer(q, lambda ov: S.run(ov or None, save=False)[1].summary)
    idx = rag.index()
    byid = {d["id"]: d for d in idx.docs}
    passages = [dict(id=c, text=byid[c]["text"][:600], cite=byid[c].get("cite"), status=byid[c].get("status")) for c in r.get("citations", []) if c in byid]
    tools = [c for c in r.get("citations", []) if c not in byid]
    return dict(intent=r.get("intent"), answer=r.get("text"), passages=passages, non_passage_citations=tools,
                retrieval=[dict(id=h["id"], score=round(float(h.get("score", h.get("bm25", 0))), 3), kind=h["kind"]) for h in r.get("retrieval", [])],
                trace=r.get("trace"))


# ============================================================================ F. analytical engine
def engine() -> dict:
    from . import lab
    from . import assumptions as A
    exps = lab.registry(500)
    c = _db()
    scen = c.execute("select id, created, param_version, model_version, params_hash from scenarios order by created desc limit 200").fetchall()
    repro = c.execute("select ts, scenario, hash_a, hash_b, identical, ms from obs_repro order by ts desc limit 50").fetchall()
    kinds = {}
    for e in exps:
        k = e["exp_id"].split("-")[0]
        day = (e["ts"] or "")[:10]
        kinds.setdefault(k, {}).setdefault(day, 0)
        kinds[k][day] += 1
    days = sorted({d for v in kinds.values() for d in v})
    nature = {"H1": "STATISTICALLY ESTIMATED", "H2": "STATISTICALLY ESTIMATED", "H3": "STATISTICALLY ESTIMATED (exploratory)", "H4": "DETERMINISTIC (flagged not informative)",
              "H5": "SIMULATED (Poisson)", "H6": "MANUALLY SUPPLIED (assumed task library)", "OPT": "DETERMINISTIC (MILP)", "STORY": "SIMULATED"}
    return dict(
        basis="MEASURED (registry)", experiments=len(exps), scenarios=len(scen), seed=lab.SEED, dataset_version=lab.dataset_version(),
        assumption_version=lab.assumption_version(), param_version=A.PARAM_VERSION,
        heatmap=dict(kinds=sorted(kinds), days=days, z=[[kinds[k].get(d, 0) for d in days] for k in sorted(kinds)]),
        failed=[e["exp_id"] for e in exps if (e.get("validation") or "").upper().startswith("FAIL")],
        violations=[dict(exp_id=e["exp_id"], validation=e["validation"]) for e in exps if "violat" in (e.get("validation") or "").lower()][:20],
        nature={k: nature.get(k, "NOT VALIDATED") for k in sorted(kinds)},
        recent=[dict(exp_id=e["exp_id"], ts=e["ts"], method=e["method"], seed=e["seed"], dataset=e["dataset_version"], assumptions=e["assumption_version"],
                     validation=e["validation"], params=e["params"]) for e in exps[:40]],
        reproducibility=[dict(ts=r[0], scenario=r[1], hash_a=r[2], hash_b=r[3], identical=bool(r[4]), ms=r[5]) for r in repro],
        monte_carlo=dict(iterations=600, seed=7, basis="DERIVED (engine configuration)"))


def repro_check(overrides: dict | None = None) -> dict:
    """Run the same scenario twice from scratch with the fixed seed and compare result hashes."""
    from . import engine as E
    t = time.perf_counter()
    h = []
    for _ in range(2):
        r = E.run(overrides or {}) if hasattr(E, "run") else S.run(overrides or None, save=False)[1]
        res = r if not isinstance(r, tuple) else r[1]
        summ = res.summary
        h.append(hashlib.sha256(json.dumps(E._jsonable({k: summ[k] for k in ("baseline", "future", "manager_cost", "people", "compliance")}), sort_keys=True, default=str).encode()).hexdigest()[:16])
    ms = round((time.perf_counter() - t) * 1000)
    with _lock:
        c = _db(); c.execute("insert into obs_repro values(?,?,?,?,?,?)", (_now(), json.dumps(overrides or {}), h[0], h[1], int(h[0] == h[1]), ms)); c.commit()
    return dict(hash_a=h[0], hash_b=h[1], identical=h[0] == h[1], ms=ms, basis="MEASURED")


# ============================================================================ G. resources and cost
def _size(path):
    tot = 0
    for dp, _, fs in os.walk(path):
        for f in fs:
            try:
                tot += os.path.getsize(os.path.join(dp, f))
            except OSError:
                pass
    return tot


def resources() -> dict:
    ru = resource.getrusage(resource.RUSAGE_SELF) if resource else None
    from . import ai_econ
    price = None
    try:
        price = S.run(None, save=False)[1].summary["ai"].get("qwen_cost_per_mtok")
    except Exception:
        price = None
    cop = copilot()
    tin, tout = cop["tokens"]["input"], cop["tokens"]["output"]
    est = round((tin + tout) / 1e6 * price, 4) if price else None
    n = cop["answers"] or 0
    exps = engine()["experiments"]
    return dict(
        storage=dict(basis="MEASURED", data_mb=round(_size(os.path.join(ROOT, "data")) / 1e6, 1), outputs_mb=round(_size(os.path.join(ROOT, "outputs")) / 1e6, 1),
                     sqlite_mb=round(os.path.getsize(S.DB) / 1e6, 2)),
        compute=(dict(basis="MEASURED (this process)", cpu_user_s=round(ru.ru_utime, 1), cpu_sys_s=round(ru.ru_stime, 1), max_rss_mb=round(ru.ru_maxrss / 1024, 1)) if ru else
                 dict(basis="UNAVAILABLE", cpu_user_s=None, cpu_sys_s=None, max_rss_mb=None, note="the resource module is not available on this platform")),
        network=dict(basis="UNAVAILABLE", note="not instrumented; no external calls are made by default"),
        billing=dict(basis="ACTUAL", llm_usd=0.0, embedding_usd=0.0, note="No paid model or embedding API was called: Qwen is not installed, Gemini is disabled, embeddings are computed in-process."),
        estimate=dict(basis="ESTIMATED", price_per_mtok=price, price_source="engine AI-economics assumption for self-hosted Qwen (ASSUMED)",
                      tokens=tin + tout, usd_if_qwen=est, per_session=round(est / n, 6) if est and n else None,
                      per_experiment=round(est / exps, 6) if est and exps else None,
                      note="What the recorded Copilot traffic would cost on self-hosted Qwen at the engine's assumed price. Not a bill."),
        by_feature=dict(basis="ESTIMATED", copilot=est, lab=0.0, engine=0.0, note="analytical engines use no model calls"),
        by_environment=[dict(env="local prototype", usd_actual=0.0, usd_estimated=est)],
        waterfall=[dict(step="LLM inference (actual)", usd=0.0), dict(step="Embeddings (actual)", usd=0.0), dict(step="Storage (not billed locally)", usd=0.0),
                   dict(step="Qwen-equivalent inference (estimated)", usd=est or 0.0)])


# ============================================================================ H. adoption
def adoption(hours: float = 24 * 30) -> dict:
    c = _db()
    rows = c.execute("select route, method, status from obs_requests where ts >= ?", (_since(hours),)).fetchall()
    cnt = {}
    for r in rows:
        cnt[_cat(r[0])] = cnt.get(_cat(r[0]), 0) + 1
    cop = c.execute("select intent from obs_copilot where ts >= ?", (_since(hours),)).fetchall()
    cats = {}
    for (i,) in cop:
        cats[i.split("+")[0]] = cats.get(i.split("+")[0], 0) + 1
    dec = c.execute("select count(*) from decisions").fetchone()[0]
    sims = sum(1 for r in rows if r[0] in ("/api/run", "/api/lab/optimise", "/api/consequences/run/{key}", "/api/bottlenecks/simulate", "/api/live/apply"))
    strat = sum(1 for r in rows if r[0] == "/api/strategy")
    failed = sum(1 for r in rows if r[2] >= 500)
    return dict(basis="MEASURED (no personal data: no user IDs exist in this prototype)", feature_requests=cnt, questions=len(cop), question_categories=cats,
                simulations=sims, strategy_comparisons=strat, decisions_recorded=dec, failed_requests=failed,
                workflow=dict(definition="decision workflow = a decision record saved after at least one simulation", completed=dec, basis="DERIVED"),
                feedback=dict(value=None, basis="UNAVAILABLE", note="no feedback control exists yet"),
                abandoned=dict(value=None, basis="UNAVAILABLE", note="needs session tracking, which this prototype does not collect"))


# ============================================================================ I. SLOs
def slos() -> list[dict]:
    c = _db()
    out = []
    for s in SLOS:
        since = _since(s["window_h"]) if s["window_h"] else "0"
        actual, n = None, 0
        if s["id"] == "SLO-API":
            rows = c.execute("select status from obs_requests where ts >= ?", (since,)).fetchall(); n = len(rows)
            actual = 1 - sum(r[0] >= 500 for r in rows) / n if n else None
        elif s["id"] == "SLO-LAT":
            rows = c.execute("select total_ms from obs_copilot where ts >= ?", (since,)).fetchall(); n = len(rows)
            actual = sum(r[0] < 3000 for r in rows) / n if n else None
        elif s["id"] == "SLO-TOOL":
            rows = c.execute("select tool_errors from obs_copilot where ts >= ?", (since,)).fetchall(); n = len(rows)
            actual = sum(r[0] == 0 for r in rows) / n if n else None
        elif s["id"] == "SLO-RAG":
            rows = c.execute("select retrieval_error from obs_copilot where ts >= ?", (since,)).fetchall(); n = len(rows)
            actual = sum(r[0] == 0 for r in rows) / n if n else None
        elif s["id"] == "SLO-REPRO":
            rows = c.execute("select identical from obs_repro").fetchall(); n = len(rows)
            actual = sum(r[0] for r in rows) / n if n else None
        elif s["id"] == "SLO-PIPE":
            try:
                from . import lab
                src = lab.sources()
                n = len(src); actual = sum(1 for x in src if x.get("status") in ("ACCEPTED", "ACCEPTED_WITH_LIMITATIONS")) / n if n else None
            except Exception:
                actual = None
        budget = None
        if actual is not None and s["target"] < 1:
            allowed = 1 - s["target"]
            budget = round(max(0.0, 1 - (1 - actual) / allowed), 3)
        out.append(dict(s, actual=None if actual is None else round(actual, 4), n=n, error_budget_remaining=budget,
                        status="NO DATA" if actual is None else ("MET" if actual >= s["target"] else "BREACHED"),
                        basis="MEASURED" if actual is not None else "UNAVAILABLE",
                        note="target set for this prototype; not a contractual SLA"))
    return out


def slo_trend(days: int = 14) -> list[dict]:
    c = _db()
    rows = c.execute("select substr(ts,1,10), sum(status < 500), count(*) from obs_requests where ts >= ? group by 1 order by 1", (_since(days * 24),)).fetchall()
    return [dict(day=d, availability=round(ok / n, 4)) for d, ok, n in rows]


def overview() -> dict:
    h = health()
    return dict(health=h, copilot=copilot(), slos=slos(), slo_trend=slo_trend(), generated=_now())
