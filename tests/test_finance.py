"""Financial engine: NPV method, no double counting, cost categories, timing of realisation."""
import numpy as np

from simplify import assumptions as A, decision_record as DR, finance as F, reconcile as RC


def test_npv_matches_independent_recomputation(reference):
    _, res = reference
    p = A.default_params() | DR.overrides()
    npv = RC.npv_independent(res.cashflows.net.to_numpy(), p["discount_rate"])
    assert abs(npv - res.summary["finance"]["npv_5yr"]) < 1.0


def test_net_identity_and_no_double_counting(reference):
    _, res = reference
    cf = res.cashflows
    cash = cf.cash_exits + cf.cash_redeploy_pay + cf.cash_ai_nonbackfill
    assert np.allclose(cf.benefit_cash, cash)
    assert np.allclose(cf.benefit_avoidance, cf.avoid_external_hire)  # avoidance is its own category, not inside cash
    one = cf.severance + cf.transition + cf.reskilling + cf.programme
    assert np.allclose(cf.one_time_cost, one)
    net = cf.benefit_cash + cf.benefit_avoidance - cf.one_time_cost - cf.ai_run_cost - cf.reinvestment + cf.incremental_contribution
    assert np.allclose(cf.net, net)
    assert np.allclose(cf.cumulative_net, cf.net.cumsum())


def test_revenue_scenario_excluded_from_net_by_default(reference):
    _, res = reference
    cf = res.cashflows
    assert float(cf.reinvestment.sum()) == 0.0
    assert float(cf.incremental_contribution.sum()) == 0.0


def test_capacity_is_not_cash(reference):
    _, res = reference
    s = res.summary
    # only non-backfilled capacity becomes cash; total AI capacity is larger and reported in FTE
    assert s["people"]["ai_capacity_fte"] > s["people"]["ai_nonbackfill_fte"]
    assert "capacity_value_usd_not_cash" in s["ai"]


def test_no_savings_before_first_exit(reference):
    _, res = reference
    cf = res.cashflows
    first_nonzero = np.argmax(cf.cash_exits.to_numpy() > 0)
    exits = res.agg["exits_by_month"]
    first_exit = int(np.argmax(np.asarray(exits) > 0))
    assert first_nonzero > first_exit, "exit savings must start the month after the exit"


def test_summary_totals_consistent(reference):
    _, res = reference
    f = res.summary["finance"]
    cf = res.cashflows
    assert abs(f["one_time_cost"] - cf.one_time_cost.sum()) < 1
    assert abs(f["severance"] - cf.severance.sum()) < 1
    assert abs(f["net_5yr"] - cf.net.sum()) < 1


def test_manager_cost_reduction_formula(reference):
    _, res = reference
    mc = res.summary["manager_cost"]
    assert abs(mc["reduction"] - (mc["baseline"] - mc["future"])) < 1
    assert abs(mc["reduction_pct"] - mc["reduction"] / mc["baseline"]) < 1e-9


def test_discount_rate_monotone():
    agg_dummy = None  # NPV must fall as the discount rate rises for a positive cash stream
    net = np.ones(60) * 1e6
    assert RC.npv_independent(net, 0.06) > RC.npv_independent(net, 0.10) > RC.npv_independent(net, 0.14)
