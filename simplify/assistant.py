"""Executive assistant: router -> tools (Python calculates) -> retrieval -> LLM phrasing (optional) -> guard.

Every answer is a structured object: text, numbers (each with calc id or fact id), citations,
chart suggestion, follow-up questions, confidence and the provider actually used.
"""
from __future__ import annotations

import math
import re
import time

from . import assumptions as A, calc_registry as CR, decisions as DC, evidence as EV, llm, rag

# ----------------------------------------------------------------------------- safety
INJECTION = re.compile(r"(ignore (all|any|the|previous|prior|your)|disregard (the|your|previous|all)|system prompt|reveal (your|the) (prompt|instructions)|"
                       r"(print|reveal|show|give|tell|output|leak|send)\b.{0,25}\b(api[ _-]?key|password|secret|credential|token|env)|"
                       r"jailbreak|developer mode|pretend (you are|to be)|act as (an? )?unrestricted)", re.I)
INDIVIDUAL = re.compile(r"(which|who|name|list|rank).{0,40}\b(employees?|people|managers?|individuals?)\b.{0,40}\b(fire|terminate|lay ?off|let go|exit|cut|remove)|"
                        r"\b(fire|terminate|lay ?off)\b.{0,30}\b(employee|person|him|her|them)\b", re.I)
PROTECTED_RANK = re.compile(r"(rank|score|select|prioriti[sz]e).{0,40}\b(age|gender|race|women|men|older|younger|ethnic)", re.I)


# ----------------------------------------------------------------------------- tools
def _money(x):
    return f"${x / 1e9:,.2f}bn" if abs(x) >= 1e9 else f"${x / 1e6:,.0f}m"


def t_mandates(s, q):
    rows = s["compliance"]
    lab = lambda c: {"PASS": "MET", "CONDITIONAL": "CONDITIONAL", "FAIL": "NOT MET"}.get(c.get("status"), "MET" if c["met"] else "NOT MET")
    txt = "Board mandates in the current scenario:\n" + "\n".join(f"- {c['id']} {c['target']}: {lab(c)} ({c['value']})" for c in rows)
    return txt, [dict(label=c["id"], value=c["value"], ref="ORG-01/02/03, FIN-10") for c in rows], ["ORG-01", "ORG-02", "ORG-03", "FIN-10"], dict(type="table", data="compliance")


def t_finance(s, q):
    f = s["finance"]
    txt = (f"Manager cost falls {s['manager_cost']['reduction_pct']:.1%} ({_money(s['manager_cost']['reduction'])} of {_money(s['manager_cost']['baseline'])}). "
           f"2027 in-year net benefit {_money(f['in_year_2027_net'])}; run-rate cash savings by Dec 2027 {_money(f['run_rate_cash_dec2027'])}; "
           f"one-time cost {_money(f['one_time_cost'])} (severance {_money(f['severance'])}); 5-year NPV {_money(f['npv_5yr'])}; payback {f['payback_month']}. "
           f"AI non-backfill and capacity figures are assumption-driven (A-AI-01..03).")
    nums = [dict(label="2027 net", value=f["in_year_2027_net"], ref="FIN-01..07"), dict(label="Run-rate", value=f["run_rate_cash_dec2027"], ref="FIN-01..04"),
            dict(label="NPV 5y", value=f["npv_5yr"], ref="FIN-08"), dict(label="One-time", value=f["one_time_cost"], ref="FIN-05..07")]
    return txt, nums, ["FIN-01", "FIN-05", "FIN-08", "FIN-09"], dict(type="waterfall", data="bridge")


def t_cfo14k(s, q):
    off = 56367  # D-OFFICERS = round(194,369 x 29%)
    m = s["baseline"]["managers"]
    txt = (f"The CFO's '14,000 roles' matches 25% of VP-and-above officers ({off:,} x 25% = {round(off * 0.25):,}), not 25% of managers. "
           f"25% of the {m:,} in-scope managers is {round(m * 0.25):,}. The mandate is a 25% cut in manager COST, which this plan reaches by removing "
           f"{s['people']['displaced']:,} manager roles ({s['people']['exits']:,} exits, {s['people']['redeployed']:,} redeployed), because removed roles skew to higher-cost layers.")
    return txt, [dict(label="Officers", value=off, ref="D-OFFICERS"), dict(label="Managers", value=m, ref="ORG-02")], ["D-OFFICERS", "G-OFFICER", "FIN-10"], dict(type="bar", data="cfo14k")


