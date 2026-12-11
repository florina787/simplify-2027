"""FastAPI backend for the Simplify 2027 decision platform.

Run:  uvicorn app.api:app --port 8027    (from the simplify2027 folder)
All data is synthetic or public. No credentials are read or returned by any endpoint.
"""
from __future__ import annotations

import json
import re
import os
import time
from functools import lru_cache

from fastapi import FastAPI, Header, HTTPException, Request
from fastapi.responses import FileResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from simplify import (assistant as AS, assumptions as A, calc_registry as CR, connectors as C, decision_record as DR, decisions as DC,
                      engine as E, evidence as EV, lake, llm, ml, roadmap as RM, service as S)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
STATIC = os.path.join(ROOT, "app", "static")
BENCH = os.path.join(ROOT, "data", "benchmarks")
app = FastAPI(title="Simplify 2027 Decision Platform", version=E.MODEL_VERSION)


@app.exception_handler(ValueError)
async def _bad_input(request: Request, exc: ValueError):
    """QA defect D-04: invalid scenario parameters (OverrideError) and malformed JSON query values
    (json.JSONDecodeError) are the caller's mistake: answer 422 with the reason instead of a 500."""
    from simplify import validate as V
    if isinstance(exc, (V.OverrideError, json.JSONDecodeError)):
        return JSONResponse(status_code=422, content=dict(detail=str(exc)))
    return await _unhandled(request, exc)


@app.exception_handler(Exception)
async def _unhandled(request: Request, exc: Exception):
    """QA defect D-05: an unhandled error used to surface as a bare 500 and a dropped keep-alive connection.
    Return a JSON body with a short reference; the traceback goes to the server log only (no user data echoed)."""
    import hashlib
    import logging
    import traceback
    ref = hashlib.sha256(f"{time.time()}{type(exc).__name__}".encode()).hexdigest()[:10]
    logging.getLogger("simplify.api").error("error_id=%s %s %s\n%s", ref, request.method, request.url.path, "".join(traceback.format_exception(exc)))
    return JSONResponse(status_code=500, content=dict(detail="internal error: the request could not be completed", error_id=ref))


@app.middleware("http")
async def _telemetry(request: Request, call_next):
    """Record route template (no path parameters, no query, no body), status and latency for the System Observatory."""
    t0 = time.perf_counter()
    status = 500
    try:
        resp = await call_next(request)
        status = resp.status_code
        return resp
    finally:
        route = request.scope.get("route")
        path = getattr(route, "path", None) or request.url.path
        try:
            from simplify import observe as OB
            OB.record_request(path, request.method, status, (time.perf_counter() - t0) * 1000)
        except Exception:
            pass  # telemetry must never break a request


def _default(o):
    import numpy as np
    if isinstance(o, np.integer):
        return int(o)
    if isinstance(o, np.floating):
        return None if np.isnan(o) else float(o)
    if isinstance(o, np.bool_):
        return bool(o)
    if isinstance(o, (set, frozenset)):
        return sorted(o)
    return str(o)


def _j(o):
    txt = json.dumps(E._jsonable(o), default=_default).replace("NaN", "null").replace("-Infinity", "null").replace("Infinity", "null")
    return JSONResponse(json.loads(txt))


def _summary(ov: dict | None) -> dict:
    return S.run(ov or None, save=False)[1].summary


def _role(x_role: str | None) -> str:
    return x_role if x_role in C.ROLES else "people_analytics"


def _need(role: str, perm: str):
    if not C.authorise(role, perm):
        S.audit("denied", f"{role} lacks {perm}")
        raise HTTPException(403, f"role '{role}' lacks permission '{perm}'")


# ----------------------------------------------------------------------------- models
class RunReq(BaseModel):
    overrides: dict = {}
    name: str | None = None


class ChatReq(BaseModel):
    question: str
    overrides: dict = {}
    provider: str | None = None
    page: str | None = None


class MitReq(BaseModel):
    overrides: dict = {}
    lever: str


