import os
import sys

import pytest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

# The suite asserts the deterministic template wording. A local Ollama/Qwen server (used automatically by the app
# when reachable) would rephrase answers, so tests point Ollama at a closed port unless SIMPLIFY_TEST_LIVE_LLM=1.
# External models stay off unless SIMPLIFY_ALLOW_EXTERNAL_LLM=1, as in the app.
if os.environ.get("SIMPLIFY_TEST_LIVE_LLM") != "1":
    os.environ["OLLAMA_HOST"] = "http://127.0.0.1:9"
    os.environ.pop("SIMPLIFY_ALLOW_EXTERNAL_LLM", None)
sys.path.insert(0, ROOT)


@pytest.fixture(scope="session")
def baseline():
    from simplify import baseline as B
    return B.load()


@pytest.fixture(scope="session")
def reference():
    """The memo's reference scenario, run once for the whole session."""
    from simplify import decision_record as DR, service as S
    sid, res = S.run(DR.overrides(), save=False)
    return sid, res


@pytest.fixture(scope="session")
def default_run():
    from simplify import service as S
    return S.run({}, save=False)


@pytest.fixture
def tmp_db(tmp_path, monkeypatch):
    """Write-tests use a throwaway SQLite file so test rows never enter the app's real telemetry or session log."""
    from simplify import service as S
    monkeypatch.setattr(S, "DB", str(tmp_path / "test_app.db"))
    return S.DB