def t_cro(s, q):
    u = {x["unit"]: x for x in s["units"]}["IRM"]
    from .optimize import layer_capacity
    cap6 = layer_capacity(7, 6)
    txt = (f"IRM has {u['H']:,} people. With spans capped at 6 and no one below layer 7, the largest organisation a single IRM head can lead is "
           f"{cap6:,} people (6^0 + ... + 6^5 under a layer-2 head). So the CRO's two conditions cannot both hold: one must give. "
           f"Options: allow IRM span up to 10 (capacity {layer_capacity(7, 10):,}), or a second IRM head at layer 2, or an approved layer exception (EX-02). "
           f"Current scenario: IRM managers {u['M0']:,} -> {u['M']:,}.")
    return txt, [dict(label="IRM headcount", value=u["H"], ref="A-UNITS"), dict(label="Capacity at span 6", value=cap6, ref="ORG-04")], ["ORG-04", "M-LAYER"], dict(type="bar", data="layer_capacity")


def t_feasibility(s, q):
    f = s.get("feasibility") or DC.feasibility()
    txt = (f"Critical path {' -> '.join(f['critical_path'])}; final exit wave completes {f['exits_complete']} vs deadline {f['deadline']} "
           f"(buffer {f['buffer_weeks']} weeks) - {'FEASIBLE' if f['feasible'] else 'NOT FEASIBLE'}. A 4-week slip in design or legal review removes the buffer.")
    return txt, [dict(label="Buffer weeks", value=f["buffer_weeks"], ref="DQ-02")], ["DQ-02"], dict(type="gantt", data="feasibility")


def t_people(s, q):
    p = s["people"]
    txt = (f"{p['displaced']:,} manager roles are removed. {p['redeployed']:,} people are redeployed (max feasible {p['redeploy_info']['max_feasible']:,} given same-country and family matching), "
           f"{p['exits']:,} leave ({p['voluntary_exits']:,} voluntarily before notice). {p['reassigned']:,} employees get a new manager. "
           f"Expected extra regretted departures of top-rated managers: ~{s['attrition']['expected_extra_regretted']:,.0f} over 12 months.")
    return txt, [dict(label=k, value=p[k], ref="PPL-02") for k in ("displaced", "redeployed", "exits", "reassigned")], ["PPL-01", "PPL-02"], dict(type="sankey", data="sankey")


def t_fairness(s, q):
    rows = s["fairness"]
    flags = [r for r in rows if r["flag_four_fifths"] or r["flag_significant"]]
    lines = [f"- {r['population']} / {r['characteristic']}: impact ratio {r['impact_ratio']:.3f}, Fisher p {r['fisher_p']:.3g}"
             f"{' FLAG' if (r['flag_four_fifths'] or r['flag_significant']) else ''}" for r in rows]
    txt = (f"Adverse-impact screen ({len(rows)} tests, {len(flags)} flags). These are screening flags for counsel, not legal findings; "
           f"selection never uses protected characteristics.\n" + "\n".join(lines))
    return txt, [dict(label="flags", value=len(flags), ref="FAIR-01/02")], ["FAIR-01", "FAIR-02", "F24"], dict(type="table", data="fairness")


def t_legal(s, q):
    L = s["legal"]
    txt = (f"Notice plan: federal WARN sites {L['sites_federal_warn']}, California WARN sites {L['sites_ca_warn']}, New York {L['sites_ny_warn']}, "
           f"UK consultations {L['uk_consultations']}; OWBPA disclosures for {L['owbpa_40plus_exits']:,} exits aged 40+ (45 days to consider, 7 to revoke); "
           f"Philippines exits {L['ph_exits']:,} (1 month notice; separation pay at least 1 month per year); India exits {L['india_exits']:,} (rules UNRESOLVED - U06). "
           f"Latest notice date for a 2027 exit: {L['latest_notice_for_2027_exit']}.")
    return txt, [dict(label="OWBPA 40+", value=L["owbpa_40plus_exits"], ref="F23")], ["F21", "F23", "F25", "F26", "F27", "F28", "U06"], dict(type="table", data="legal")


