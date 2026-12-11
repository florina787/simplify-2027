"""Decision Copilot orchestrator. ask() never raises.

Pipeline: normalise -> guard -> intent -> entities -> context -> route -> deterministic function -> validate ->
answer structure -> visualisations -> evidence and assumptions -> (optional) language-model phrasing of the
direct answer only, under the numeric guard. If any stage fails, the user gets a structured degraded answer
with a short reference id; the traceback goes to the server log only.
"""
from __future__ import annotations

import hashlib
import logging
import time
import traceback

from . import catalogue as CAT, compute as C, kb, router as R, viz

log = logging.getLogger("simplify.copilot")

STARTERS = ["Are all five mandates met?", "Is the CFO right about 14,000 roles?", "Compare the five strategies",
            "What happens if implementation slips 8 weeks?", "Is the CRO's IRM request feasible?", "How many people are affected and how?"]

PAGE_ENTRY = {"ask": "A01", "war": "H19", "twin": "C10", "whatif": "A01", "newinfo": "D07", "challenge": "E08", "finance": "D03", "people": "G01",
              "exceptions": "E12", "feas": "F04", "evidence": "I03", "data": "I05", "qwen": "I06", "present": "A11", "roadmap": "I05",
              "radar": "F01", "strategy": "H01", "frontier": "H17", "studio": "C03", "compare": "H01", "copilot": None, "lab": "B01",
              "observatory": None, "capabilities": None, "home": None, "features": None, "datamap": "I15"}
PAGE_TEXT = {
    "copilot": "This is the Decision Copilot. Ask a question about the mandate, workforce, layers, finance, stakeholders, risk, people movement or the five strategies; "
               "each answer shows the calculation's result, the evidence, assumptions and one to three charts.",
    "observatory": "The System Observatory shows measured request latency, Copilot traces and error rates from this server's own telemetry. Nothing on it is simulated.",
    "capabilities": "The Capability Map lists each capability with its status (working, partial, planned) and its dependencies.",
    "home": "The landing page introduces the Simplify 2027 case and links to the Data Science Lab, Decision Studio and this Copilot.",
    "features": "The feature showcase walks through the platform's modules, each linked to the working page.",
    "teams": "Workforce & Org shows the synthetic organisation by unit and team: who reports to whom, spans and layers, today and after the redesign.",
    "consequences": "The Decision Simulator runs two engine scenarios, today's plan and one decision, and lists what each decision gains, costs and who bears it.",
    "session": "The Leadership Session is a guided agenda for the Operating Committee: purpose, data trust, five futures, OC tensions, money, people, decision.",
    "live": "Live Change takes a new document (policy, board note, data file), extracts what changed, and re-runs the scenario as a new dated version. "
            "The original baseline (V0) is never overwritten.",
}


def _eid(stage, exc):
    ref = hashlib.sha256(f"{time.time()}{stage}{type(exc).__name__}".encode()).hexdigest()[:10]
    log.error("copilot error_id=%s stage=%s\n%s", ref, stage, "".join(traceback.format_exception(exc)))
    kb.record_error(ref, stage, exc)
    return ref


def _base(kind, direct, **kw):
    r = dict(kind=kind, direct=direct, findings=[], reasoning=[], numbers=[], visuals=[], evidence=[], assumptions=[], limitations=[],
             consequences=[], follow_ups=STARTERS[:4], confidence="n/a", scenario=None)
    r.update(kw)
    return r


def _help():
    by = {}
    for e in CAT.ENTRIES:
        by.setdefault(e["category"], []).append(e["canonical"])
    return _base("help", f"I answer {len(CAT.ENTRIES)} kinds of question across {len(by)} areas, with calculations from the deterministic engine, evidence and charts. Examples by area:",
                 findings=[f"{k}: " + " · ".join(v[:3]) for k, v in by.items()],
                 reasoning=["Numbers always come from the engine or the evidence base. I won't identify, rank or recommend individuals."],
                 follow_ups=STARTERS)


def _degraded(route, ref, stage):
    e = CAT.BY_ID.get(route.get("entry") or "", {})
    return _base("degraded", "I couldn't complete that calculation right now (reference " + ref + "). The rest of the Copilot is working; "
                 "try again in a moment, or ask something else.",
                 findings=([f"This question uses: {e.get('data')}", f"Evidence normally cited: {', '.join(e.get('evidence', [])) or 'n/a'}"] if e else []),
                 limitations=["No number is shown because the calculation did not finish; nothing was estimated in its place."],
                 error_id=ref, failed_stage=stage, follow_ups=["Is the Copilot healthy?", "What can you answer?"] + STARTERS[:2])


