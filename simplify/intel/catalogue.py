"""Machine-readable question catalogue for the Decision Copilot.

Each entry: id, category, canonical question, paraphrases, entities, metrics, data sources, deterministic function,
parameters, output schema, primary visualisation, evidence ids, limitations, follow-ups and test cases.
The router matches questions against canonical + paraphrase text; the golden evaluation (tests/test_copilot.py,
qa/copilot_eval.py) uses the paraphrases as test cases, so every paraphrase must route back to its own entry
(or to an entry with the same function and parameters).

Export: python -m simplify.intel.catalogue  ->  outputs/copilot_catalogue.json
"""
from __future__ import annotations

import json
import os

CATEGORIES = {
    "A": "Mandates", "B": "Workforce", "C": "Layers & structure", "D": "CFO & finance", "E": "Stakeholders",
    "F": "Risk & governance", "G": "Workforce movement", "H": "Five strategies", "I": "Assignment & method",
}

# function -> (metrics, data sources, evidence ids, limitations, visualisation)
META = {
    "mandates_status": ("M1-M5 status", "engine compliance", ["ORG-01", "ORG-02", "ORG-03", "FIN-10", "DQ-02"], "M2 exceptions need OC approval", "kpi+table"),
    "mandate_explain": ("mandate value baseline vs future", "engine summary", ["ORG-01", "ORG-02", "ORG-03", "FIN-10", "DQ-02"], "measurement definition is the model's", "grouped/timeline"),
    "mandate_matrix": ("status by option x mandate", "strategy reconciliation", ["DQ-02"], "conditional statuses depend on approvals", "heatmap"),
    "mandate_hardest": ("options not passing each mandate", "strategy reconciliation", ["DQ-02"], "task durations assumed", "bar"),
    "mandate_conflict": ("layer capacity vs unit size", "ORG-04, unit table", ["ORG-04", "G-IRM"], "uniform-span capacity bound", "bar"),
    "headcount": ("employees, managers, contingent", "synthetic baseline, engine", ["F01", "R-HC", "G-MGR"], "synthetic workforce", "kpi+hbar"),
    "unit_sizes": ("headcount and managers by unit", "engine unit table", ["ORG-05", "U03"], "unit sizes modelled", "grouped"),
    "manager_ratio": ("manager share", "engine baseline, register", ["G-MGR"], "synthetic workforce", "kpi"),
    "title_pyramid": ("employees by corporate title", "synthetic baseline", ["G-OFF", "G-OFFMGR", "U04"], "titles synthetic", "hbar"),
    "contractors": ("contingent workers", "engine contingent", ["G-CONT"], "case share applied", "kpi"),
    "span_stats": ("average span, buckets, below 6", "engine baseline", ["G-SPAN", "ORG-02", "ORG-03"], "synthetic workforce", "grouped+bar"),
    "span_by_unit": ("average span by unit", "baseline + unit table", ["ORG-02", "ORG-05"], "synthetic workforce", "grouped"),
    "tenure_age": ("tenure, share 40+", "synthetic baseline", ["F23"], "synthetic; never a selection input", "histogram"),
    "country_mix": ("headcount by country", "synthetic baseline", ["U02"], "country split unresolved publicly", "bar"),
    "layer_stats": ("median/max layer, share below 7", "engine baseline", ["G-LAYER", "ORG-01"], "synthetic workforce", "grouped"),
    "deepest_units": ("share below layer 7 by unit", "synthetic baseline", ["ORG-01"], "synthetic workforce", "heatmap"),
    "unit_flatten": ("managers before/after by unit", "engine unit table", ["ORG-05"], "roles, not people", "hbar/bar"),
    "layer_capacity_q": ("max people for span and layers", "ORG-04", ["ORG-04"], "uniform-span bound", "none"),
    "cfo_14000": ("25% of alternative denominators", "register, engine, synthetic titles", ["D-OFFICERS", "G-OFF", "G-OFFMGR", "FIN-10"], "CFO's denominator not stated", "bar"),
    "manager_cost": ("manager cost baseline/future", "engine finance", ["FIN-10", "G-COMPX"], "pay multiple assumed", "kpi"),
    "savings_bridge": ("bridge items by category", "engine bridge", ["FIN-01", "FIN-03", "FIN-04", "FIN-05"], "run-rate is not in-year", "waterfall"),
    "transition_costs": ("one-time, severance, retention", "engine finance", ["FIN-05", "FIN-06", "FIN-07", "U07"], "severance terms unresolved", "bar"),
    "cash_timeline": ("monthly and cumulative net", "engine cash flow", ["FIN-09"], "exit timing assumed", "line"),
    "npv_range": ("NPV P10/P50/P90", "Monte Carlo", ["FIN-08", "FIN-11"], "ranges are assumptions", "histogram"),
    "drivers": ("NPV swing by driver", "engine tornado", ["FIN-08"], "one-at-a-time sensitivity", "tornado"),
    "ai_capacity": ("capacity value vs cash", "engine AI", ["AI-02", "FIN-03", "AI-04"], "adoption assumed", "bar"),
    "savings_2027": ("2027 net, run-rate, payback", "engine finance", ["FIN-01", "FIN-09"], "in-year depends on timing", "line"),
    "whatif_delay": ("before/after with delay", "scenario engine (not saved)", ["DQ-02", "FIN-09"], "what-if only", "table"),
    "whatif_param": ("before/after with parameter", "scenario engine (not saved)", ["FIN-08"], "what-if only", "table"),
    "stakeholder": ("stated position + rule-based stance", "case positions, engine", [], "judgement, not consensus", "heatmap"),
    "stakeholder_matrix": ("stance by option", "rules over engine outputs", [], "judgement", "heatmap"),
    "pushback": ("challenge library", "candidate judgement", [], "anticipated challenges", "kpi"),
    "cro_irm": ("IRM capacity vs span cap", "ORG-04, unit table", ["ORG-04", "G-IRM"], "uniform-span bound", "bar"),
    "exceptions": ("exception register", "decisions.EXCEPTIONS", [], "the model cannot approve", "table"),
    "risks": ("risk register", "engine risk rules", [], "rule-based levels", "table"),
    "fairness": ("impact ratios, Fisher p", "engine fairness", ["FAIR-01", "FAIR-02", "F24"], "group-level screen only", "hbar"),
    "legal": ("notice exposure", "engine legal", ["F21", "F23", "F25", "F26", "U06"], "not legal advice", "kpi"),
    "feasibility": ("critical path, buffer", "engine feasibility", ["DQ-02"], "durations assumed", "timeline"),
    "governance": ("KPIs, triggers", "decisions.governance", [], "humans decide", "table"),
    "attrition": ("extra regretted departures", "engine attrition", ["PPL-01", "G-ATT-X"], "multiplier assumed", "line"),
    "movement": ("displaced/redeployed/exits", "engine flows", ["PPL-02"], "counts, no individuals", "sankey"),
    "redeployment": ("redeployed vs max feasible", "PPL-02", ["PPL-02", "G-REDEP"], "matching rules", "bar"),
    "reassigned": ("employees with a new manager", "engine people", ["PPL-02"], "", "sankey"),
    "exits": ("exits by unit", "engine unit table", ["PPL-02"], "", "stacked"),
    "strategy_compare": ("NPV, exits, risk, mandates by option", "strategy reconciliation", ["FIN-08", "DQ-01"], "shared baseline", "grouped+bar+heatmap"),
    "strategy_detail": ("one option's results", "strategy reconciliation", ["FIN-08"], "", "kpi"),
    "strategy_best": ("best option on one criterion", "strategy reconciliation", [], "single criterion only", "bar"),
    "strategy_pair": ("two options side by side", "strategy reconciliation", [], "", "table"),
    "strategy_radar": ("normalised profiles", "strategy reconciliation", [], "unweighted axes", "radar"),
    "strategy_frontier": ("NPV vs exits", "strategy reconciliation", [], "", "scatter"),
    "strategy_weights": ("ranking by weight set", "strategy reconciliation", ["DQ-01"], "weights are judgement", "heatmap"),
    "recommendation": ("memo proposal, conditions", "decision record", ["DQ-01"], "OC decides", "scatter"),
    "assumptions_overview": ("register by provenance", "assumption register", [], "", "bar+table"),
    "assumption_detail": ("one register item", "assumption register", [], "", "none"),
    "facts_unresolved": ("unresolved facts", "evidence base", ["U01", "U07"], "", "table"),
    "facts_overview": ("facts by status", "evidence base", [], "", "none"),
    "model_explain": ("pipeline, calc registry", "calc registry", ["ORG-05", "PPL-02", "FIN-08"], "", "table"),
    "calc_explain": ("formula", "calc registry", [], "", "none"),
    "glossary": ("plain-language definition", "glossary + engine", [], "definitions are explanatory text", "none"),
    "calc_registry": ("all registered calculations", "calc registry", [], "", "table"),
    "datamap_explain": ("data families and record counts", "data map", ["F01"], "synthetic or public data only", "table"),
    "calibration_overview": ("calibration targets vs simulated", "calibration table", ["F01", "F14"], "synthetic workforce", "table"),
    "data_honesty": ("data provenance", "evidence base", ["F01"], "synthetic workforce", "none"),
    "copilot_explain": ("pipeline description", "this module", [], "", "none"),
    "exec_summary": ("headline KPIs", "engine summary", ["FIN-10", "ORG-03", "FIN-08"], "", "kpi"),
}