# what "explain this page" means on each page: the chat is page-aware, the page never computes on its own
PAGE_Q = {
    "ask": "Does the plan meet the mandate?", "war": "Which option should we choose and why?", "twin": "How do layers change in the future state?",
    "whatif": "What changes in this scenario?", "newinfo": "What happens if new information arrives?", "challenge": "Challenge this strategy",
    "finance": "Explain the savings bridge", "people": "How many people are affected and how?", "exceptions": "What does exempting IRM from the cost target cost us?",
    "feas": "Can we finish by 31 Dec 2027?", "evidence": "Which facts are unresolved?", "data": "Is the attrition model fair enough to use?",
    "qwen": "How is the assistant evaluated?", "present": "Does the plan meet the mandate?", "roadmap": "What would an enterprise rollout need?",
    "radar": "What are the biggest bottlenecks?",
}
PAGE_GENERIC = re.compile(r"^\s*(explain|summari[sz]e|walk me through|what am i (looking at|seeing)|what does (this|it) (show|mean))( this| the)?( page| view| chart| screen)?\s*\??\s*$", re.I)


class NewInfoReq(BaseModel):
    text: str
    overrides: dict
    base_overrides: dict = {}


class CompareReq(BaseModel):
    a: dict = {}
    b: dict = {}


# ----------------------------------------------------------------------------- landing page
@lru_cache(maxsize=1)
def _home_units():
    from simplify import baseline as B
    d = B.load()
    df = d["df"][d["df"]["in_scope"]]
    g = df.groupby(["unit", "unit_label"])
    out = []
    for (u, lab), x in g:
        m = x[x["is_manager"]]
        out.append(dict(unit=u, label=lab, headcount=int(len(x)), managers=int(len(m)), max_layer=int(x["layer"].max()),
                        share_below_7=round(float((x["layer"] > 7).mean()), 3), avg_span=round(float(m["direct_reports"].mean()), 2) if len(m) else None))
    return dict(baseline_id=d["id"], employees=int(len(df)), managers=int(df["is_manager"].sum()), max_layer=int(df["layer"].max()),
                units=sorted(out, key=lambda r: -r["headcount"]), synthetic=True,
                note="Synthetic baseline calibrated to public facts; not real employee data.")


@app.get("/api/home")
def home():
    """Landing-page data: today's synthetic baseline by unit (no engine run, so it answers in well under a second)."""
    # The official logo is shown only if the owner has placed the permitted file in the brand slot; nothing is downloaded or redrawn.
    return _j({**_home_units(), "brand_logo": os.path.isfile(os.path.join(STATIC, "media", "brand-logo.svg"))})


# ----------------------------------------------------------------------------- meta
@app.get("/api/meta")
def meta():
    prov = llm.choose()
    return _j(dict(
        model_version=E.MODEL_VERSION, param_version=A.PARAM_VERSION, synthetic=True,
        units=[dict(key=u[0], label=u[1], owner=u[2], segment=u[3], share=u[4], max_depth=u[5]) for u in A.UNITS],
        params=A.default_params(), register=A.register_rows(), suggested=AS.SUGGESTED,
        provider=dict(active=prov.name, model=prov.model, ollama_host=os.environ.get("OLLAMA_HOST", "http://localhost:11434"),
                      external_llm_allowed=os.environ.get("SIMPLIFY_ALLOW_EXTERNAL_LLM") == "1"),
        war_room=[{k: v for k, v in s.items() if k != "options"} | dict(options=[dict(key=o["key"], name=o["name"]) for o in s["options"]]) for s in DC.WAR_ROOM],
        exceptions=DC.EXCEPTIONS, criteria=DC.CRITERIA, weights=DC.DEFAULT_WEIGHTS, stakeholders=DC.STAKEHOLDERS,
        decision=DR.summary(), reference_overrides=DR.overrides(),
        disclosure="Synthetic workforce calibrated to public filings and the case fact sheet. Leadership positions are the case's fictional positions. No real employee data."))


# ----------------------------------------------------------------------------- scenarios
@app.post("/api/run")
def run(req: RunReq, x_role: str | None = Header(None)):
    role = _role(x_role)
    _need(role, "run:scenario")
    t0 = time.time()
    sid, r = S.run(req.overrides or None, name=req.name)
    s = dict(r.summary)
    return _j(dict(scenario_id=sid, summary=s, provenance=S.provenance(req.overrides or {}), runtime_sec=round(time.time() - t0, 2)))


@app.get("/api/scenarios")
def scenarios():
    return _j(S.list_saved())


