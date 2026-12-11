"""Deterministic reasoning functions for the Decision Copilot.

Every function takes a parameter dict and returns a structured answer:
  direct, findings[], reasoning[], numbers[{label,value,unit,tag,ref}], visuals[viz specs], evidence[{id,label,tag}],
  assumptions[], limitations[], consequences[], follow_ups[], confidence
All numbers come from the engine summary, the committed strategy reconciliation, the assumption register, the
evidence base or the synthetic baseline. No function invents a value, and none makes or recommends a decision
about an identifiable person. Strategy answers present trade-offs; the choice stays with the Operating Committee.
"""
from __future__ import annotations

import math

from . import kb, viz

OPT_KEYS = ["A", "B", "C", "D", "E"]
SYN = "Synthetic workforce calibrated to public facts; not real employee data."


# ----------------------------------------------------------------------------- helpers
def money(x, dp=2):
    if x is None:
        return "n/a"
    a = abs(x)
    s = "-" if x < 0 else ""
    if a >= 1e9:
        return f"{s}${a / 1e9:,.{dp}f}bn"
    if a >= 1e6:
        return f"{s}${a / 1e6:,.0f}m"
    return f"{s}${a:,.0f}"


def pct(x, dp=1):
    return "n/a" if x is None else f"{x * 100:.{dp}f}%"


def n(x):
    return f"{x:,.0f}" if isinstance(x, (int, float)) else str(x)


def num(label, value, unit="", tag="DERIVED", ref=""):
    return dict(label=label, value=value, unit=unit, tag=tag, ref=ref)


def ev(id_, label=None, tag=None):
    """Evidence item; resolves fact / register / calc ids to their label and provenance."""
    f = kb.fact(id_) if id_[:1] in "FU" and id_[1:].isdigit() else None
    if f:
        return dict(id=id_, label=label or f["claim"][:110], tag=f["provenance"], url=f.get("url") or None)
    r = kb.register_item(id_)
    if r:
        return dict(id=id_, label=label or f"{r['name']} = {r['value']}", tag=r["provenance"])
    c = kb.calc(id_)
    if c:
        return dict(id=id_, label=label or f"{c['name']}: {c['formula'][:90]}", tag="DERIVED")
    return dict(id=id_, label=label or id_, tag=tag or "DERIVED")


def out(direct, findings=(), reasoning=(), numbers=(), visuals=(), evidence=(), assumptions=(), limitations=(), consequences=(),
        follow_ups=(), confidence="high", scenario="reference (option C, memo)"):
    return dict(direct=direct, findings=list(findings), reasoning=list(reasoning), numbers=list(numbers), visuals=[v for v in visuals if v],
                evidence=list(evidence), assumptions=list(assumptions), limitations=list(limitations), consequences=list(consequences),
                follow_ups=list(follow_ups), confidence=confidence, scenario=scenario)


def S(p=None):
    """Engine summary for the scenario in context (reference scenario unless the user changed it)."""
    ov = (p or {}).get("overrides")
    return kb.summary(ov if ov else None)


def scen_label(p):
    return "your current scenario" if (p or {}).get("overrides") else "reference scenario (option C, the memo's proposal)"


def opt_name(k):
    return f"{k} {kb.option(k)['name']}"


def _status_cell(v):
    return {"PASS": 1, "CONDITIONAL": 0.5, "FAIL": 0}.get(v, 0)


# ============================================================================ A. mandates
def mandates_status(p):
    s = S(p)
    rows = s["compliance"]
    met = sum(1 for c in rows if c["status"] == "PASS")
    cond = [c["id"] for c in rows if c["status"] == "CONDITIONAL"]
    fail = [c["id"] for c in rows if c["status"] == "FAIL"]
    direct = ("The board set five mandates: " + "; ".join(f"{c['id']} {c['target']}" for c in rows) + ". "
              f"In the {scen_label(p)}, {met} of 5 mandates pass outright"
              + (f"; {', '.join(cond)} {'is' if len(cond) == 1 else 'are'} conditional" if cond else "")
              + (f"; {', '.join(fail)} fail{'s' if len(fail) == 1 else ''}" if fail else "") + ".")
    tbl = viz.spec("table", "Board mandates: current scenario", dict(columns=["Mandate", "Target", "Status", "Value"],
                                                                     rows=[[c["id"], c["target"], c["status"], c["value"]] for c in rows]),
                   explanation="Status from the engine's compliance check. CONDITIONAL = met only if a named condition holds.",
                   source=f"Engine compliance check · scenario {s.get('scenario_hash', '')}")
    return out(direct,
               findings=[f"{c['id']} {c['status']}: {c['value']}" for c in rows],
               reasoning=["Each mandate is recomputed from the future organisation graph (layers, spans) and the cost model (FIN-10).",
                          "CONDITIONAL is not a pass: it names the approval or buffer it depends on."],
               numbers=[num(c["id"], c["status"], ref=kb.MANDATES[c["id"]]["calc"]) for c in rows],
               visuals=[kpi_mandates(rows), tbl],
               evidence=[ev("ORG-01"), ev("ORG-02"), ev("ORG-03"), ev("FIN-10"), ev("DQ-02")],
               assumptions=["Task durations on the critical path are assumed (M5)."],
               limitations=["Exceptions for M2 still need Operating Committee approval; the model cannot grant them."],
               consequences=[f"If the OC refuses the exceptions, M2 fails for this scenario." if "M2" in cond else "No mandate depends on an exception."],
               follow_ups=["Which mandate is hardest to meet?", "Can every strategy satisfy all five mandates?", "Explain M2"],
               scenario=scen_label(p))


def kpi_mandates(rows):
    return viz.kpi([dict(label=c["id"], value=c["status"], cls="DERIVED", ref=kb.MANDATES[c["id"]]["calc"]) for c in rows],
                   "Mandate status", explanation="PASS / CONDITIONAL / FAIL from the engine compliance check.")


def mandate_explain(p):
    m = (p.get("mandate") or "M1").upper()
    s = S(p)
    c = {x["id"]: x for x in s["compliance"]}[m]
    b, f = s["baseline"], s["future"]
    detail = {
        "M1": (f"Today {n(b['employees_below_7'])} employees ({pct(b['share_gt7'])}) sit below layer 7 and the deepest layer is {b['max_layer']}; "
               f"in the future state the deepest layer is {f['max_layer']}.",
               viz.spec("grouped", "People by layer: baseline vs future", dict(
                   x=[str(k) for k in sorted(map(int, s["layer_dist"]["baseline"]))],
                   series=[dict(name="Baseline", y=[s["layer_dist"]["baseline"].get(str(k), 0) for k in sorted(map(int, s["layer_dist"]["baseline"]))]),
                           dict(name="Future", y=[s["layer_dist"]["future"].get(str(k), 0) for k in sorted(map(int, s["layer_dist"]["baseline"]))])]),
                   units="people", explanation="Layer 1 = CEO. M1 requires zero people in layers 8 and deeper.", source="Engine layer distribution")),
        "M2": (f"Today {n(b['managers_below_6'])} of {n(b['managers'])} managers have fewer than 6 direct reports; "
               f"in the future state: {c['value']}.", span_hist_viz(s)),
        "M3": (f"Average span moves from {b['avg_span']:.2f} to {f['avg_span']:.2f}.", span_hist_viz(s)),
        "M4": (f"People-manager cost falls from {money(s['manager_cost']['baseline'])} to {money(s['manager_cost']['future'])} "
               f"({pct(s['manager_cost']['reduction_pct'])}).", None),
        "M5": (f"Critical path finishes exits {s['feasibility']['exits_complete']} against the 31 Dec 2027 deadline "
               f"(buffer {s['feasibility']['buffer_weeks']} weeks).", timeline_viz(s)),
    }[m]
    return out(f"{m} — {kb.MANDATES[m]['text']} Status in the {scen_label(p)}: {c['status']}.",
               findings=[detail[0], f"Engine value: {c['value']}"],
               reasoning=[f"Measured as {kb.MANDATES[m]['metric']} ({kb.MANDATES[m]['calc']})."],
               numbers=[num(m, c["status"], ref=kb.MANDATES[m]["calc"])], visuals=[detail[1]],
               evidence=[ev(kb.MANDATES[m]["calc"])],
               limitations=["The mandate wording is the board's (GIVEN); how it is measured is the model's definition, documented in the calc registry."],
               follow_ups=["Are all five mandates met?", "Which mandate is hardest to meet?", "Can every strategy satisfy all five mandates?"])


def mandate_matrix(p):
    opts = kb.options()
    ms = ["M1", "M2", "M3", "M4", "M5"]
    z = [[_status_cell(o[m]) for m in ms] for o in opts]
    txt = [[o[m] for m in ms] for o in opts]
    all_pass = [o["key"] for o in opts if all(o[m] == "PASS" for m in ms)]
    m5c = [o["key"] for o in opts if o["M5"] == "CONDITIONAL"]
    direct = ("No strategy passes all five mandates outright. " if not all_pass else f"{', '.join(all_pass)} pass all five. ") + \
             f"M5 (deadline) is CONDITIONAL for {', '.join(m5c)} because the critical-path buffer is only weeks; option E fails M5; option C is CONDITIONAL on M2 (OC exceptions)."
    return out(direct,
               findings=[f"{opt_name(o['key'])}: " + ", ".join(f"{m} {o[m]}" for m in ms) for o in opts],
               reasoning=["Each option is a full engine run (strategy reconciliation file); statuses are recomputed, not hand-entered."],
               visuals=[viz.spec("heatmap", "Mandate compliance by strategy", dict(x=ms, y=[opt_name(o["key"]) for o in opts], z=z, text=txt,
                                                                                    colorscale="status"),
                                 explanation="1 = PASS, 0.5 = CONDITIONAL, 0 = FAIL.", source="outputs/strategy_reconciliation.json")],
               evidence=[ev("ORG-01"), ev("ORG-02"), ev("FIN-10"), ev("DQ-02")],
               limitations=["A CONDITIONAL status depends on approvals or schedule buffer the model cannot guarantee."],
               follow_ups=["Which mandate is hardest to meet?", "Why does option E fail the deadline?", "Compare the five strategies"])


def mandate_hardest(p):
    opts = kb.options()
    s = S(p)
    cnt = {m: sum(1 for o in opts if o[m] != "PASS") for m in ["M1", "M2", "M3", "M4", "M5"]}
    hardest = max(cnt, key=cnt.get)
    return out(f"{hardest} is the hardest: {cnt[hardest]} of 5 strategies do not pass it outright. "
               f"The deadline buffer is {s['feasibility']['buffer_weeks']} weeks in the {scen_label(p)}, so any slip in design or legal review consumes it.",
               findings=[f"{m}: {k} of 5 strategies not PASS" for m, k in cnt.items()],
               reasoning=["Counted across the five fully-run strategies; M5 depends on assumed task durations and statutory notice periods."],
               visuals=[viz.spec("bar", "Strategies not passing each mandate", dict(x=list(cnt), y=list(cnt.values())), units="strategies",
                                 explanation="Count of the five strategies with CONDITIONAL or FAIL.", source="outputs/strategy_reconciliation.json")],
               evidence=[ev("DQ-02"), ev("F21"), ev("F25")],
               assumptions=["Task durations (feasibility plan) are assumptions."],
               follow_ups=["What happens if implementation slips 8 weeks?", "Show the implementation timeline", "Explain M2"])


