"""Question router: normalisation -> safety guard -> meta intents -> entities -> what-if -> catalogue match -> context.

Deterministic and explainable: the route carries the matched catalogue entry, its score, the runner-up and the
entities found, so the answer can show why it was routed there. No language model is involved in routing.
"""
from __future__ import annotations

import re
from functools import lru_cache

from . import catalogue as CAT

SYNONYMS = [
    (r"\b(one|two|three|four|five|six|seven|eight|nine|ten|twelve)\b", None),
    (r"\bcontingent (workers|staff|employees)\b|\bcontractors?\b|\btemps?\b", "contractors"),
    (r"\bvice ?presidents?\b", "vps"), (r"\bunverified\b|\bunconfirmed\b|\bnot verified\b|\bunknown facts\b", "unresolved"),
    (r"\b(board'?s? )?targets?\b|\brules?\b|\brequirements?\b", "mandates"), (r"\bdivisions?\b|\bbusiness units?\b|\bsegments?\b|\bdepartments?\b", "units"),
    (r"\b(achievable|doable|realistic|attainable)\b", "feasible"), (r"\bbreak ?even\b", "pay back"),
    (r"\b(hr leadership|hr leaders?|head of hr|people leadership|human resources)\b", "chro"), (r"\b(risk officer|head of risk)\b", "cro"),
    (r"\b(head of operations|operations chief|ops chief)\b", "coo"), (r"\bleave\b|\bexit\b|\bdepart(ures?|ing)?\b|\blet go\b", "exits"),
    (r"\b(eliminated|removed|cut|abolished)\b", "removed"), (r"\bpositions?\b|\bjobs?\b", "roles"),
    (r"\blayer (7|seven) (mandates|limit)\b", "m1"), (r"\b(6|six) (direct )?reports? mandates\b", "m2"),
    (r"\borgani[sz]ation(al)?\b|\borg\b", "organisation"), (r"\bprogram\b", "programme"), (r"\blay ?offs?\b|\bredundanc(y|ies)\b|\bterminations?\b|\bfirings?\b", "exits"),
    (r"\bhead ?count\b|\bstaff\b|\bfte\b|\bworkers\b", "employees"), (r"\bchief financial officer\b|\bfinance (chief|director|head)\b", "cfo"),
    (r"\bchief risk officer\b|\brisk (chief|head)\b", "cro"), (r"\bchief (hr|people|human resources) officer\b|\bhr (chief|head)\b", "chro"),
    (r"\bchief operating officer\b", "coo"), (r"\bchief executive\b", "ceo"), (r"\bspans?\b", "span"), (r"\bbosses?\b|\bsupervisors?\b|\bline managers?\b", "managers"),
    (r"\bscenarios?\b|\bfutures?\b|\bpaths?\b|\bapproach(es)?\b", "strategy"), (r"\boptions\b", "options"), (r"\bsavings?\b|\bbenefits?\b", "savings"),
    (r"\b14k\b|\b14 000\b|\b14,000\b", "14000"), (r"\bmandate (\d)\b", r"m\1"), (r"\blevels?\b|\btiers?\b", "layers"),
    (r"\bnet present value\b", "npv"), (r"\bindependent risk( management)?\b", "irm"), (r"\binvestment bank(ing)?\b", "cib"),
]
NUMW = {"one": "1", "two": "2", "three": "3", "four": "4", "five": "5", "six": "6", "seven": "7", "eight": "8", "nine": "9", "ten": "10", "twelve": "12"}
GENERIC = set("what which how many much is are the a an of to in do does we our you your me my it this that show tell give explain about can could would will be by for and or with on "
              "there their have has get most more best good today please any why when where who new make recommend write who won price".split())
UNITS = {"irm": "IRM", "cib": "CIB", "branch": "CBL_BRANCH", "branches": "CBL_BRANCH", "lending": "CBL_LENDING", "technology": "TECH", "tech": "TECH",
         "operations": "OPS", "ops": "OPS", "wealth": "WIM", "wim": "WIM", "finance unit": "FIN", "audit": "AUDIT", "legal unit": "LEGAL", "hr unit": "HR",
         "commercial banking": "CB"}