@app.get("/api/scenario/{sid}")
def scenario(sid: str):
    d = S.get_saved(sid)
    if not d:
        raise HTTPException(404, "unknown scenario")
    return _j(d)


@app.post("/api/compare")
def compare(req: CompareReq):
    a, b = _summary(req.a), _summary(req.b)
    return _j(dict(diff=S.diff(a, b), a_hash=a["scenario_hash"], b_hash=b["scenario_hash"]))


@app.get("/api/twin")
def twin(overrides: str = "{}"):
    s = _summary(json.loads(overrides))
    return _j(dict(twin=s["twin"], units=s["units"], scenario_hash=s["scenario_hash"], synthetic=True))


@app.get("/api/studio")
def studio(option: str = "C"):
    """Org Design Studio: everything one strategy option's transformation needs, from one engine run."""
    from simplify import strategy as ST
    if option not in ST.OPTIONS:
        raise HTTPException(404, "unknown option")
    ov = dict(ST.OPTIONS[option]["overrides"])
    sid, res = S.run(ov, save=False)
    s = res.summary
    keep = ("twin", "units", "layer_dist", "span_hist", "people", "baseline", "future", "compliance", "manager_cost", "sankey", "feasibility", "scenario_hash", "contingent")
    o = ST.OPTIONS[option]
    return _j(dict({k: s[k] for k in keep}, option=option, name=o["name"], stance=o["stance"], design=o["design"], scenario_id=sid,
                   finance={k: s["finance"][k] for k in ("npv_5yr", "in_year_2027_net", "run_rate_cash_dec2027", "one_time_cost", "payback_month")},
                   proposal=DR.PROPOSAL["option"], options={k: v["name"] for k, v in ST.OPTIONS.items()}, synthetic=True))


# ----------------------------------------------------------------------------- decisions
_wr_cache: dict = {}


@app.get("/api/warroom/{scn}")
def war_room(scn: str, weights: str = ""):
    w = json.loads(weights) if weights else None
    key = scn
    if key not in _wr_cache:
        _wr_cache[key] = S.war_room(scn)
    base = _wr_cache[key]
    if w:
        base = dict(base, ranking=DC.rank(base["options"], w))
    return _j(base)


@app.get("/api/feasibility")
def feasibility(delay: int = 0):
    return _j(DC.feasibility(delay))


@app.post("/api/ledger")
def ledger(req: RunReq, planned_roles: int = 14000):
    return _j(DC.savings_ledger(_summary(req.overrides), planned_roles))


@app.post("/api/governance")
def governance(req: RunReq):
    return _j(DC.governance(_summary(req.overrides)))


@app.post("/api/newinfo")
def newinfo(req: NewInfoReq):
    return _j(S.new_information(req.text, req.overrides, req.base_overrides))


@app.get("/api/newinfo")
def newinfo_list():
    return _j(S.list_newinfo())


@app.post("/api/decision")
async def decision(request: Request):
    rec = await request.json()
    return _j(S.save_decision(rec))


@app.get("/api/decisions")
def decisions():
    return _j(S.list_decisions())


# ----------------------------------------------------------------------------- assistant
def _legacy(r: dict, q: str, page: str | None) -> dict:
    """Map a Decision Copilot answer onto the older /api/chat shape (text, bullets, numbers, citations ...)."""
    text = r.get("direct", "")
    if r.get("findings"):
        text += "\n" + "\n".join(f"- {x}" for x in r["findings"][:6])
    return dict(question=q, intent=r.get("kind"), text=text, bullets=r.get("findings", [])[:3],
                numbers=[dict(label=n["label"], value=n["value"], ref=n.get("ref") or n.get("tag")) for n in r.get("numbers", [])],
                citations=[e["id"] for e in r.get("evidence", [])], follow_ups=r.get("follow_ups", []), chart=None, overrides={},
                confidence=r.get("confidence"), provider=r.get("provider", "deterministic"), model=r.get("model", "none"), guard=r.get("guard", "n/a"),
                latency_ms=r.get("latency_ms"), asked_as=q, page=page, error_id=r.get("error_id"), visuals=r.get("visuals", []))