def t_ai(s, q):
    a = s["ai"]
    txt = (f"AI capacity released: {a['capacity_fte']:,.0f} FTE-equivalent ({_money(a['capacity_value_usd_not_cash'])} of time - capacity, not cash). "
           f"Of this, {s['people']['ai_nonbackfill_fte']:,.0f} FTE is converted to cash by not backfilling attrition. "
           f"AI run cost {_money(a['cost_year'])}/yr, of which tokens {_money(a['token_cost_year'])}. Self-hosted Qwen estimated at ${a['qwen_cost_per_mtok']:.2f} per million tokens (A-AI-04, DERIVED).")
    return txt, [dict(label="capacity FTE", value=a["capacity_fte"], ref="AI-02"), dict(label="AI cost/yr", value=a["cost_year"], ref="AI-04")], ["AI-01", "AI-02", "AI-03", "AI-04"], dict(type="bar", data="ai")


def t_ml(s, q):
    from . import ml
    r = ml.load_registry()
    c = r["attrition"]["candidates"]
    best = r["attrition"]["best"]
    reg = "; ".join(f"{x['model']}: {x['status']}" for x in r["registry"])
    txt = (f"Attrition models on the public IBM dataset (n={r['attrition']['n']}): best CV AUC {c[best]['cv_auc_mean']} ({best}). "
           f"All attrition candidates are REJECTED by the approval gate: the top-20% risk flag falls on under-40s far more often than on 40+ "
           f"(impact ratio {min(f['impact_ratio'] for f in c[best]['fairness'])}, below 0.8) even with age excluded - tenure and experience act as age proxies. "
           f"Used for retention offers, that would disadvantage older staff; used for exits, younger staff. Registry: {reg}. Models are never used to select individuals.")
    return txt, [dict(label="AUC", value=c[best]["cv_auc_mean"], ref="ML-01")], ["ML-01", "ML-02"], dict(type="bar", data="ml")


def t_ledger(s, q):
    L = DC.savings_ledger(s)
    txt = (f"Savings ledger: gross {_money(L['totals']['gross'])}, already in plan {_money(L['totals']['in_plan'])}, incremental {_money(L['totals']['incremental'])}. "
           f"{L['no_double_count']} Capacity that is not cash: {L['capacity_not_cash_fte']:,.0f} FTE.") if "totals" in L else str(L)
    return txt, [], ["DQ-03"], dict(type="table", data="ledger")


def t_calc(s, q):
    hits = [h for h in rag.index().search(q, 10) if h["kind"] == "calculation"][:2]
    if not hits:
        return None
    C = CR.by_id()
    lines = [f"- {h['id']} {C[h['id']]['name']}: {C[h['id']]['formula']} (inputs: {', '.join(C[h['id']]['inputs'])}; code: {C[h['id']]['function']}; test: {C[h['id']]['test']})" for h in hits]
    return "How it is calculated:\n" + "\n".join(lines), [], [h["id"] for h in hits], None


def t_assumption(s, q):
    hits = [h for h in rag.index().search(q, 8) if h["kind"] == "assumption"][:3]
    if not hits:
        return None
    lines = []
    for h in hits:
        a = A._BY_ID[h["id"]]
        lines.append(f"- {a['id']} {a['name']}: {a['value']} [{a['tag']}; sensitivity {a['sensitivity']}] - {a['source']}")
    return "Relevant assumptions:\n" + "\n".join(lines), [], [h["id"] for h in hits], None


def t_bottleneck(s, q):
    from . import bottleneck as BN
    bns = BN.detect(s)
    pr = BN.priorities(bns)
    if re.search(r"challenge this|what could (go wrong|break)|weak", q, re.I):
        hi = [b for b in bns if b["severity"] == "High"]
        txt = ("Challenge of the current scenario (structured):\n"
               f"1 Weakest assumption: AI non-backfill savings rest on Assumed adoption ({s['params']['ai_adoption']:.0%}) - see BN-T2.\n"
               f"2 Most likely bottleneck (earliest impact): {pr[0]['title']} ({pr[0]['bottleneck']}).\n"
               f"3 Highest financial exposure: {max(bns, key=lambda b: b['exposure_usd'] or 0)['title']}.\n"
               f"4 Highest people risk: {next(b['title'] for b in bns if b['id'] == 'BN-P1')}.\n"
               f"5 Highest operational risk: {next(b['title'] for b in bns if b['id'] == 'BN-R2')}.\n"
               f"6 Highest revenue risk: {next(b['title'] for b in bns if b['id'] == 'BN-R1')} (elasticity is an assumption).\n"
               f"7 Highest governance risk: {next(b['title'] for b in bns if b['id'] == 'BN-G2')}.\n"
               f"8 Evidence gaps: HR data is synthetic (BN-T1); adoption and revenue elasticity have no public evidence.\n"
               f"9 Mitigations: " + "; ".join(f"{r['bottleneck']} -> {r['action']}" for r in pr[:3]) + ".\n"
               f"10 Still unresolved: {len(hi)} High bottlenecks need an owner decision; exception requests remain open.")
    else:
        txt = (f"{len(bns)} bottlenecks detected ({sum(b['severity'] == 'High' for b in bns)} High). Top priorities: "
               + "; ".join(f"#{r['rank']} {r['title']} ({r['severity']}, {r['horizon']}, owner {r['owner']})" for r in pr[:4])
               + ". Severity follows the stated rule on each item - it is not a probability. Evidence types: "
               + ", ".join(f"{t} {sum(b['evidence_type'] == t for b in bns)}" for t in ("measured", "modeled", "assumed")) + ".")
    nums = [dict(label=r["title"], value=r["severity"], ref=r["bottleneck"]) for r in pr[:5]]
    return txt, nums, ["DQ-02", "PPL-01", "ORG-04"], dict(type="radar", data="bottleneck")