# (id, category, canonical, paraphrases, function, params)
Q = [
    # ---------------------------------------------------------------- A. mandates
    ("A01", "A", "Are all five mandates met?", ["does the plan meet the mandate", "mandate compliance status", "which mandates pass", "is the board mandate achieved", "what are the mandates", "list the mandates", "what are the five mandates", "what are the board targets", "what does the board want"], "mandates_status", {}),
    ("A02", "A", "Explain M1", ["what does mandate 1 mean", "no employee below layer 7 status", "is M1 met", "layer 7 mandate"], "mandate_explain", {"mandate": "M1"}),
    ("A03", "A", "Explain M2", ["minimum six direct reports mandate", "how many managers have fewer than 6 reports in the future", "is M2 met", "why is M2 conditional"], "mandate_explain", {"mandate": "M2"}),
    ("A04", "A", "Explain M3", ["average span of at least 8", "is M3 met", "does average span reach 8"], "mandate_explain", {"mandate": "M3"}),
    ("A05", "A", "Explain M4", ["is M4 met", "25 percent manager cost mandate", "does manager cost fall by a quarter"], "mandate_explain", {"mandate": "M4"}),
    ("A06", "A", "Explain M5", ["is M5 met", "deadline mandate 31 december 2027", "will everything be done by end of 2027"], "mandate_explain", {"mandate": "M5"}),
    ("A07", "A", "Can every strategy satisfy all five mandates?", ["mandate status by strategy", "which options pass every mandate", "mandate heatmap across options", "do all options meet the mandates"], "mandate_matrix", {}),
    ("A08", "A", "Which mandate is hardest to meet?", ["most difficult mandate", "which target is at greatest risk", "toughest board target"], "mandate_hardest", {}),
    ("A09", "A", "Do the mandates conflict with each other?", ["are the mandates compatible", "tension between layers and spans", "can spans and layers both be met"], "mandate_conflict", {}),
    ("A10", "A", "Why does option E fail the deadline?", ["why does phased transformation miss 2027", "option E deadline failure", "why is E not feasible"], "strategy_detail", {"option": "E"}),
    ("A11", "A", "Give me the executive summary", ["summarise the plan", "headline results", "one paragraph board summary", "what is the bottom line"], "exec_summary", {}),
    # ---------------------------------------------------------------- B. workforce
    ("B01", "B", "How many people are in scope?", ["total headcount", "how many employees are there", "size of the workforce", "employee count"], "headcount", {}),
    ("B02", "B", "Which units are largest?", ["headcount by business unit", "biggest divisions", "unit sizes", "managers per unit"], "unit_sizes", {}),
    ("B03", "B", "What share of employees are managers?", ["manager ratio", "proportion of people managers", "percentage of managers", "how many managers are there"], "manager_ratio", {}),
    ("B04", "B", "What does the title pyramid look like?", ["corporate title distribution", "how many VPs are there", "officers by title", "how many officers"], "title_pyramid", {}),
    ("B05", "B", "How many contractors are there?", ["contingent workforce", "contractors directed by managers", "hidden reports from contractors", "temporary workers"], "contractors", {}),
    ("B06", "B", "What is the span of control today?", ["average span", "span distribution", "how many direct reports do managers have", "span buckets"], "span_stats", {}),
    ("B07", "B", "How many managers have fewer than 6 reports?", ["managers below six reports today", "narrow spans count", "small teams count"], "span_stats", {}),
    ("B08", "B", "What is the span by unit?", ["average span per unit", "which unit has the narrowest spans", "span of control by division"], "span_by_unit", {}),
    ("B09", "B", "What is the tenure profile of managers?", ["manager tenure distribution", "how long have managers been here", "share of managers over 40"], "tenure_age", {}),
    ("B10", "B", "Where is the workforce located?", ["headcount by country", "how many employees in India", "geographic mix", "offshore hubs"], "country_mix", {}),
    ("B11", "B", "Is the data real?", ["is this real employee data", "are these real people", "where does the data come from", "synthetic or real"], "data_honesty", {}),
    # ---------------------------------------------------------------- C. layers
    ("C01", "C", "How deep is the organisation?", ["how many layers are there", "median layer", "layer distribution", "share of people below layer 7"], "layer_stats", {}),
    ("C02", "C", "Which units are deepest?", ["deepest business unit", "layers by unit", "which unit has most people below layer 7", "unit by layer heatmap"], "deepest_units", {}),
    ("C03", "C", "Which unit loses most managers?", ["manager roles removed by unit", "where are the cuts", "biggest manager reduction", "flattening by unit"], "unit_flatten", {}),
    ("C04", "C", "What happens to IRM?", ["IRM managers before and after", "independent risk management impact", "risk function changes"], "unit_flatten", {"unit": "IRM"}),
    ("C05", "C", "What happens to CIB?", ["corporate and investment banking impact", "CIB managers before and after"], "unit_flatten", {"unit": "CIB"}),
    ("C06", "C", "What happens to the branches?", ["branch network impact", "CBL_BRANCH managers", "consumer branch changes"], "unit_flatten", {"unit": "CBL_BRANCH"}),
    ("C07", "C", "What happens to Technology?", ["tech managers before and after", "technology unit impact"], "unit_flatten", {"unit": "TECH"}),
    ("C08", "C", "What happens to Operations?", ["ops managers before and after", "operations unit impact"], "unit_flatten", {"unit": "OPS"}),
    ("C09", "C", "How many people can 7 layers hold at span 8?", ["layer capacity", "maximum org size for a span and depth", "capacity of a seven layer tree"], "layer_capacity_q", {"span": 8, "layers": 7}),
    ("C10", "C", "How do layers change in the future state?", ["future layer distribution", "layers before and after", "new structure depth"], "layer_stats", {}),
    ("C11", "C", "How does the span distribution change?", ["span histogram before and after", "future spans", "direct reports after redesign"], "span_stats", {}),
    # ---------------------------------------------------------------- D. finance / CFO
    ("D01", "D", "Is the CFO right about 14,000 roles?", ["what does the CFO's 14,000 mean", "cfo 14000 roles", "does 25% mean 14,000 managers", "check the CFO number", "where does 14,000 come from"], "cfo_14000", {}),
    ("D02", "D", "How much does manager cost fall?", ["manager cost reduction", "people manager cost before and after", "do we hit the 25% cost target"], "manager_cost", {}),
    ("D03", "D", "Show the savings bridge", ["explain the savings bridge", "savings waterfall", "where do the savings come from", "breakdown of savings", "how much does it save", "cash savings vs cost avoidance"], "savings_bridge", {}),
    ("D04", "D", "What are the one-time costs?", ["transition costs", "how much is severance", "cost to implement", "retention budget", "what is the one-time cost", "what is the severance cost"], "transition_costs", {}),
    ("D05", "D", "When does the programme pay back?", ["payback month", "cash flow timeline", "when do savings start", "cumulative cash position"], "cash_timeline", {}),
    ("D06", "D", "What is the NPV range?", ["monte carlo npv", "P10 P50 P90", "uncertainty in the savings", "how confident is the NPV"], "npv_range", {}),
    ("D07", "D", "Which assumptions drive the result most?", ["sensitivity analysis", "tornado chart", "biggest drivers of NPV", "what moves the value most"], "drivers", {}),
    ("D08", "D", "Is AI capacity cash?", ["AI savings", "released capacity vs cash", "how much does AI save", "AI economics", "how does AI affect this", "what is the role of AI"], "ai_capacity", {}),
    ("D09", "D", "What is the 2027 saving?", ["in-year 2027 benefit", "2027 net savings", "run-rate savings by December 2027", "how much do we save next year"], "savings_2027", {}),
    ("D10", "D", "What happens if implementation slips 8 weeks?", ["what if we are two months late", "delay of 8 weeks", "impact of a delay", "what if implementation is late"], "whatif_delay", {"weeks": 8}),
    ("D11", "D", "What if redeployment is 30%?", ["redeploy only 30 percent", "lower redeployment rate", "what if fewer people are redeployed"], "whatif_param", {"param": "redeploy_rate", "value": 0.3}),
    ("D12", "D", "What if AI adoption is half the plan?", ["AI adoption 50%", "lower AI adoption", "what if AI underdelivers"], "whatif_param", {"param": "ai_adoption", "value": "half"}),
    ("D13", "D", "What if severance is 50% more generous?", ["higher severance", "severance multiplier 1.5", "more expensive exits"], "whatif_param", {"param": "severance_multiplier", "value": 1.5}),
    ("D14", "D", "How is the NPV calculated?", ["NPV formula", "explain FIN-08", "discount rate and horizon"], "calc_explain", {"id": "FIN-08"}),
    ("D15", "D", "How is manager cost reduction calculated?", ["explain FIN-10", "manager cost formula"], "calc_explain", {"id": "FIN-10"}),
    # ---------------------------------------------------------------- E. stakeholders
    ("E01", "E", "What does the CFO want?", ["CFO position", "CFO view", "finance chief priorities"], "stakeholder", {"stakeholder": "CFO"}),
    ("E02", "E", "What does the CHRO want?", ["CHRO position", "HR chief view", "people chief priorities"], "stakeholder", {"stakeholder": "CHRO"}),
    ("E03", "E", "What does the CRO want?", ["CRO position", "risk chief view", "chief risk officer priorities"], "stakeholder", {"stakeholder": "CRO"}),
    ("E04", "E", "What does the COO want?", ["COO position", "operations chief view"], "stakeholder", {"stakeholder": "COO"}),
    ("E05", "E", "What does the head of CIB want?", ["CIB position", "investment bank leader view"], "stakeholder", {"stakeholder": "CIB"}),
    ("E06", "E", "What does the Consumer head want?", ["consumer banking position", "branch leader view"], "stakeholder", {"stakeholder": "Consumer"}),
    ("E07", "E", "Show all stakeholder positions", ["stakeholder matrix", "who supports which option", "stakeholder map", "where do leaders stand"], "stakeholder_matrix", {}),
    ("E08", "E", "What would the CFO push back on?", ["CFO challenges", "how will the CFO challenge this"], "pushback", {"stakeholder": "CFO"}),
    ("E09", "E", "What would the CHRO push back on?", ["CHRO challenges", "how will HR challenge this"], "pushback", {"stakeholder": "CHRO"}),
    ("E10", "E", "What would the CRO push back on?", ["CRO challenges", "how will risk challenge this"], "pushback", {"stakeholder": "CRO"}),
    ("E11", "E", "Is the CRO's IRM request feasible?", ["can IRM keep spans of 6", "IRM span cap and layer 7", "cro irm exemption", "risk function span limit"], "cro_irm", {}),
    ("E12", "E", "What do the exceptions cost?", ["exception register", "which exceptions are requested", "OC exceptions", "what exemptions are there"], "exceptions", {}),
    ("E13", "E", "What would the CEO ask?", ["CEO challenges", "CEO priorities"], "pushback", {"stakeholder": "CEO"}),
    ("E14", "E", "What would the COO push back on?", ["COO challenges", "operations concerns"], "pushback", {"stakeholder": "COO"}),
    # ---------------------------------------------------------------- F. risk & governance
    ("F01", "F", "What are the main risks?", ["risk register", "biggest risks", "what could go wrong", "key risks of the plan"], "risks", {}),
    ("F02", "F", "What does the fairness screen show?", ["adverse impact", "four fifths rule", "is the plan fair", "disparate impact by gender or race"], "fairness", {}),
    ("F03", "F", "What legal notices are required?", ["WARN act", "legal exposure", "OWBPA disclosures", "notice requirements"], "legal", {}),
    ("F04", "F", "Is the plan feasible by 31 Dec 2027?", ["can we finish by the deadline", "critical path", "show the implementation timeline", "is the timeline realistic", "will it finish on time", "what is the deadline", "when is the deadline"], "feasibility", {}),
    ("F05", "F", "How will the programme be monitored?", ["governance KPIs", "escalation triggers", "who owns the decision", "monitoring plan"], "governance", {}),
    ("F06", "F", "What is the top-rated attrition risk?", ["regretted attrition", "will we lose top talent", "retention of high performers", "top-rated manager departures"], "attrition", {}),
    ("F07", "F", "What if top-rated attrition doubles?", ["top rated attrition multiplier 2", "higher regretted attrition"], "whatif_param", {"param": "top_mult", "value": 2.0}),
    ("F08", "F", "How many people over 40 exit?", ["OWBPA count", "exits aged 40 plus"], "legal", {}),
    # ---------------------------------------------------------------- G. movement
    ("G01", "G", "How many people are affected and how?", ["show workforce movement", "people impact", "sankey of flows", "what happens to displaced managers"], "movement", {}),
    ("G02", "G", "How many people are redeployed?", ["redeployment numbers", "how many managers find new roles", "redeployment rate"], "redeployment", {}),
    ("G03", "G", "How many employees change manager?", ["reassigned employees", "how many get a new boss", "manager changes"], "reassigned", {}),
    ("G04", "G", "How many people leave?", ["number of exits", "voluntary vs involuntary exits", "how many layoffs", "exits by unit"], "exits", {}),
    ("G05", "G", "How many manager roles are removed?", ["displaced managers", "manager roles eliminated", "how many managers are removed"], "movement", {}),
    ("G06", "G", "How many exits are outside the US?", ["international exits", "India and Philippines exits"], "legal", {}),
    # ---------------------------------------------------------------- H. strategies
    ("H01", "H", "Compare the five strategies", ["compare the options", "five futures", "option comparison", "strategy comparison"], "strategy_compare", {}),
    ("H02", "H", "Tell me about option A", ["radical flattening", "what is option A", "option A results"], "strategy_detail", {"option": "A"}),
    ("H03", "H", "Tell me about option B", ["people-first option", "what is option B", "option B results"], "strategy_detail", {"option": "B"}),
    ("H04", "H", "Tell me about option C", ["differentiated redesign", "what is option C", "option C results"], "strategy_detail", {"option": "C"}),
    ("H05", "H", "Tell me about option D", ["AI-led operating model", "what is option D", "option D results"], "strategy_detail", {"option": "D"}),
    ("H06", "H", "Tell me about option E", ["phased transformation", "what is option E", "option E results"], "strategy_detail", {"option": "E"}),
    ("H07", "H", "Which strategy has the highest NPV?", ["most valuable option", "best option financially", "highest value strategy"], "strategy_best", {"criterion": "npv"}),
    ("H08", "H", "Which strategy has the fewest exits?", ["least involuntary exits", "most people-friendly option", "fewest layoffs"], "strategy_best", {"criterion": "exits"}),
    ("H09", "H", "Which strategy has the lowest risk?", ["safest option", "lowest risk index"], "strategy_best", {"criterion": "risk"}),
    ("H10", "H", "Which strategy has the biggest 2027 benefit?", ["highest in-year saving option", "best 2027 net"], "strategy_best", {"criterion": "net_2027"}),
    ("H11", "H", "Which strategy has the most deadline buffer?", ["most time slack", "safest timeline option"], "strategy_best", {"criterion": "buffer"}),
    ("H12", "H", "Which strategy has the lowest one-time cost?", ["cheapest to implement", "lowest transition cost option"], "strategy_best", {"criterion": "one_time"}),
    ("H13", "H", "Compare option A with option C", ["A versus C", "radical vs differentiated", "difference between A and C"], "strategy_pair", {"options": ["A", "C"]}),
    ("H14", "H", "Compare option C with option D", ["C versus D", "differentiated vs AI-led"], "strategy_pair", {"options": ["C", "D"]}),
    ("H15", "H", "Compare option B with option C", ["B versus C", "people-first vs differentiated"], "strategy_pair", {"options": ["B", "C"]}),
    ("H16", "H", "Show the strategy profiles", ["radar chart of options", "multi-criteria profile", "strategy radar"], "strategy_radar", {}),
    ("H17", "H", "Show the NPV vs risk trade-off", ["value vs people trade-off", "pareto frontier", "efficient frontier of options", "npv against exits"], "strategy_frontier", {}),
    ("H18", "H", "How do the rankings change with different weights?", ["weight sensitivity", "does the winner change with weights", "CFO weights vs CHRO weights", "ranking by weight set"], "strategy_weights", {}),
    ("H19", "H", "What do you recommend and why?", ["which option should we choose", "recommendation", "which strategy should the CEO approve", "what is the proposal", "what are the four asks", "what decisions do you need from the OC"], "recommendation", {}),
    ("H20", "H", "Which strategy cuts IRM the least?", ["protect risk function option", "IRM cut by option"], "strategy_compare", {}),
    # ---------------------------------------------------------------- I. assignment & method
    ("I01", "I", "List the assumptions", ["assumption register", "what assumptions are used", "show the assumptions", "given vs assumed"], "assumptions_overview", {}),
    ("I02", "I", "Which assumptions are given by the case?", ["given facts", "case facts", "what was given"], "assumptions_overview", {"tag": "GIVEN"}),
    ("I03", "I", "Which facts are unresolved?", ["unresolved evidence", "what could not be verified", "missing facts", "data gaps"], "facts_unresolved", {}),
    ("I04", "I", "What public evidence is used?", ["evidence base", "public sources", "what facts are verified", "sec filings used"], "facts_overview", {}),
    ("I05", "I", "Explain the model", ["how does the engine work", "methodology", "how was this calculated", "model architecture"], "model_explain", {}),
    ("I06", "I", "How does the Copilot work?", ["how do you answer", "are you an LLM", "do you use Qwen", "what model are you"], "copilot_explain", {}),
    ("I07", "I", "What is G-COMPX?", ["manager pay multiple", "manager compensation assumption"], "assumption_detail", {"id": "G-COMPX"}),
    ("I08", "I", "What is the redeployment assumption?", ["G-REDEP", "historical redeployment rate"], "assumption_detail", {"id": "G-REDEP"}),
    ("I09", "I", "Which assumptions are researched?", ["researched values", "public research inputs"], "assumptions_overview", {"tag": "RESEARCHED"}),
    ("I10", "I", "How is fairness tested?", ["explain FAIR-01", "impact ratio formula"], "calc_explain", {"id": "FAIR-01"}),
    ("I11", "I", "How is the critical path calculated?", ["explain DQ-02", "critical path method"], "calc_explain", {"id": "DQ-02"}),
    ("I12", "I", "What is the median employee's pay?", ["F14", "median compensation", "what is the efficiency ratio", "public financial facts"], "facts_overview", {}),
    ("I13", "I", "What is the calculation registry?", ["calc registry", "list the calculations", "which formulas does the engine use", "what is a calc ID", "show all formulas"], "calc_registry", {}),
    ("I14", "I", "What is the calibration table?", ["how was the synthetic bank calibrated", "calibration targets", "does the synthetic data match the targets", "calibration check"], "calibration_overview", {}),
    ("I15", "I", "What is the data map?", ["data map", "which data sources feed the model", "how many records by source", "structured and unstructured data", "data lineage"], "datamap_explain", {}),
    ("I16", "I", "What does NPV stand for?", ["NPV stands for", "define run-rate", "what does cost avoidance mean", "meaning of P10 and P90"], "glossary", {"term": "npv"}),
]