def mandate_conflict(p):
    from ..optimize import layer_capacity
    c6, c8, c10 = layer_capacity(7, 6), layer_capacity(7, 8), layer_capacity(7, 10)
    s = S(p)
    irm = {u["unit"]: u for u in s["units"]}["IRM"]
    return out(f"M1 (max 7 layers) and a span cap interact: with spans capped at 6, a unit led from layer 2 can hold at most {n(c6)} people; IRM has {n(irm['H'])}. "
               f"So 'IRM spans ≤ 6' and 'no one below layer 7' cannot both hold for IRM.",
               findings=[f"Layer capacity at span 6: {n(c6)}", f"at span 8: {n(c8)}", f"at span 10: {n(c10)}", f"IRM headcount {n(irm['H'])}"],
               reasoning=["Capacity of a tree with L layers below a head and span k is 1 + k + k² + … + k^(L-1) (ORG-04)."],
               numbers=[num("Capacity at span 6", c6, "people", ref="ORG-04"), num("IRM headcount", irm["H"], "people", ref="A-UNITS")],
               visuals=[viz.spec("bar", "Maximum people under a layer-2 head (7 layers)", dict(x=["span 6", "span 8", "span 10", "IRM headcount"], y=[c6, c8, c10, irm["H"]]),
                                 units="people", explanation="If headcount exceeds capacity, the span cap or the layer limit must give.", source="ORG-04 layer capacity")],
               evidence=[ev("ORG-04"), ev("G-IRM")],
               consequences=["Options: raise the IRM span cap to 10, add a second IRM head at layer 2, or approve a layer exception (EX-02)."],
               follow_ups=["Is the CRO's IRM request feasible?", "What do the exceptions cost?", "Explain M1"])


# ============================================================================ B. workforce
def _scope():
    d = kb.baseline_df()
    return d[d["in_scope"]]


def headcount(p):
    s = S(p)
    b, f = s["baseline"], s["future"]
    d = _scope()
    by = d.groupby("unit").size().sort_values(ascending=False)
    return out(f"The in-scope synthetic workforce is {n(b['employees'])} employees, of whom {n(b['managers'])} ({pct(b['managers'] / b['employees'])}) are people managers. "
               f"After the programme: {n(f['employees'])} employees and {n(f['managers'])} managers.",
               findings=[f"Largest unit: {by.index[0]} ({n(by.iloc[0])})", f"Contingent workers (outside the HR system): {n(s['contingent']['total'])}",
                         f"Public headcount anchor: R-HC 194,369 (period-end, F01)."],
               reasoning=["The baseline is a seeded synthetic organisation calibrated to the public headcount and the case's span/layer facts."],
               numbers=[num("Employees", b["employees"], "people"), num("Managers", b["managers"], "people"), num("Future employees", f["employees"], "people")],
               visuals=[viz.kpi([dict(label="Employees", value=n(b["employees"]), cls="DERIVED"), dict(label="Managers", value=n(b["managers"]), cls="DERIVED"),
                                 dict(label="Contingent", value=n(s["contingent"]["total"]), cls="ASSUMED")], "Workforce today"),
                        viz.spec("hbar", "In-scope headcount by unit", dict(labels=list(by.index), values=[int(v) for v in by.values]), units="people",
                                 explanation="Unit sizes in the synthetic baseline.", source=SYN)],
               evidence=[ev("F01"), ev("R-HC"), ev("G-MGR"), ev("G-CONT")],
               limitations=[SYN, "Headcount by segment is not public (U03); unit sizes are modelled."],
               follow_ups=["What is the span of control today?", "How many contractors are there?", "Which units are largest?"])


def unit_sizes(p):
    s = S(p)
    u = sorted(s["units"], key=lambda r: -r["H"])
    return out(f"The largest units are {u[0]['unit']} ({n(u[0]['H'])}), {u[1]['unit']} ({n(u[1]['H'])}) and {u[2]['unit']} ({n(u[2]['H'])}).",
               findings=[f"{r['unit']}: {n(r['H'])} people, {n(r['M0'])} → {n(r['M'])} managers" for r in u],
               visuals=[viz.spec("grouped", "Managers by unit: baseline vs future", dict(x=[r["unit"] for r in u], series=[
                   dict(name="Managers today", y=[r["M0"] for r in u]), dict(name="Managers future", y=[r["M"] for r in u])]), units="managers",
                   explanation="Manager count per unit from the MILP (ORG-05).", source="Engine unit table")],
               evidence=[ev("ORG-05"), ev("U03")], limitations=[SYN],
               follow_ups=["Which unit loses most managers?", "What is the span by unit?", "How many people are in scope?"])


def manager_ratio(p):
    s = S(p)
    b = s["baseline"]
    g = kb.register_item("G-MGR")
    return out(f"{pct(b['managers'] / b['employees'])} of in-scope employees are people managers ({n(b['managers'])} of {n(b['employees'])}); "
               f"the case gives {pct(float(g['value']))} (G-MGR).",
               numbers=[num("Manager share", b["managers"] / b["employees"], "%"), num("G-MGR", g["value"], "%", "GIVEN", "G-MGR")],
               evidence=[ev("G-MGR"), ev("ORG-02")], limitations=[SYN],
               follow_ups=["What is the span of control today?", "How many managers are removed?", "What does a manager cost?"])


def title_pyramid(p):
    d = _scope()
    order = ["Chairman & CEO", "Senior Executive Vice President", "Executive Vice President", "Managing Director", "Executive Director", "Vice President", "Non-officer"]
    vc = d["corporate_title"].value_counts()
    vals = [int(vc.get(t, 0)) for t in order]
    officers = sum(vals[:-1])
    if officers == 0 or sum(vals) != len(d):
        raise ValueError("corporate title labels did not match the baseline")  # never show a silent zero
    return out(f"{n(officers)} in-scope employees hold VP-or-above (officer) titles; VP alone is {n(vals[5])}. Officer title is not the same as people manager.",
               findings=[f"{t}: {n(v)}" for t, v in zip(order, vals)],
               reasoning=["Titles are synthetic, calibrated to the case fact that 29% of employees are officers (G-OFF) and 44% of officers manage people (G-OFFMGR)."],
               visuals=[viz.spec("hbar", "Corporate title pyramid (in scope)", dict(labels=order, values=vals), units="people", source=SYN,
                                 explanation="Officer titles (VP and above) vs non-officers.")],
               evidence=[ev("G-OFF"), ev("G-OFFMGR"), ev("U04")], limitations=[SYN, "How titles map to management is unresolved publicly (U04)."],
               follow_ups=["Is the CFO right about 14,000 roles?", "What share of employees are managers?"])


def contractors(p):
    s = S(p)
    c = s["contingent"]
    return out(f"The model carries {n(c['total'])} contingent workers outside the HR system; {n(c['directed_by_managers'])} are directed by {n(c['managers_affected'])} employee managers "
               f"(about {c['avg_hidden_reports']:.1f} hidden reports each).",
               reasoning=["Contingent workers do not count toward spans in the board's definition; they add real supervisory load the HR data does not show."],
               numbers=[num("Contingent", c["total"], "people", "ASSUMED", "G-CONT"), num("Directed by managers", c["directed_by_managers"], "people")],
               visuals=[viz.kpi([dict(label="Contingent workers", value=n(c["total"]), cls="ASSUMED"), dict(label="Directed by managers", value=n(c["directed_by_managers"]), cls="DERIVED"),
                                 dict(label="Managers affected", value=n(c["managers_affected"]), cls="DERIVED")], "Contingent workforce")],
               evidence=[ev("G-CONT")], limitations=["Contingent share is a case figure applied to the synthetic workforce."],
               consequences=["Counting them would raise some managers' real spans; excluding them is a definitional choice, not a saving."],
               follow_ups=["What is the span of control today?", "How many people get a new manager?"])


def span_hist_viz(s):
    bh, fh = s["span_hist"]["baseline"], s["span_hist"]["future"]
    ks = sorted(set(map(int, bh)) | set(map(int, fh)))
    ks = [k for k in ks if k <= 30]
    return viz.spec("grouped", "Managers by number of direct reports", dict(x=[str(k) for k in ks], series=[
        dict(name="Baseline", y=[bh.get(str(k), 0) for k in ks]), dict(name="Future", y=[fh.get(str(k), 0) for k in ks])]),
        units="managers", explanation="Direct reports per manager (spans above 30 omitted from the chart). M2 needs ≥ 6, M3 an average ≥ 8.",
        source="Engine span histogram")


def span_stats(p):
    s = S(p)
    b, f = s["baseline"], s["future"]
    bk = b["span_buckets"]
    return out(f"Average span today is {b['avg_span']:.2f}; {n(b['managers_below_6'])} managers ({pct(b['managers_below_6'] / b['managers'])}) have fewer than 6 reports. "
               f"Future average span: {f['avg_span']:.2f}.",
               findings=[f"Span 1–3: {pct(bk['1-3'])} of managers", f"4–7: {pct(bk['4-7'])}", f"8–14: {pct(bk['8-14'])}", f"15+: {pct(bk['15+'])}"],
               reasoning=["Span = direct employee reports in the HR hierarchy (ORG-02); average span = non-CEO employees ÷ managers (ORG-03)."],
               numbers=[num("Average span today", b["avg_span"]), num("Future average span", f["avg_span"]), num("Managers below 6", b["managers_below_6"], "managers")],
               visuals=[span_hist_viz(s), viz.spec("bar", "Span buckets today (share of managers)", dict(x=list(bk), y=[round(v * 100, 1) for v in bk.values()]),
                                                     units="% of managers", source="G-SPAN calibration", explanation="Case-given bucket shares reproduced by the synthetic tree.")],
               evidence=[ev("G-SPAN"), ev("ORG-02"), ev("ORG-03")], limitations=[SYN],
               follow_ups=["What is the span by unit?", "Explain M2", "How many managers have fewer than 6 reports?"])


def span_by_unit(p):
    s = S(p)
    d = _scope()
    m = d[d["is_manager"]].groupby("unit")["direct_reports"].mean()
    u = sorted(s["units"], key=lambda r: r["unit"])
    x = [r["unit"] for r in u if r["unit"] in m.index]
    base = [round(float(m[k]), 2) for k in x]
    fut = [round({r["unit"]: r for r in u}[k]["future_avg_span"], 2) for k in x]
    low = x[base.index(min(base))]
    return out(f"Today's narrowest average span is in {low} ({min(base):.1f}); in the future state every unit's average is between {min(fut):.1f} and {max(fut):.1f}.",
               findings=[f"{k}: {a:.1f} → {b:.1f}" for k, a, b in zip(x, base, fut)],
               visuals=[viz.spec("grouped", "Average span by unit", dict(x=x, series=[dict(name="Baseline", y=base), dict(name="Future", y=fut)]),
                                 units="direct reports per manager", explanation="Mean direct reports of managers in each unit.", source="Synthetic baseline + engine unit table")],
               evidence=[ev("ORG-02"), ev("ORG-05")], limitations=[SYN],
               follow_ups=["Why does IRM keep narrow spans?", "Which unit loses most managers?"])