OPT_NAMES = {"radical": "A", "people-first": "B", "people first": "B", "differentiated": "C", "ai-led": "D", "ai led": "D", "phased": "E"}
STAKE = {"cfo": "CFO", "chro": "CHRO", "cro": "CRO", "coo": "COO", "ceo": "CEO", "consumer": "Consumer", "head of cib": "CIB"}
CRITERIA = [(r"fewest|least (involuntary )?exits|people.friendly|layoffs", "exits"), (r"buffer|slack|timeline", "buffer"), (r"one.time|cheapest|transition cost", "one_time"),
            (r"2027|in.year", "net_2027"), (r"redeploy", "redeployed"), (r"risk|safe", "risk"), (r"\bnpv\b|valu(e|able)|financ", "npv")]

GREET = re.compile(r"^\s*(hi|hello|hey|hiya|good (morning|afternoon|evening)|greetings|yo|howdy)\b[\s!.,]*(there|copilot|team)?[\s!.?]*$", re.I)
THANKS = re.compile(r"^\s*(thanks?|thank you|cheers|great|ok(ay)?|cool|nice|perfect)\b[\s!.]*$", re.I)
HELP = re.compile(r"^\s*(help|\?|what can you (do|answer)|what (questions|can i ask)|how (do|can) i use (this|you)|capabilities|menu|examples?)\b", re.I)
HEALTH = re.compile(r"\b(health|status of (the )?(copilot|system|engine)|are you (working|up|online)|diagnostics?|is the engine (up|running|working))\b", re.I)
# Pages named in a question ("data map", "what is the org design studio?") -> explain that page.
NAV = {"data science lab": "lab", "lab": "lab", "decision copilot": "copilot", "executive copilot": "ask", "decision simulator": "consequences",
       "org design studio": "studio", "scenario compare": "compare", "workforce & org": "teams", "workforce and org": "teams",
       "financial impact": "finance", "leadership session": "session", "risk & controls": "radar", "risk and controls": "radar",
       "transformation roadmap": "feas", "evidence & research": "evidence", "evidence and research": "evidence",
       "system observatory": "observatory", "capability map": "capabilities", "strategy frontier": "strategy", "live change": "live",
       "war room": "war", "digital twin": "twin", "new info": "newinfo", "people impact": "people", "data map": "datamap", "datamap": "datamap",
       "data & ml": "data", "data and ml": "data", "qwen lab": "qwen", "platform roadmap": "roadmap",
       # generic words: only with an explicit "page" / "tab" / "screen" after them
       "what-if page": "whatif", "challenge page": "challenge", "present page": "present", "exceptions page": "exceptions"}
NAV_Q = re.compile(r"^\s*(?:what\s+is|what's|whats|explain|describe|show(?:\s+me)?|tell\s+me\s+about|open|go\s+to|walk\s+me\s+through|what\s+does)?\s*"
                   r"(?:the\s+|this\s+)?(?P<name>.+?)\s*(?P<suffix>page|tab|screen|view|workspace)?\s*(?:show|do|mean)?\s*[?.!]*\s*$", re.I)


def page_named(q: str) -> str | None:
    m = NAV_Q.match(q or "")
    if not m:
        return None
    name = re.sub(r"\s+", " ", m.group("name").lower()).strip()
    if name in NAV and " page" not in name:
        return NAV[name]
    if m.group("suffix") and f"{name} page" in NAV:
        return NAV[f"{name} page"]
    return None


DEFINE = re.compile(r"^\s*(?:what\s+does\s+(?P<a>.+?)\s+(?:stand\s+for|mean)|(?P<b>.+?)\s+(?:stands\s+for|means|meaning)|define\s+(?P<c>.+?)|"
                    r"(?:the\s+)?(?:meaning|definition)\s+of\s+(?P<d>.+?)|what\s+is\s+(?:a|an)\s+(?P<e>.+?)|what\s+is\s+(?!the\s|this\s|our\s|your\s)(?P<f>[A-Za-z0-9/ -]{2,30}?)|"
                    r"what\s+are\s+(?!the\s)(?P<g>.+?)|explain\s+the\s+term\s+(?P<h>.+?))\s*[?.!]*\s*$", re.I)
