"""Visualization registry: chart specifications built only from structured engine results.

Each builder returns a JSON spec the browser renders with Plotly (app/static/intel.js). Every spec carries
a title, units, an explanation, a source / scenario label and an accessible table (`alt`) with the same
numbers, so the chart is never the only way to read the result. Builders never compute business numbers:
they only reshape what a deterministic function passed in.
"""
from __future__ import annotations

REGISTRY = {
    # type: (required data fields, what it is for)
    "kpi": (["items"], "headline numbers with units and evidence class"),
    "bar": (["x", "y"], "compare a measure across categories"),
    "hbar": (["labels", "values"], "ranked comparison with long category names"),
    "grouped": (["x", "series"], "compare several measures or scenarios across categories"),
    "stacked": (["x", "series"], "composition of a total across categories"),
    "histogram": (["bins", "counts"], "distribution of a measure (pre-binned by the engine)"),
    "line": (["x", "series"], "change over time"),
    "waterfall": (["labels", "values"], "how a total is built from additions and subtractions"),
    "sankey": (["nodes", "links"], "flows of people between states"),
    "heatmap": (["x", "y", "z"], "a measure across two dimensions (e.g. option x mandate)"),
    "radar": (["axes", "series"], "multi-criteria profile of options"),
    "scatter": (["points"], "trade-off between two measures (Pareto view)"),
    "tornado": (["drivers", "low", "high"], "sensitivity of one outcome to each driver"),
    "timeline": (["tasks"], "plan tasks against the deadline"),
    "sunburst": (["ids", "labels", "parents", "values"], "hierarchy: units and layers"),
    "table": (["columns", "rows"], "exact values"),
}


def spec(kind: str, title: str, data: dict, *, units: str = "", explanation: str = "", source: str = "",
         alt: dict | None = None, layout: dict | None = None) -> dict:
    need = REGISTRY[kind][0]
    missing = [k for k in need if k not in data]
    if missing:
        raise ValueError(f"viz '{kind}' missing fields {missing}")
    return dict(type=kind, title=title, units=units, explanation=explanation, source=source or "Simplify engine · synthetic workforce",
                data=data, alt=alt or _auto_alt(kind, data), layout=layout or {})


def _auto_alt(kind, d):
    if kind in ("bar",):
        return dict(columns=["Category", "Value"], rows=[[a, b] for a, b in zip(d["x"], d["y"])])
    if kind == "hbar":
        return dict(columns=["Category", "Value"], rows=[[a, b] for a, b in zip(d["labels"], d["values"])])
    if kind in ("grouped", "stacked", "line"):
        cols = ["Category"] + [s["name"] for s in d["series"]]
        return dict(columns=cols, rows=[[x] + [s["y"][i] for s in d["series"]] for i, x in enumerate(d["x"])])
    if kind == "histogram":
        return dict(columns=["Bin", "Count"], rows=[[a, b] for a, b in zip(d["bins"], d["counts"])])
    if kind == "waterfall":
        return dict(columns=["Step", "Value"], rows=[[a, b] for a, b in zip(d["labels"], d["values"])])
    if kind == "heatmap":
        return dict(columns=["Row"] + list(d["x"]), rows=[[y] + list(row) for y, row in zip(d["y"], d.get("text", d["z"]))])
    if kind == "radar":
        return dict(columns=["Option"] + list(d["axes"]), rows=[[s["name"]] + list(s["r"]) for s in d["series"]])
    if kind == "scatter":
        return dict(columns=["Point", d.get("xlab", "x"), d.get("ylab", "y")], rows=[[p["label"], p["x"], p["y"]] for p in d["points"]])
    if kind == "tornado":
        return dict(columns=["Driver", "Low", "High"], rows=[[a, b, c] for a, b, c in zip(d["drivers"], d["low"], d["high"])])
    if kind == "timeline":
        return dict(columns=["Task", "Start", "End"], rows=[[t["name"], t["start"], t["end"]] for t in d["tasks"]])
    if kind == "sankey":
        n = d["nodes"]
        return dict(columns=["From", "To", "People"], rows=[[n[l["source"]], n[l["target"]], l["value"]] for l in d["links"]])
    if kind == "kpi":
        return dict(columns=["Measure", "Value", "Class"], rows=[[i["label"], i["value"], i.get("cls", "")] for i in d["items"]])
    if kind == "sunburst":
        return dict(columns=["Node", "Parent", "Value"], rows=[[a, b, c] for a, b, c in zip(d["labels"], d["parents"], d["values"])])
    if kind == "table":
        return dict(columns=d["columns"], rows=d["rows"])
    return {}


def kpi(items: list[dict], title="Key figures", **kw):
    """items: dict(label, value (formatted text), cls GIVEN/DERIVED/..., ref)."""
    return spec("kpi", title, dict(items=items), **kw)
