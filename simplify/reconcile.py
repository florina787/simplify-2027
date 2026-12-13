"""Recommendation reconciliation.

Re-runs the five strategy options and the War Room S1 options on one baseline, one parameter version
and one engine version, independently re-checks NPV and the M2 minimum-span rule, and ranks the options
under the default weights and under alternative leadership priorities.

Run:  python -m simplify.reconcile      (writes outputs/strategy_reconciliation.csv and
                                          docs/audit/RECOMMENDATION_RECONCILIATION.md)
"""
from __future__ import annotations

import datetime as dt
import json
import os

import numpy as np
import pandas as pd

from . import assumptions as A, baseline as B, bottleneck as BN, decisions as DC, engine as E, service as S, strategy as ST

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

PRIORITIES = {
    "Default (value 35, risk 25, disruption 25, timing 15)": dict(value=0.35, risk=0.25, disruption=0.25, timing=0.15),
    "Value-first (CFO)": dict(value=0.60, risk=0.15, disruption=0.15, timing=0.10),
    "Risk-first (CRO)": dict(value=0.20, risk=0.50, disruption=0.20, timing=0.10),
    "People-first (CHRO)": dict(value=0.20, risk=0.20, disruption=0.50, timing=0.10),
    "Equal weights": dict(value=0.25, risk=0.25, disruption=0.25, timing=0.25),
}


def npv_independent(net: np.ndarray, rate: float) -> float:
    """Monthly discounting written separately from finance.summarise: NPV = sum net_t / (1+rate)^(t/12)."""
    t = np.arange(len(net))
    return float(np.sum(net / np.power(1.0 + rate, t / 12.0)))


def m2_independent(fut: pd.DataFrame, exempt_units: set[str]) -> dict:
    """Count direct reports by grouping employee rows on manager_id (in-scope managers only)."""
    f = fut[fut.in_scope]
    dr = fut.groupby("manager_id").employee_id.count()
    mgr = f[f.employee_id.isin(dr.index)].assign(dr=lambda d: d.employee_id.map(dr))
    small = mgr[mgr.dr < 6]
    in_exc = small[small.unit.isin(exempt_units)]
    status = "PASS" if small.empty else ("CONDITIONAL" if len(small) == len(in_exc) else "FAIL")
    return dict(managers=int(len(mgr)), below_6=int(len(small)), below_6_in_exception_units=int(len(in_exc)),
                units=sorted(set(small.unit)), status=status)


def run_options() -> list[dict]:
    rows = []
    for k, o in ST.OPTIONS.items():
        ov = dict(o["overrides"])
        p = A.default_params() | ov
        sid, res = S.run(ov, name=f"Option {k}: {o['name']}")
        s = res.summary
        val = ST.validate_mandates(res, ov)
        mand = {m["id"]: m["status"] for m in val["mandates"]}
        exempt = set(p.get("exempt_layers", [])) | set(p.get("exempt_structure", [])) | set(p.get("protect_units", [])) | set(p.get("exempt_cost", []))
        m2 = m2_independent(res.future_df, exempt)
        npv_re = npv_independent(res.cashflows.net.to_numpy(), p["discount_rate"])
        f, pe = s["finance"], s["people"]
        bns = BN.detect(s)
        units = {u["unit"]: u for u in s["units"]}
        cut = lambda u: round(units[u]["eliminated"] / units[u]["M0"], 3) if u in units and units[u]["M0"] else 0.0
        rows.append(dict(
            key=k, name=o["name"], scenario_id=sid, scenario_hash=s.get("scenario_hash"), overrides=json.dumps(ov, default=str),
            **{f"{m}": mand[m] for m in ("M1", "M2", "M3", "M4", "M5")},
            m2_recount=m2["status"], m2_below_6=m2["below_6"], m2_below_6_in_exception_units=m2["below_6_in_exception_units"], m2_units=",".join(m2["units"]),
            gross_mgr_cost_saving=s["manager_cost"]["reduction"], mgr_cost_reduction_pct=s["manager_cost"]["reduction_pct"],
            run_rate_cash_dec2027=f["run_rate_cash_dec2027"], net_2027=f["in_year_2027_net"], net_5yr=f["net_5yr"], one_time=f["one_time_cost"],
            severance=f["severance"], npv_engine=f["npv_5yr"], npv_recomputed=npv_re, npv_diff=npv_re - f["npv_5yr"],
            npv_p10=s["monte_carlo"]["npv"]["P10"], npv_p90=s["monte_carlo"]["npv"]["P90"], payback=f["payback_month"],
            exits_complete=s["feasibility"]["exits_complete"], buffer_weeks=s["feasibility"]["buffer_weeks"],
            displaced=pe["displaced"], redeployed=pe["redeployed"], exits=pe["exits"], involuntary=pe["involuntary_exits"],
            flow_reconciles=pe["displaced"] == pe["redeployed"] + pe["exits"],
            risk_index=sum(BN.SEV[b["severity"]] for b in bns), high_risks=sum(b["severity"] == "High" for b in bns),
            irm_cut=cut("IRM"), cib_cut=cut("CIB"), branch_cut=cut("CBL_BRANCH"),
            ca_warn_sites=s["legal"]["sites_ca_warn"], owbpa_40plus=s["legal"]["owbpa_40plus_exits"]))
    return rows


