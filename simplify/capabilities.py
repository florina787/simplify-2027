"""Copilot capability registry and the Enterprise Copilot evolution roadmap.

Each capability declares what it needs. Health is computed from live dependency probes
(observe.dependencies); a capability whose dependencies are down is reported UNAVAILABLE and the
Copilot router skips it. Status words are strict:
  IMPLEMENTED_TESTED   code exists and an automated test in tests/ exercises it
  IMPLEMENTED          code exists and runs in the app; no dedicated automated test
  PROTOTYPE            works for the demo path only; known gaps listed
  PLANNED              designed, not built
  RESEARCH             open question; not designed
  BLOCKED              cannot run in this environment (reason given)
"""
from __future__ import annotations

V = "1.0.0"

# id, name, stage, status, tool (assistant TOOLS name or None), deps, tests, inputs, outputs, approval, fallback, notes
_C = [
    ("CAP-MANDATE", "Mandate compliance (M1-M5)", 1, "IMPLEMENTED_TESTED", "mandates", ["baseline", "solver"], ["test_mandates_optimisation.py"],
     {"overrides": "scenario levers"}, {"compliance": "PASS/CONDITIONAL/FAIL per mandate"}, False, "none: deterministic engine", ""),
    ("CAP-FIN", "Financial engine (cash, avoidance, NPV, Monte Carlo)", 1, "IMPLEMENTED_TESTED", "finance", ["baseline", "solver"], ["test_finance.py"],
     {"overrides": "scenario levers"}, {"finance": "bridge, NPV, payback, P10-P90"}, False, "none", ""),
    ("CAP-PEOPLE", "Workforce impact and redeployment flow", 1, "IMPLEMENTED_TESTED", "people", ["baseline", "solver"], ["test_mandates_optimisation.py::test_people_flow_reconciles"],
     {"overrides": "scenario levers"}, {"people": "displaced = redeployed + exits"}, False, "none", ""),
    ("CAP-STRAT", "Strategy frontier and memo proposal", 1, "IMPLEMENTED_TESTED", "strategy", ["baseline", "solver"], ["test_exports_reproducibility_consistency.py", "test_copilot_and_disclosure.py"],
     {"weights": "value/risk/disruption/timing"}, {"frontier": "scores, Pareto, proposal"}, False, "none", ""),
    ("CAP-LAB", "Lab: span what-if (MILP), data quality, hypotheses", 1, "IMPLEMENTED_TESTED", "lab", ["baseline", "solver", "lake"], ["test_mandates_optimisation.py::test_lab_optimiser_span_ten_reduces_managers_further"],
     {"question": "text"}, {"answer": "MILP comparison + IRM math"}, False, "none", ""),
    ("CAP-CRO", "CRO / IRM layer-capacity analysis", 1, "IMPLEMENTED_TESTED", "cro_irm", ["baseline"], ["test_mandates_optimisation.py::test_layer_capacity_formula"],
     {}, {"capacity": "sum of span^e"}, False, "none", ""),
    ("CAP-CFO", "CFO 14,000 reconciliation", 1, "IMPLEMENTED", "cfo_14000", ["baseline"], [], {}, {"text": "officers vs managers"}, False, "none", ""),
    ("CAP-FEAS", "Critical path to 31 Dec 2027", 1, "IMPLEMENTED", "feasibility", ["baseline"], [], {}, {"tasks": "critical path, buffer"}, False, "none", "task durations are assumed"),
    ("CAP-FAIR", "Adverse-impact screen (four-fifths + Fisher)", 1, "IMPLEMENTED", "fairness", ["baseline", "solver"], [], {}, {"screen": "flags for counsel"}, False, "none", "screening, not a legal finding"),
    ("CAP-LEGAL", "Notice calendar (WARN, OWBPA, PH, IN)", 1, "IMPLEMENTED", "legal", ["baseline", "solver"], [], {}, {"notices": "sites and lead times"}, False, "none", "India rules unresolved (U06)"),
    ("CAP-AI", "AI economics (capacity vs cash, token cost)", 1, "IMPLEMENTED", "ai_econ", ["baseline"], ["test_finance.py::test_capacity_is_not_cash"], {}, {"ai": "capacity FTE, cash, cost"}, False, "none", "adoption is ASSUMED"),
    ("CAP-CALC", "Calculation registry lookup (formulas)", 1, "IMPLEMENTED", "calc", [], [], {"question": "text"}, {"formula": "calc id"}, False, "none", ""),
    ("CAP-LEDGER", "Savings ledger (gross, in plan, incremental)", 1, "IMPLEMENTED", "ledger", ["baseline", "solver"], [], {}, {}, False, "none", ""),
    ("CAP-ASSUME", "Assumption register lookup", 1, "IMPLEMENTED", "assumption", [], [], {}, {}, False, "none", ""),
    ("CAP-ML", "Attrition model registry and approval gate", 1, "IMPLEMENTED", "ml", [], [], {}, {}, False, "none", "models failed the gate and are not used"),
    ("CAP-RAG", "Evidence retrieval with citations", 1, "IMPLEMENTED_TESTED", None, ["rag"], ["test_copilot_and_disclosure.py"], {"question": "text"}, {"passages": "cited"}, False, "declines when unsupported", ""),
    ("CAP-GUARD", "Numeric guard, injection and individual-ranking refusal", 1, "IMPLEMENTED_TESTED", None, ["template"], ["test_copilot_and_disclosure.py"], {}, {}, False, "template answer", ""),
    ("CAP-PHRASE-QWEN", "Model phrasing with local Qwen", 1, "BLOCKED", None, ["qwen"], [], {"tool_text": "str"}, {"text": "str"}, False, "deterministic template",
     "Ollama install was not permitted in the build environment; Qwen has never been executed"),
    ("CAP-PHRASE-GEMINI", "Model phrasing with Gemini (opt-in)", 1, "IMPLEMENTED", None, ["gemini"], ["test_copilot_and_disclosure.py::test_external_llm_off_by_default"], {}, {}, False,
     "deterministic template", "off by policy unless SIMPLIFY_ALLOW_EXTERNAL_LLM=1"),
    ("CAP-SESSION", "Leadership working session + capture log", 1, "IMPLEMENTED_TESTED", None, ["sqlite"], ["test_copilot_and_disclosure.py::test_session_capture_validates_and_stores"], {}, {}, False, "none", ""),
    ("CAP-OBS", "System Observatory (measured telemetry)", 1, "IMPLEMENTED_TESTED", None, ["sqlite"], ["test_copilot_and_disclosure.py::test_observatory_stores_no_question_text"], {}, {}, False, "none",
     "covers this process only; no session tracking"),
    ("CAP-CHALLENGER", "Executive challenger (bottleneck stress test)", 2, "PROTOTYPE", "bottleneck", ["baseline", "solver"], [], {}, {"radar": "bottlenecks"}, False, "none",
     "rule-based challenge from the bottleneck library; not a separate agent"),
    ("CAP-BRANCH", "Scenario branching and comparison", 4, "IMPLEMENTED", None, ["sqlite", "solver"], [], {}, {}, False, "none",
     "What-if studio, Live Change versions and Scenario Compare; rollback = re-activate V0"),
    ("CAP-AGENTS", "Multi-agent orchestration (specialised agents)", 2, "PLANNED", None, [], [], {}, {}, True, "single router", "today one router calls deterministic tools"),
    ("CAP-PROACTIVE", "Proactive alerts when assumptions change", 3, "PROTOTYPE", None, ["sqlite"], [], {}, {}, True, "none", "New Info page re-runs on a typed change; no automatic monitoring"),
    ("CAP-KG", "Enterprise knowledge graph", 5, "PLANNED", None, [], [], {}, {}, False, "none", "reporting graph exists; processes, systems, controls are not modelled"),
    ("CAP-ACTIONS", "Governed actions (Jira, Workday, ServiceNow)", 6, "PLANNED", None, [], [], {}, {}, True, "draft only", "no integration exists; connectors are simulated adapters"),
    ("CAP-LEARN", "Continuous evaluation and improvement", 7, "RESEARCH", None, [], [], {}, {}, True, "none", "50-question benchmark exists; no feedback loop"),
]