def tenure_age(p):
    d = _scope()
    mg = d[d["is_manager"]]
    import numpy as np
    bins = [0, 2, 5, 10, 15, 20, 30, 60]
    h = np.histogram(mg["tenure_years"], bins=bins)[0]
    labels = [f"{a}–{b}" for a, b in zip(bins[:-1], bins[1:])]
    return out(f"Synthetic managers have a median tenure of {mg['tenure_years'].median():.1f} years; {pct(mg['age_40_plus'].mean())} are 40 or over "
               f"(relevant to OWBPA disclosures, not to selection).",
               reasoning=["Age is used only for legal-notice counts and the adverse-impact screen; it is never a selection input."],
               visuals=[viz.spec("histogram", "Manager tenure distribution", dict(bins=labels, counts=[int(v) for v in h]), units="managers", source=SYN,
                                 explanation="Years of service, synthetic.")],
               evidence=[ev("F23")], limitations=[SYN],
               follow_ups=["What does the fairness screen show?", "What legal notices are required?"])


def country_mix(p):
    d = _scope()
    vc = d["country"].value_counts()
    return out(f"The synthetic in-scope workforce is {pct(vc.get('US', 0) / len(d))} US-based, with hubs in India ({n(vc.get('India', 0))}) and the Philippines ({n(vc.get('Philippines', 0))}).",
               visuals=[viz.spec("bar", "In-scope headcount by country", dict(x=list(vc.index), y=[int(v) for v in vc.values]), units="people", source=SYN)],
               evidence=[ev("U02")], limitations=[SYN, "Non-US headcount by country is unresolved publicly (U02)."],
               follow_ups=["What legal notices are required?", "How many exits are outside the US?"])


# ============================================================================ C. layers
def layer_stats(p):
    s = S(p)
    b, f = s["baseline"], s["future"]
    return out(f"Today the median employee sits at layer {b['median_layer']} and the deepest layer is {b['max_layer']}; {pct(b['share_gt7'])} are below layer 7 "
               f"and {pct(b['share_ge10'])} at layer 10 or deeper. After the redesign the deepest layer is {f['max_layer']}.",
               numbers=[num("Median layer", b["median_layer"]), num("Max layer", b["max_layer"]), num("Share below layer 7", b["share_gt7"], "%"),
                        num("Future max layer", f["max_layer"])],
               visuals=[mandate_explain(dict(p, mandate="M1"))["visuals"][0]],
               evidence=[ev("G-LAYER"), ev("ORG-01")], limitations=[SYN],
               follow_ups=["Which units are deepest?", "Explain M1", "How many people move layers?"])


def deepest_units(p):
    d = _scope()
    t = d.groupby("unit")["layer"].agg(["max", "median", lambda x: (x > 7).mean()])
    t.columns = ["max", "median", "share_gt7"]
    t = t.sort_values("share_gt7", ascending=False)
    layers = list(range(2, int(d["layer"].max()) + 1))
    ct = d.groupby(["unit", "layer"]).size().unstack(fill_value=0)
    z = [[round(float(ct.loc[u].get(l, 0)) / float(ct.loc[u].sum()) * 100, 1) for l in layers] for u in t.index]
    return out(f"{t.index[0]} is the deepest unit relative to M1: {pct(t['share_gt7'].iloc[0])} of its people sit below layer 7 (max layer {int(t['max'].iloc[0])}).",
               findings=[f"{u}: {pct(r['share_gt7'])} below layer 7, max {int(r['max'])}" for u, r in t.head(6).iterrows()],
               visuals=[viz.spec("heatmap", "Share of each unit's people by layer (%)", dict(x=[str(l) for l in layers], y=list(t.index), z=z),
                                 units="% of unit", explanation="Rows sorted by share below layer 7.", source=SYN)],
               evidence=[ev("ORG-01"), ev("G-LAYER")], limitations=[SYN],
               follow_ups=["Which unit loses most managers?", "Explain M1"])


def unit_flatten(p):
    s = S(p)
    unit = (p.get("unit") or "").upper()
    us = {u["unit"]: u for u in s["units"]}
    if unit and unit in us:
        u = us[unit]
        return out(f"{unit}: {n(u['H'])} people; managers {n(u['M0'])} → {n(u['M'])} ({n(u['eliminated'])} roles removed: {n(u['exits'])} exits, {n(u['redeployed'])} redeployed); "
                   f"future average span {u['future_avg_span']:.1f}; future max layer {u['future_max_layer']}.",
                   numbers=[num("Managers removed", u["eliminated"], "roles"), num("Future span", u["future_avg_span"])],
                   visuals=[viz.spec("bar", f"{unit}: managers before and after", dict(x=["Today", "Future"], y=[u["M0"], u["M"]]), units="managers", source="Engine unit table")],
                   evidence=[ev("ORG-05")], limitations=[SYN],
                   follow_ups=["Which unit loses most managers?", "What is the span by unit?"])
    u = sorted(s["units"], key=lambda r: -r["eliminated"])
    return out(f"{u[0]['unit']} loses the most manager roles ({n(u[0]['eliminated'])} of {n(u[0]['M0'])}), followed by {u[1]['unit']} ({n(u[1]['eliminated'])}).",
               findings=[f"{r['unit']}: −{n(r['eliminated'])} ({pct(r['eliminated'] / r['M0'] if r['M0'] else 0)})" for r in u],
               visuals=[viz.spec("hbar", "Manager roles removed by unit", dict(labels=[r["unit"] for r in u], values=[r["eliminated"] for r in u]),
                                 units="roles", source="Engine unit table (ORG-05)", explanation="Roles, not named people.")],
               evidence=[ev("ORG-05")], limitations=["Role counts by unit; no individual is identified."],
               follow_ups=["What happens to IRM?", "How many people are redeployed?"])


def layer_capacity_q(p):
    from ..optimize import layer_capacity
    k = int(p.get("span") or 8)
    L = int(p.get("layers") or 7)
    c = layer_capacity(L, k)
    return out(f"With {L} layers and a uniform span of {k}, a unit led from layer 2 can hold at most {n(c)} people.",
               reasoning=[f"Capacity = 1 + {k} + {k}² + … + {k}^{L - 2} (ORG-04)."], numbers=[num("Capacity", c, "people", ref="ORG-04")],
               evidence=[ev("ORG-04")], follow_ups=["Is the CRO's IRM request feasible?", "Explain M1"])


# ============================================================================ D. finance
def cfo_14000(p):
    s = S(p)
    d = _scope()
    m = s["baseline"]["managers"]
    vp = int((d["corporate_title"] == "Vice President").sum())
    off = int((d["corporate_title"] != "Non-officer").sum())
    d_off = 56367  # D-OFFICERS: 194,369 x 29% (register)
    if vp == 0 or off == 0:
        raise ValueError("corporate title labels did not match the baseline")  # never show a silent zero
    rows = [("25% of managers (engine)", m), ("25% of VPs (synthetic)", vp), ("25% of officers, VP+ (D-OFFICERS)", d_off), ("25% of officers, VP+ (synthetic)", off)]
    removed = s["people"]["displaced"]
    return out(f"14,000 is consistent with 25% of VP-and-above officers ({n(d_off)} × 25% ≈ {n(round(d_off * .25))}), not with 25% of people managers "
               f"({n(m)} × 25% ≈ {n(round(m * .25))}). Whether the CFO is right depends on the denominator they meant; the evidence does not show which, "
               f"so the claim is neither confirmed nor refuted. The board's mandate is a 25% cut in manager COST, which this scenario reaches by removing {n(removed)} manager roles.",
               findings=[f"{lbl}: base {n(v)} → 25% = {n(round(v * .25))}" for lbl, v in rows],
               reasoning=["Cost ≠ headcount: removed roles skew to higher-cost layers, so a 25% cost cut needs fewer than 25% of roles.",
                          "Officer title and people-manager are different populations (only ~44% of officers manage people, G-OFFMGR)."],
               numbers=[num("Managers", m, "people"), num("Officers (D-OFFICERS)", d_off, "people", "DERIVED", "D-OFFICERS"), num("Roles removed", removed, "roles")],
               visuals=[viz.spec("bar", "What '25%' means depends on the denominator", dict(x=[r[0] for r in rows] + ["CFO figure", "Roles removed (scenario)"],
                                                                                          y=[round(r[1] * .25) for r in rows] + [14000, removed]),
                                 units="roles", explanation="Each bar is 25% of a different population, compared with the CFO's 14,000 and the scenario's removed roles.",
                                 source="Register D-OFFICERS, engine baseline, synthetic titles")],
               evidence=[ev("D-OFFICERS"), ev("G-OFF"), ev("G-OFFMGR"), ev("FIN-10")],
               assumptions=["The CFO's intended denominator is not stated in the case; this is a reconciliation, not a finding."],
               limitations=["Synthetic title counts approximate the case's officer share."],
               consequences=["Targeting 14,000 heads instead of 25% of cost would roughly double the exits needed in this scenario."],
               follow_ups=["What is the 2027 saving?", "Show the savings bridge", "How many managers are removed?"], confidence="medium")


def manager_cost(p):
    s = S(p)
    mc = s["manager_cost"]
    return out(f"People-manager cost falls from {money(mc['baseline'])} to {money(mc['future'])}, a {pct(mc['reduction_pct'])} reduction (target ≥ 25%).",
               reasoning=["Manager cost = loaded cost of every people-manager role in scope (FIN-10); removed and redeployed roles leave the manager cost base."],
               numbers=[num("Baseline manager cost", mc["baseline"], "USD"), num("Future", mc["future"], "USD"), num("Reduction", mc["reduction_pct"], "%", ref="FIN-10")],
               visuals=[viz.kpi([dict(label="Baseline", value=money(mc["baseline"]), cls="DERIVED"), dict(label="Future", value=money(mc["future"]), cls="DERIVED"),
                                 dict(label="Reduction", value=pct(mc["reduction_pct"]), cls="DERIVED", ref="FIN-10")], "People-manager cost")],
               evidence=[ev("FIN-10"), ev("G-COMPX"), ev("F14")],
               assumptions=["Manager pay = 2.1× the median employee (G-COMPX) × loading."],
               follow_ups=["Show the savings bridge", "What is the 2027 saving?", "Is the CFO right about 14,000 roles?"])


def savings_bridge(p):
    s = S(p)
    br = s["bridge"]
    return out(f"The bridge separates realised cash, cost avoidance, recurring and one-time costs; run-rate cash savings by Dec 2027 are {money(s['finance']['run_rate_cash_dec2027'])} "
               f"and cost avoidance {money(s['finance'].get('avoidance', 0))} is shown separately (not cash).",
               findings=[f"{b['label']} ({b['category']}): {money(b['value'])}" for b in br],
               reasoning=["Each bar has a calc id; avoidance and AI capacity are never added to cash."],
               visuals=[viz.spec("waterfall", "Annual savings bridge", dict(labels=[b["label"] for b in br], values=[round(b["value"]) for b in br],
                                                                           categories=[b["category"] for b in br]), units="USD per year",
                                 explanation="Bars are colour-coded by category: realised cash, cost avoidance, recurring cost, one-time cost.", source="Engine bridge (FIN-01..07, AI-04)")],
               evidence=[ev(b["calc_id"]) for b in br if b.get("calc_id")],
               assumptions=["AI non-backfill depends on adoption (A-AI) assumptions."],
               limitations=["Run-rate is not in-year; savings start only after each exit's effective date."],
               follow_ups=["When do savings start?", "What are the one-time costs?", "Is AI capacity cash?"])