def rankings(opts: list[dict]) -> dict:
    out = {}
    for label, w in PRIORITIES.items():
        fr = ST.frontier(opts, w)
        rec = ST.recommend(opts, w)
        out[label] = dict(scores={p["key"]: p["score"] for p in fr["points"]}, recommended=rec.get("recommended"))
    return out


def warroom_s1() -> dict:
    r = S.war_room("S1")
    return dict(ranking=[dict(key=x["key"], name=x["name"], total=x["total"]) for x in r["ranking"]["ranking"]], weights=r["ranking"]["weights"])


def weight_region(opts: list[dict], key: str, step: float = 0.05) -> dict:
    """Share of the weight simplex (grid) on which `key` ranks first among feasible options, and the largest value weight there."""
    fr = ST.frontier(opts)
    comps = {p["key"]: p["components"] for p in fr["points"] if p["feasible"]}
    g = np.round(np.arange(0, 1 + 1e-9, step), 4)
    wins, total, vmax = 0, 0, None
    for v in g:
        for r in g:
            for d in g:
                t = 1 - v - r - d
                if t < -1e-9:
                    continue
                total += 1
                sc = {k: c["value"] * v + c["risk"] * r + c["disruption"] * d + c["timing"] * t for k, c in comps.items()}
                if max(sc, key=sc.get) == key:
                    wins += 1
                    vmax = v if vmax is None else max(vmax, v)
    return dict(option=key, share_of_weight_grid=round(wins / total, 3), max_value_weight_where_first=vmax, grid_step=step)


def main():
    t0 = dt.datetime.now()
    rows = run_options()
    df = pd.DataFrame(rows)
    os.makedirs(os.path.join(ROOT, "outputs"), exist_ok=True)
    df.to_csv(os.path.join(ROOT, "outputs", "strategy_reconciliation.csv"), index=False)
    opts = [ST.run_option(k) for k in ST.OPTIONS]  # scenario IDs are content hashes: same inputs give the same scenario
    rk = rankings(opts)
    regions = {k: weight_region(opts, k) for k in ("A", "C", "D")}
    wr = warroom_s1()
    meta = dict(generated=t0.isoformat(timespec="seconds"), engine=E.MODEL_VERSION, params=A.PARAM_VERSION, seed=A.default_params()["seed"],
                baseline=B.load(A.default_params()["headcount"], A.default_params()["seed"])["id"])
    json.dump(dict(meta=meta, options=rows, rankings=rk, regions=regions, warroom_s1=wr), open(os.path.join(ROOT, "outputs", "strategy_reconciliation.json"), "w", encoding="utf-8"),
              indent=1, default=str)
    print(json.dumps(dict(meta=meta, rankings=rk, regions=regions, warroom_s1=wr), indent=1, default=str))
    print(df[["key", "scenario_id", "M1", "M2", "m2_recount", "M3", "M4", "M5", "npv_engine", "npv_diff", "involuntary", "flow_reconciles"]].to_string())


if __name__ == "__main__":
    main()