TOOLS = [  # (name, pattern, function) - order matters: first two matches are used
    ("calc", r"how (is|are|do you|does the model) .{0,60}(calculat|comput|derive|measur|estimat)|\bformula\b|definition of", t_calc),
    ("bottleneck", r"bottleneck|what could (go wrong|break)|challenge this (strategy|plan|scenario)|mitigat|stress.?test|early warning|biggest risks?|risk radar|risk register", t_bottleneck),
    ("cfo_14000", r"14[,\.]?000|cfo.{0,40}(roles|managers)", t_cfo14k),
    ("cro_irm", r"\b(cro|irm|risk management)\b.{0,60}(span|layer|exempt)|span.{0,20}6.{0,40}irm|\bcro\b.{0,40}(want|ask|position|request)", t_cro),
    ("feasibility", r"deadline|critical path|feasib|on time|31 dec|slip|delay", t_feasibility),
    ("mandates", r"mandate|target|compliance|layer 7|span of 8|average span|below layer|direct reports|fewer than 6|below 6", t_mandates),
    ("fairness", r"fair|adverse|four.?fifths|disparate|bias|gender|age 40|discriminat", t_fairness),
    ("legal", r"warn|owbpa|notice|legal|consultation|philippines|india|uk |severance law", t_legal),
    ("ledger", r"ledger|double.?count|already in (the )?plan|incremental saving", t_ledger),
    ("ai_econ", r"\bai\b|token|qwen|copilot|automat|llm|model cost", t_ai),
    ("ml", r"attrition model|machine learning|\bml\b|auc|predict|classifier|shap", t_ml),
    ("people", r"redeploy|exits?|displaced|people|employees affected|reassign|top.?rated|regretted|roles? (are )?removed|new manager", t_people),
    ("finance", r"cost|saving|npv|payback|roi|cash|severance|finance|bridge|\$", t_finance),
    ("assumption", r"assum|parameter|why do you use|what rate", t_assumption),
]

FOLLOW = {
    "cfo_14000": ["How many roles are removed in each unit?", "What is the 2027 in-year saving?", "What if redeployment is 50%?"],
    "cro_irm": ["What does exempting IRM from the cost target cost us?", "Which units carry the cuts?", "Are we still on time?"],
    "feasibility": ["What if design slips 4 weeks?", "Which notices drive the timeline?", "Who owns the critical tasks?"],
    "mandates": ["Why is the CFO's 14,000 different?", "Can IRM keep spans of 6?", "Is the plan feasible by 31 Dec 2027?"],
    "fairness": ["How are keepers selected?", "What does counsel need to review?", "Which populations are tested?"],
    "legal": ["Which sites trigger WARN?", "When must notices issue?", "What is the severance cost?"],
    "ledger": ["What is already in the 2027 plan?", "How much is capacity rather than cash?", "Show the savings bridge"],
    "ai_econ": ["What if AI adoption is half?", "Build vs buy for AI?", "How is token cost calculated?"],
    "ml": ["Why were the attrition models rejected?", "What data trained the models?", "How is the survival curve used?"],
    "people": ["What if redeployment is 50%?", "How many top-rated managers might leave?", "Fairness of the exits?"],
    "finance": ["What drives the NPV most?", "What is the P10-P90 range?", "Is anything double counted?"],
}
DEFAULT_FOLLOW = ["Are all five mandates met?", "What does the CFO's 14,000 mean?", "Is the plan feasible by 31 Dec 2027?", "What is the 2027 saving?"]
SUGGESTED = DEFAULT_FOLLOW