def transition_costs(p):
    s = S(p)
    f = s["finance"]
    rc = s["attrition"]["retention_cost"]
    return out(f"One-time cost is {money(f['one_time_cost'])}, of which severance {money(f['severance'])}; the retention budget for top-rated managers is {money(rc)}.",
               numbers=[num("One-time", f["one_time_cost"], "USD", ref="FIN-07"), num("Severance", f["severance"], "USD", ref="FIN-05"), num("Retention budget", rc, "USD")],
               visuals=[viz.spec("bar", "One-time costs", dict(x=["Severance", "Other one-time", "Retention budget"], y=[round(f["severance"]), round(f["one_time_cost"] - f["severance"]), round(rc)]),
                                 units="USD", source="Engine finance (FIN-05..07)")],
               evidence=[ev("FIN-05"), ev("FIN-06"), ev("FIN-07"), ev("U07")],
               assumptions=["Severance formula is assumed; Wells Fargo plan terms are unresolved (U07)."],
               follow_ups=["When does the programme pay back?", "Show the savings bridge"], confidence="medium")


def cash_timeline(p):
    s = S(p)
    cf = s["cashflow_monthly"]
    f = s["finance"]
    return out(f"Net cash turns cumulatively positive in {f['payback_month']}; 2027 in-year net benefit is {money(f['in_year_2027_net'])}. "
               "Savings are counted only from each exit wave's effective date.",
               visuals=[viz.spec("line", "Monthly net cash and cumulative position", dict(x=[c["month"] for c in cf], series=[
                   dict(name="Monthly net", y=[round(c["net"]) for c in cf]), dict(name="Cumulative", y=[round(c["cumulative_net"]) for c in cf])]),
                   units="USD", explanation="Benefits begin after notice periods; one-time costs lead.", source="Engine monthly cash flow")],
               numbers=[num("Payback month", f["payback_month"], ref="FIN-09"), num("2027 net", f["in_year_2027_net"], "USD")],
               evidence=[ev("FIN-09"), ev("F21")],
               follow_ups=["What happens if implementation slips 8 weeks?", "What is the NPV range?"])


def npv_range(p):
    s = S(p)
    mc = s["monte_carlo"]
    import numpy as np
    cnt, edges = np.histogram(mc["samples"], bins=20)
    labels = [f"{a / 1e9:.2f}–{b / 1e9:.2f}" for a, b in zip(edges[:-1], edges[1:])]
    return out(f"Five-year NPV is {money(s['finance']['npv_5yr'])} at plan; Monte Carlo ({mc['n']} draws) gives P10 {money(mc['npv']['P10'])}, P50 {money(mc['npv']['P50'])}, P90 {money(mc['npv']['P90'])}.",
               visuals=[viz.spec("histogram", "Monte Carlo 5-year NPV", dict(bins=labels, counts=[int(c) for c in cnt]), units="USD bn (bin) · draws",
                                 explanation="Distribution of NPV across uncertain drivers (ranges in the register).", source="FIN-11 Monte Carlo, seed 7")],
               evidence=[ev("FIN-08"), ev("FIN-11")], assumptions=[f"{k}: {v[-1]}" for k, v in mc["ranges"].items()],
               limitations=["Ranges are assumptions, not estimated from data."],
               follow_ups=["Which assumptions drive the result most?", "When does the programme pay back?"])


def drivers(p):
    s = S(p)
    t = sorted(s["tornado"], key=lambda r: -r["swing"])
    return out(f"The largest driver of 5-year NPV is {t[0]['driver']} (swing {money(t[0]['swing'])}), then {t[1]['driver']}.",
               visuals=[viz.spec("tornado", "What moves 5-year NPV", dict(drivers=[r["driver"] for r in t], low=[round(r["low"]) for r in t], high=[round(r["high"]) for r in t]),
                                 units="USD vs plan", explanation="One-at-a-time sensitivity around the scenario.", source="Engine tornado")],
               evidence=[ev("FIN-08")], follow_ups=["What if AI adoption is half the plan?", "What is the NPV range?"])


def ai_capacity(p):
    s = S(p)
    a = s["ai"]
    return out(f"AI releases about {n(a['capacity_fte'])} FTE of capacity, valued at {money(a['capacity_value_usd_not_cash'])}; this is NOT cash. "
               f"Only attrition not backfilled ({money(next((b['value'] for b in s['bridge'] if b['calc_id'] == 'FIN-03'), 0))}/yr) is counted as cash. AI run cost {money(a['cost_year'])}/yr.",
               reasoning=["Released capacity becomes cash only if roles are not backfilled or are removed; otherwise it is capacity for other work."],
               visuals=[viz.spec("bar", "AI: capacity value vs cash counted", dict(x=["Capacity value (not cash)", "Cash: non-backfill", "AI run cost"],
                                                                                  y=[round(a["capacity_value_usd_not_cash"]), round(next((b['value'] for b in s['bridge'] if b['calc_id'] == 'FIN-03'), 0)), round(a["cost_year"])]),
                                 units="USD per year", source="AI-02, FIN-03, AI-04")],
               evidence=[ev("AI-02"), ev("FIN-03"), ev("AI-04"), ev("F18")], assumptions=["AI adoption and capacity-to-cash rates are assumptions (A-AI)."],
               follow_ups=["What if AI adoption is half the plan?", "Show the savings bridge"], confidence="medium")


def savings_2027(p):
    s = S(p)
    f = s["finance"]
    return out(f"2027 in-year net benefit is {money(f['in_year_2027_net'])}; run-rate cash savings reach {money(f['run_rate_cash_dec2027'])} by December 2027; payback {f['payback_month']}.",
               numbers=[num("2027 net", f["in_year_2027_net"], "USD"), num("Run-rate Dec 2027", f["run_rate_cash_dec2027"], "USD"), num("Payback", f["payback_month"])],
               visuals=[cash_timeline(p)["visuals"][0]], evidence=[ev("FIN-01"), ev("FIN-09")],
               limitations=["In-year figures depend on exit timing; run-rate is not the 2027 P&L effect."],
               follow_ups=["Show the savings bridge", "What happens if implementation slips 8 weeks?"])


def _whatif(p, ov_extra, label):
    base_ov = p.get("overrides") or kb.reference_overrides()
    b = kb.summary(p.get("overrides") or None)
    s = kb.summary(dict(base_ov, **ov_extra))
    rows = [("Manager cost reduction", pct(b["manager_cost"]["reduction_pct"]), pct(s["manager_cost"]["reduction_pct"])),
            ("2027 net", money(b["finance"]["in_year_2027_net"]), money(s["finance"]["in_year_2027_net"])),
            ("5-yr NPV", money(b["finance"]["npv_5yr"]), money(s["finance"]["npv_5yr"])),
            ("Exits", n(b["people"]["exits"]), n(s["people"]["exits"])),
            ("Deadline buffer (weeks)", b["feasibility"]["buffer_weeks"], s["feasibility"]["buffer_weeks"]),
            ("Mandates PASS", sum(c["status"] == "PASS" for c in b["compliance"]), sum(c["status"] == "PASS" for c in s["compliance"]))]
    return b, s, rows, viz.spec("table", f"What-if: {label}", dict(columns=["Measure", "Before", "After"], rows=[list(r) for r in rows]),
                                explanation="Both columns are full engine runs; the register is not changed.", source="Scenario engine what-if (not saved)")


def whatif_delay(p):
    w = int(p.get("weeks") or 8)
    b, s, rows, tbl = _whatif(p, dict(implementation_delay_weeks=w), f"implementation slips {w} weeks")
    return out(f"A {w}-week slip moves the deadline buffer from {b['feasibility']['buffer_weeks']} to {s['feasibility']['buffer_weeks']} weeks and the 2027 net from "
               f"{money(b['finance']['in_year_2027_net'])} to {money(s['finance']['in_year_2027_net'])}.",
               findings=[f"{r[0]}: {r[1]} → {r[2]}" for r in rows], visuals=[tbl], evidence=[ev("DQ-02"), ev("FIN-09")],
               assumptions=[f"implementation_delay_weeks = {w} (what-if only; register unchanged)"],
               follow_ups=["Show the implementation timeline", "Which mandate is hardest to meet?"], scenario=f"what-if: +{w} weeks")


def whatif_param(p):
    key, val = p.get("param"), p.get("value")
    if not key or val is None:
        return out("Tell me which assumption to change and to what value, e.g. 'what if redeployment is 30%?' or 'what if implementation slips 8 weeks?'.",
                   follow_ups=["What if redeployment is 30%?", "What happens if implementation slips 8 weeks?", "What if AI adoption is half the plan?"], confidence="n/a")
    if isinstance(val, str):
        from .. import engine as E
        val = round(E.merge_params(None)[key] * {"half": 0.5, "double": 2.0}[val], 4)
    b, s, rows, tbl = _whatif(p, {key: val}, f"{key} = {val}")
    return out(f"Setting {key} to {val}: manager cost reduction {rows[0][1]} → {rows[0][2]}, 5-yr NPV {rows[2][1]} → {rows[2][2]}, exits {rows[3][1]} → {rows[3][2]}.",
               findings=[f"{r[0]}: {r[1]} → {r[2]}" for r in rows], visuals=[tbl], evidence=[ev(key) if kb.register_item(key) else ev("FIN-08")],
               assumptions=[f"{key} = {val} (what-if only; register unchanged)"],
               follow_ups=["Which assumptions drive the result most?", "Are all five mandates met?"], scenario=f"what-if: {key}={val}")


def whatif_multi(p):
    ov = dict(p.get("delta") or {})
    if not ov:
        return whatif_param(dict(p, param=None))
    label = ", ".join(f"{k} = {v}" for k, v in ov.items())
    b, s, rows, tbl = _whatif(p, ov, label)
    return out(f"What-if ({label}): manager cost reduction {rows[0][1]} → {rows[0][2]}; 5-yr NPV {rows[2][1]} → {rows[2][2]}; exits {rows[3][1]} → {rows[3][2]}; "
               f"mandates passing {rows[5][1]} → {rows[5][2]}.",
               findings=[f"{r[0]}: {r[1]} → {r[2]}" for r in rows], visuals=[tbl],
               evidence=[ev(k) if kb.register_item(k) else ev("FIN-08") for k in ov][:3],
               assumptions=list(p.get("readings") or []) + [f"{k} = {v} (what-if only; register unchanged)" for k, v in ov.items()],
               follow_ups=["Which assumptions drive the result most?", "Are all five mandates met?", "What is the NPV range?"], scenario=f"what-if: {label}")


# ============================================================================ E. stakeholders
STAKE_ALIASES = {"CFO": "CFO", "CHRO": "CHRO", "CRO": "CRO", "COO": "COO", "CIB": "CIB", "CONSUMER": "Consumer", "CEO": "CEO"}


def stakeholder(p):
    who = STAKE_ALIASES.get((p.get("stakeholder") or "CFO").upper(), "CFO")
    s = S(p)
    from .. import decisions as DC
    view = {v["stakeholder"]: v for v in DC.stakeholder_view("C", s, kb.option("C"))}
    pos = kb.stakeholders()[who]
    v = view.get(who)
    return out(f"The {who}'s stated position (case, GIVEN): “{pos}”" + (f" Rule-based read of this scenario: {v['stance']} — {v['reason']}" if v else ""),
               reasoning=["Stances are rules over engine outputs (decisions.stakeholder_view), labelled as model judgement, not as the stakeholder's own words."],
               visuals=[stakeholder_matrix(p)["visuals"][0]],
               evidence=[ev(e, tag="DERIVED") for e in (v["evidence"] if v else [])],
               limitations=["Positions are the case's fictional leadership statements; stances are an analyst model, not consensus."],
               follow_ups=[f"What would the {who} push back on?", "Show all stakeholder positions", "Which strategy balances stakeholders best?"],
               confidence="medium")