@app.post("/api/chat")
def chat(req: ChatReq):
    """Older assistant endpoint, hardened: conversational and page questions never touch the engine, and any failure
    returns a structured answer with a reference id (HTTP 200) instead of a 500."""
    import hashlib
    from simplify import validate as V
    from simplify.intel import copilot as CP, router as R
    V.validate_overrides(req.overrides or None)  # the caller's mistake stays a 422, never a fallback answer
    q = req.question
    try:
        rt0 = R.route(q)
        kind, named = rt0.get("kind"), rt0.get("page")
    except Exception:
        kind, named = None, None
    if kind in ("greeting", "thanks", "help", "health", "refused", "unsupported") or (kind == "page" and (named or req.page not in PAGE_Q)):
        r = _legacy(CP.ask(q, page=req.page), q, req.page)
        S.audit("chat", json.dumps(dict(q_hash=hashlib.sha256(q.encode()).hexdigest()[:10], q_len=len(q), intent=r["intent"], provider="deterministic")))
        return _j(r)
    if req.page and PAGE_GENERIC.match(q):
        q = PAGE_Q.get(req.page, q)
    try:
        ov = req.overrides if req.overrides else DR.overrides()  # "the plan" = the memo's reference scenario unless the user changed it
        from simplify import observe as OB
        tr = OB.Trace()
        r = AS.answer(q, _summary, provider=req.provider, overrides=ov, trace=tr)
        try:
            r["trace"] = tr.close(q, r, r.get("tool_text", ""))
        except Exception:
            r["trace"] = None  # telemetry must never break an answer
        r["asked_as"] = q
        r["page"] = req.page
    except Exception as exc:
        import logging
        import traceback
        ref = hashlib.sha256(f"{time.time()}{type(exc).__name__}".encode()).hexdigest()[:10]
        logging.getLogger("simplify.api").error("chat error_id=%s\n%s", ref, "".join(traceback.format_exception(exc)))
        from simplify.intel import kb
        kb.record_error(ref, "chat:legacy", exc)
        r = _legacy(CP.ask(q, page=req.page, overrides=req.overrides or None), q, req.page)  # deterministic Copilot as the fallback
        r["fallback_from_error"] = ref
    try:
        S.audit("chat", json.dumps(dict(q_hash=hashlib.sha256(req.question.encode()).hexdigest()[:10], q_len=len(req.question), intent=r.get("intent"), provider=r.get("provider"))))
    except Exception:
        pass
    return _j(r)


# ----------------------------------------------------------------------------- Decision Copilot (deterministic-first)
class CopilotReq(BaseModel):
    question: str
    context: dict = {}
    page: str | None = None
    overrides: dict = {}
    narrate: bool = False


@app.post("/api/copilot")
def copilot(req: CopilotReq):
    """Never returns 500: every failure becomes a structured 'degraded' answer with a reference id."""
    import hashlib
    from simplify import validate as V
    from simplify.intel import copilot as CP
    V.validate_overrides(req.overrides or None)  # invalid scenario parameters -> 422 with the reason
    r = CP.ask(req.question, context=req.context, page=req.page, overrides=req.overrides or None, narrate=req.narrate)
    try:
        from simplify import observe as OB
        tr = OB.Trace()
        tr.stage("copilot")
        tr.close(req.question, dict(intent=r.get("kind"), provider=r.get("provider"), model=r.get("model"), guard=r.get("guard"),
                                   tools_used=[r.get("route", {}).get("function")], text=r.get("direct", "")), "")
        S.audit("copilot", json.dumps(dict(q_hash=hashlib.sha256(req.question.encode()).hexdigest()[:10], q_len=len(req.question), kind=r.get("kind"),
                                           entry=r.get("route", {}).get("entry"))))
    except Exception:
        pass  # telemetry and audit must never break an answer
    return _j(r)


@app.get("/api/copilot/health")
def copilot_health(x_role: str | None = Header(default=None)):
    """Component status for everyone; recent error references (type and stage only) for the people-analytics role."""
    from simplify.intel import copilot as CP
    return _j(CP.health(detail=(x_role == "people_analytics")))


@app.get("/api/copilot/catalogue")
def copilot_catalogue():
    from simplify.intel import catalogue as CAT
    return _j(dict(stats=CAT.stats(), entries=[{k: e[k] for k in ("id", "category", "canonical", "paraphrases", "function", "visualization", "evidence", "limitations")}
                                               for e in CAT.ENTRIES]))


