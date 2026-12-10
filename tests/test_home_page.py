"""Front page (#home) data endpoint: real synthetic-baseline figures, labelled synthetic, no engine run."""
from fastapi.testclient import TestClient

from app.api import app

c = TestClient(app)


def test_home_endpoint_matches_baseline():
    d = c.get("/api/home").json()
    assert d["synthetic"] is True
    assert d["employees"] == sum(u["headcount"] for u in d["units"])
    assert len(d["units"]) == 14
    assert d["units"] == sorted(d["units"], key=lambda u: -u["headcount"])
    assert all(0 <= u["share_below_7"] <= 1 for u in d["units"])
    assert isinstance(d["brand_logo"], bool)


def test_static_landing_assets_served():
    for f in ("/cinema.js", "/cinema.css", "/media/decision-copilot.png"):
        assert c.get(f).status_code == 200, f