def stakeholder_matrix(p):
    from .. import decisions as DC
    sc = {"Support": 1, "Concern": 0.5, "Neutral": 0.5, "Object": 0}
    who = ["CFO", "CHRO", "CRO", "COO", "CIB", "Consumer"]
    z, txt = [], []
    for k in OPT_KEYS:
        try:
            ov = dict(__import__("json").loads(kb.option(k)["overrides"]))
            s = kb.summary(ov) if (k == "C" or kb.cached(ov)) else None
        except Exception:
            s = None
        if s is None:
            z.append([None] * len(who)); txt.append(["not computed"] * len(who)); continue
        v = {x["stakeholder"]: x["stance"] for x in DC.stakeholder_view(k, s, kb.option(k))}
        z.append([sc.get(v.get(w), None) for w in who]); txt.append([v.get(w, "n/a") for w in who])
    return out("Rule-based stakeholder stances by strategy (analyst model over engine outputs; not the stakeholders' own words).",
               findings=[f"{opt_name(k)}: " + ", ".join(f"{w} {t}" for w, t in zip(who, row)) for k, row in zip(OPT_KEYS, txt)],
               visuals=[viz.spec("heatmap", "Stakeholder stance by strategy (model judgement)", dict(x=who, y=[opt_name(k) for k in OPT_KEYS], z=z, text=txt, colorscale="status"),
                                 explanation="1 = Support, 0.5 = Concern/Neutral, 0 = Object. Rules in decisions.stakeholder_view.", source="Analyst rules over engine outputs")],
               limitations=["Judgement, not survey data. Options not yet computed in this session show 'not computed'."], confidence="medium",
               follow_ups=["What does the CRO want?", "What would the CHRO push back on?"])


PUSHBACK = {
    "CFO": ["Is the 25% measured on cost or headcount? (cost — FIN-10)", "Are AI capacity and avoidance double-counted? (no — separate bridge categories)",
            "When does cash actually land? (payback month and 2027 in-year net)"],
    "CHRO": ["Involuntary exits and redeployment share", "Top-rated manager attrition after retention budget", "Adverse-impact flags before notices"],
    "CRO": ["IRM span ≤ 6 plus layer 7 is infeasible at IRM's size (ORG-04)", "Exception EX-01/EX-02 governance and expiry", "Control-function supervision ratio"],
    "COO": ["How many employees change manager", "Notice timing and WARN sites", "Critical path buffer"],
    "CIB": ["Senior coverage bankers are individual contributors and are not cut", "CIB managers below 6 need EX-03"],
    "Consumer": ["Branch structures vs uniform span targets", "Branch manager spans after redesign"],
    "CEO": ["Enterprise outcome by the deadline", "Defensible process and fairness review"],
}


def pushback(p):
    who = STAKE_ALIASES.get((p.get("stakeholder") or "CFO").upper(), "CFO")
    s = S(p)
    return out(f"Likely {who} challenges and where the answer comes from:",
               findings=PUSHBACK[who], reasoning=["Challenge library written by the candidate (JUDGEMENT); each answer points to an engine output or fact."],
               visuals=[kpi_mandates(s["compliance"])], limitations=["Anticipated challenges, not recorded statements."], confidence="medium",
               follow_ups=[f"What does the {who} want?", "Are all five mandates met?", "Is the CFO right about 14,000 roles?"])


def cro_irm(p):
    r = mandate_conflict(p)
    s = S(p)
    irm = {u["unit"]: u for u in s["units"]}["IRM"]
    r["direct"] = (f"Not as stated. The CRO asks for IRM spans ≤ 6 and the layer target together; at IRM's size ({n(irm['H'])}) that is infeasible under one head. "
                   f"The reference scenario exempts IRM from the cost target (EX-01): IRM managers {n(irm['M0'])} → {n(irm['M'])}, future average span {irm['future_avg_span']:.1f}.")
    r["follow_ups"] = ["What do the exceptions cost?", "What does the CRO want?", "Explain M2"]
    return r


def exceptions(p):
    from .. import decisions as DC
    ex = DC.EXCEPTIONS
    s = S(p)
    m2 = {c["id"]: c for c in s["compliance"]}["M2"]
    return out(f"{len(ex)} exceptions are modelled; each needs Operating Committee approval and has a review and expiry date. In this scenario M2 is {m2['status']}: {m2['value']}.",
               findings=[f"{e['exception_id']} {e['unit']}: {e['rule']} (review {e['review']}, expires {e['expires']})" for e in ex],
               visuals=[viz.spec("table", "Exception register", dict(columns=["ID", "Unit", "Rule", "Approver", "Expires"],
                                                                      rows=[[e["exception_id"], e["unit"], e["rule"], e["approver"], e["expires"]] for e in ex]), source="decisions.EXCEPTIONS")],
               limitations=["The model cannot approve exceptions; it shows their cost and effect."],
               follow_ups=["Is the CRO's IRM request feasible?", "Explain M2"])


# ============================================================================ F. risk & governance
def risks(p):
    s = S(p)
    r = s["risks"]
    return out(f"{sum(1 for x in r if x['level'] == 'High')} high and {sum(1 for x in r if x['level'] != 'High')} other risks are flagged in the {scen_label(p)}.",
               findings=[f"[{x['level']}] {x['risk']}: {x['detail']}" for x in r],
               visuals=[viz.spec("table", "Risk register (engine-generated)", dict(columns=["Level", "Risk", "Detail"], rows=[[x["level"], x["risk"], x["detail"]] for x in r]),
                                 source="Engine risk rules")],
               limitations=["Risk levels are rule-based thresholds, not probabilities."],
               follow_ups=["What does the fairness screen show?", "What legal notices are required?", "What is the top-rated attrition risk?"])


def fairness(p):
    s = S(p)
    fr = s["fairness"]
    flags = [f for f in fr if f["flag_four_fifths"] or f["flag_significant"]]
    return out(f"{len(flags)} of {len(fr)} adverse-impact screens are flagged for counsel review" + (": " + "; ".join(f"{f['population']} / {f['characteristic']} (IR {f['impact_ratio']:.2f})" for f in flags) if flags else "") + ". "
               "Screens are flags for review, not legal findings; selection never uses protected characteristics.",
               findings=[f"{f['population']} · {f['characteristic']}: impact ratio {f['impact_ratio']:.3f}, Fisher p {f['fisher_p']:.3f}" for f in fr],
               visuals=[viz.spec("hbar", "Adverse-impact ratio by screen (four-fifths line at 0.8)", dict(labels=[f"{f['population'][:28]} · {f['characteristic']}" for f in fr],
                                                                                                         values=[round(f["impact_ratio"], 3) for f in fr], ref=0.8),
                                 units="impact ratio", explanation="Ratio of the advantaged group's rate to the disadvantaged group's (FAIR-01).", source="FAIR-01, FAIR-02")],
               evidence=[ev("FAIR-01"), ev("FAIR-02"), ev("F24")], limitations=[SYN, "Group-level screening only; no individual scores."],
               follow_ups=["What legal notices are required?", "How many people over 40 exit?"])


def legal(p):
    s = S(p)
    l = s["legal"]
    return out(f"Notices: {l['sites_federal_warn']} federal WARN, {l['sites_ca_warn']} California and {l['sites_ny_warn']} New York WARN sites; {n(l['owbpa_40plus_exits'])} OWBPA disclosures (40+); "
               f"{n(l['india_exits'])} exits in India and {n(l['ph_exits'])} in the Philippines with local rules. Latest notice for a 2027 exit: {l['latest_notice_for_2027_exit']}.",
               visuals=[viz.kpi([dict(label="Federal WARN sites", value=n(l["sites_federal_warn"]), cls="DERIVED"), dict(label="OWBPA 40+", value=n(l["owbpa_40plus_exits"]), cls="DERIVED"),
                                 dict(label="India exits", value=n(l["india_exits"]), cls="DERIVED"), dict(label="Philippines exits", value=n(l["ph_exits"]), cls="DERIVED")], "Legal notice exposure")],
               evidence=[ev("F21"), ev("F22"), ev("F23"), ev("F25"), ev("F26"), ev("F28"), ev("U06")],
               limitations=["Not legal advice; India retrenchment rules are unresolved (U06); counsel review required."], confidence="medium",
               follow_ups=["Is the plan feasible by 31 Dec 2027?", "What does the fairness screen show?"])


def timeline_viz(s):
    return viz.spec("timeline", "Implementation plan vs deadline", dict(tasks=[dict(name=t["name"], start=t["start"], end=t["end"], critical=t["critical"]) for t in s["feasibility"]["tasks"]],
                                                                        deadline=s["feasibility"]["deadline"]),
                    explanation="Critical-path tasks highlighted; durations are assumptions.", source="DQ-02 critical path")


def feasibility(p):
    s = S(p)
    f = s["feasibility"]
    return out(f"{'Feasible' if f['feasible'] else 'Not feasible'}: exits complete {f['exits_complete']} against {f['deadline']} with {f['buffer_weeks']} weeks of buffer. "
               "A slip of about a month in design or legal review removes the buffer.",
               findings=[f"Critical path: {' → '.join(f['critical_path'])}"], visuals=[timeline_viz(s)],
               numbers=[num("Buffer", f["buffer_weeks"], "weeks", ref="DQ-02")], evidence=[ev("DQ-02"), ev("F21"), ev("F26")],
               assumptions=["Task durations are assumptions."],
               follow_ups=["What happens if implementation slips 8 weeks?", "What legal notices are required?"])


def governance(p):
    from .. import decisions as DC
    g = DC.governance(S(p))
    return out("Monitoring KPIs with targets and escalation triggers; the CEO owns the decision and the OC approves exceptions.",
               findings=[f"{k['kpi']}: target {k['target']}, plan {k['plan']}, trigger {k['trigger']}" for k in g["kpis"]],
               visuals=[viz.spec("table", "Governance KPIs", dict(columns=["KPI", "Target", "Plan", "Trigger"], rows=[[k["kpi"], k["target"], k["plan"], k["trigger"]] for k in g["kpis"]]),
                                 source="decisions.governance")],
               limitations=["Human leadership retains final employment and restructuring decisions."],
               follow_ups=["What are the main risks?", "Is the plan feasible by 31 Dec 2027?"])


def attrition(p):
    s = S(p)
    a = s["attrition"]
    sv = a["survival"]
    return out(f"About {a['expected_extra_regretted']:,.0f} extra regretted departures of top-rated managers are expected over 12 months among {n(a['top_rated_kept'])} kept, "
               f"with a retention budget of {money(a['retention_cost'])} (attrition multiplier {a['effective_top_mult']}).",
               visuals=[viz.spec("line", "Top-rated manager retention (survival)", dict(x=sv["months"], series=[dict(name=k, y=[round(v, 4) for v in sv[k]]) for k in sv if k != "months"]),
                                 units="share retained", source="ML-03 Kaplan-Meier style survival, synthetic")],
               evidence=[ev("PPL-01"), ev("G-ATT-X")], assumptions=["Uplift multiplier is an assumption (G-ATT-X / top_mult)."], limitations=[SYN],
               follow_ups=["What if top-rated attrition doubles?", "How many people are redeployed?"], confidence="medium")