# ----------------------------------------------------------------------------- strategy frontier
@app.get("/api/strategy")
def strategy(weights: str = "{}"):
    from simplify import strategy as ST
    return _j(ST.view(json.loads(weights) or None))


@app.on_event("startup")
def _warm():
    """Warm the scenarios users open first: the reference (Copilot, most pages), the five strategy options and the
    default War Room. They are computed in a separate worker process (S.prewarm), so the server stays responsive.
    Only the in-memory cache is filled; named scenarios are saved by the same code paths as before."""
    import threading
    from simplify import strategy as ST, decisions as DCS
    from simplify.intel import kb

    def _go():
        kb.STATE["engine"]["status"] = "warming"
        try:
            from simplify.intel import copilot as CP
            CP.ask("Hi", {}, page="lab")      # builds the question index (no engine, nothing stored)
        except Exception:
            pass
        ref = kb.reference_overrides()
        wanted = [ref] + [o["overrides"] for o in ST.OPTIONS.values()]
        try:
            s1 = next(x for x in DCS.WAR_ROOM if x["id"] == "S1")
            wanted += [{}] + [o["params"] for o in s1["options"] if isinstance(o.get("params"), dict)]
        except Exception:
            pass
        try:
            S.prewarm(wanted, on_each=lambda i, ov: kb.summary() if i == 0 else None)
        except Exception:
            logging.getLogger("simplify.api").warning("prewarm skipped")
        try:
            kb.summary()                      # marks the engine ready (cache hit)
            with S.background():
                ST.options_cached()           # cache hits; saves the named option scenarios as before
        except Exception:
            logging.getLogger("simplify.api").warning("option warm-up skipped")
    threading.Thread(target=_go, daemon=True).start()


# ----------------------------------------------------------------------------- bottleneck radar
@app.get("/api/bottlenecks")
def bottlenecks(overrides: str = "{}"):
    from simplify import bottleneck as BN
    return _j(BN.report(_summary(json.loads(overrides))))


@app.post("/api/bottlenecks/simulate")
def bn_simulate(req: MitReq):
    from simplify import bottleneck as BN
    return _j(BN.simulate_mitigation(_summary, req.overrides, req.lever))


@app.get("/api/bottlenecks/stress/{key}")
def bn_stress(key: str, overrides: str = "{}"):
    from simplify import bottleneck as BN
    if key not in BN.STRESS:
        raise HTTPException(404, "unknown stress test")
    return _j(BN.stress_test(_summary, key, json.loads(overrides)))


@app.get("/api/bottlenecks/library")
def bn_library():
    from simplify import bottleneck as BN
    return _j(dict(mitigations=BN.MITIGATIONS, simulatable=sorted(BN.SIMULATABLE), whatifs=sorted(BN.WHATIF_LIBRARY),
                   stress={k: v[0] for k, v in BN.STRESS.items()}, edges=BN.EDGES))



# ----------------------------------------------------------------------------- data science laboratory
@app.get("/api/lab/journey")
def lab_journey():
    from simplify import lab as L
    return _j(L.journey())


@app.get("/api/lab/sources")
def lab_sources():
    from simplify import lab as L
    return _j(L.sources())


@app.get("/api/lab/pipeline")
def lab_pipeline():
    from simplify import lab as L
    return _j(L.pipeline())


@app.get("/api/lab/eda")
def lab_eda(unit: str = "", layer: int = 0, family: str = ""):
    from simplify import lab as L
    return _j(L.eda(unit or None, layer or None, family or None))


@app.get("/api/lab/hypotheses")
def lab_hyp():
    from simplify import lab as L
    return _j(L.hypotheses())


@app.get("/api/lab/optimise")
def lab_opt(params: str = "{}"):
    from simplify import lab as L
    p = json.loads(params)
    allowed = {"avg_span_target", "min_span", "cost_target", "redeploy_rate", "max_layer", "cro_irm_span_cap"}
    bad = set(p) - allowed
    if bad:
        raise HTTPException(400, f"unsupported parameters: {sorted(bad)}")
    return _j(dict(result=L.optimise(p), risk_math=L.risk_exception_math(), constraints=L.CONSTRAINTS))