# "what is X" / "what are X" without "a"/"the" is a definition only for jargon whose ordinary route answers with a number or a formula
DEFINE_BARE = {"npv", "p10 p90", "milp", "roi", "run-rate", "cost avoidance", "monte carlo", "eeo-1", "four-fifths rule", "synthetic data", "efficiency ratio"}


def definition_term(q: str):
    from .compute import glossary_key
    m = DEFINE.match(q or "")
    if not m:
        return None
    for g in "abcdeh":
        if m.group(g):
            return glossary_key(m.group(g))
    t = glossary_key(m.group("f") or m.group("g") or "")
    return t if t in DEFINE_BARE else None


PAGE = re.compile(r"^\s*(explain|summari[sz]e|walk me through|what am i (looking at|seeing)|what does (this|it) (show|mean)|describe)( this| the)?( page| view| chart| screen| dashboard)?\s*[?.!]*\s*$", re.I)
FOLLOW = re.compile(r"\b(that|this|it|those|them|same) (strategy|option|one|scenario|unit|mandate|chart)\b|^\s*(and|what about|how about|why|why\?|and for|same for|for)\b|^\s*(why|how come|explain (that|it))\s*\??\s*$", re.I)
WHATIF = re.compile(r"\bwhat if\b|\bsuppose\b|\bwhat happens if\b|\bif we\b|\bassume\b|\bimagine\b", re.I)


def normalise(q: str) -> str:
    t = (q or "").replace("’", "'").replace("“", '"').replace("”", '"').lower().strip()
    for pat, rep in SYNONYMS:
        t = re.sub(pat, (lambda m: NUMW[m.group(1)]) if rep is None else rep, t)
    return re.sub(r"\s+", " ", t)


def entities(q: str) -> dict:
    t = q.lower()
    e: dict = {}
    m = re.findall(r"\bm([1-5])\b", normalise(q))
    if m:
        e["mandate"] = "M" + m[0]
    opts = re.findall(r"\b(?:option|strategy|future|plan)\s+([a-e])\b", t) + re.findall(r"\b([a-e])\s+(?:vs\.?|versus|and|with|or)\s+(?:option\s+)?([a-e])\b", t)
    flat = []
    for o in opts:
        flat += list(o) if isinstance(o, tuple) else [o]
    m2 = re.search(r"\b(?:compare|between)\s+(?:option\s+)?([a-e])\s+(?:vs\.?|versus|and|with|to)\s+(?:option\s+)?([a-e])\b", t)
    if m2:
        flat += [m2.group(1), m2.group(2)]
    for k, v in OPT_NAMES.items():
        if k in t:
            flat.append(v.lower())
    flat = list(dict.fromkeys(x.upper() for x in flat))
    if flat:
        e["option"] = flat[0]
        if len(flat) > 1:
            e["options"] = flat[:2]
    for k, v in UNITS.items():
        if re.search(r"\b" + re.escape(k) + r"\b", t):
            e["unit"] = v
            break
    for k, v in STAKE.items():
        if re.search(r"\b" + re.escape(k) + r"\b", normalise(q)):
            e["stakeholder"] = v
            break
    m = re.search(r"\b((?:fin|org|ai|fair|ppl|dq|ml)-\d{2})\b", t)
    if m:
        e["calc"] = m.group(1).upper()
    m = re.search(r"\b([gradu]-[a-z0-9-]+|[fu]\d{2})\b", t)
    if m and not e.get("calc"):
        e["register"] = m.group(1).upper()
    return e


_DOWN = ("lower", "less", "cheaper", "smaller", "cut", "reduce", "reduced", "reduction", "fewer")


