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


def test_basic_questions_route_to_the_right_answer():
    cases = {"what are the mandates?": "mandates_status", "list the mandates": "mandates_status", "how much does it save?": "savings_bridge",
             "what is the one-time cost?": "transition_costs", "what are the four asks?": "recommendation", "what is the deadline?": "feasibility",
             "how does AI affect this?": "ai_capacity", "what is the NPV?": "npv_range", "what is option C?": "strategy_detail"}
    for q, fn in cases.items():
        assert R.route(q).get("function") == fn, (q, R.route(q))


def test_mandates_answer_names_all_five():
    from simplify.intel import copilot as CP
    d = CP.ask("what are the mandates?")["direct"]
    assert all(m in d for m in ("M1", "M2", "M3", "M4", "M5")) and "layer 7" in d


def test_definitions_use_the_term_asked():
    from simplify.intel import copilot as CP
    for q, start in [("NPV stands for", "NPV:"), ("what does NPV stand for?", "NPV:"), ("what is the run-rate?", "Run-rate:"),
                     ("define cost avoidance", "Cost avoidance:"), ("what are P10 and P90", "P10 and P90:"), ("what is a layer?", "Layer:")]:
        a = CP.ask(q)
        assert a["direct"].startswith(start), (q, a["direct"][:60])
    assert "net present value" in CP.ask("NPV stands for")["direct"].lower()


def test_fact_questions_rank_the_matching_fact():
    from simplify.intel import copilot as CP
    assert CP.ask("what is the median pay?")["findings"][0].startswith("F14")
    assert CP.ask("what is the efficiency ratio?")["findings"][0].startswith("F10")