@app.get("/api/lab/stories")
def lab_stories():
    from simplify import lab as L
    return _j(L.stories())


@app.get("/api/lab/registry")
def lab_registry():
    from simplify import lab as L
    return _j(L.registry())


@app.get("/api/lab/teams")
def lab_teams():
    from simplify import lab as L
    return _j(dict(L.teams(), examples=L.employee_examples()))


@app.get("/api/lab/employee/{eid}")
def lab_employee(eid: str):
    from simplify import lab as L
    if not re.fullmatch(r"E\d{6}", eid):
        raise HTTPException(400, "employee id must look like E000123 (synthetic)")
    try:
        return _j(L.employee(eid))
    except KeyError:
        raise HTTPException(404, "no such synthetic employee")


@app.get("/api/lab/priorities")
def lab_priorities():
    from simplify import lab as L
    return _j(L.decision_priorities())


# ----------------------------------------------------------------------------- consequence simulator
@app.get("/api/consequences")
def cq_catalogue():
    from simplify import consequences as CQ
    return _j(dict(decisions=CQ.catalogue(), dimensions=CQ.DIMENSIONS))


@app.get("/api/consequences/run/{key}")
def cq_run(key: str):
    from simplify import consequences as CQ
    if key not in CQ.DECISIONS:
        raise HTTPException(404, "unknown decision")
    return _j(CQ.simulate(key))


@app.get("/api/datamap")
def datamap():
    from simplify import consequences as CQ
    return _j(CQ.datamap())


# ----------------------------------------------------------------------------- live enterprise change simulation
from fastapi import File, Form, UploadFile  # noqa: E402
from simplify import changes as CH  # noqa: E402


class ApplyReq(BaseModel):
    ingestion: str | None = None
    accept: list[str] = []
    approver: str = ""
    reason: str = ""
    direct: dict | None = None
    compound: str | None = None
    base_version: str | None = None


def _live_charts(s: dict) -> dict:
    from simplify import bottleneck as BN
    b = BN.detect(s)
    return dict(bridge=s["bridge"], layer_dist=s["layer_dist"], sankey=s["sankey"], cashflow_monthly=s["cashflow_monthly"], compliance=s["compliance"],
                ai=dict(by_unit=s["ai"]["by_unit"], capacity_fte=s["ai"]["capacity_fte"], cost_year=s["ai"]["cost_year"], token_cost_year=s["ai"]["token_cost_year"],
                        users=s["ai"]["users"]), units=s["units"], radar=BN.radar(b), feasibility=s["feasibility"], finance=s["finance"], params=s["params"],
                span_hist=s["span_hist"], revenue=s["revenue"], scenario_hash=s["scenario_hash"], people=s["people"], attrition=s["attrition"])


@app.get("/api/live/state")
def live_state():
    act = CH.active_version()
    vs = CH.list_versions()
    ings = CH.list_ingestions(15)
    return _j(dict(active=act, baseline=vs[0], versions=vs, ingestions=ings, connectors=CH.connectors_status(), last_refresh=act["ts"],
                   in_review=sum(i["status"] == "IN_REVIEW" for i in ings), synthetic=True))


@app.post("/api/live/upload")
async def live_upload(file: UploadFile = File(...), source: str = Form("manual upload"), x_role: str | None = Header(None)):
    data = await file.read(CH.MAX_BYTES + 1)
    try:
        r = CH.ingest(file.filename or "upload", data, "manual", source, role=_role(x_role))
    except PermissionError as e:
        raise HTTPException(403, str(e))
    return _j(r)


@app.get("/api/live/ingestion/{iid}")
def live_ingestion(iid: str):
    try:
        return _j(CH.get_ingestion(iid))
    except KeyError:
        raise HTTPException(404, "unknown ingestion")


@app.post("/api/live/apply")
def live_apply(req: ApplyReq, x_role: str | None = Header(None)):
    direct = req.direct
    if req.compound:
        direct = CH.COMPOUND.get(req.compound)
        if direct is None:
            raise HTTPException(404, "unknown compound scenario")
    r = CH.apply(req.ingestion, req.accept, req.approver or "facilitator", _role(x_role), req.reason, direct=direct, base_version=req.base_version, compound=req.compound)
    if r["status"] == "APPLIED":
        r["charts_before"] = _live_charts(_summary(CH.get_version(r["parent"])["overrides"]))
        r["charts_after"] = _live_charts(_summary(r["overrides"]))
    return _j(r)