# ============================================================================ G. workforce movement
def movement(p):
    s = S(p)
    pe = s["people"]
    sk = s["sankey"]
    nodes = list(dict.fromkeys([x["source"] for x in sk] + [x["target"] for x in sk]))
    return out(f"{n(pe['displaced'])} manager roles are removed: {n(pe['redeployed'])} people redeployed, {n(pe['exits'])} leave ({n(pe['voluntary_exits'])} voluntarily); "
               f"{n(pe['reassigned'])} employees get a new manager.",
               numbers=[num("Displaced", pe["displaced"], "roles"), num("Redeployed", pe["redeployed"], "people"), num("Exits", pe["exits"], "people"),
                        num("Reassigned", pe["reassigned"], "people")],
               visuals=[viz.spec("sankey", "Workforce movement", dict(nodes=nodes, links=[dict(source=nodes.index(x["source"]), target=nodes.index(x["target"]), value=x["value"]) for x in sk]),
                                 units="people", explanation="Flows reconcile: displaced = redeployed + exits.", source="Engine flows (PPL-02)")],
               evidence=[ev("PPL-02"), ev("G-REDEP")], limitations=["Counts of roles and people; nobody is named or selected by the model."],
               follow_ups=["How many people are redeployed?", "What if redeployment is 30%?", "How many employees change manager?"])


def redeployment(p):
    s = S(p)
    pe = s["people"]
    ri = pe["redeploy_info"]
    return out(f"{n(pe['redeployed'])} of {n(pe['displaced'])} displaced managers ({pct(pe['redeployed'] / pe['displaced'])}) are redeployed; the matching limit "
               f"(same country and job family) allows up to {n(ri['max_feasible'])}.",
               numbers=[num("Redeployed", pe["redeployed"], "people"), num("Max feasible", ri["max_feasible"], "people", ref="PPL-02")],
               visuals=[viz.spec("bar", "Redeployment: plan vs matching limit", dict(x=["Displaced", "Redeployed", "Max feasible"], y=[pe["displaced"], pe["redeployed"], ri["max_feasible"]]),
                                 units="people", source="PPL-02 transport LP")],
               evidence=[ev("PPL-02"), ev("G-REDEP")], assumptions=["Redeployment rate is a scenario parameter (redeploy_rate)."],
               follow_ups=["What if redeployment is 30%?", "Show workforce movement"])


def reassigned(p):
    s = S(p)
    pe = s["people"]
    return out(f"{n(pe['reassigned'])} employees ({pct(pe['reassigned'] / s['baseline']['employees'])} of the in-scope workforce) get a new manager.",
               numbers=[num("Reassigned", pe["reassigned"], "people")], visuals=[movement(p)["visuals"][0]],
               consequences=["Manager change is a disruption and continuity risk the COO flagged."], evidence=[ev("PPL-02")],
               follow_ups=["What does the COO want?", "Show workforce movement"])


def exits(p):
    s = S(p)
    pe = s["people"]
    u = sorted(s["units"], key=lambda r: -r["exits"])
    return out(f"{n(pe['exits'])} people leave: {n(pe['voluntary_exits'])} voluntary, {n(pe['involuntary_exits'])} involuntary. Most exits are in {u[0]['unit']} ({n(u[0]['exits'])}).",
               visuals=[viz.spec("stacked", "Displaced roles by unit: exits vs redeployed", dict(x=[r["unit"] for r in u], series=[
                   dict(name="Exits", y=[r["exits"] for r in u]), dict(name="Redeployed", y=[r["redeployed"] for r in u])]), units="people", source="Engine unit table")],
               evidence=[ev("PPL-02")], follow_ups=["How many people are redeployed?", "What legal notices are required?"])


# ============================================================================ H. five strategies
CRIT = {
    "npv": ("npv_engine", "5-year NPV", max, money), "net_2027": ("net_2027", "2027 net benefit", max, money),
    "exits": ("involuntary", "involuntary exits", min, n), "risk": ("risk_index", "risk index", min, n),
    "cost": ("mgr_cost_reduction_pct", "manager cost reduction", max, pct), "buffer": ("buffer_weeks", "deadline buffer", max, lambda v: f"{v} weeks"),
    "one_time": ("one_time", "one-time cost", min, money), "redeployed": ("redeployed", "people redeployed", max, n),
}


def strategy_compare(p):
    opts = kb.options()
    x = [opt_name(o["key"]) for o in opts]
    return out("Five fully-run strategies. None is chosen automatically: the ranking depends on the weights leadership puts on value, risk, people and timing.",
               findings=[f"{opt_name(o['key'])}: NPV {money(o['npv_engine'])}, involuntary exits {n(o['involuntary'])}, risk {o['risk_index']}, buffer {o['buffer_weeks']} wks, "
                         f"mandates " + "/".join(o[m] for m in ["M1", "M2", "M3", "M4", "M5"]) for o in opts],
               visuals=[viz.spec("grouped", "5-year NPV and 2027 net by strategy", dict(x=x, series=[dict(name="5-yr NPV", y=[round(o["npv_engine"]) for o in opts]),
                                                                                             dict(name="2027 net", y=[round(o["net_2027"]) for o in opts])]), units="USD",
                                 source="outputs/strategy_reconciliation.json"),
                        viz.spec("bar", "Involuntary exits by strategy", dict(x=x, y=[o["involuntary"] for o in opts]), units="people", source="outputs/strategy_reconciliation.json"),
                        mandate_matrix(p)["visuals"][0]],
               evidence=[ev("FIN-08"), ev("DQ-01")], limitations=["Strategies share one baseline and register; differences come only from their overrides."],
               follow_ups=["Which strategy has the highest NPV?", "Which strategy has the fewest exits?", "What do you recommend and why?"])


def strategy_detail(p):
    k = (p.get("option") or "C").upper()
    o = kb.option(k)
    st = kb.strategies()[k]
    return out(f"Option {k} — {o['name']} ({st['stance']}): manager cost −{pct(o['mgr_cost_reduction_pct'])}, 5-yr NPV {money(o['npv_engine'])}, "
               f"{n(o['exits'])} exits ({n(o['involuntary'])} involuntary), {n(o['redeployed'])} redeployed, risk index {o['risk_index']}.",
               findings=[f"Design: {st['design']}", "Mandates: " + ", ".join(f"{m} {o[m]}" for m in ["M1", "M2", "M3", "M4", "M5"]),
                         f"Payback {o['payback']}; exits complete {o['exits_complete']} (buffer {o['buffer_weeks']} weeks)"],
               visuals=[viz.kpi([dict(label="NPV 5y", value=money(o["npv_engine"]), cls="DERIVED"), dict(label="Involuntary exits", value=n(o["involuntary"]), cls="DERIVED"),
                                 dict(label="Risk index", value=str(o["risk_index"]), cls="DERIVED"), dict(label="Buffer", value=f"{o['buffer_weeks']} wks", cls="DERIVED")], f"Option {k}")],
               evidence=[ev("FIN-08"), ev("DQ-02")], assumptions=[f"Overrides: {o['overrides']}"],
               follow_ups=[f"Compare option {k} with option {'A' if k != 'A' else 'C'}", "Compare the five strategies", "What do you recommend and why?"],
               scenario=f"option {k} ({o['scenario_id']})")


def strategy_best(p):
    c = p.get("criterion") or "npv"
    key, label, fn, fmt = CRIT[c]
    opts = [o for o in kb.options() if o.get(key) is not None]
    best = fn(opts, key=lambda o: o[key])
    return out(f"On {label} alone, option {best['key']} ({best['name']}) is best at {fmt(best[key])}. This is one criterion; it is not a recommendation.",
               findings=[f"{opt_name(o['key'])}: {fmt(o[key])}" for o in opts],
               visuals=[viz.spec("bar", f"{label.capitalize()} by strategy", dict(x=[opt_name(o["key"]) for o in opts], y=[o[key] for o in opts]), source="outputs/strategy_reconciliation.json")],
               reasoning=["Single-criterion ranking; the multi-criteria view depends on weights."],
               follow_ups=["Compare the five strategies", "How do the rankings change with different weights?", "What do you recommend and why?"])


def strategy_pair(p):
    a, b = (p.get("options") or ["A", "C"])[:2]
    oa, ob = kb.option(a), kb.option(b)
    rows = [("5-yr NPV", money(oa["npv_engine"]), money(ob["npv_engine"])), ("2027 net", money(oa["net_2027"]), money(ob["net_2027"])),
            ("Manager cost cut", pct(oa["mgr_cost_reduction_pct"]), pct(ob["mgr_cost_reduction_pct"])), ("Involuntary exits", n(oa["involuntary"]), n(ob["involuntary"])),
            ("Redeployed", n(oa["redeployed"]), n(ob["redeployed"])), ("Risk index", oa["risk_index"], ob["risk_index"]), ("IRM manager cut", pct(oa["irm_cut"]), pct(ob["irm_cut"])),
            ("M2", oa["M2"], ob["M2"]), ("M5", oa["M5"], ob["M5"])]
    d_npv = oa["npv_engine"] - ob["npv_engine"]
    d_inv = oa["involuntary"] - ob["involuntary"]
    return out(f"Option {a} vs {b}: {a} has {money(abs(d_npv))} {'more' if d_npv > 0 else 'less'} 5-yr NPV and {n(abs(d_inv))} {'more' if d_inv > 0 else 'fewer'} involuntary exits.",
               findings=[f"{r[0]}: {a} {r[1]} · {b} {r[2]}" for r in rows],
               visuals=[viz.spec("table", f"Option {a} vs option {b}", dict(columns=["Measure", f"{a} {oa['name']}", f"{b} {ob['name']}"], rows=[list(r) for r in rows]),
                                 source="outputs/strategy_reconciliation.json")],
               evidence=[dict(id="RECON", label="outputs/strategy_reconciliation.json: five full engine runs on one baseline and register", tag="DERIVED")], limitations=["Both options share one baseline and register; differences come only from their scenario overrides."],
               follow_ups=["What do you recommend and why?", f"Tell me about option {a}", f"Tell me about option {b}"])


def strategy_radar(p):
    opts = kb.options()
    axes = ["NPV", "2027 net", "Fewer exits", "Lower risk", "Redeployment", "Buffer"]
    keys = [("npv_engine", 1), ("net_2027", 1), ("involuntary", -1), ("risk_index", -1), ("redeployed", 1), ("buffer_weeks", 1)]
    series = []
    for o in opts:
        r = []
        for k, sgn in keys:
            vals = [x[k] for x in opts]
            lo, hi = min(vals), max(vals)
            v = 0.5 if hi == lo else (o[k] - lo) / (hi - lo)
            r.append(round(v if sgn > 0 else 1 - v, 3))
        series.append(dict(name=opt_name(o["key"]), r=r))
    return out("Normalised profile of the five strategies (0 = worst of the five, 1 = best on each axis). A larger area is not a recommendation; axes are unweighted.",
               visuals=[viz.spec("radar", "Strategy profiles (min-max normalised)", dict(axes=axes, series=series), source="outputs/strategy_reconciliation.json",
                                 explanation="Each axis rescaled across the five options; direction set so outward = better.")],
               evidence=[dict(id="RECON", label="outputs/strategy_reconciliation.json: five full engine runs on one baseline and register", tag="DERIVED")], limitations=["Min-max scaling exaggerates small differences; read the table values for magnitude."],
               follow_ups=["How do the rankings change with different weights?", "Show the NPV vs risk trade-off"])


