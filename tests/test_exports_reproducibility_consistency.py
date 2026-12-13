"""CSV exports, fixed-seed reproducibility, and that memo / strategy / copilot / exports use one scenario."""
import json
import os

import pandas as pd
import pytest

from simplify import compliance as C, decision_record as DR, strategy as ST

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "outputs")


def _read(name):
    p = os.path.join(OUT, name)
    if os.path.exists(p):
        return pd.read_csv(p, dtype={"manager_id": str})
    return pd.read_csv(p + ".gz", dtype={"manager_id": str})


@pytest.mark.parametrize("name", ["synthetic_employees.csv", "synthetic_managers.csv", "reporting_relationships.csv",
                                  "business_unit_summary.csv", "layer_distribution.csv", "span_distribution.csv",
                                  "current_state.csv", "future_state.csv", "fact_base.csv", "assumption_register.csv", "calibration_table.csv"])
def test_required_csv_present_and_nonempty(name):
    df = _read(name)
    assert len(df) > 0


def test_current_and_future_csv_have_one_root():
    for name in ("current_state.csv", "future_state.csv"):
        df = _read(name)
        blank = df.manager_id.isna() | (df.manager_id.astype(str).str.strip() == "")
        assert blank.sum() == 1, name
        assert df.loc[blank, "employee_id"].iloc[0] == "E000000"
        assert df.employee_id.is_unique


def test_future_csv_layers_within_seven():
    df = _read("future_state.csv")
    lay = ST._layers(df)
    assert int(lay[df.in_scope].max()) <= 7


def test_layer_distribution_sums_to_in_scope_headcount(baseline):
    ld = _read("layer_distribution.csv")
    assert int(ld.current.sum()) == int(baseline["df"].in_scope.sum())  # in-scope population (excludes out-of-scope roles)


def test_exports_come_from_reference_scenario(reference):
    sid, _ = reference
    cfg = json.load(open(os.path.join(OUT, "scenario_config.json"), encoding="utf-8"))
    assert cfg["scenario_id"] == sid
    assert cfg["overrides"] == json.loads(json.dumps(DR.overrides()))


def test_reconciliation_matches_reference(reference):
    sid, res = reference
    rc = json.load(open(os.path.join(OUT, "strategy_reconciliation.json"), encoding="utf-8"))
    row = next(o for o in rc["options"] if o["key"] == DR.PROPOSAL["option"])
    assert row["scenario_id"] == sid
    assert abs(row["npv_engine"] - res.summary["finance"]["npv_5yr"]) < 1


def test_memo_names_the_decision_record_option():
    memo = open(os.path.join(ROOT, "docs", "DECISION_MEMO.md"), encoding="utf-8").read()
    assert f"option {DR.PROPOSAL['option']}" in memo
    assert "SC-" in memo
    rc = json.load(open(os.path.join(OUT, "strategy_reconciliation.json"), encoding="utf-8"))
    row = next(o for o in rc["options"] if o["key"] == DR.PROPOSAL["option"])
    assert row["scenario_id"] in memo


def test_strategy_recommendation_carries_proposal():
    opts = [dict(key=k, name="x", metrics=dict(npv=1, risk_index=1, involuntary=1, npv_p10=1, npv_p90=1, buffer_weeks=1, net_2027=1, run_rate=1,
                                               one_time=1, payback="2027-01", displaced=1, redeployed=1, regretted=1, high_bottlenecks=0,
                                               cib_cut=0, irm_cut=0, branch_cut=0, ai_capacity_fte=0, ai_cash=0, ai_cost=0, exits_complete="2027-12-01"),
                 mandates=[dict(id="M1", status="PASS")], bottlenecks=[], overrides={}) for k in "AB"]
    rec = ST.recommend(opts)
    assert rec["proposal"]["option"] == DR.PROPOSAL["option"]
    assert "not a decision" in rec["label"]


def test_org_generation_reproducible_full_size():
    r = C.repeat_run(seed=2027)  # full 194,369-person organisation; the generator is calibrated for this size
    assert r["identical"] and r["differs_with_other_seed"]


def test_scenario_reproducible_fixed_seed():
    r = C.scenario_repeat(DR.overrides())
    assert r["identical"] and r["future_graph_identical"]