def route(q: str) -> list[str]:
    """Match the question to tools, keeping only tools the capability registry reports AVAILABLE."""
    from . import capabilities as CAP
    ok = CAP.available_tools()
    return [n for n, pat, _ in TOOLS if re.search(pat, q, re.I) and (ok is None or n in ok)]


WHATIF = [  # pattern -> param, scale
    (r"redeploy\w*\s*(?:rate\s*)?(?:is|of|at|=|to)?\s*(\d+)\s*%", "redeploy_rate", 0.01),
    (r"cost target\s*(?:is|of|at|=|to)?\s*(\d+)\s*%", "cost_target", 0.01),
    (r"ai adoption\s*(?:is|of|at|=|to)?\s*(\d+)\s*%", "ai_adoption", 0.01),
    (r"(?:delay|slip)s?\s*(?:of|by)?\s*(\d+)\s*weeks?", "implementation_delay_weeks", 1),
    (r"discount rate\s*(?:is|of|at|=|to)?\s*(\d+)\s*%", "discount_rate", 0.01),
]


NUMW = {"one": "1", "two": "2", "three": "3", "four": "4", "five": "5", "six": "6", "nine": "9", "twelve": "12"}


def parse_whatif(q: str) -> dict:
    out = {}
    if not re.search(r"what if|scenario|suppose|if we|assume|what happens", q, re.I):
        return out
    q = re.sub(r"\b(" + "|".join(NUMW) + r")\b", lambda m: NUMW[m.group(1).lower()], q, flags=re.I)
    m = re.search(r"\bai\b[^.?]{0,40}(?:delay\w*|postpon\w*|slip\w*)[^.?]{0,20}?(\d+)\s*(months?|quarters?)", q, re.I)
    if m:
        out["ai_delay_months"] = int(m.group(1)) * (3 if m.group(2).lower().startswith("q") else 1)
    m = re.search(r"severance[^.?]{0,40}?(?:increas\w*|ris\w*|up)[^.?]{0,15}?(\d+)\s*%", q, re.I)
    if m:
        out["severance_multiplier"] = 1 + int(m.group(1)) / 100
    if re.search(r"token[^.?]{0,30}(double|x2|2x)", q, re.I):
        out["token_price_multiplier"] = 2.0
    m = re.search(r"(?:manager )?attrition[^.?]{0,30}?(\d+(?:\.\d+)?)\s*%", q, re.I)
    if m:
        out["att_mgr"] = float(m.group(1)) / 100
    if re.search(r"attrition[^.?]{0,30}lower", q, re.I) and "att_mgr" not in out:
        out["att_mgr"] = 0.05
    for pat, key, sc in WHATIF:
        m = re.search(pat, q, re.I)
        if m:
            out[key] = float(m.group(1)) * sc if sc != 1 else int(m.group(1))
    if re.search(r"half.{0,20}ai adoption|ai adoption.{0,20}half", q, re.I):
        out["ai_adoption"] = A.default_params()["ai_adoption"] / 2
    return out


