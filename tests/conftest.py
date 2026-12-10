import os
import sys

import pytest

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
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
