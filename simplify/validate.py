"""Validation of scenario overrides before they reach the engine.

Why this exists (QA campaign defect D-02): the engine used to accept any key and
any value, so a typo ("min_spam": 9) was silently ignored and a negative discount
rate or a string where a number belongs produced either a crash (HTTP 500) or a
plausible-looking but meaningless answer. Every override is now checked against
the parameter's default type and a documented valid range. A bad request is
rejected with a plain-English message; nothing is silently dropped or clamped.

Ranges are deliberately wide (they bound what the model can represent, not what
is sensible policy). Fixed case facts (headcount, layer limit 7, minimum span 6,
average span 8, cost target 25%) can still be overridden for what-if study,
within the ranges below; the mandate checker then reports PASS/FAIL against the
board's actual mandates, so a changed target never hides a mandate violation.
"""
from __future__ import annotations

import math

from . import assumptions as A


class OverrideError(ValueError):
    """Raised when a scenario override is unknown, the wrong type or out of range."""


UNITS = set(A.UNIT_KEYS)

# key -> (min, max) for numbers. Inclusive.
RANGES: dict[str, tuple[float, float]] = {
    "headcount": (150_000, 250_000),       # generator is calibrated around the case's 194,369
    "seed": (0, 2**31 - 1),
    "median_comp": (20_000, 500_000),
    "mgr_comp_multiple": (1.0, 5.0),
    "load": (0.0, 1.0),
    "max_layer": (3, 16),                  # layer 1 = CEO, 2 = unit heads: a 2-layer bank is not representable
    "min_span": (1, 30),
    "avg_span_target": (1.0, 30.0),
    "cost_target": (0.0, 0.9),
    "redeploy_rate": (0.0, 1.0),
    "att_mgr": (0.0, 1.0),
    "att_ic": (0.0, 1.0),
    "top_mult": (1.0, 10.0),
    "max_unit_cut": (0.0, 1.0),
    "discount_rate": (0.0, 0.5),
    "transition_per_exit": (0, 1_000_000),
    "reskill_per_redeploy": (0, 1_000_000),
    "pay_protect_months": (0, 60),
    "redeploy_pay_share": (0.0, 2.0),
    "program_cost": (0, 10_000_000_000),
    "backfill_share": (0.0, 1.0),
    "ai_adoption": (0.0, 1.0),
    "ai_capacity_to_cash": (0.0, 1.0),
    "ai_review_share": (0.0, 1.0),
    "horizon_years": (1, 10),
    "reinvest_share": (0.0, 1.0),
    "reinvest_revenue_multiple": (0.0, 10.0),
    "contribution_margin": (0.0, 1.0),
    "ai_platform_per_seat_month": (0.0, 10_000.0),
    "implementation_delay_weeks": (0, 104),
    "ai_delay_months": (0, 36),
    "token_price_multiplier": (0.0, 100.0),
    "severance_multiplier": (0.0, 10.0),
    "training_capacity_per_month": (1, 100_000),
    "retention_budget_per_top_manager": (0, 1_000_000),
    "ai_implementation_investment": (0, 10_000_000_000),
}
SEVERANCE_RANGES = {"per_year": (0, 52), "min": (0, 104), "max": (0, 260), "base_share": (0.0, 1.0)}
UNIT_LISTS = {"exempt_cost", "exempt_structure", "exempt_layers", "protect_units"}
STRINGS = {"routing": {"routed", "single", "hybrid"}}


def _num(key: str, v, lo: float, hi: float, want_int: bool):
    if isinstance(v, bool) or not isinstance(v, (int, float)):
        raise OverrideError(f"'{key}' must be a number, got {type(v).__name__} {v!r}")
    if isinstance(v, float) and not math.isfinite(v):
        raise OverrideError(f"'{key}' must be a finite number, got {v!r}")
    if want_int and isinstance(v, float) and not v.is_integer():
        raise OverrideError(f"'{key}' must be a whole number, got {v!r}")
    if not lo <= v <= hi:
        raise OverrideError(f"'{key}' = {v!r} is outside the valid range {lo:g} to {hi:g}")


def validate_overrides(ov: dict | None) -> dict:
    """Return the overrides unchanged if valid; raise OverrideError naming the first problem otherwise."""
    if ov is None:
        return {}
    if not isinstance(ov, dict):
        raise OverrideError("overrides must be a JSON object of parameter: value")
    defaults = A.default_params()
    for k, v in ov.items():
        if k not in defaults:
            raise OverrideError(f"unknown parameter '{k}'. Valid parameters: {', '.join(sorted(defaults))}")
        d = defaults[k]
        if k in RANGES:
            _num(k, v, *RANGES[k], want_int=isinstance(d, int) and not isinstance(d, bool))
        elif k in UNIT_LISTS:
            if not isinstance(v, list) or not all(isinstance(x, str) for x in v):
                raise OverrideError(f"'{k}' must be a list of business-unit keys")
            bad = [x for x in v if x not in UNITS]
            if bad:
                raise OverrideError(f"'{k}' contains unknown business unit(s) {bad}. Valid: {', '.join(A.UNIT_KEYS)}")
        elif k == "unit_max_span":
            if not isinstance(v, dict):
                raise OverrideError("'unit_max_span' must be an object of unit: maximum span")
            for u, s in v.items():
                if u not in UNITS:
                    raise OverrideError(f"'unit_max_span' has unknown business unit '{u}'")
                _num(f"unit_max_span.{u}", s, 1, 100, want_int=True)
        elif k == "severance":
            if not isinstance(v, dict):
                raise OverrideError("'severance' must be an object")
            for sk, sv in v.items():
                if sk not in SEVERANCE_RANGES:
                    raise OverrideError(f"'severance' has unknown field '{sk}'")
                _num(f"severance.{sk}", sv, *SEVERANCE_RANGES[sk], want_int=sk != "base_share")
        elif k == "phasing":
            if not isinstance(v, list) or len(v) != len(d):
                raise OverrideError(f"'phasing' must be a list of {len(d)} quarterly shares")
            for i, x in enumerate(v):
                _num(f"phasing[{i}]", x, 0.0, 1.0, want_int=False)
            if abs(sum(v) - 1.0) > 1e-6:
                raise OverrideError(f"'phasing' shares must add up to 1, got {sum(v):.4f}")
        elif k == "cro_irm_span_cap":
            if not isinstance(v, bool):
                raise OverrideError("'cro_irm_span_cap' must be true or false")
        elif k in STRINGS:
            if v not in STRINGS[k]:
                raise OverrideError(f"'{k}' must be one of {sorted(STRINGS[k])}")
        elif isinstance(d, dict):
            if not isinstance(v, dict):
                raise OverrideError(f"'{k}' must be an object")
            unknown = [x for x in v if x not in d]
            if unknown:
                raise OverrideError(f"'{k}' has unknown field(s) {unknown}")
            for sk, sv in v.items():
                if isinstance(d[sk], (int, float)) and not isinstance(d[sk], bool):
                    _num(f"{k}.{sk}", sv, 0, 1e12, want_int=False)
        elif isinstance(d, str):
            if not isinstance(v, str) or not v.strip():
                raise OverrideError(f"'{k}' must be a non-empty string")
        else:  # pragma: no cover - every default type is handled above
            raise OverrideError(f"'{k}' cannot be overridden")
    p = {**defaults, **ov}
    if isinstance(p.get("severance"), dict):
        sev = {**defaults["severance"], **(ov.get("severance") or {})}
        if sev["min"] > sev["max"]:
            raise OverrideError("'severance.min' must not exceed 'severance.max'")
    return ov