def severance_reading(t: str):
    """'severance is 20%', '20% higher severance', 'severance cut by 20%' -> (multiplier, how it was read).
    A bare percentage is read as more generous than the assumed terms, and the answer says so."""
    t = t.lower()
    m = (re.search(r"severance[^.?%]{0,30}?(\d+(?:\.\d+)?)\s*%\s*(more|higher|generous|lower|less|cheaper|smaller)?", t)
         or re.search(r"(\d+(?:\.\d+)?)\s*%\s*(more|higher|lower|less|cheaper|smaller)?\s*(?:generous\s+)?severance", t))
    if not m:
        return None
    n = float(m.group(1)) / 100
    word = m.group(2) or ""
    down = word in _DOWN or bool(re.search(r"\b(cut|reduc\w*|lower\w*)\b[^.?]{0,25}severance|severance[^.?]{0,25}\b(cut|reduc\w*|lower\w*)\b", t))
    up_explicit = word in ("more", "higher", "generous") or "generous" in t
    mult = round(1 - n if down else 1 + n, 4)
    how = (f"Read as severance {m.group(1)}% {'lower' if down else 'more generous'} than the assumed terms (multiplier {mult})"
           + ("" if (down or up_explicit) else "; ask '... % lower' for a cut"))
    return mult, how


def parse_whatif(q: str) -> dict:
    from .. import assistant as AS, engine as E
    if not WHATIF.search(q):
        return {}
    ov = dict(AS.parse_whatif(q))
    d = E.merge_params(None)
    t = q.lower()
    if re.search(r"top.?rated[^.?]{0,30}(doubl|x2|2x|twice)", t):
        ov["top_mult"] = round(d["top_mult"] * 2, 3)
    sev = severance_reading(t)
    if sev:
        ov["severance_multiplier"] = sev[0]
    m = re.search(r"(\d+)\s*%[^.?]{0,40}redeploy", t)
    if m and "redeploy_rate" not in ov:
        ov["redeploy_rate"] = int(m.group(1)) / 100
    m = re.search(r"max(imum)? layers?\s*(is|of|=|to|at)?\s*(\d+)", t)
    if m:
        ov["max_layer"] = int(m.group(3))
    m = re.search(r"(\d+)\s*(months?)\s*(late|delay)|(?:late|delay\w*|slip\w*)[^.?]{0,15}?(\d+)\s*months?", t)
    if m and "implementation_delay_weeks" not in ov and "ai_delay_months" not in ov:
        ov["implementation_delay_weeks"] = int(m.group(1) or m.group(4)) * 4
    if re.search(r"two months late|2 months late", t):
        ov["implementation_delay_weeks"] = 8
    return ov


@lru_cache(maxsize=1)
def vocabulary() -> set:
    """Content words that occur in the catalogue (after normalisation): the Copilot's domain."""
    v = set()
    for e in CAT.ENTRIES:
        for t in [e["canonical"]] + e["paraphrases"]:
            v |= {w for w in re.findall(r"[a-z0-9][a-z0-9'-]+", normalise(t)) if w not in GENERIC}
    return v


def in_domain(q: str) -> bool:
    words = {w for w in re.findall(r"[a-z0-9][a-z0-9'-]+", normalise(q)) if w not in GENERIC}
    return bool(words & vocabulary())


@lru_cache(maxsize=1)
def _index():
    from sklearn.feature_extraction.text import TfidfVectorizer
    from sklearn.pipeline import FeatureUnion
    docs, ids = [], []
    for e in CAT.ENTRIES:
        for t in [e["canonical"]] + e["paraphrases"]:
            docs.append(normalise(t)); ids.append(e["id"])
    vec = FeatureUnion(transformer_weights={"w": 1.2, "c": 0.8}, transformer_list=[("w", TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True, stop_words=["the", "a", "an", "is", "are", "of", "to", "in", "do", "does", "we", "what", "how", "me"])),
                        ("c", TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5), sublinear_tf=True))])
    X = vec.fit_transform(docs)
    return vec, X, ids


def match(q: str, k: int = 3) -> list[tuple[str, float]]:
    import numpy as np
    vec, X, ids = _index()
    v = vec.transform([normalise(q)])
    sims = (X @ v.T).toarray().ravel() / (1.2 ** 2 + 0.8 ** 2)  # weighted blocks, rescaled to [0, 1]
    best: dict[str, float] = {}
    for i in np.argsort(-sims)[:40]:
        best[ids[i]] = max(best.get(ids[i], 0.0), float(sims[i]))
    return sorted(best.items(), key=lambda x: -x[1])[:k]


