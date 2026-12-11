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