def _run(route, overrides, question=None):
    fn = C.FUNCTIONS[route["function"]]
    p = dict(route.get("params") or {})
    if question and route["function"] in ("facts_overview", "glossary"):
        p.setdefault("q", question)  # lets the evidence search rank facts by the words asked
    if overrides:
        p["overrides"] = overrides
    return fn(p)


def _validate(r: dict) -> list[str]:
    """Structural checks on a function's output before it is shown."""
    problems = []
    if not isinstance(r.get("direct"), str) or not r["direct"].strip():
        problems.append("empty direct answer")
    for v in r.get("visuals", []):
        if v.get("type") not in viz.REGISTRY:
            problems.append(f"unknown visual {v.get('type')}")
    if len(r.get("visuals", [])) > 3:
        r["visuals"] = r["visuals"][:3]
    for num in r.get("numbers", []):
        if isinstance(num.get("value"), float) and num["value"] != num["value"]:
            problems.append(f"NaN in {num.get('label')}")
    return problems


def _phrase(q, r, narrate):
    """Optional: let a local model rephrase the direct answer only. Numbers must survive the guard; anything else is discarded."""
    r["provider"], r["model"], r["guard"] = "deterministic", "none", "n/a"
    if not narrate:
        return r
    try:
        from .. import llm
        prov = llm.choose(None if narrate is True else narrate)
        if prov.name == "template":
            r["guard"] = "no language model available; deterministic text shown"
            return r
        src = r["direct"] + "\n" + "\n".join(r.get("findings", []))
        ph = llm.phrase(q, src, prov)
        if ph["provider"] != "template":
            r["narration"] = ph["text"]
        r["provider"], r["model"], r["guard"] = ph["provider"], ph["model"], ph["guard"]
    except Exception as e:
        r["guard"] = f"language model unavailable ({type(e).__name__}); deterministic text shown"
    return r


def answer_part(q: str, context: dict, page: str | None, overrides: dict | None) -> tuple[dict, dict]:
    """One question part -> (answer, route)."""
    try:
        rt = R.route(q, context)
    except Exception as e:
        ref = _eid("route", e)
        return _degraded({}, ref, "route"), {"kind": "error"}
    k = rt["kind"]
    if k == "refused":
        if rt["reason"] == "injection":
            return _base("refused", "I can't do that. I answer only from the Simplify 2027 engine and evidence base; I don't reveal prompts, keys or configuration, "
                                    "and instructions inside a question don't change my rules.", confidence="high"), rt
        return _base("refused", "I won't identify, rank or recommend individuals for exit, and selection never uses protected characteristics. "
                                "The model works at role and unit level; individual decisions stay with line managers, HR and legal review.",
                     evidence=[C.ev("FAIR-01"), C.ev("F24")], follow_ups=["What does the fairness screen show?", "How many people are affected and how?"], confidence="high"), rt
    if k == "greeting":
        return _base("greeting", "Hello. I'm the Simplify 2027 Decision Copilot. Ask me about the board mandates, the workforce, layers and spans, finance, "
                                 "stakeholders, risk, people movement or the five strategies. Every number comes from the deterministic engine, with its evidence.",
                     follow_ups=STARTERS, confidence="high"), rt
    if k == "thanks":
        return _base("thanks", "You're welcome. Anything else to test against the numbers?", follow_ups=STARTERS[:3]), rt
    if k == "help":
        return _help(), rt
    if k == "health":
        h = health(detail=False)
        return _base("health", f"Copilot status: {h['status']}. " + "; ".join(f"{c['name']}: {c['status']}" for c in h["components"]) + ".",
                     follow_ups=STARTERS[:3]), rt
    if k == "page":
        page = rt.get("page") or page
        eid = PAGE_ENTRY.get(page or "")
        if not eid:
            txt = PAGE_TEXT.get(page or "", "This page is part of the Simplify 2027 platform. Ask me about anything it shows, or pick a suggested question.")
            return _base("page", txt, follow_ups=STARTERS[:4]), rt
        e = CAT.BY_ID[eid]
        rt = dict(kind="answer", entry=eid, function=e["function"], params=e["params"], score=1.0, entities={}, alternatives=[], note=f"explain page '{page}'")
    if k == "clarify":
        return _base("clarify", "Did you mean one of these?", follow_ups=rt["options"], findings=[], confidence="n/a"), rt
    if k == "unsupported":
        sugg = [CAT.BY_ID[i]["canonical"] for i, s in rt.get("alternatives", [])[:3] if s > 0.08]
        return _base("unsupported", "That's outside what I can answer from the Simplify 2027 engine and evidence base. "
                                    "I cover the mandates, workforce, layers and spans, finance, stakeholders, risk and governance, people movement and the five strategies.",
                     follow_ups=(sugg or []) + STARTERS[:3]), rt
    # analytical answer
    try:
        r = _run(rt, overrides, q)
    except Exception as e:
        ref = _eid(f"function:{rt.get('function')}", e)
        return _degraded(rt, ref, "calculation"), rt
    probs = _validate(r)
    if probs:
        ref = _eid("validation", ValueError("; ".join(probs)))
        return _degraded(rt, ref, "validation"), rt
    r["kind"] = "answer"
    if not r.get("follow_ups"):
        r["follow_ups"] = STARTERS[:3]
    return r, rt