def strategy_frontier(p):
    opts = kb.options()
    pts = [dict(label=opt_name(o["key"]), x=o["involuntary"], y=round(o["npv_engine"])) for o in opts]
    return out("Trade-off between value and people impact: A and D sit at high NPV and more exits; B has the fewest exits and the lowest NPV; C sits between them.",
               visuals=[viz.spec("scatter", "5-yr NPV vs involuntary exits", dict(points=pts, xlab="Involuntary exits", ylab="5-yr NPV (USD)"), source="outputs/strategy_reconciliation.json",
                                 explanation="Up-left is better on both axes.")],
               evidence=[dict(id="RECON", label="outputs/strategy_reconciliation.json: five full engine runs on one baseline and register", tag="DERIVED")], limitations=["Two criteria only; risk, timing and mandates are not on this chart."],
               follow_ups=["What do you recommend and why?", "Compare option A with option C"])


def strategy_weights(p):
    rk = kb.reconciliation()["rankings"]
    rows = [[w] + [v["scores"].get(k) for k in OPT_KEYS] + [v["recommended"]] for w, v in rk.items()]
    return out("The top-ranked option changes with the weights: " + "; ".join(f"{w} → {v['recommended']}" for w, v in rk.items()) +
               ". Option E has no score because it fails the deadline (M5).",
               visuals=[viz.spec("heatmap", "Weighted score by weight set", dict(x=OPT_KEYS, y=list(rk), z=[[v["scores"].get(k) for k in OPT_KEYS] for v in rk.values()]),
                                 units="score 0–1", source="DQ-01 weighted option score")],
               evidence=[ev("DQ-01")], limitations=["Weights are leadership judgement; the model does not choose them."],
               follow_ups=["What do you recommend and why?", "Compare the five strategies"])


def recommendation(p):
    pr = kb.proposal()
    rk = kb.reconciliation()["rankings"]
    default = next(iter(rk.values()))["recommended"]
    return out(f"The candidate's memo proposes option {pr['option']} ({pr['name']}) — {pr['status']}. Under the default weights the model ranks option {default} first; "
               f"the proposal is a judgement, not the model's output. {pr['price']}.",
               findings=pr["why"] + [f"Condition: {pr['condition']}", f"Fallback: {pr['fallback']}"],
               reasoning=[pr["basis"]], visuals=[strategy_frontier(p)["visuals"][0]],
               evidence=[ev("DQ-01"), dict(id="memo", label="docs/DECISION_MEMO.md", tag="JUDGEMENT")],
               limitations=["The Operating Committee decides; the Copilot never selects a strategy automatically."], confidence="medium",
               follow_ups=["Compare option A with option C", "How do the rankings change with different weights?", "What would the CFO push back on?"])


# ============================================================================ I. assignment & method
def assumptions_overview(p):
    reg = kb.register()
    from collections import Counter
    c = Counter(r["provenance"] for r in reg)
    tag = (p.get("tag") or "").upper()
    rows = [r for r in reg if not tag or r["provenance"] == tag]
    return out(f"The register holds {len(reg)} items: " + ", ".join(f"{v} {k}" for k, v in c.items()) + ". GIVEN and RESEARCHED values are never overwritten; ASSUMED values can be changed in a scenario.",
               visuals=[viz.spec("bar", "Register items by provenance", dict(x=list(c), y=list(c.values())), units="items", source="assumption register"),
                        viz.spec("table", f"{tag or 'All'} items", dict(columns=["ID", "Name", "Value", "Class", "Source"], rows=[[r["id"], r["name"], str(r["value"]), r["provenance"], str(r.get("source", ""))[:60]] for r in rows][:40]),
                                 source="outputs/assumption_register.csv")],
               evidence=[dict(id="REGISTER", label="outputs/assumption_register.csv", tag="DERIVED")],
               limitations=["Changing an ASSUMED value in a scenario never edits the register itself."],
               follow_ups=["Which assumptions drive the result most?", "Which facts are unresolved?", "What is G-COMPX?"])


def assumption_detail(p):
    r = kb.register_item(p.get("id") or "")
    if not r:
        return out(f"I couldn't find register item '{p.get('id')}'.", follow_ups=["List the assumptions"], confidence="low")
    return out(f"{r['id']} — {r['name']} = {r['value']} {r.get('unit') or ''} ({r['provenance']}). Source: {r.get('source') or 'n/a'}.",
               findings=[f"Sensitivity: {r.get('sensitivity')}", f"Editable in scenarios: {r.get('editable')}"] + ([f"Range {r.get('min')}–{r.get('max')}"] if r.get("min") is not None else []),
               evidence=[ev(r["id"])], follow_ups=["Which assumptions drive the result most?", "List the assumptions"])


def facts_unresolved(p):
    fs = [f for f in kb.facts() if f["provenance"] == "UNRESOLVED"]
    return out(f"{len(fs)} public facts are unresolved; the model uses a labelled assumption in each case and never infers a source.",
               findings=[f"{f['fact_id']}: {f['claim'][:140]}" for f in fs],
               visuals=[viz.spec("table", "Unresolved facts", dict(columns=["ID", "Topic", "Claim"], rows=[[f["fact_id"], f["topic"], f["claim"][:120]] for f in fs]), source="evidence base")],
               evidence=[ev(f["fact_id"]) for f in fs], follow_ups=["What public evidence is used?", "List the assumptions"])


def facts_overview(p):
    fs = kb.facts()
    from collections import Counter
    c = Counter(f["status"] for f in fs)
    q = (p.get("q") or "").lower()
    words = [w for w in q.split() if len(w) > 3]
    hits = sorted(fs, key=lambda f: -sum(w in (f["claim"] + " " + f["topic"]).lower() for w in words))[:5] if words else fs[:8]
    return out(f"The evidence base has {len(fs)} facts: " + ", ".join(f"{v} {k}" for k, v in c.items()) + ". Each verified fact has a public source; unresolved ones are labelled.",
               findings=[f"{f['fact_id']} [{f['status']}]: {f['claim'][:130]}" for f in hits],
               evidence=[ev(f["fact_id"]) for f in hits], follow_ups=["Which facts are unresolved?", "List the assumptions"])


def model_explain(p):
    return out("The engine is deterministic and seeded: synthetic baseline → MILP manager counts per unit → future org graph → redeployment LP → finance, fairness, legal, feasibility → Monte Carlo.",
               findings=["Baseline: seeded synthetic tree calibrated to case spans/layers and public headcount.",
                         "Design: MILP (HiGHS) picks manager counts per unit to meet spans, layers and the cost target.",
                         "People: transport LP redeploys within country and job family; exits otherwise.",
                         f"Finance: {sum(1 for c in kb.calcs() if c['id'].startswith('FIN'))} registered calculations; Monte Carlo for ranges.",
                         "Copilot: deterministic functions answer; an optional local model may only rephrase, under a numeric guard."],
               visuals=[viz.spec("table", "Calculation registry", dict(columns=["ID", "Name", "Formula"], rows=[[c["id"], c["name"], c["formula"][:90]] for c in kb.calcs()]), source="calc_registry")],
               evidence=[ev("ORG-05"), ev("PPL-02"), ev("FIN-08")], follow_ups=["How is the NPV calculated?", "Is the data real?", "How does the Copilot work?"])


# Plain-language glossary. Definitions are fixed text; "in this plan" figures are read from the engine at answer time.
GLOSSARY = {
    "npv": ("NPV", "Net present value: the value today of five years of future savings minus costs, after discounting later money because a dollar later is worth less than a dollar now.",
            lambda s: f"In this plan the 5-year NPV is {money(s['finance']['npv_5yr'])} at a {s['params'].get('discount_rate', 0):.0%} discount rate (FIN-08).", "How is the NPV calculated?"),
    "run-rate": ("Run-rate", "The annual saving the bank is making once a change is fully in place: the December 2027 monthly saving times 12.",
                 lambda s: f"Cash run-rate in December 2027: {money(s['finance']['run_rate_cash_dec2027'])} a year.", "Show the savings bridge"),
    "cost avoidance": ("Cost avoidance", "Spending that no longer has to happen, such as hiring that is not needed. It is real value but not a cut in today's costs, so it is never added to cash savings.",
                       lambda s: f"Cost avoidance run-rate: {money(s['finance']['run_rate_avoidance_dec2027'])} a year, shown separately from cash.", "Show the savings bridge"),
    "one-time cost": ("One-time cost", "What it costs once to make the change: severance, retention, redeployment and programme costs.",
                      lambda s: f"One-time cost: {money(s['finance']['one_time_cost'])}, of which severance {money(s['finance']['severance'])}.", "What are the one-time costs?"),
    "severance": ("Severance", "Pay given to an employee whose job is removed. The plan's formula is an assumption (A-FIN-03) because the bank's severance plan is not public.",
                  lambda s: f"Severance in this plan: {money(s['finance']['severance'])}.", "What if severance is 25% higher?"),
    "payback": ("Payback", "The month when cumulative savings first exceed the one-time cost.",
                lambda s: f"Payback month: {s['finance']['payback_month']}.", "What is the 2027 saving?"),
    "span": ("Span of control", "The number of people who report directly to one manager.",
             lambda s: f"Average span after the redesign: {s['future']['avg_span']:.2f}.", "What is the average span?"),
    "layer": ("Layer", "How many reporting steps a person is from the CEO. The CEO is layer 1; their direct reports are layer 2, and so on. Mandate M1 says no one below layer 7.",
              lambda s: f"Deepest layer after the redesign: {s['future']['max_layer']}.", "Explain M1"),
    "monte carlo": ("Monte Carlo", "Running the model many times with inputs drawn at random from their stated ranges, to see how wide the results could be. Here: 600 runs, seed 7.", None, "What is the NPV range?"),
    "p10 p90": ("P10 and P90", "The range from a Monte Carlo run: 10% of runs came out below P10 and 10% above P90. It shows the spread implied by the assumption ranges, not a statistical confidence interval.", None, "What is the NPV range?"),
    "tornado": ("Tornado chart", "A chart that moves one assumption at a time across its range and ranks which one changes the answer most.", None, "Explain the tornado chart"),
    "milp": ("MILP (optimiser)", "Mixed-integer linear programming: a solver that finds the cheapest whole-number manager counts per unit that still meet every target.", None, "Explain the model"),
    "redeployment": ("Redeployment", "Moving a manager whose role is removed into another open role instead of an exit.",
                     lambda s: f"Redeployed in this plan: {s['people']['redeployed']:,} of {s['people']['displaced']:,} displaced.", "How many displaced managers are redeployed?"),
    "warn": ("WARN", "The US Worker Adjustment and Retraining Notification Act: 60 days' notice before a large layoff at one site (F21). California and New York have their own versions.", None, "How many WARN notices?"),
    "owbpa": ("OWBPA", "The Older Workers Benefit Protection Act: workers aged 40+ asked to sign a release in a group programme get 45 days to consider and 7 to revoke, plus age information about who was selected (F23).", None, "What is OWBPA?"),
    "four-fifths rule": ("Four-fifths rule", "A screening test for adverse impact: if one group is selected at less than 80% of the rate of the most-selected group, it is flagged for review (F24).", None, "Is it fair?"),
    "eeo-1": ("EEO-1", "A US government report by job category, sex and race for employers with 100+ staff. US staff only; no age, pay or contingent workers (F29).", None, "Which facts are unresolved?"),
    "exception": ("Exception", "A named, OC-approved case where a unit may miss a target, for example Risk keeping smaller teams (EX-01) or CIB (EX-03).", None, "What are the exceptions?"),
    "synthetic data": ("Synthetic data", "Made-up employee records built to match public totals and the case's figures. Not real people and not real bank data.", None, "Is the data real?"),
    "contingent worker": ("Contingent worker", "A contractor or temporary worker outside the HR system. Some are directed by employee managers, which adds hidden span.", None, "What is the span including contingent workers?"),
    "operating committee": ("Operating Committee (OC)", "The CEO and the 14 senior executives who run the bank (F05). They decide the plan; the model does not.", None, "Who are the stakeholders?"),
    "mandate": ("Mandate", "One of the board's five targets, M1 to M5.", None, "What are the mandates?"),
    "efficiency ratio": ("Efficiency ratio", "Noninterest expense divided by revenue. Lower is better. Q3 2026: 63% (F10).", None, "What is the efficiency ratio?"),
    "irm": ("IRM", "Independent Risk Management, led by the Chief Risk Officer.", None, "Can IRM keep spans of 6 and stay within 7 layers?"),
    "cib": ("CIB", "Corporate and Investment Banking.", None, "Which strategy cuts IRM the least?"),
    "cbl": ("CBL", "Consumer Banking and Lending, the largest segment (branches and consumer lending).", None, "Which units are cut most?"),
    "wim": ("WIM", "Wealth and Investment Management.", None, "Which units are cut most?"),
    "roi": ("ROI", "Return on investment: the net benefit compared with what was spent to get it.", None, "What is the 2027 saving?"),
}
GLOSSARY_ALIASES = {"net present value": "npv", "run rate": "run-rate", "avoidance": "cost avoidance", "one time cost": "one-time cost", "transition cost": "one-time cost",
                    "span of control": "span", "spans": "span", "layers": "layer", "monte-carlo": "monte carlo", "p10": "p10 p90", "p90": "p10 p90",
                    "p10-p90": "p10 p90", "p10/p90": "p10 p90", "tornado chart": "tornado", "optimiser": "milp", "optimizer": "milp", "redeploy": "redeployment",
                    "warn act": "warn", "4/5 rule": "four-fifths rule", "80% rule": "four-fifths rule", "adverse impact": "four-fifths rule", "eeo1": "eeo-1",
                    "exceptions": "exception", "synthetic": "synthetic data", "contingent": "contingent worker", "contingent workers": "contingent worker",
                    "contractors": "contingent worker", "oc": "operating committee", "mandates": "mandate", "return on investment": "roi"}