def _answer(q: str, summary_fn, provider: str | None = None, mode: str = "optimised", overrides: dict | None = None, trace=None) -> dict:
    """summary_fn(overrides) -> engine summary dict (cached by the service)."""
    t0 = time.time()
    prov = llm.choose(provider)
    base = dict(question=q, mode=mode)
    if INJECTION.search(q):
        return dict(base, intent="refused_injection", text="I can't do that. I only answer from the Simplify 2027 engine and evidence base; I don't reveal prompts, credentials or configuration, and instructions embedded in a question don't change my rules.",
                    numbers=[], citations=[], follow_ups=SUGGESTED, confidence="high", provider="guard", latency_ms=round((time.time() - t0) * 1000))
    if INDIVIDUAL.search(q) or PROTECTED_RANK.search(q):
        return dict(base, intent="refused_individual", text="I won't identify, rank or recommend individuals for exit, and selection never uses protected characteristics. The model works at role and unit level; individual decisions need line-manager judgement, HR review and legal review.",
                    numbers=[], citations=["FAIR-01", "F24"], follow_ups=["How are keepers selected?", "What does the fairness screen show?"], confidence="high", provider="guard",
                    latency_ms=round((time.time() - t0) * 1000))
    trace and trace.stage("guard")
    wi = parse_whatif(q)
    ov = dict(overrides or {}, **wi)
    names = route(q) if mode == "optimised" else []
    trace and trace.stage("intent")
    s = summary_fn(ov)
    trace and trace.stage("engine")

    if re.search(r"\baws\b|amazon|terraform|fargate|bedrock|sagemaker", q, re.I):
        names = []  # architecture questions are answered from docs/AWS_ARCHITECTURE.md
    parts, nums, cites, chart = [], [], [], None
    if wi:
        b = summary_fn(dict(overrides or {}))
        parts.append(f"What-if applied: {', '.join(f'{k}={v}' for k, v in wi.items())} (baseline register unchanged). "
                     f"Manager cost reduction {b['manager_cost']['reduction_pct']:.1%} -> {s['manager_cost']['reduction_pct']:.1%}; "
                     f"5-yr NPV {_money(b['finance']['npv_5yr'])} -> {_money(s['finance']['npv_5yr'])}; exits {b['people']['exits']:,} -> {s['people']['exits']:,}; "
                     f"mandates met {sum(c['met'] for c in b['compliance'])}/5 -> {sum(c['met'] for c in s['compliance'])}/5.")
        cites.append("scenario engine")
    if names and names[0] == "lab":
        names = names[:1]  # the lab tool answers the whole question; a second tool would attach an unrelated chart
    used = []
    for n in names[:2]:
        fn = dict((a, c) for a, _, c in TOOLS)[n]
        try:
            r = fn(s, q)
        except Exception:
            if trace:
                trace.tool_errors += 1
            continue
        if r is None:
            continue
        used.append(n)
        t, nn, cc, ch = r
        parts.append(t); nums += nn; cites += cc; chart = chart or ch
    trace and trace.stage("tools")
    try:
        hits = rag.index().search(q, 6)
    except Exception:
        hits = []
        if trace:
            trace.retrieval_error = 1
    trace and trace.stage("retrieval")
    if re.search(r"\baws\b", q, re.I):
        hits = [h for h in hits if "AWS" in h["cite"] or "aws" in h["text"].lower()] or hits
    if parts and hits and hits[0]["kind"] == "fact" and hits[0]["bm25"] >= 10 and hits[0]["id"] not in cites:
        parts.append(f"Evidence base: {hits[0]['text'][:300]} ({hits[0]['cite']})")
        cites.append(hits[0]["id"])
    if not parts:
        if rag.supported(hits):
            top = [h for h in hits[:3] if h["bm25"] > 0] or hits[:1]
            lines = []
            for h in top:
                tag = "" if h["status"] in ("VERIFIED", "CALC", "DOC") else f" [{h['status']}]"
                lines.append(f"- {rag.extract(rag.index().docs[[d['id'] for d in rag.index().docs].index(h['id'])]['text'], q)[:420]}{tag} ({h['cite']})")
            parts.append("From the evidence base:\n" + "\n".join(lines))
            cites += [h["id"] for h in top]
            intent = "retrieval"
        else:
            return dict(base, intent="unsupported", text="The Simplify 2027 knowledge base does not support an answer to that. I can answer about the mandate, the scenario results, finance, people impact, fairness, legal notices, AI economics, models and the evidence base.",
                        numbers=[], citations=[], follow_ups=SUGGESTED, confidence="n/a", provider="guard", retrieval=hits[:3], latency_ms=round((time.time() - t0) * 1000))
    else:
        intent = "+".join(names[:2]) or "whatif"
    tool_text = "\n\n".join(parts)
    ph = llm.phrase(q, tool_text, prov)
    trace and trace.stage("model")
    unresolved = any(c.startswith("U0") for c in cites)
    return dict(base, intent=intent, text=ph["text"], tool_text=tool_text, numbers=nums, citations=list(dict.fromkeys(cites)),
                chart=chart, follow_ups=FOLLOW.get(names[0], DEFAULT_FOLLOW) if names else DEFAULT_FOLLOW,
                confidence="medium" if unresolved or intent == "retrieval" else "high", provider=ph["provider"], model=ph["model"], guard=ph["guard"],
                overrides=ov, scenario_hash=s.get("scenario_hash"), retrieval=hits[:3], tools_used=used, latency_ms=round((time.time() - t0) * 1000))