STAGES = {1: "Analytical Copilot", 2: "Multi-agent analytical system", 3: "Proactive decision intelligence", 4: "What-if decision agent",
          5: "Enterprise knowledge graph", 6: "Workflow and governed actions", 7: "Continuous learning"}


def registry(probe: bool = True) -> list[dict]:
    deps = {}
    if probe:
        from . import observe as OB
        deps = {d["id"]: d for d in OB.dependencies()}
    out = []
    for (cid, name, stage, status, tool, dep, tests, inp, outp, approval, fallback, notes) in _C:
        down = [d for d in dep if probe and not deps.get(d, {}).get("ok", False)]
        health = "N/A" if status in ("PLANNED", "RESEARCH") else ("UNAVAILABLE" if down or status == "BLOCKED" else "AVAILABLE")
        out.append(dict(id=cid, name=name, stage=stage, stage_name=STAGES[stage], status=status, tool=tool, dependencies=dep, dependencies_down=down,
                        tests=tests, input_schema=inp, output_schema=outp, human_approval=approval, fallback=fallback, notes=notes, version=V, health=health,
                        audit_event="chat" if tool else None))
    return out


_TOOLS_CACHE: dict = {}


def available_tools(ttl: float = 60.0) -> set[str] | None:
    """Tool names the Copilot may route to (cached for ttl seconds). None means 'probe failed: do not filter'."""
    import time
    now = time.time()
    if _TOOLS_CACHE and now - _TOOLS_CACHE["t"] < ttl:
        return _TOOLS_CACHE["v"]
    try:
        v = {c["tool"] for c in registry() if c["tool"] and c["health"] == "AVAILABLE"}
    except Exception:
        v = None
    _TOOLS_CACHE.update(t=now, v=v)
    return v
