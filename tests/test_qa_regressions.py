"""Regression tests for defects found by the randomized 20-run QA campaign (qa/run_campaign.py).

Each test names its defect ID from qa/randomized_20_run_failures.md. They fail on the code as it was
before the fix and pass after it.
"""
import numpy as np
import pytest


# D-01: some org seeds lost one or two employees in the generator (AssertionError -> HTTP 500)
@pytest.mark.parametrize("seed", [36559, 15167])
def test_generator_survives_seeds_that_used_to_crash(seed):
    from simplify import generate as G
    t = G.build_tree(194369, seed)
    assert len(t["unit"]) == 194369
    assert (t["manager"][1:] >= 0).all()            # everyone except the CEO has a manager
    # no unit has people in a layer beyond its own depth
    nUL = t["nUL"]
    for u in range(nUL.shape[0]):
        nz = np.nonzero(nUL[u, 2:])[0]
        assert nz[-1] - nz[0] + 1 == len(nz), f"unit {u} has a gap in its layers"


def test_reference_seed_org_is_unchanged_by_the_fix():
    """The fix must not move a single person in the reference organisation (seed 2027):
    regenerate it from scratch and compare with the stored baseline built before the fix."""
    from simplify import baseline as B, generate as G, orgmetrics as O
    stored = B.load()["df"]
    fresh = O.derive(G.attributes(G.build_tree(194369, 2027), 2027))
    assert len(fresh) == len(stored) == 194369
    for col in ["employee_id", "manager_id", "unit", "layer"]:
        assert (fresh[col].to_numpy() == stored[col].to_numpy()).all(), col


# D-04: unknown, mistyped or out-of-range overrides were silently accepted
BAD = [
    ({"min_spam": 9}, "unknown parameter"),
    ({"discount_rate": -0.1}, "outside the valid range"),
    ({"discount_rate": "ten"}, "must be a number"),
    ({"ai_adoption": float("nan")}, "finite"),
    ({"max_layer": 2}, "outside the valid range"),
    ({"headcount": 0}, "outside the valid range"),
    ({"min_span": 7.5}, "whole number"),
    ({"protect_units": ["NOT_A_UNIT"]}, "unknown business unit"),
    ({"unit_max_span": {"IRM": 0}}, "outside the valid range"),
    ({"phasing": [0.5, 0.5, 0.5, 0.5]}, "add up to 1"),
    ({"severance": {"min": 60, "max": 10}}, "must not exceed"),
    ({"routing": "telepathy"}, "must be one of"),
    ({"cro_irm_span_cap": "yes"}, "true or false"),
]


@pytest.mark.parametrize("ov,msg", BAD)
def test_invalid_overrides_are_rejected_with_a_reason(ov, msg):
    from simplify import validate as V
    with pytest.raises(V.OverrideError, match=msg):
        V.validate_overrides(ov)


def test_valid_overrides_pass_unchanged():
    from simplify import decision_record as DR, validate as V
    ov = DR.overrides()
    assert V.validate_overrides(ov) == ov
    assert V.validate_overrides({}) == {}
    assert V.validate_overrides({"discount_rate": 0.06, "unit_max_span": {"IRM": 8}, "implementation_delay_weeks": 13}) is not None


def test_every_default_parameter_is_valid():
    from simplify import assumptions as A, validate as V
    for k, v in A.default_params().items():
        V.validate_overrides({k: v})


def test_api_rejects_bad_overrides_before_running_the_engine(tmp_db):
    from fastapi.testclient import TestClient
    from app.api import app
    c = TestClient(app)  # no context manager: the warm-up thread does not start
    r = c.post("/api/run", json={"overrides": {"discount_rate": -1}})
    assert r.status_code == 422 and "discount_rate" in r.json()["detail"]
    r = c.post("/api/chat", json={"question": "Are the mandates met?", "overrides": {"bogus": 1}})
    assert r.status_code == 422 and "bogus" in r.json()["detail"]


# D-02: lab sources failed with "no such table: connector_events" on a fresh database
def test_lab_sources_work_on_a_fresh_database(tmp_db):
    from simplify import lab as L
    src = L._sources()  # bypass the 120 s cache so the fresh database is really read
    assert any(s["name"] == "Connector Events" for s in src)


# D-03: the Copilot quoted an unresolved fact with an empty value and no UNRESOLVED label
def test_unresolved_fact_is_labelled_in_retrieval_text():
    from simplify import rag
    doc = next(d for d in rag.corpus() if d["id"] == "U07")
    assert "UNRESOLVED" in doc["text"]
    assert ":  ." not in doc["text"]


def test_api_returns_json_for_unhandled_errors(tmp_db, monkeypatch):
    """D-05: an unhandled error used to drop the connection; it now returns a JSON 500 with a reference."""
    from fastapi.testclient import TestClient
    from app import api
    monkeypatch.setattr(api.S, "list_saved", lambda: 1 / 0)
    c = TestClient(api.app, raise_server_exceptions=False)
    r = c.get("/api/scenarios")
    assert r.status_code == 500 and "error_id" in r.json()


# D-06: on a fresh clone the Data Science Lab (the front page) failed with HTTP 500, because data/gold/catalog.json
# is only written by `cli train`, which the documented setup does not run. lab.py now builds the catalog on demand.
def test_lab_builds_catalog_when_missing(tmp_db, tmp_path, monkeypatch):
    from simplify import lab as L, lake
    monkeypatch.setattr(lake, "GOLD", str(tmp_path / "gold"))
    monkeypatch.setattr(lake, "SILVER", str(tmp_path / "silver"))
    assert not (tmp_path / "gold" / "catalog.json").exists()
    src = L._sources()
    assert len(src) > 5
    assert (tmp_path / "gold" / "catalog.json").exists()
