"""Single source of truth for the scenario the memo proposes.

The memo, the Strategy page, the Copilot, the executive pages and the CSV exports all read the reference
scenario from here, so they show the same scenario ID and engine version. The proposal is the candidate's
judgement; the model's highest weighted score is reported next to it, never replaced by it.
"""
from __future__ import annotations

import json
import os

from . import assumptions as A, engine as E

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

PROPOSAL = dict(
    option="C",
    name="Differentiated redesign",
    status="PROPOSED by the candidate, pending Operating Committee decision",
    memo="docs/DECISION_MEMO.md",
    basis="Judgement. Under the default weights the frontier ranks A first; C ranks first only when value carries about 5% of the weight.",
    why=["Keeps independent-risk manager capacity (IRM manager roles cut 1% vs 44% in A); the risk index does not measure this",
         "Does not depend on unevidenced AI adoption (D) or below-history redeployment (A)",
         "2,865 fewer involuntary exits than A; no California WARN sites"],
    price="Gives up about $1.51bn of 5-year NPV against A (about $0.53m per avoided involuntary exit)",
    condition="M2 is CONDITIONAL: 191 managers in IRM and CIB stay below 6 reports and need OC exceptions EX-01 and EX-03",
    fallback="If the OC refuses those exceptions, C fails M2: switch to D with IRM spans up to 10",
)


def overrides() -> dict:
    from . import strategy as ST
    return dict(ST.OPTIONS[PROPOSAL["option"]]["overrides"])


def summary() -> dict:
    rec = os.path.join(ROOT, "outputs", "strategy_reconciliation.json")
    rc = json.load(open(rec, encoding="utf-8")) if os.path.exists(rec) else None
    row = next((o for o in (rc or {}).get("options", []) if o["key"] == PROPOSAL["option"]), None)
    return dict(PROPOSAL, overrides=overrides(), engine=E.MODEL_VERSION, params=A.PARAM_VERSION,
                scenario_id=row["scenario_id"] if row else None,
                model_top={k: v["recommended"] for k, v in rc["rankings"].items()} if rc else None,
                reconciled=rc["meta"]["generated"] if rc else None)