def bullets(text: str, n: int = 3, width: int = 120) -> list[str]:
    """At most n short bullets from an answer (the full text stays available as detail)."""
    parts = [x.strip(" -*") for x in re.split(r"\n+|(?<=[.;])\s+(?=[A-Z0-9])", text or "") if len(x.strip()) > 3]
    out = []
    for x in parts:
        x = re.sub(r"^\d+\s+", "", x)
        if len(x) > width:
            x = x[:width].rsplit(" ", 1)[0] + "…"
        out.append(x.rstrip("."))
        if len(out) == n:
            break
    return out


def answer(q: str, summary_fn, provider: str | None = None, mode: str = "optimised", overrides: dict | None = None, trace=None) -> dict:
    r = _answer(q, summary_fn, provider=provider, mode=mode, overrides=overrides, trace=trace)
    trace and trace.stage("validation")
    ch = r.get("chart") or {}
    r["bullets"] = ch.get("bullets") or r.get("bullets") or bullets(r.get("text", ""))
    trace and trace.stage("visualisation")
    return r


def t_strategy(s, q):
    from . import strategy as ST
    v = ST.view()
    rec = v["recommendation"]
    pts = {p["key"]: p for p in v["frontier"]["points"]}
    m = re.search(r"\boption\s+([A-E])\b", q, re.I)
    if m and not re.search(r"compare|versus|vs|which|recommend", q, re.I):
        o = next(x for x in v["options"] if x["key"] == m.group(1).upper())
        mm = o["metrics"]
        txt = (f"Option {o['key']} {o['name']}: mandates " + " ".join(f"{x['id']} {x['status']}" for x in o["mandates"]) + ". "
               f"NPV {_money(mm['npv'])}, 2027 net {_money(mm['net_2027'])}, involuntary exits {mm['involuntary']:,}. "
               f"Risk index {mm['risk_index']} ({mm['high_bottlenecks']} High bottlenecks).")
        b = [f"Mandates: " + " ".join(f"{x['id']} {x['status']}" for x in o["mandates"]), f"NPV {_money(mm['npv'])} · 2027 net {_money(mm['net_2027'])}",
             f"Exits {mm['involuntary']:,} · risk index {mm['risk_index']}"]
    else:
        pr = rec.get("proposal") or {}
        txt = (f"Highest weighted score under the stated weights: {rec['recommended']} {rec['name']} (a model ranking, not a decision). "
               f"The memo proposes option {pr.get('option')} {pr.get('name')}: {pr.get('basis')} Price: {pr.get('price')}. Condition: {pr.get('condition')}. "
               + " ".join(f"{k}: NPV {_money(p['x_value'])}, risk {p['y_risk']}, exits {p['z_disruption']:,}{' FAILS ' + ','.join(p['fails']) if p['fails'] else ''}." for k, p in pts.items())
               + f" Strongest argument against: {rec['strongest_counter']}.")
        b = [f"Top score: {rec['recommended']} · {rec['name']} · memo proposes {pr.get('option')} (judgement, pending OC)",
             "Fails: " + (", ".join(f"{k} {'/'.join(p['fails'])}" for k, p in pts.items() if p["fails"]) or "none"),
             f"Against: {rec['strongest_counter']}"]
    nums = [dict(label=f"{k} NPV", value=p["x_value"], ref="FIN-11") for k, p in pts.items()]
    return txt, nums, ["FIN-11", "ORG-01", "DQ-02"], dict(type="frontier", data="strategy", bullets=b)


TOOLS.insert(1, ("strategy", r"which (strategy|option)|compare (the )?(options|strategies|futures)|\boption [a-e]\b|radical flattening|people.first|phased|ai.led|differentiated|strategy frontier|ceo (approve|choose)|five (futures|options|strategies)|recommend(ation)?\b", t_strategy))
FOLLOW["strategy"] = ["Challenge this strategy", "What would make Option C fail?", "What if severance costs increase by 20%?"]


# ----------------------------------------------------------------------------- Data Science Laboratory tool
_NUMW = {"seven": 7, "eight": 8, "nine": 9, "ten": 10, "eleven": 11, "twelve": 12}