@app.get("/api/live/compare")
def live_compare(a: str = "V0", b: str | None = None):
    va, vb = CH.get_version(a), CH.get_version(b or CH.active_version()["id"])
    sa, sb = _summary(va["overrides"]), _summary(vb["overrides"])
    return _j(dict(a=va, b=vb, rows=CH.compare(sa, sb), charts_a=_live_charts(sa), charts_b=_live_charts(sb)))


@app.post("/api/live/activate/{vid}")
def live_activate(vid: str, x_role: str | None = Header(None)):
    _need(_role(x_role), "approve:scenario")
    try:
        return _j(CH.set_active(vid))
    except KeyError:
        raise HTTPException(404, "unknown version")


@app.get("/api/live/params")
def live_params():
    return _j(dict(params=CH.catalogue(), compound=CH.COMPOUND))


@app.get("/api/live/library")
def live_library():
    return _j(dict(folders=CH.library(), label="SharePoint-style library - DEMO SIMULATION with synthetic documents"))


@app.get("/api/live/fixture/{name}")
def live_fixture(name: str):
    CH.ensure_fixtures()
    if name not in CH.DOCS:
        raise HTTPException(404, "unknown fixture")
    return FileResponse(CH.FIX / name, filename=name)


@app.post("/api/live/connector/{connector}")
async def live_connector(connector: str, request: Request, x_role: str | None = Header(None)):
    body = await request.json() if (await request.body()) else {}
    try:
        return _j(CH.connector_event(connector, body.get("path"), body.get("event_id"), role=_role(x_role)))
    except PermissionError as e:
        raise HTTPException(403, str(e))
    except KeyError as e:
        raise HTTPException(404, str(e))


@app.post("/api/live/sync")
def live_sync(x_role: str | None = Header(None)):
    return _j(CH.scheduled_sync(_role(x_role)))


@app.get("/api/live/history")
def live_history():
    return _j(CH.sync_history())


# ----------------------------------------------------------------------------- evidence
@lru_cache(maxsize=1)
def _usage():
    """Where each fact / assumption id is used (calc registry inputs + assistant citations)."""
    use: dict = {}
    for c in CR.CALCS:
        for i in c["inputs"]:
            use.setdefault(i.split(" ")[0], []).append(c["id"])
    return use


@app.get("/api/evidence")
def evidence():
    return _j(dict(facts=EV.FACTS, assumptions=A.register_rows(), calcs=CR.CALCS, prices=EV.MODEL_PRICES, access_date=EV.ACCESS_DATE))


@app.get("/api/fact/{fid}")
def fact_page(fid: str):
    f = EV.facts_by_id().get(fid)
    a = A._BY_ID.get(fid)
    c = CR.by_id().get(fid)
    if not (f or a or c):
        raise HTTPException(404, "unknown id")
    kind = "fact" if f else "assumption" if a else "calculation"
    item = f or a or c
    lineage = []
    if f:
        lineage = [dict(step="Source document", detail=f"{f.get('source_title')} - {f.get('publisher', '')}", url=f.get("url")),
                   dict(step="Location", detail=f.get("location")), dict(step="Accessed", detail=f.get("access_date", EV.ACCESS_DATE)),
                   dict(step="Status", detail=f["status"])]
    elif a:
        lineage = [dict(step="Register tag", detail=a["tag"]), dict(step="Basis", detail=a["source"]),
                   dict(step="Sensitivity", detail=a["sensitivity"]), dict(step="Editable in What-if", detail=str(a.get("editable")))]
    else:
        lineage = [dict(step="Formula", detail=c["formula"]), dict(step="Inputs", detail=", ".join(c["inputs"])),
                   dict(step="Python function", detail=f"simplify/{c['function'].split('.')[0]}.py :: {c['function'].split('.')[-1]}"),
                   dict(step="Test", detail=c["test"])]
    return _j(dict(id=fid, kind=kind, item=item, lineage=lineage, used_by=_usage().get(fid, [])))


