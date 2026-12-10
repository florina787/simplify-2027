"""Hierarchy integrity and calibration to the case fact sheet. Layers and spans must come from manager_id."""
import networkx as nx
import numpy as np
import pandas as pd

from simplify import orgmetrics as O


def _blank(s):
    return s.isna() | (s.astype(str).str.strip() == "")


def test_single_ceo_root_and_no_other_blank_manager(baseline):
    df = baseline["df"]
    roots = df[_blank(df.manager_id)]
    assert len(roots) == 1
    assert roots.employee_id.iloc[0] == "E000000"


def test_ids_unique_and_managers_exist(baseline):
    df = baseline["df"]
    assert df.employee_id.is_unique
    mids = df.manager_id[~_blank(df.manager_id)]
    assert mids.isin(df.employee_id).all(), "orphan manager_id"
    assert not (df.manager_id == df.employee_id).any(), "self-management"


def test_reporting_graph_is_a_tree(baseline):
    df = baseline["df"]
    e = df[~_blank(df.manager_id)]
    g = nx.DiGraph(list(zip(e.manager_id, e.employee_id)))
    assert nx.is_directed_acyclic_graph(g)
    assert nx.is_tree(g.to_undirected())


def test_layers_and_spans_are_derived_from_reporting_lines(baseline):
    df = baseline["df"]
    d = O.derive(df[["employee_id", "manager_id", "unit"]].copy())
    m = df.merge(d[["employee_id", "layer", "direct_reports"]], on="employee_id", suffixes=("", "_derived"))
    assert (m.layer == m.layer_derived).all()
    assert (m.direct_reports == m.direct_reports_derived).all()
    # independent recount: direct reports = number of rows naming the employee as manager
    cnt = df.manager_id.value_counts()
    assert (df.employee_id.map(cnt).fillna(0).astype(int) == df.direct_reports).all()


def test_calibration_all_targets_within_tolerance():
    from simplify import cli
    t = cli.calibrate()
    bad = t[~t.within_tolerance]
    assert bad.empty, bad[["metric", "target", "simulated", "tolerance"]].to_string()
    assert len(t) == 19


def test_baseline_matches_given_structure(baseline):
    df = baseline["df"]
    assert len(df) == 194369
    assert int(df.layer.max()) == 16
    assert abs(df.is_manager.mean() - 0.158) <= 0.002
    assert df.synthetic.all(), "every record must be flagged synthetic"
