"""Knowledge engine for the Decision Copilot: read-only access to everything the Copilot may say.

Every value carries a provenance tag so the answer can keep the four kinds of knowledge apart:
  GIVEN       case facts supplied with the assignment (register tag "Given")
  RESEARCHED  public evidence (evidence base status VERIFIED / SECONDARY; register tag "Researched")
  DERIVED     computed by the deterministic engine or a calculation in calc_registry
  ASSUMED     modelling assumptions from the assumption register (editable, sensitivity-tested)
plus UNRESOLVED (a public fact that could not be verified) and JUDGEMENT (the candidate's analyst view).

Nothing here writes to disk or to the scenario store. The reference scenario is computed on first use and
cached by service.run; loaders that fail record their error for the health view instead of raising.
"""
from __future__ import annotations

import datetime as dt
import json
import os
import threading
import time
from functools import lru_cache

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
TAG_OF_REGISTER = {"Given": "GIVEN", "Researched": "RESEARCHED", "Derived": "DERIVED", "Assumed": "ASSUMED"}
TAG_OF_FACT = {"VERIFIED": "RESEARCHED", "SECONDARY": "RESEARCHED", "UNRESOLVED": "UNRESOLVED"}

_lock = threading.Lock()
STATE: dict = {"engine": {"status": "not started", "ms": None, "error": None, "at": None},
               "last_success": None, "errors": []}  # errors: last 20 {error_id, at, stage, type}


def _now():
    return dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds")


def record_error(error_id: str, stage: str, exc: BaseException):
    """Keep a short, user-safe error log for the diagnostics view (type and stage only; no message, path or trace)."""
    with _lock:
        STATE["errors"] = (STATE["errors"] + [dict(error_id=error_id, at=_now(), stage=stage, type=type(exc).__name__)])[-20:]


def record_success():
    STATE["last_success"] = _now()


# ----------------------------------------------------------------------------- engine outputs (DERIVED)
def reference_overrides() -> dict:
    from .. import decision_record as DR
    return DR.overrides()


def summary(overrides: dict | None = None) -> dict:
    """Engine summary for a scenario; None means the reference scenario (the memo's option C)."""
    from .. import service as S
    ov = reference_overrides() if overrides is None else overrides
    t0 = time.perf_counter()
    try:
        s = S.run(ov or None, save=False)[1].summary
    except Exception as e:
        if overrides is None:
            STATE["engine"] = dict(status="error", ms=None, error=type(e).__name__, at=_now())
        raise
    if overrides is None:
        STATE["engine"] = dict(status="ready", ms=round((time.perf_counter() - t0) * 1000), error=None, at=_now())
    return s


def cached(overrides: dict | None) -> bool:
    """True when this scenario is already in the service cache (answering will not trigger a 12-second run)."""
    from .. import engine as E, service as S
    try:
        return E.params_hash(E.merge_params(overrides or None)) in S._cache
    except Exception:
        return False


def engine_ready() -> bool:
    return STATE["engine"]["status"] == "ready"


def warm():
    """Compute the reference scenario in the background so the first analytical question is fast."""
    if STATE["engine"]["status"] in ("ready", "warming"):
        return
    STATE["engine"]["status"] = "warming"

    def _go():
        try:
            summary()
        except Exception:
            pass
    threading.Thread(target=_go, daemon=True).start()


# ----------------------------------------------------------------------------- strategy reconciliation (DERIVED, committed file)
@lru_cache(maxsize=1)
def reconciliation() -> dict:
    with open(os.path.join(ROOT, "outputs", "strategy_reconciliation.json"), encoding="utf-8") as f:
        return json.load(f)


def options() -> list[dict]:
    return reconciliation()["options"]


def option(key: str) -> dict:
    return {o["key"]: o for o in options()}[key.upper()]


def strategies() -> dict:
    from .. import strategy as ST
    return ST.OPTIONS


# ----------------------------------------------------------------------------- register, facts, stakeholders
@lru_cache(maxsize=1)
def register() -> list[dict]:
    from .. import assumptions as A
    rows = A.register_rows()
    for r in rows:
        r["provenance"] = TAG_OF_REGISTER.get(r.get("tag"), "ASSUMED")
    return rows


def register_item(id_: str) -> dict | None:
    return {r["id"].upper(): r for r in register()}.get(id_.upper())


@lru_cache(maxsize=1)
def facts() -> list[dict]:
    from .. import evidence as EV
    out = []
    for f in EV.FACTS:
        f = dict(f)
        f["provenance"] = TAG_OF_FACT.get(f.get("status"), "UNRESOLVED")
        out.append(f)
    return out


def fact(id_: str) -> dict | None:
    return {f["fact_id"]: f for f in facts()}.get(id_.upper())


def stakeholders() -> dict:
    from .. import decisions as DC
    return DC.STAKEHOLDERS


def proposal() -> dict:
    from .. import decision_record as DR
    return DR.PROPOSAL


def calc(id_: str) -> dict | None:
    from .. import calc_registry as CR
    return {c["id"]: c for c in CR.CALCS}.get(id_.upper())


def calcs() -> list[dict]:
    from .. import calc_registry as CR
    return CR.CALCS


@lru_cache(maxsize=1)
def baseline() -> dict:
    from .. import baseline as B
    return B.load()


def baseline_df():
    return baseline()["df"]


MANDATES = {
    "M1": dict(text="No employee sits below layer 7 (CEO = layer 1).", metric="employees below layer 7", calc="ORG-01"),
    "M2": dict(text="Every people manager has at least 6 direct reports; exceptions need Operating Committee approval.", metric="managers below 6 reports", calc="ORG-02"),
    "M3": dict(text="Average span of control is at least 8.", metric="average span", calc="ORG-03"),
    "M4": dict(text="People-manager cost falls by at least 25%.", metric="manager cost reduction", calc="FIN-10"),
    "M5": dict(text="All of the above are complete by 31 December 2027.", metric="critical-path finish vs deadline", calc="DQ-02"),
}


def status() -> dict:
    """Which knowledge sources load right now (used by the health view)."""
    out = {}
    for name, fn in (("reconciliation", reconciliation), ("register", register), ("facts", facts), ("calc_registry", calcs),
                     ("stakeholders", stakeholders), ("proposal", proposal)):
        try:
            v = fn()
            out[name] = dict(ok=True, items=len(v) if hasattr(v, "__len__") else 1)
        except Exception as e:
            out[name] = dict(ok=False, error=type(e).__name__)
    return out
