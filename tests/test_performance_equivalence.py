"""The speed-ups must not change any result. Each fast path is checked against the original method."""
import networkx as nx
import numpy as np
import pandas as pd

from simplify import finance as F, orgmetrics as OM, service as S
from simplify.intel import kb, router as RT


def _nx(d):
    g = nx.DiGraph(); g.add_nodes_from(d.employee_id)
    e = d[d.manager_id.fillna("") != ""]; g.add_edges_from(zip(e.manager_id, e.employee_id))
    return dict(nodes=g.number_of_nodes(), edges=g.number_of_edges(), is_tree=nx.is_arborescence(g), weakly_connected=nx.is_weakly_connected(g))


def test_graph_check_matches_networkx_on_valid_and_broken_trees():
    df = kb.baseline_df()[["employee_id", "manager_id"]].head(5000).copy()
    df.loc[df.employee_id == df.employee_id.iloc[0], "manager_id"] = ""
    df = df[df.manager_id.isin(df.employee_id) | (df.manager_id == "")]
    root = df.employee_id.iloc[0]; kid = df[df.manager_id == root].employee_id.iloc[0]
    cyc = df.copy(); cyc.loc[cyc.employee_id == root, "manager_id"] = kid
    orphan = df.copy(); orphan.loc[orphan.index[3], "manager_id"] = "NOPE"
    two = df.copy(); two.loc[two.index[7], "manager_id"] = ""
    for d in (df, cyc, orphan, two):
        assert OM.validate_graph(d) == _nx(d)


def test_fast_monte_carlo_matches_table_calculation():
    n = F.MONTHS
    agg = dict(exit_annual_cost_by_month=np.r_[np.zeros(4), np.full(8, 2e8), np.zeros(n - 12)],
               exits_by_month=np.r_[np.zeros(4), np.full(8, 300.0), np.zeros(n - 12)],
               severance_by_month=np.r_[np.zeros(4), np.full(8, 5e7), np.zeros(n - 12)],
               redeploy_by_month=np.r_[np.zeros(5), np.full(6, 200.0), np.zeros(n - 11)],
               redeploy_own_cost_by_month=np.r_[np.zeros(5), np.full(6, 6e7), np.zeros(n - 11)],
               redeploy_opening_cost_by_month=np.r_[np.zeros(5), np.full(6, 3e7), np.zeros(n - 11)],
               ai_nonbackfill_cost_year=4e8, ai_cost_year=5e7)
    p = dict(transition_per_exit=8000, reskill_per_redeploy=6000, redeploy_pay_share=0.8, pay_protect_months=12,
             program_cost=1.5e8, discount_rate=0.09)
    for delay in (0, 2):
        cf = F.cashflows(agg, p, delay); s = F.summarise(cf, p)
        arr = F._cf_arrays(agg, p, delay)
        labels = np.array(F.month_labels())
        disc = 1 / (1 + ((1 + p["discount_rate"]) ** (1 / 12) - 1)) ** np.arange(n)
        assert np.isclose((arr["net"] * disc).sum(), s["npv_5yr"], rtol=1e-12)
        assert np.isclose(arr["net"][np.char.startswith(labels, "2027")].sum(), s["in_year_2027_net"], rtol=1e-12)
        assert np.isclose(arr["benefit_cash"][labels == "2027-12"][0] * 12, s["run_rate_cash_dec2027"], rtol=1e-12)


def test_background_runs_yield_to_users():
    # a background thread waits while a user request is queued for the engine
    import threading, time
    S._waiting = 1
    got = []
    def bg():
        with S.background():
            S._acquire(); got.append(time.time()); S._lock.release()
    t = threading.Thread(target=bg); t.start(); time.sleep(0.3)
    assert not got                         # still waiting for the user
    S._waiting = 0; t.join(2)
    assert got


def test_severance_whatif_uses_the_users_number():
    cases = {"What if severance is 20%?": 1.2, "What if severance is 30% higher?": 1.3,
             "What if severance is cut by 25%?": 0.75, "What if severance is 10% lower?": 0.9}
    for q, want in cases.items():
        r = RT.route(q, {})
        assert r["params"]["delta"]["severance_multiplier"] == want, q
        assert r["params"]["readings"], q   # the interpretation is shown to the user
