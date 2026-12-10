"""Five board mandates, MILP behaviour and the independent mandate validator."""
import numpy as np

from simplify import assumptions as A, baseline as B, decision_record as DR, optimize as OPT, strategy as ST


def test_milp_default_meets_span_and_cost():
    df = B.load()["df"]
    p = A.default_params()
    stats = B.unit_stats(df)
    sol = OPT.solve(stats, p)
    assert "Optimal" in str(sol["status"]) or "success" in str(sol["status"]).lower()
    assert sol["slack_avg_reports"] <= 1e-6, "average-span target needed slack"
    assert sol["slack_cost_usd"] <= 1.0, "cost target needed slack"
    assert sol["managers1"] < sol["managers0"]


def test_lab_optimiser_default_has_no_violations():
    from simplify import lab
    r = lab.optimise({})
    assert not r["violations"]
    assert r["feasible"]
    assert round(r["avg_span"], 2) >= 8.0
    assert r["cost_cut"] >= 0.25 - 1e-4


def test_lab_optimiser_span_ten_reduces_managers_further():
    from simplify import lab
    a = lab.optimise({})
    b = lab.optimise({"avg_span_target": 10})
    assert b["managers1"] < a["managers1"]
    assert b["avg_span"] >= 10 - 1e-2


def test_layer_capacity_formula():
    # one leader at span s reaches sum_{e=0..5} s^e people within 6 levels below layer 1 -> layer 7 limit
    assert sum(6 ** e for e in range(6)) == 9331


def test_reference_scenario_mandates(reference):
    _, res = reference
    v = ST.validate_mandates(res, DR.overrides())
    st = {m["id"]: m["status"] for m in v["mandates"]}
    assert st["M1"] == "PASS"
    assert st["M2"] in ("PASS", "CONDITIONAL")
    assert st["M3"] == "PASS"
    assert st["M4"] == "PASS"
    assert st["M5"] in ("PASS", "CONDITIONAL")
    # every manager below 6 must sit in a unit with a requested exception (otherwise FAIL)
    m2 = next(m for m in v["mandates"] if m["id"] == "M2")
    if st["M2"] == "CONDITIONAL":
        assert "PENDING" in m2["exceptions"]


def test_validator_agrees_with_engine(reference):
    _, res = reference
    v = ST.validate_mandates(res, DR.overrides())
    assert all(m["engine_agrees"] for m in v["mandates"])


def test_future_layers_within_seven_and_one_root(reference):
    _, res = reference
    f = res.future_df
    lay = ST._layers(f)
    assert int(lay[f.in_scope].max()) <= 7
    roots = f[f.manager_id.isna() | (f.manager_id.astype(str) == "")]
    assert len(roots) == 1 and roots.employee_id.iloc[0] == "E000000"


def test_people_flow_reconciles(reference):
    _, res = reference
    p = res.summary["people"]
    assert p["displaced"] == p["redeployed"] + p["exits"]
    assert p["exits"] == p["voluntary_exits"] + p["involuntary_exits"]
    assert p["redeployed"] <= p["redeploy_info"]["max_feasible"]


def test_status_disjoint_no_double_count(reference):
    _, res = reference
    f = res.future_df
    if "status" in f.columns:
        assert f.employee_id.is_unique, "an employee appears twice (e.g. redeployed and exited)"


def test_engine_status_matches_independent_validator(reference):
    _, res = reference
    v = {m["id"]: m["status"] for m in ST.validate_mandates(res, DR.overrides())["mandates"]}
    e = {c["id"]: c["status"] for c in res.summary["compliance"]}
    assert e == v, (e, v)