# ----------------------------------------------------------------------------- data, ML, connectors
@app.get("/api/lake")
def lake_catalog():
    return _j(lake.build())


@app.get("/api/ml")
def ml_registry():
    return _j(ml.load_registry())


@app.get("/api/connectors")
def connectors(x_role: str | None = Header(None)):
    role = _role(x_role)
    _need(role, "read:lineage")
    return _j(dict(health=C.health(), entity_resolution=C.entity_resolution(), jira=C.jira_analytics(),
                   rbac=C.ROLES, mode="SYNTHETIC - no live integration, no real enterprise data"))


@app.get("/api/benchmark")
def benchmark():
    out = {}
    for f in ("qwen_50_questions.json", "qwen_baseline_results.json", "qwen_optimized_results.json", "qwen_comparison.json"):
        p = os.path.join(BENCH, f)
        out[f.replace(".json", "")] = json.load(open(p, encoding="utf-8")) if os.path.exists(p) else None
    return _j(out)


# ----------------------------------------------------------------------------- leadership session
class CaptureReq(BaseModel):
    session_id: str
    segment: str
    kind: str
    role: str
    text: str
    owner: str = ""
    due: str = ""


@app.get("/api/session/agenda")
def session_agenda():
    from simplify import session as SE
    return _j(SE.agenda())


@app.post("/api/session/capture")
def session_capture(req: CaptureReq):
    from simplify import session as SE
    try:
        return _j(SE.capture(req.session_id, req.segment, req.kind, req.role, req.text, req.owner, req.due))
    except ValueError as e:
        raise HTTPException(400, str(e))


@app.get("/api/session/log/{session_id}")
def session_log(session_id: str):
    from simplify import session as SE
    return _j(dict(rows=SE.log(session_id), markdown=SE.markdown(session_id)))


@app.get("/api/capabilities")
def capabilities():
    from simplify import capabilities as CAP
    return _j(dict(registry=CAP.registry(), stages=CAP.STAGES, version=CAP.V,
                   legend=dict(IMPLEMENTED_TESTED="code + automated test", IMPLEMENTED="code runs in the app; no dedicated test", PROTOTYPE="demo path only",
                               PLANNED="designed, not built", RESEARCH="open question", BLOCKED="cannot run here (reason given)")))


# ----------------------------------------------------------------------------- system observatory
@app.get("/api/observatory")
def observatory():
    from simplify import observe as OB
    return _j(OB.overview())


@app.get("/api/observatory/{part}")
def observatory_part(part: str):
    from simplify import observe as OB
    fn = dict(pipeline=OB.pipeline, models=OB.models, rag=OB.rag_view, engine=OB.engine, resources=OB.resources, adoption=OB.adoption,
              slos=OB.slos, dependencies=OB.dependencies, copilot=OB.copilot).get(part)
    if not fn:
        raise HTTPException(404, "unknown part")
    return _j(fn())


@app.post("/api/observatory/repro")
def observatory_repro():
    from simplify import observe as OB
    return _j(OB.repro_check(DR.overrides()))


@app.get("/api/roadmap")
def roadmap():
    return _j(RM.config())


@app.get("/api/audit")
def audit_log(x_role: str | None = Header(None), limit: int = 100):
    role = _role(x_role)
    _need(role, "read:lineage")
    c = S._db()
    return _j([dict(zip(["ts", "actor", "action", "detail"], r)) for r in c.execute("select * from audit order by ts desc limit ?", (limit,))])


@app.get("/api/export/{name}")
def export(name: str):
    safe = os.path.basename(name)
    p = os.path.join(S.EXPORT, safe)
    if not os.path.exists(p):
        raise HTTPException(404, "not exported yet - run `python -m simplify.cli export`")
    return FileResponse(p, filename=safe)


app.mount("/vendor", StaticFiles(directory=os.path.join(STATIC, "vendor")), name="vendor")
app.mount("/media", StaticFiles(directory=os.path.join(STATIC, "media")), name="media")  # feature-showcase recordings, brand slot


@app.get("/")
def index():
    return FileResponse(os.path.join(STATIC, "index.html"))


@app.get("/{path}")
def static(path: str):
    p = os.path.join(STATIC, os.path.basename(path))
    if os.path.exists(p):
        return FileResponse(p)
    raise HTTPException(404)