def split_parts(q: str) -> list[str]:
    parts = [p.strip(" ,;") for p in re.split(r"\?\s+(?=\w)|;\s*|\s+and also\s+|\.\s+(?=(?:what|how|which|is|are|can|does|do|why|show|compare)\b)", q, flags=re.I) if p.strip(" ,;?")]
    if len(parts) == 1:
        m = re.split(r",?\s+and\s+(?=(?:what|how|which|is|are|can|does|do|why|show|compare|explain)\b)", q, flags=re.I)
        if len(m) > 1:
            parts = [p.strip(" ,;") for p in m]
    return parts[:3]


WI_ENTRY = {"redeploy_rate": "D11", "ai_adoption": "D12", "severance_multiplier": "D13", "top_mult": "F07"}
CONFIDENT, WEAK = 0.34, 0.2
FN_ENTITY = {"mandate_explain": ["mandate"], "unit_flatten": ["unit"], "stakeholder": ["stakeholder"], "pushback": ["stakeholder"],
             "strategy_detail": ["option"], "strategy_pair": ["options"], "calc_explain": ["calc"], "assumption_detail": ["register"]}


def route(q: str, context: dict | None = None) -> dict:
    """Return dict(kind, entry, function, params, score, alternatives, entities, note)."""
    context = context or {}
    from .. import assistant as AS
    if AS.INJECTION.search(q):
        return dict(kind="refused", reason="injection")
    if AS.INDIVIDUAL.search(q) or AS.PROTECTED_RANK.search(q):
        return dict(kind="refused", reason="individual")
    if GREET.match(q):
        return dict(kind="greeting")
    if THANKS.match(q):
        return dict(kind="thanks")
    if HELP.match(q):
        return dict(kind="help")
    if PAGE.match(q):
        return dict(kind="page")
    term = definition_term(q)
    if term:
        return dict(kind="answer", entry="I16", function="glossary", params=dict(term=term), score=1.0, entities={}, alternatives=[], note=f"definition: {term}")
    named = page_named(q)
    if named:
        from .copilot import PAGE_ENTRY  # lazy: copilot imports this module
        eid = PAGE_ENTRY.get(named)
        if eid:  # the page has a catalogue answer: use it directly
            e = CAT.BY_ID[eid]
            return dict(kind="answer", entry=eid, function=e["function"], params=dict(e["params"]), score=1.0, entities={}, alternatives=[],
                        page=named, note=f"page named: {named}")
        return dict(kind="page", page=named)
    if HEALTH.search(q):
        return dict(kind="health")
    ents = entities(q)
    wi = parse_whatif(q)
    if wi:
        if list(wi) == ["implementation_delay_weeks"]:
            return dict(kind="answer", entry="D10", function="whatif_delay", params=dict(weeks=wi["implementation_delay_weeks"]), score=1.0, entities=ents, alternatives=[], note="what-if parsed")
        eid = next((WI_ENTRY[k] for k in wi if k in WI_ENTRY), "D11")
        sev = severance_reading(q) if "severance_multiplier" in wi else None
        return dict(kind="answer", entry=eid, function="whatif_multi", params=dict(delta=wi, readings=[sev[1]] if sev else []),
                    score=1.0, entities=ents, alternatives=[], note="what-if parsed")
    cands = match(q)
    top_id, top = cands[0] if cands else (None, 0.0)
    last = context.get("last") or {}
    lead = re.match(r"^\s*(and|what about|how about|and for|same for|same with|now for|and what about)\b", q, re.I)
    if last.get("function") and (lead or re.match(r"^\s*(why|how come|explain (that|it)|go on|more)\s*\??\s*$", q, re.I)):
        fn = last["function"]
        params = dict(last.get("params") or {})
        keys = FN_ENTITY.get(fn, [])
        if ents.get("options") and fn in ("strategy_detail", "strategy_pair", "strategy_compare"):
            fn, params = "strategy_pair", dict(options=ents["options"])
        elif ents.get("option") and fn in ("strategy_detail", "strategy_compare", "strategy_pair"):
            fn, params = "strategy_detail", dict(option=ents["option"])
        elif any(k in ents for k in keys):
            for k in keys:
                if k in ents:
                    params[{"calc": "id", "register": "id"}.get(k, k)] = ents[k]
        elif lead and top >= CONFIDENT:
            last = {}
        if last:
            return dict(kind="answer", entry=last.get("entry"), function=fn, params=params, score=top, entities=ents, alternatives=cands[1:], note="follow-up on previous answer")
    if not in_domain(q) and top < 0.6:
        return dict(kind="unsupported", score=top, alternatives=cands, entities=ents, note="no domain terms")
    # short follow-up ("what about option B?", "and the CRO?", "why?") -> reuse the previous function with new entities
    last = context.get("last") or {}
    if last.get("function") and (FOLLOW.search(q) or len(q.split()) <= 4) and top < CONFIDENT:
        fn = last["function"]
        params = dict(last.get("params") or {})
        for k in FN_ENTITY.get(fn, []):
            if k in ents:
                params[k] = ents[k]
        if ents.get("option") and fn not in ("strategy_detail", "strategy_pair") and not FN_ENTITY.get(fn):
            fn, params = "strategy_detail", dict(option=ents["option"])
        return dict(kind="answer", entry=last.get("entry"), function=fn, params=params, score=top, entities=ents, alternatives=cands[1:], note="follow-up on previous answer")
    if top < WEAK:
        # an entity alone can still route (e.g. "option D?", "CRO", "M2")
        if ents.get("options"):
            return dict(kind="answer", entry="H13", function="strategy_pair", params=dict(options=ents["options"]), score=top, entities=ents, alternatives=cands, note="entity route")
        for k, fn, eid in (("option", "strategy_detail", "H04"), ("mandate", "mandate_explain", "A02"), ("stakeholder", "stakeholder", "E01"), ("unit", "unit_flatten", "C04"), ("calc", "calc_explain", "D14"), ("register", "assumption_detail", "I07")):
            if ents.get(k):
                return dict(kind="answer", entry=eid, function=fn, params={({"calc": "id", "register": "id"}.get(k, k)): ents[k]}, score=top, entities=ents, alternatives=cands, note="entity route")
        return dict(kind="unsupported", score=top, alternatives=cands, entities=ents)
    e = CAT.BY_ID[top_id]
    if top < CONFIDENT and len(cands) > 1:
        e2 = CAT.BY_ID[cands[1][0]]
        if e2["function"] != e["function"] and cands[1][1] > top - 0.03:
            return dict(kind="clarify", options=[e["canonical"], e2["canonical"]], score=top, alternatives=cands, entities=ents)
    params = dict(e["params"])
    fn = e["function"]
    # entity priority: an explicit mandate / option / superlative overrides a weaker lexical match
    if ents.get("mandate") and not fn.startswith("mandate") and not ents.get("option"):
        fn, params, top_id = "mandate_explain", {"mandate": ents["mandate"]}, "A02"
    if ents.get("options") and fn.startswith("strategy"):
        fn, params = "strategy_pair", dict(options=ents["options"])
    elif ents.get("option") and fn == "strategy_pair" and not ents.get("options"):
        fn, params = "strategy_detail", dict(option=ents["option"])
    if re.search(r"\bwhich (option|strategy|plan)\b.*\b(most|highest|best|fewest|lowest|least|biggest|safest|cheapest|greatest)\b", q, re.I) and fn != "strategy_best":
        fn, params = "strategy_best", {"criterion": "npv"}
    for k in FN_ENTITY.get(fn, []):
        if k in ents:
            params[{"calc": "id", "register": "id"}.get(k, k)] = ents[k]
    if fn == "strategy_detail" and ents.get("options"):
        fn, params = "strategy_pair", dict(options=ents["options"])
    if fn == "strategy_best":
        for pat, c in CRITERIA:
            if re.search(pat, q, re.I):
                params["criterion"] = c
                break
    if fn in ("stakeholder", "pushback") and "stakeholder" not in ents:
        params = dict(e["params"])
    return dict(kind="answer", entry=top_id, function=fn, params=params, score=round(top, 3), entities=ents, alternatives=cands[1:])