def glossary_key(term: str):
    t = " ".join((term or "").lower().replace("?", " ").split())
    t = t[4:] if t.startswith("the ") else t
    return t if t in GLOSSARY else GLOSSARY_ALIASES.get(t)


def glossary(p):
    """Plain-language meaning of a term, with this plan's figure where the engine has one."""
    k = None
    q = " " + " ".join((p.get("q") or "").lower().replace("?", " ").split()) + " "
    if q.strip():  # the term actually asked about wins over the catalogue entry's default
        names = sorted(list(GLOSSARY) + list(GLOSSARY_ALIASES), key=len, reverse=True)
        hit = next((n for n in names if f" {n} " in q), None)
        k = glossary_key(hit) if hit else None
    k = k or glossary_key(p.get("term", "")) or "npv"
    name, meaning, val, follow = GLOSSARY[k]
    figs = []
    if val:
        try:
            figs = [val(S(p))]
        except Exception:
            figs = []
    return out(f"{name}: {meaning}", findings=figs, reasoning=["Definitions are plain-language explanations; figures come from the engine for the scenario in context."],
               follow_ups=[follow, "Explain the model"], confidence="high")


def calc_registry(p):
    """What the calculation registry is: every formula the engine uses, with its code location and test."""
    cs = kb.calcs()
    from collections import Counter
    groups = Counter(c["id"].split("-")[0] for c in cs)
    names = {"FIN": "finance", "ORG": "organisation (layers, spans)", "AI": "AI economics", "DQ": "decision quality and timeline",
             "ML": "machine learning", "FAIR": "fairness", "PPL": "people movement"}
    return out(f"The calculation registry is the list of every formula the engine uses: {len(cs)} calculations. Each has an ID (for example ORG-03), "
               "the formula in plain notation, its inputs, the Python function that computes it, and the test that checks it.",
               findings=[f"{k}: {v} calculations ({names.get(k, k)})" for k, v in groups.most_common()],
               reasoning=["Every number the Copilot or a page shows is either a researched or given input (fact base, assumption register) or a DERIVED value; "
                          "DERIVED values trace to a calculation ID here, so anyone can check the formula, the code and its test.",
                          "It is shown in full on the Evidence & Research page."],
               numbers=[num("Calculations", len(cs), "", "DERIVED", "calc_registry")],
               visuals=[viz.spec("table", "Calculation registry", dict(columns=["ID", "Name", "Formula", "Function", "Test"],
                                 rows=[[c["id"], c["name"], c["formula"][:90], c["function"], c["test"]] for c in cs]), source="calc_registry")],
               evidence=[ev(c["id"]) for c in cs[:3]], follow_ups=["How is the NPV calculated?", "Explain the model", "How is manager cost reduction calculated?"])


def datamap_explain(p):
    """The Data Map: every data family the platform uses, with real record counts."""
    from .. import consequences as CQ
    d = CQ.datamap()
    fams = d["families"]
    rows = [[f["source"], f["family"], f["records"], f["unit"], f["why"]] for f in fams]
    return out("The Data Map counts every data family the platform touches: "
               + ", ".join(f"{k.lower()} {v:,}" for k, v in d["totals"].items()) + " records. " + d["note"],
               findings=[f"{f['source']}: {f['records']:,} {f['unit']} ({f['family'].lower()}; {f['why']})" for f in fams[:8]],
               reasoning=["The synthetic HR roster is the workforce the engine flattens; contingent workers show hidden spans; public HR datasets are used only for calibration and ML.",
                          "Downloaded filings are optional local copies (scripts/fetch_public.py); the cited facts themselves are in the fact base, whatever that count shows.",
                          "Pipeline: " + " -> ".join(d["pipeline"]) + "."],
               numbers=[num(k + " records", v, "records", "DERIVED", "datamap") for k, v in d["totals"].items()],
               visuals=[viz.spec("table", "Data sources", dict(columns=["Source", "Type", "Records", "Unit", "Why"], rows=rows), source="consequences.datamap")],
               evidence=[ev("F01")], limitations=["No live bank system is connected; all records are synthetic or public."],
               follow_ups=["Is the data real?", "What is the calibration table?", "Which facts are unresolved?"])


def calibration_overview(p):
    """The calibration table: the synthetic bank against every public or case-given target."""
    import pandas as pd
    from pathlib import Path
    path = Path(__file__).resolve().parents[2] / "outputs" / "calibration_table.csv"
    if not path.exists():
        return out("The calibration table has not been generated yet. Run `python -m simplify.cli calibrate`.", confidence="low")
    t = pd.read_csv(path)
    ok = int(t["within_tolerance"].astype(str).str.lower().eq("true").sum())
    fmt = lambda v: f"{v:,.0f}" if abs(v) >= 100 else (f"{v:.1%}" if abs(v) < 1 else f"{v:.2f}")
    return out(f"The calibration table checks the synthetic bank against {len(t)} targets from public filings and the case; {ok} of {len(t)} are within tolerance.",
               findings=[f"{r.metric}: target {fmt(r.target)}, simulated {fmt(r.simulated)} ({r.source})" for r in t.head(6).itertuples()],
               reasoning=["The workforce is synthetic (seed 2027). Calibration is what makes it a bank with the same shape as the real one, not the real bank."],
               numbers=[num("Targets within tolerance", ok, f"of {len(t)}", "DERIVED", "calibration_table")],
               visuals=[viz.spec("table", "Calibration table", dict(columns=["Metric", "Target", "Simulated", "Source", "Within tolerance"],
                                 rows=[[r.metric, fmt(r.target), fmt(r.simulated), r.source, "yes" if str(r.within_tolerance).lower() == "true" else "no"] for r in t.itertuples()]),
                                 source="outputs/calibration_table.csv")],
               evidence=[ev("F01"), ev("F14")], follow_ups=["Is the data real?", "Explain the model", "Which facts are unresolved?"])


def calc_explain(p):
    c = kb.calc(p.get("id") or "FIN-08")
    return out(f"{c['id']} {c['name']}: {c['formula']}", findings=[f"Inputs: {c['inputs']}", f"Function: {c['function']}", f"Test: {c['test']}"],
               evidence=[ev(c["id"])], follow_ups=["Explain the model", "List the assumptions"])


def data_honesty(p):
    return out("No. All employee records are synthetic (seed 2027), calibrated to public Wells Fargo facts and the case's given figures. No real employee or bank system data is used.",
               findings=["Public evidence: SEC filings and public statements (evidence base, VERIFIED with URL).", "Case facts: GIVEN in the register.",
                         "Connectors in the app are simulated and labelled."],
               evidence=[ev("F01"), ev("R-HC")], limitations=[SYN], follow_ups=["Which facts are unresolved?", "Explain the model"])


def copilot_explain(p):
    return out("This Copilot is deterministic-first: it routes your question to a registered function, computes with the engine, then shows evidence, assumptions and charts. "
               "An optional local Qwen model may only rephrase the direct answer; a numeric guard discards any text with numbers the tools did not produce.",
               findings=["Router: normalisation, synonyms, TF-IDF over a catalogue of canonical questions and paraphrases, entity extraction, context for follow-ups.",
                         "If the language model is down, nothing else changes: answers, charts and evidence come from the deterministic layer.",
                         "The Copilot never ranks or selects individuals and never makes employment decisions."],
               limitations=["Questions outside the catalogue's domain are declined rather than guessed."],
               follow_ups=["What can you answer?", "Explain the model", "Is the data real?"])


def exec_summary(p):
    s = S(p)
    f = s["finance"]
    pe = s["people"]
    comp = {c["id"]: c["status"] for c in s["compliance"]}
    return out(f"Reference plan (option C): manager cost −{pct(s['manager_cost']['reduction_pct'])}, average span {s['baseline']['avg_span']:.2f} → {s['future']['avg_span']:.2f}, "
               f"max layer {s['baseline']['max_layer']} → {s['future']['max_layer']}; {n(pe['exits'])} exits and {n(pe['redeployed'])} redeployed; 2027 net {money(f['in_year_2027_net'])}, "
               f"5-yr NPV {money(f['npv_5yr'])}. Mandates: " + ", ".join(f"{k} {v}" for k, v in comp.items()) + ".",
               visuals=[kpi_mandates(s["compliance"]), viz.kpi([dict(label="Manager cost", value=f"−{pct(s['manager_cost']['reduction_pct'])}", cls="DERIVED"),
                                                                dict(label="Avg span", value=f"{s['future']['avg_span']:.2f}", cls="DERIVED"),
                                                                dict(label="2027 net", value=money(f["in_year_2027_net"]), cls="DERIVED"),
                                                                dict(label="NPV 5y", value=money(f["npv_5yr"]), cls="DERIVED")], "Headline")],
               evidence=[ev("FIN-10"), ev("ORG-03"), ev("FIN-08")], follow_ups=["Are all five mandates met?", "What are the main risks?", "What do you recommend and why?"])


FUNCTIONS = {k: v for k, v in globals().items() if callable(v) and not k.startswith("_") and k not in
             ("money", "pct", "n", "num", "ev", "out", "S", "scen_label", "opt_name", "kpi_mandates", "span_hist_viz", "timeline_viz", "annotations")
             and getattr(v, "__module__", "") == __name__}