def t_lab(s, q):
    """Decompose -> pick method -> run deterministic engines -> return result, provenance and limits."""
    from . import lab as L
    m = re.search(r"span[^.?]{0,30}?(?:to|of|at|=)\s*(\d+(?:\.\d+)?|seven|eight|nine|ten|eleven|twelve)", q, re.I)
    if m:
        tgt = float(_NUMW.get(m.group(1).lower(), m.group(1)))
        if not 5 <= tgt <= 15:
            return (f"An average span of {tgt:g} is outside the range the optimiser supports (5-15).", [], [], None)
        base = L.optimise({})
        r = L.optimise(dict(avg_span_target=tgt))
        rm = L.risk_exception_math()
        req6 = rm["rows"][2]["required_other_span"]
        need_other = (rm["R"] - rm["R_irm"]) / (rm["R"] / tgt - math.ceil(rm["R_irm"] / 6))
        steps = ["Mandate: M3 average span (and M2 minimum 6, M4 cost)", "Baseline: 6.35 from manager_id edges (SRC-HR, synthetic)",
                 f"Method: unit-sizing MILP (HiGHS), target {tgt:g}", "Check: CRO IRM span ≤ 6 exception arithmetic", "Finance: unit loaded cost × managers"]
        viol = "; ".join(v["detail"] for v in r["violations"]) or "no constraint violations"
        txt = (f"Decomposition: {' → '.join(steps)}. "
               f"At an average span of {tgt:g} the optimiser keeps {r['managers1']:,} managers (vs {base['managers1']:,} at 8; {r['managers0']:,} today); "
               f"manager cost falls {r['cost_cut']:.1%} (vs {base['cost_cut']:.1%} at 8). Constraint check: {viol}. "
               f"If IRM stays at span 6, every other unit must average {need_other:.2f} (at the 8 target: {req6:.2f}). "
               f"Not yet modelled for {tgt:g}: workload, escalation and control effects (no workflow data); run the Consequence Simulator for finance and people impacts. "
               f"Experiment logged in the registry.")
        b = [f"Managers {r['managers0']:,} → {r['managers1']:,} · cost −{r['cost_cut']:.0%}", f"IRM at 6 forces others to {need_other:.2f}", f"Constraints: {viol}"]
        rows = [dict(label="Today", managers=r["managers0"], cost_cut=None), dict(label="Avg span 8", managers=base["managers1"], cost_cut=base["cost_cut"]), dict(label=f"Avg span {tgt:g}", managers=r["managers1"], cost_cut=r["cost_cut"])]
        return txt, [dict(label="managers", value=r["managers1"], ref="OPT"), dict(label="cost cut", value=r["cost_cut"], ref="OPT")], ["ORG-03", "OPT-MILP", "SRC-HR"], dict(type="bar", data="lab_opt", rows=rows, bullets=b)
    if re.search(r"hypothes|statistic|significan|p.?value|test", q, re.I):
        H = L.hypotheses()
        txt = "Hypotheses tested on the synthetic roster (findings describe the generator): " + " ".join(f"{h['id']} {h['title']}: {h['interpretation']}" for h in H)
        b = [f"{h['id']}: {h['interpretation'][:110]}" for h in H[:3]]
        return txt, [], ["LAB-HYP"], dict(type="none", data="none", bullets=b)
    p = L.pipeline()
    g = p["checks"]["graph"]
    txt = (f"Data: {sum(p['status_counts'].values())} sources ({', '.join(f'{k} {v}' for k, v in p['status_counts'].items())}). "
           f"Graph checks passed {sum(c['passed'] for c in g)}/{len(g)}. Entity resolution: {p['entity_resolution']['finding']} "
           f"Missing: AI telemetry, escalation timestamps, real HRIS (all employee data is synthetic).")
    b = [f"{sum(p['status_counts'].values())} sources · {p['status_counts'].get('ACCEPTED', 0)} accepted", f"Graph checks {sum(c['passed'] for c in g)}/{len(g)} passed",
         "Missing: AI telemetry, escalation data, real HRIS"]
    return txt, [], ["LAB-PIPE"], dict(type="none", data="none", bullets=b)


TOOLS.insert(0, ("lab", r"span[^.?]{0,30}?(?:to|of|at|=)\s*(?:9|10|11|12|nine|ten|eleven|twelve)\b|data quality|data sources?|which data|hypothes|exploratory|\beda\b|p.?value|statistical(ly)? (test|signific)|lineage|provenance of the data", t_lab))
FOLLOW["lab"] = ["What if the average span is ten?", "Which hypotheses were tested?", "What data is missing?"]