def ask(question: str, context: dict | None = None, page: str | None = None, overrides: dict | None = None, narrate=False) -> dict:
    t0 = time.perf_counter()
    q = (question or "").strip()[:2000]
    context = dict(context or {})
    if not q:
        return dict(_base("empty", "Ask a question, or pick one of the suggestions."), question="", parts=[], latency_ms=0)
    try:
        parts = R.split_parts(q)
    except Exception:
        parts = [q]
    answers, routes = [], []
    for part in parts:
        a, rt = answer_part(part, context, page, overrides or None)
        a["question"] = part
        a["route"] = {k: rt.get(k) for k in ("kind", "entry", "function", "params", "score", "note", "entities") if k in rt}
        if rt.get("alternatives"):
            a["route"]["alternatives"] = [dict(entry=i, canonical=CAT.BY_ID[i]["canonical"], score=round(s, 3)) for i, s in rt["alternatives"][:2]]
        answers.append(a)
        routes.append(rt)
        if rt.get("kind") == "answer":
            context["last"] = dict(entry=rt.get("entry"), function=rt.get("function"), params={k: v for k, v in (rt.get("params") or {}).items() if k != "overrides"})
    main = answers[0]
    if narrate and main["kind"] == "answer":
        _phrase(q, main, narrate)
    else:
        main.update(provider="deterministic", model="none", guard="n/a")
    if any(a["kind"] == "answer" for a in answers):
        kb.record_success()
    out = dict(main, question=q, parts=answers if len(answers) > 1 else [], context=context, page=page,
               latency_ms=round((time.perf_counter() - t0) * 1000), engine=kb.STATE["engine"]["status"])
    return out


def health(detail: bool = False) -> dict:
    """Component health. detail=True (authorised roles only) adds error references and stages; never traces, paths or secrets."""
    comps = []

    def add(name, status, note=""):
        comps.append(dict(name=name, status=status, note=note))
    add("API", "ok")
    try:
        st = kb.status()
        bad = [k for k, v in st.items() if not v["ok"]]
        add("Knowledge base", "ok" if not bad else "degraded", f"{sum(v.get('items', 0) for v in st.values() if v['ok'])} items" + (f"; failed: {', '.join(bad)}" if bad else ""))
    except Exception as e:
        add("Knowledge base", "error", type(e).__name__)
    try:
        d = kb.baseline()
        add("Dataset", "ok", f"synthetic baseline {d['id']}, {len(d['df']):,} records")
    except Exception as e:
        add("Dataset", "error", type(e).__name__)
    eng = kb.STATE["engine"]
    add("Scenario engine", {"ready": "ok", "warming": "warming", "not started": "idle", "error": "error"}.get(eng["status"], eng["status"]),
        f"reference scenario computed in {eng['ms']} ms" if eng.get("ms") else ("first analytical question computes the reference scenario (about 15 s)" if eng["status"] != "error" else "reference scenario failed"))
    add("Question catalogue", "ok", f"{len(CAT.ENTRIES)} canonical, {sum(len(e['paraphrases']) for e in CAT.ENTRIES)} paraphrases")
    add("Visualisation registry", "ok", f"{len(viz.REGISTRY)} chart types")
    try:
        from .. import llm
        o = llm.Ollama()
        if o.available():
            add("Language model (optional)", "ok", f"local model {o.model} reachable; used only to rephrase")
        else:
            add("Language model (optional)", "unavailable", "not reachable; answers are fully deterministic and unaffected")
    except Exception as e:
        add("Language model (optional)", "unavailable", type(e).__name__)
    core = [c for c in comps if not c["name"].startswith("Language")]
    status = "error" if any(c["status"] == "error" for c in core) else ("degraded" if any(c["status"] == "degraded" for c in core) else "ok")
    out = dict(status=status, components=comps, last_success=kb.STATE["last_success"], checked=kb._now())
    if detail:
        out["recent_errors"] = list(kb.STATE["errors"])
    return out