def _entry(t):
    id_, cat, canon, para, fn, params = t
    metrics, data, evid, lim, vis = META[fn]
    ents = {k: v for k, v in params.items()}
    return dict(id=id_, category=CATEGORIES[cat], canonical=canon, paraphrases=para, entities=ents, metrics=metrics, data=data,
                function=fn, params=params,
                output_schema=["direct", "findings", "reasoning", "numbers", "visuals", "evidence", "assumptions", "limitations", "consequences", "follow_ups"],
                visualization=vis, evidence=evid, limitations=lim, follow_ups=[], test_cases=[dict(q=p, expect=id_) for p in [canon] + para])


ENTRIES = [_entry(t) for t in Q]
BY_ID = {e["id"]: e for e in ENTRIES}


def stats():
    return dict(canonical=len(ENTRIES), paraphrases=sum(len(e["paraphrases"]) for e in ENTRIES),
                categories={c: sum(1 for e in ENTRIES if e["category"] == c) for c in CATEGORIES.values()},
                functions=len({e["function"] for e in ENTRIES}))


def export(path=None):
    path = path or os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "outputs", "copilot_catalogue.json")
    with open(path, "w", encoding="utf-8") as f:
        json.dump(dict(stats=stats(), entries=ENTRIES), f, indent=1, ensure_ascii=False)
    return path


if __name__ == "__main__":
    print(export(), stats())
