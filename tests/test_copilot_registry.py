"""The Copilot answers questions about its own evidence tables instead of calling them out of scope."""
from simplify.intel import router as R
from simplify.intel import compute as C


def test_calculation_registry_routes():
    for q in ["what is calculation registry?", "What is the calculation registry", "calc registry", "list the calculations", "what is a calc ID"]:
        r = R.route(q)
        assert r["kind"] == "answer" and r["function"] == "calc_registry", (q, r)


def test_calibration_table_routes():
    r = R.route("what is the calibration table?")
    assert r["kind"] == "answer" and r["function"] == "calibration_overview"


def test_calc_registry_answer_lists_every_calculation():
    from simplify.intel import kb
    a = C.calc_registry({})
    assert str(len(kb.calcs())) in a["direct"]
    assert len(a["visuals"][0]["data"]["rows"]) == len(kb.calcs())


def test_page_names_route_to_that_page():
    for q, page in [("data map", "datamap"), ("What is the data map?", "datamap"), ("explain the org design studio", "studio"),
                    ("show me the strategy frontier", "strategy"), ("what is the challenge page", "challenge"), ("what is the leadership session", "session")]:
        r = R.route(q)
        assert r["kind"] in ("page", "answer") and r["page"] == page, (q, r)
    assert R.route("data map")["function"] == "datamap_explain"
    # ordinary questions are not captured by page names
    assert R.route("what if we delay by 3 months").get("function") == "whatif_delay"
    assert R.route("explain the model").get("function") == "model_explain"


def test_data_map_answer_uses_real_counts():
    from simplify.intel import copilot as CP
    a = CP.ask("data map", page="datamap")
    assert a["kind"] == "answer" and "Data Map" in a["direct"]
    assert "stakeholder" not in a["direct"].lower()
    rows = a["visuals"][0]["data"]["rows"]
    assert any(r[0] == "Synthetic HR roster" and r[2] == 194369 for r in rows)
    assert any(r[0].startswith("Fact base") for r in rows)
