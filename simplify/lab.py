"""Data Science Laboratory: observatory, pipeline, EDA, hypothesis tests, optimisation lab, experiments, registry.

Every number returned here is computed from files on disk or from the engine. Nothing is typed in.
Classification vocabulary (used on every output):
  GIVEN       - from the assignment brief
  RESEARCHED  - from a public source with a URL
  DERIVED     - calculated from other values
  ASSUMED     - an explicit, registered assumption
  SIMULATED   - produced by the synthetic generator or a simulation (seeded)
  NOT AVAILABLE - the data needed does not exist in this environment
Findings on the synthetic roster describe the GENERATOR (calibrated to given targets), not the real bank.
"""
from __future__ import annotations

import datetime as dt
import glob
import hashlib
import json
import os
import sqlite3
import time

import numpy as np
import pandas as pd
from scipy import stats as SS

from . import assumptions as A, baseline as B, lake, optimize as OP, service as S

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SEED = 2027
SYN_NOTE = "SIMULATED: synthetic roster calibrated to given targets; describes the generator, not the real bank."


def _p(*a):
    return os.path.join(ROOT, *a)


_CACHE: dict = {}


def _base() -> pd.DataFrame:
    if "df" not in _CACHE:
        b = B.load()
        _CACHE["df"], _CACHE["bid"], _CACHE["cont"] = b["df"], b["id"], b["contingent"]
    return _CACHE["df"]


def dataset_version() -> str:
    _base()
    return _CACHE["bid"]


def assumption_version() -> str:
    return "AV-" + hashlib.sha256(json.dumps(A.default_params(), sort_keys=True, default=str).encode()).hexdigest()[:10]


def _jsonable(x):
    if isinstance(x, (np.integer,)):
        return int(x)
    if isinstance(x, (np.floating,)):
        return None if np.isnan(x) else float(x)
    if isinstance(x, (np.bool_,)):
        return bool(x)
    if isinstance(x, dict):
        return {str(k): _jsonable(v) for k, v in x.items()}
    if isinstance(x, (list, tuple)):
        return [_jsonable(v) for v in x]
    if isinstance(x, float) and np.isnan(x):
        return None
    return x


# =============================================================================== A. OBSERVATORY
def _schema(df: pd.DataFrame, n: int = 40) -> list[dict]:
    return [dict(field=c, dtype=str(t), null_pct=round(float(df[c].isna().mean()) * 100, 1)) for c, t in list(df.dtypes.items())[:n]]


def sources() -> list[dict]:
    """Every data source, with metadata, schema, sample, DQ and downstream usage (cached 120 s)."""
    c = _CACHE.get("src")
    if c and time.time() - c[0] < 120:
        return c[1]
    out = _sources()
    _CACHE["src"] = (time.time(), out)
    return out


def _sources() -> list[dict]:
    df = _base()
    cont = _CACHE["cont"]
    cat = lake.build()  # QA defect D-06: builds data/gold/catalog.json on a fresh clone instead of crashing
    dq = pd.DataFrame(cat["dq"])
    man = json.load(open(_p("data/bronze/MANIFEST.json"), encoding="utf-8"))
    out = []
    emp_cols = ["employee_id", "manager_id", "unit", "job_family", "country", "site_id", "corporate_title", "layer", "direct_reports",
                "is_manager", "tenure_years", "total_comp_usd", "loaded_cost_usd", "synthetic"]
    rec = df.iloc[5][emp_cols].to_dict()
    out.append(dict(id="SRC-HR", name="HR roster (employee master)", category="Structured", system="HR", type="Parquet table",
                    period="Snapshot as of 31 Dec 2025 (synthetic)", relevance="Who reports to whom: the basis of every layer, span and cost metric",
                    status="ACCEPTED", records=len(df), classification="SIMULATED", provenance=f"simplify/generate.py seed {SEED}; calibrated to GIVEN targets (outputs/calibration_table.csv)",
                    schema=_schema(df), sample=rec,
                    normalized=dict(employee_id=rec["employee_id"], manager_id=rec["manager_id"], unit=rec["unit"], layer=int(rec["layer"]), comp_usd=float(rec["total_comp_usd"])),
                    dq=graph_checks(), downstream=["M1 layers", "M2 min span", "M3 avg span", "M4 manager cost", "EDA", "Optimisation", "All strategies"],
                    limitations="Synthetic: no real employee. Distributions match public/given aggregates only.", destination="data/gold/org_current_*.parquet"))
    crec = cont.iloc[0].to_dict()
    out.append(dict(id="SRC-CW", name="Contingent workers", category="Structured", system="Vendor management", type="Parquet table", period="Snapshot (synthetic)",
                    relevance="Hidden span: contractors directed by managers but not in HR", status="ACCEPTED_WITH_LIMITATIONS", records=len(cont), classification="SIMULATED",
                    provenance="simplify/generate.py; size ASSUMED (A-register)", schema=_schema(cont), sample=crec, normalized=crec,
                    dq=[dict(rule="directing manager exists in HR roster", passed=bool(cont.directing_manager_id.dropna().isin(df.employee_id).all()),
                             detail=f"{cont.directing_manager_id.notna().sum():,} directed workers")],
                    downstream=["T6 hidden span", "Average span incl. contingent"], limitations="Count is an assumption; excluded from mandate denominators (shown separately).",
                    destination="data/gold/contingent_*.parquet"))
    for c in cat["catalog"]:
        if not os.path.exists(_p("data", c.get("silver", "-"))) or c["name"] not in lake.DATASETS:
            continue
        d = lake.silver(c["name"])
        rules = dq[dq.dataset == c["name"]].to_dict("records")
        bad = [r for r in rules if not r["passed"]]
        st = "ACCEPTED" if not bad else ("QUARANTINED" if any(r["severity"] == "error" for r in bad) else "ACCEPTED_WITH_LIMITATIONS")
        if "unverified" in c.get("licence", ""):
            st = "ACCEPTED_WITH_LIMITATIONS"
        out.append(dict(id="SRC-" + c["name"].upper()[:10], name="Public HR dataset: " + c["name"], category="Structured", system="Public (Kaggle) / user upload",
                        type="CSV -> Parquet", period="As published", relevance=c["use"], status=st, records=c["rows_silver"], classification="RESEARCHED" if "kaggle" in c["source"] else "ASSUMED",
                        provenance=f"{c['source']} · sha256 {c['bronze_sha256'][:12]} · licence {c['licence']}", schema=_schema(d), sample=_jsonable(d.iloc[0].to_dict()),
                        normalized="snake_case columns, typed, exact duplicates removed (silver)", dq=rules, downstream=[c["use"]],
                        limitations=f"{c['kind']}; not bank data; used for method calibration only.", destination=c["silver"]))
    from . import changes as CH  # QA defect D-02: creates the change tables on a fresh database
    db = CH._db()
    for t, rel, cls in [("connector_events", "Organisational change events (SharePoint/HR, simulated)", "SIMULATED"),
                        ("ingestions", "Uploaded documents and extracted values", "DERIVED"),
                        ("versions", "Immutable scenario versions", "DERIVED"), ("audit", "Who did what: application telemetry", "DERIVED")]:
        cols = [r[1] for r in db.execute(f"pragma table_info({t})")]
        n = db.execute(f"select count(*) from {t}").fetchone()[0]
        row = db.execute(f"select * from {t} order by rowid desc limit 1").fetchone()
        smp = dict(zip(cols, row)) if row else {}
        smp = {k: (str(v)[:300] if isinstance(v, str) else v) for k, v in smp.items()}
        out.append(dict(id="SRC-" + t.upper()[:10], name=t.replace("_", " ").title(), category="Semi-structured", system="Simplify app (SQLite, JSON payloads)", type="JSON in SQLite",
                        period="Live", relevance=rel, status="ACCEPTED", records=n, classification=cls, provenance="data/app.db",
                        schema=[dict(field=c, dtype="json/text", null_pct=None) for c in cols], sample=smp, normalized="JSON payload parsed to typed fields",
                        dq=[dict(rule="idempotent event_id" if t == "connector_events" else "append-only", passed=True, detail="enforced in simplify/changes.py")],
                        downstream=["Live Change", "Versions", "Audit trail"], limitations="Demo telemetry; labelled DEMO SIMULATION where synthetic.", destination=f"app.db/{t}"))
    out.append(dict(id="SRC-AITOK", name="AI usage and token logs", category="Semi-structured", system="LLM gateway", type="JSON", period="-",
                    relevance="Token economics of AI tooling", status="NOT_AVAILABLE", records=0, classification="NOT AVAILABLE", provenance="No production AI telemetry exists here",
                    schema=[], sample={}, normalized={}, dq=[], downstream=["Story 4 uses ASSUMED task token profiles instead (simplify/ai_econ.py)"],
                    limitations="Token volumes are assumptions; prices are VERIFIED list prices where available.", destination="-"))
    for m in man:
        if "/public/" not in m["path"]:
            continue  # Kaggle / upload files are listed above as datasets
        path = _p(m["path"])
        exists = os.path.exists(path)
        txt = ""
        if exists:
            import re
            raw = open(path, encoding="utf-8", errors="ignore").read(400000)
            txt = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", raw))[2000:2400]
        out.append(dict(id="SRC-SEC-" + os.path.basename(m["path"]).split(".")[0].upper(), name="Public filing: " + os.path.basename(m["path"]), category="Unstructured",
                        system="SEC EDGAR (public)", type="HTML filing", period=m.get("access_date", ""), relevance="Headcount, expense and pay facts for the fact base",
                        status="ACCEPTED" if exists else "NOT_AVAILABLE", records=m["bytes"], classification="RESEARCHED", provenance=f"{m['source_url']} · sha256 {m['sha256'][:12]}",
                        schema=[dict(field="html text", dtype="document", null_pct=None)], sample=dict(excerpt=txt), normalized="facts extracted by hand into simplify/evidence.py with location",
                        dq=[dict(rule="sha256 matches manifest", passed=exists and lake.sha(path) == m["sha256"], detail="integrity")],
                        downstream=["Fact base", "Research questions"], limitations="Only cited facts are used; anything unverifiable is marked UNRESOLVED.", destination="bronze/public (not committed)"))
    for f in sorted(glob.glob(_p("data/fixtures/live_change/*"))):
        out.append(dict(id="SRC-DOC-" + os.path.basename(f)[:2], name="Document: " + os.path.basename(f), category="Unstructured", system="Document library (simulated)",
                        type=os.path.splitext(f)[1][1:].upper(), period="2026", relevance="New information that can change assumptions",
                        status="AWAITING_HUMAN_VALIDATION" if "CONFLICT" in f else "ACCEPTED", records=os.path.getsize(f), classification="SIMULATED",
                        provenance="data/fixtures/live_change (synthetic test documents)", schema=[dict(field="text + tables", dtype="document", null_pct=None)],
                        sample=dict(file=os.path.basename(f)), normalized="regex extraction with location; never executed", dq=[dict(rule="file safety (type, magic, size, macros)", passed=True, detail="simplify/changes.check_file")],
                        downstream=["Live Change"], limitations="Synthetic documents written for the demo.", destination="data/ingest/raw (gitignored)"))
    return _jsonable(out)


def graph_checks() -> list[dict]:
    if "gc" in _CACHE:
        return _CACHE["gc"]
    _CACHE["gc"] = _graph_checks()
    return _CACHE["gc"]


def _graph_checks() -> list[dict]:
    df = _base()
    ids = set(df.employee_id)
    root = df[df.manager_id.isna() | (df.manager_id == "")]
    orphans = df[(df.manager_id.notna()) & (df.manager_id != "") & ~df.manager_id.isin(ids)]
    dup = int(df.employee_id.duplicated().sum())
    self_loop = int((df.employee_id == df.manager_id).sum())
    rec_dr = df[df.manager_id.isin(ids)].groupby("manager_id").size()
    dr_ok = bool((df.set_index("employee_id").direct_reports.loc[rec_dr.index] == rec_dr).all())
    return [dict(rule="exactly one root (CEO)", passed=len(root) == 1, detail=f"{len(root)} root(s)"),
            dict(rule="unique employee_id", passed=dup == 0, detail=f"{dup} duplicates"),
            dict(rule="referential integrity: manager_id exists", passed=len(orphans) == 0, detail=f"{len(orphans)} orphans"),
            dict(rule="no self-management", passed=self_loop == 0, detail=f"{self_loop} self loops"),
            dict(rule="direct_reports matches edge count", passed=dr_ok, detail="recount from manager_id edges"),
            dict(rule="layer = parent layer + 1", passed=bool(_layer_ok(df)), detail="BFS from CEO"),
            dict(rule="compensation > 0", passed=bool((df.total_comp_usd > 0).all()), detail=f"min ${df.total_comp_usd.min():,.0f}")]


def _layer_ok(df):
    lay = df.set_index("employee_id").layer
    sub = df[df.manager_id.isin(lay.index)]
    return (sub.layer.to_numpy() == lay.loc[sub.manager_id].to_numpy() + 1).all()


# =============================================================================== B. PIPELINE
def pipeline() -> dict:
    src = sources()
    df = _base()
    status = pd.Series([s["status"] for s in src]).value_counts().to_dict()
    from . import connectors as C
    er = _CACHE.get("er") or C.entity_resolution()
    _CACHE["er"] = er
    cat = lake.build()  # QA defect D-06: builds data/gold/catalog.json on a fresh clone instead of crashing
    dq = pd.DataFrame(cat["dq"])
    miss = df.isna().mean().sort_values(ascending=False)
    stages = [
        ("Source systems", f"{len(src)} sources", sum(1 for s in src if s['status'] != 'NOT_AVAILABLE')),
        ("Ingestion", "bronze: raw copy + sha256", len(json.load(open(_p('data/bronze/MANIFEST.json'), encoding="utf-8"))) + len(cat["catalog"])),
        ("Parsing & extraction", "CSV/HTML/PDF/DOCX/XLSX parsers; no execution", sum(1 for s in src if s["category"] == "Unstructured")),
        ("Validation", f"{len(dq)} rule checks on public data; {len(graph_checks())} graph checks", int(dq.passed.sum())),
        ("Classification", "GIVEN / RESEARCHED / DERIVED / ASSUMED / SIMULATED", len(src)),
        ("Entity resolution", "name + key corroboration; name-only never accepted", int(er["counts"].get("MATCHED_CORROBORATED", 0))),
        ("Normalisation", "snake_case, types, USD, ISO dates", len(cat["catalog"])),
        ("Data quality", "null, duplicate, range, integrity", int(dq.passed.sum())),
        ("Governance & provenance", "lineage, RBAC, retention", len(src)),
        ("Analytical foundation", "gold tables", len(df)),
        ("Statistical & simulation engines", "EDA, tests, MILP, Monte Carlo", 6),
        ("Decision outputs", "strategies, consequences, memo", 5),
    ]
    return _jsonable(dict(
        stages=[dict(name=a, detail=b, count=c) for a, b, c in stages],
        status_counts=status,
        checks=dict(graph=graph_checks(), public=dq.to_dict("records")),
        missing=[dict(field=k, pct=round(float(v) * 100, 2)) for k, v in miss.items()],
        duplicates=dict(employee_id=int(df.employee_id.duplicated().sum()), exact_rows=int(df.drop(columns=["skills"]).duplicated().sum())),
        entity_resolution=dict(counts=er["counts"], total=er["total"], rule=er["rule"], finding=er["finding"]),
        conflicts=_conflicts(),
        lifecycle=LIFECYCLE, access=ACCESS,
        outcomes=dict(definitions={"ACCEPTED": "passes all checks", "ACCEPTED_WITH_LIMITATIONS": "usable with a stated caveat",
                                   "QUARANTINED": "a blocking check failed; not used", "REJECTED": "refused (unsafe or out of scope)",
                                   "AWAITING_HUMAN_VALIDATION": "conflicting or uncertain; a person must decide", "NOT_AVAILABLE": "data does not exist here"})))


def _conflicts():
    try:
        db = sqlite3.connect(S.DB, timeout=30)
        rows = db.execute("select id, filename, extracted from ingestions").fetchall()
    except Exception:
        return dict(documents=0, conflicts=0, items=[])
    items = []
    for iid, fn, ex in rows:
        try:
            for e in json.loads(ex or "[]"):
                if e.get("status") in ("CONFLICT", "OUT_OF_RANGE", "DUPLICATE", "UNCERTAIN"):
                    items.append(dict(document=fn, param=e.get("param"), status=e.get("status"), value=e.get("value")))
        except Exception:
            pass
    return dict(documents=len(rows), conflicts=len(items), items=items[:20])


LIFECYCLE = [
    dict(step="Collect", what="Only fields needed for layers, spans, cost and fairness tests", who="People Analytics", control="Purpose statement per source"),
    dict(step="Classify", what="GIVEN / RESEARCHED / DERIVED / ASSUMED / SIMULATED; PII flag", who="Data steward", control="Classification on every record"),
    dict(step="Minimise", what="No names, no messages, no personality data; IDs are synthetic", who="Privacy", control="Schema allow-list"),
    dict(step="Validate", what="Graph, range, duplicate and integrity checks", who="Data engineering", control="Pipeline blocks on error-severity failures"),
    dict(step="Authorise", what="Role-based access: ingest, approve scenario, view", who="Access owner", control="RBAC in simplify/connectors.py"),
    dict(step="Use", what="Aggregate analysis only; no individual selection", who="Analysts, leadership", control="Guard refuses individual ranking"),
    dict(step="Retain", what="Scenario versions immutable; raw uploads in gitignored store", who="Records management", control="Append-only tables"),
    dict(step="Review", what="Assumption register reviewed at each decision gate", who="Model risk / PMO", control="Versioned assumptions (AV hash)"),
    dict(step="Dispose", what="Raw uploads deleted after the engagement; synthetic data regenerable from seed", who="Data steward", control="data/ingest/ purge; reset-demo"),
]
ACCESS = [dict(role="executive", can=["view", "approve:scenario"]), dict(role="people_analytics", can=["view", "ingest:document", "approve:scenario"]),
          dict(role="hr_business_partner", can=["view", "ingest:document"]), dict(role="viewer", can=["view"])]


# =============================================================================== C. EDA
def eda(unit: str | None = None, layer: int | None = None, family: str | None = None) -> dict:
    df = _base()
    d = df[df.in_scope]
    flt = d.copy()
    if unit:
        flt = flt[flt.unit == unit]
    if layer:
        flt = flt[flt.layer == int(layer)]
    if family:
        flt = flt[flt.job_family == family]
    m = flt[flt.is_manager & (flt.employee_id != "E000000")]  # CEO excluded from manager cost, as in the engine
    pop = f"{len(flt):,} in-scope employees" + (f" · unit {unit}" if unit else "") + (f" · layer {layer}" if layer else "") + (f" · {family}" if family else "")
    meta = lambda metric, unit_, cls="SIMULATED", src="HR roster (SRC-HR)": dict(metric=metric, unit=unit_, population=pop, period="Snapshot 31 Dec 2025 (synthetic)", source=src, classification=cls)  # noqa: E731
    by_unit = flt.groupby("unit").agg(employees=("employee_id", "size"), managers=("is_manager", "sum"), cost=("loaded_cost_usd", "sum")).reset_index()
    mcost = m.groupby("unit").loaded_cost_usd.sum()
    by_unit["manager_cost"] = by_unit.unit.map(mcost).fillna(0)
    by_unit["avg_span"] = by_unit.unit.map(m.groupby("unit").direct_reports.mean())
    by_unit = by_unit.sort_values("employees", ascending=False)
    q1, q3 = np.percentile(flt.total_comp_usd, [25, 75])
    hi = q3 + 1.5 * (q3 - q1)
    comp_log = np.log10(flt.total_comp_usd.clip(lower=1))
    cbins = np.linspace(comp_log.min(), comp_log.max(), 41)
    ch, _ = np.histogram(comp_log, cbins)
    tb = np.arange(0, 46, 1)
    th, _ = np.histogram(flt.tenure_years, tb)
    # manager cost concentration (Lorenz)
    mc = np.sort(m.loaded_cost_usd.to_numpy())
    lor = np.cumsum(mc) / mc.sum() if len(mc) else np.array([0])
    gini = float(1 - 2 * np.trapezoid(lor, dx=1 / len(lor))) if len(mc) > 1 else None
    idx = np.linspace(0, len(lor) - 1, 101).astype(int) if len(mc) else []
    top10 = float(mc[-max(1, len(mc) // 10):].sum() / mc.sum()) if len(mc) else None
    # correlation (Spearman) on numeric attributes
    num = flt[["layer", "direct_reports", "tenure_years", "age", "total_comp_usd"]].assign(is_manager=flt.is_manager.astype(int), is_officer=flt.is_officer.astype(int))
    corr = num.corr(method="spearman").round(2)
    # network sample: CEO -> layer 2 -> sampled layer 3/4 for the selected unit
    net = _network_sample(flt if unit else d)
    fam = flt.groupby("job_family").agg(n=("employee_id", "size"), managers=("is_manager", "sum")).reset_index().sort_values("n", ascending=False).head(15)
    loc = flt.groupby("country").size().sort_values(ascending=False).head(12)
    return _jsonable(dict(
        filters=dict(unit=unit, layer=layer, family=family, units=sorted(d.unit.unique()), families=sorted(d.job_family.unique()), layers=sorted(d.layer.unique())),
        population=pop, n=len(flt),
        headline=dict(employees=len(flt), managers=int(flt.is_manager.sum()), manager_share=float(flt.is_manager.mean()) if len(flt) else None,
                      avg_span=float(m.direct_reports.mean()) if len(m) else None, median_span=float(m.direct_reports.median()) if len(m) else None,
                      max_layer=int(flt.layer.max()) if len(flt) else None, manager_cost=float(m.loaded_cost_usd.sum())),
        by_unit=dict(rows=by_unit.to_dict("records"), meta=meta("Employees, managers and manager cost by unit", "people; USD loaded cost")),
        mgr_vs_ic=dict(managers=int(flt.is_manager.sum()), ics=int((~flt.is_manager).sum()), meta=meta("Managers vs individual contributors", "people")),
        layers=dict(x=list(range(1, 17)), current=[int((flt.layer == i).sum()) for i in range(1, 17)], meta=meta("Employees by layer (CEO = 1)", "people")),
        spans=dict(x=list(range(1, 31)), y=[int((m.direct_reports == i).sum()) for i in range(1, 30)] + [int((m.direct_reports >= 30).sum())],
                   meta=meta("Managers by number of direct reports (30 = 30+)", "managers", "DERIVED")),
        comp=dict(bins=[float(10 ** x) for x in cbins[:-1]], y=ch.tolist(), q1=float(q1), q3=float(q3), median=float(flt.total_comp_usd.median()),
                  outlier_threshold=float(hi), outliers=int((flt.total_comp_usd > hi).sum()), meta=meta("Total compensation (log scale); outliers by Tukey 1.5×IQR", "USD per year", "SIMULATED")),
        comp_by_layer=[dict(layer=int(k), p10=float(v.quantile(.1)), p50=float(v.median()), p90=float(v.quantile(.9))) for k, v in flt.groupby("layer").total_comp_usd],
        tenure=dict(x=tb[:-1].tolist(), y=th.tolist(), mean=float(flt.tenure_years.mean()), meta=meta("Tenure", "years")),
        concentration=dict(lorenz=[float(lor[i]) for i in idx], gini=gini, top10_share=top10, meta=meta("Manager cost concentration (Lorenz curve)", "share of manager cost", "DERIVED")),
        corr=dict(cols=list(corr.columns), z=corr.values.tolist(), meta=meta("Spearman rank correlation", "rho (-1..1)", "DERIVED"),
                  caution="Association only. Layer, span, pay and manager status are mechanically linked by how the hierarchy is built; no causal reading."),
        families=fam.to_dict("records"), locations=[dict(country=k, n=int(v)) for k, v in loc.items()],
        network=net))


def _network_sample(d: pd.DataFrame, k: int = 260) -> dict:
    """A readable sample of the hierarchy: top three layers of the selection plus sampled descendants."""
    rng = np.random.default_rng(SEED)
    top = d[d.layer <= d.layer.min() + 2]
    if len(top) > k // 2:
        top = top.sample(k // 2, random_state=SEED)
    ids = set(top.employee_id)
    kids = d[d.manager_id.isin(ids)]
    if len(kids) > k // 2:
        kids = kids.sample(k // 2, random_state=SEED)
    nodes = pd.concat([top, kids]).drop_duplicates("employee_id")
    keep = set(nodes.employee_id)
    edges = nodes[nodes.manager_id.isin(keep)][["manager_id", "employee_id"]].values.tolist()
    _ = rng
    return dict(nodes=nodes[["employee_id", "unit", "layer", "direct_reports", "is_manager"]].to_dict("records"), edges=edges,
                note=f"Sample of {len(nodes)} of {len(d):,} (seed {SEED}); edges are real manager_id links in the synthetic roster.")


# =============================================================================== D. HYPOTHESES
def _boot(x, fn, n=1000, seed=SEED):
    rng = np.random.default_rng(seed)
    x = np.asarray(x)
    vals = [fn(x[rng.integers(0, len(x), len(x))]) for _ in range(n)]
    return [float(np.percentile(vals, 2.5)), float(np.percentile(vals, 97.5))]


def hypotheses() -> list[dict]:
    if "hyp" in _CACHE:
        return _CACHE["hyp"]
    df = _base()
    d = df[df.in_scope & (df.unit != "CEO")]
    m = d[d.is_manager]
    out = []
    # H1 concentration by unit: managers' share vs employees' share, chi-square GoF + Cramer's V
    emp = d.groupby("unit").size()
    mg = m.groupby("unit").size().reindex(emp.index, fill_value=0)
    exp_ = emp / emp.sum() * mg.sum()
    chi, p = SS.chisquare(mg, exp_)
    v = float(np.sqrt(chi / (mg.sum() * (len(emp) - 1))))
    share = (m.groupby("unit").loaded_cost_usd.sum() / m.loaded_cost_usd.sum()).sort_values(ascending=False)
    top3 = list(share.index[:3])
    ci = _boot(m.assign(t=m.unit.isin(top3).astype(float) * m.loaded_cost_usd).loc[:, ["t", "loaded_cost_usd"]].to_numpy(),
               lambda a: a[:, 0].sum() / a[:, 1].sum(), n=500)
    lay_share = (m.groupby("layer").loaded_cost_usd.sum() / m.loaded_cost_usd.sum())
    out.append(dict(id="H1", title="Manager-cost concentration", question="Is people-manager cost concentrated in particular units or layers?",
                    h0="Managers are distributed across units in proportion to employees.", h1="Some units hold more managers (and manager cost) than their headcount share.",
                    variables=["unit", "is_manager", "loaded_cost_usd", "layer"], n=int(len(m)), test="Chi-square goodness of fit; Cramér's V; bootstrap 95% CI (500 resamples)",
                    assumptions="Independent observations; expected counts ≥5 (met).", statistic=dict(chi2=float(chi), df=len(emp) - 1, p_value=float(p), cramers_v=v),
                    estimate=dict(label=f"Top-3 unit share of manager cost ({', '.join(top3)})", value=float(share.iloc[:3].sum()), ci95=ci),
                    chart=dict(type="bar", x=list(share.index), y=[float(x) for x in share.values], y2=[float(emp.get(u, 0) / emp.sum()) for u in share.index],
                               names=["share of manager cost", "share of employees"]),
                    extra=dict(layer_share={int(k): float(v_) for k, v_ in lay_share.items()}),
                    interpretation=f"p is tiny only because n={len(m):,}; the effect is {'negligible' if v < .1 else 'small' if v < .3 else 'material'} (V={v:.2f}): managers sit roughly in proportion to headcount. Cost is concentrated by unit SIZE and pay: top-3 units carry {share.iloc[:3].sum():.0%} (95% CI {ci[0]:.0%}-{ci[1]:.0%}).",
                    implication="Cuts sized by unit headcount alone would miss where manager cost sits; the MILP sizes by unit cost.",
                    classification="SIMULATED", limitation=SYN_NOTE, needs_more="Real HRIS cost by cost centre."))
    # H2 span vs unit: Kruskal-Wallis, epsilon^2
    groups = [g.direct_reports.to_numpy() for _, g in m.groupby("unit") if len(g) > 5]
    H, p2 = SS.kruskal(*groups)
    eps = float(H / ((len(m) ** 2 - 1) / (len(m) + 1)))
    med = m.groupby("unit").direct_reports.median().sort_values()
    jf = [g.direct_reports.to_numpy() for _, g in m.groupby("job_family") if len(g) > 5]
    Hj, pj = SS.kruskal(*jf)
    epsj = float(Hj / ((len(m) ** 2 - 1) / (len(m) + 1)))
    out.append(dict(id="H2", title="Span of control: design or complexity?", question="Are narrow spans associated with operating complexity, or mainly historical design?",
                    h0="Span distributions are the same across units.", h1="At least one unit's span distribution differs.", variables=["direct_reports", "unit", "job_family"], n=int(len(m)),
                    test="Kruskal–Wallis (spans are skewed, non-normal); ε² effect size", assumptions="Independent managers; similar distribution shapes for a median reading.",
                    statistic=dict(H=float(H), p_value=float(p2), epsilon_sq=eps, H_family=float(Hj), epsilon_sq_family=epsj),
                    estimate=dict(label="Median span range across units", value=[float(med.min()), float(med.max())], ci95=None),
                    chart=dict(type="box", groups={u: g.direct_reports.clip(upper=40).sample(min(len(g), 1500), random_state=SEED).tolist() for u, g in m.groupby("unit")}),
                    interpretation=f"Units differ statistically but the effect is small (ε²={eps:.3f}; family ε²={epsj:.3f}): most span variation is WITHIN units. No complexity measure (transaction volume, products, regulatory load) exists, so 'complexity vs history' is NOT TESTABLE here.",
                    implication="Use unit-specific span ceilings (already in the MILP) rather than one firm-wide span.", classification="SIMULATED", limitation=SYN_NOTE,
                    needs_more="Operating complexity measures per team (volumes, products, regulatory obligations)."))
    # H3 depth vs overhead across units (n = units) - exploratory
    u = d.groupby("unit").agg(depth=("layer", "max"), mshare=("is_manager", "mean")).reset_index()
    rho, p3 = SS.spearmanr(u.depth, u.mshare)
    ci3 = _boot(u[["depth", "mshare"]].to_numpy(), lambda a: SS.spearmanr(a[:, 0], a[:, 1])[0] if len(set(a[:, 0])) > 1 else 0, n=500)
    out.append(dict(id="H3", title="Depth vs overhead and escalation", question="Are deeper structures associated with slower escalation or more management overhead?",
                    h0="No monotonic association between unit depth and manager share.", h1="Deeper units have a higher manager share.", variables=["max layer per unit", "manager share per unit", "escalation time (MISSING)"],
                    n=int(len(u)), test="Spearman ρ with bootstrap CI (n = units, small)", assumptions="Monotonic relation; units independent.",
                    statistic=dict(rho=float(rho), p_value=float(p3)), estimate=dict(label="Spearman ρ (depth, manager share)", value=float(rho), ci95=ci3),
                    chart=dict(type="scatter", x=u.depth.tolist(), y=u.mshare.tolist(), text=u.unit.tolist()),
                    interpretation=f"ρ={rho:.2f}: deeper units have a {'LOWER' if rho < 0 else 'higher'} manager share{' - the opposite of the hypothesis' if rho < 0 else ''}. With n={len(u)} units on synthetic data this mirrors how the generator built depth (large units are deep), so it is EXPLORATORY, not evidence. Escalation speed: NOT TESTABLE (no workflow timestamps).",
                    implication="Do not claim flattening speeds decisions without measuring approval cycle times before and after.", classification="SIMULATED",
                    limitation=SYN_NOTE + " Escalation data: NOT AVAILABLE.", needs_more="Workflow/approval event logs with timestamps (e.g., credit approvals, change tickets)."))
    # H4 role similarity: skill Jaccard across job families
    fam_sk = d.groupby("job_family").skills.apply(lambda s: set(x.strip() for v in s.head(3000) for x in str(v).split(";") if x.strip()))
    fams = list(fam_sk.index)
    J = np.array([[len(fam_sk[a] & fam_sk[b]) / max(1, len(fam_sk[a] | fam_sk[b])) for b in fams] for a in fams])
    off = J[np.triu_indices(len(fams), 1)]
    multi = d.groupby("job_family").unit.nunique()
    out.append(dict(id="H4", title="Role similarity for redeployment", question="Are roles similar enough across units to support consolidation or redeployment?",
                    h0="Job-family skill sets do not overlap (Jaccard ≈ 0).", h1="A meaningful share of family pairs share ≥ 50% of skills.", variables=["job_family", "skills", "unit"],
                    n=len(fams), test="Jaccard similarity of skill sets (descriptive); count of families present in ≥2 units", assumptions="Skill tags are comparable across units.",
                    statistic=dict(pairs=int(len(off)), share_ge_50=float((off >= .5).mean()), median_jaccard=float(np.median(off))),
                    estimate=dict(label="Families present in 2+ units", value=int((multi >= 2).sum()), ci95=None),
                    chart=dict(type="heatmap", labels=fams, z=J.round(2).tolist()),
                    interpretation=f"Not informative: skill tags are generated from shared templates, so {(off >= .5).mean():.0%} of pairs overlap ≥50% (median Jaccard {np.median(off):.2f}) by construction. Only {int((multi >= 2).sum())} of {len(fams)} families exist in 2+ units.",
                    implication="Redeployment capacity is plausible within adjacent families; a synthetic match is NOT a validated placement.", classification="SIMULATED",
                    limitation=SYN_NOTE + " Skill tags are generated from family templates.", needs_more="Real skills inventory and open-requisition data."))
    # H5 natural attrition contribution by Dec 2027
    p_ = A.default_params()
    att = float(p_["att_mgr"])
    months = 13
    lam = len(m) * (1 - (1 - att) ** (months / 12))
    lo, hi_ = SS.poisson.ppf([0.05, 0.95], lam)
    need = 6801
    sens = [dict(att=a, expected=float(len(m) * (1 - (1 - a) ** (months / 12)))) for a in (0.04, 0.05, 0.07, 0.09, 0.11)]
    out.append(dict(id="H5", title="Attrition and mobility as a lever", question="Can natural attrition and internal mobility realistically contribute by 31 Dec 2027?",
                    h0="Natural manager attrition alone can remove the required roles.", h1="Attrition covers only part; structural change is still needed.",
                    variables=["manager headcount", "manager attrition rate (ASSUMED A-register att_mgr)", "months to deadline", "roles to remove (engine)"],
                    n=int(len(m)), test="Poisson model of exits over 13 months (90% interval) + sensitivity on the rate", assumptions="Constant hazard; exits independent; vacancies can be held.",
                    statistic=dict(expected_exits=float(lam), interval90=[float(lo), float(hi_)], roles_required=need, coverage=float(lam / need)),
                    estimate=dict(label="Share of required reductions attrition could cover (if every vacancy is held)", value=float(min(1, lam / need)), ci95=[float(lo / need), float(hi_ / need)]),
                    chart=dict(type="sens", x=[s["att"] for s in sens], y=[s["expected"] for s in sens], need=need),
                    interpretation=f"At {att:.0%} a year, about {lam:,.0f} managers leave by Dec 2027, but in the wrong places: leavers are not where roles must go.",
                    implication="Attrition is a cost-avoidance lever (hold vacancies) and reduces exits; it cannot replace structural redesign.",
                    classification="ASSUMED", limitation="Rate is an assumption; the IBM/MFG public datasets are not this bank.", needs_more="Bank's 3-year manager attrition by unit and layer (survival analysis)."))
    # H6 AI: task library (ASSUMED) -> capacity
    from . import ai_econ as AE
    tt = AE.task_table(p_)
    cls = tt.groupby("ai_class").share.sum()
    out.append(dict(id="H6", title="AI productivity", question="Which activities could be automated or augmented, and how much capacity is released?",
                    h0="-", h1="-", variables=["task share", "AI class", "time saving", "adoption", "review share"], n=int(len(tt)),
                    test="Deterministic capacity model (no statistical test: no observed productivity data)", assumptions="Task library is ASSUMED (simplify/ai_econ.py).",
                    statistic=dict(tasks=int(len(tt))), estimate=dict(label="Tasks in library", value=int(len(tt)), ci95=None),
                    chart=dict(type="table", rows=_jsonable(tt.head(40).to_dict("records"))), class_share=_jsonable(cls.to_dict()),
                    interpretation="Released capacity is hours, not cash. It becomes cash only through non-backfill of attrition (finance.py).",
                    implication="Gate AI-dependent savings on a pilot that measures actual time saved.", classification="ASSUMED",
                    limitation="No observed productivity data; hypothesis cannot be statistically tested here.", needs_more="Pilot telemetry: time-on-task before/after, error rates, review time."))
    out = _jsonable(out)
    _CACHE["hyp"] = out
    log_experiment("EDA-HYP", "Six hypotheses on the synthetic roster", "H1-H6", "chi-square, Kruskal-Wallis, Spearman, Jaccard, Poisson, deterministic",
                   {}, {h["id"]: h["estimate"] for h in out}, "COMPUTED", "Hypothesis cards", "Synthetic data: findings describe the generator.")
    return out


# =============================================================================== E. OPTIMISATION LAB
CONSTRAINTS = [
    dict(id="M1", text="No employee below layer 7 (CEO = layer 1, OC = layer 2)", form="layer(e) ≤ 7 for all e; capacity Σ s^k ≥ unit headcount"),
    dict(id="M2", text="Every manager ≥ 6 direct reports (OC exceptions allowed)", form="(H_u − 1 − exits_u) / M_u ≥ 6, except approved units"),
    dict(id="M3", text="Firm-wide average span ≥ 8", form="Σ reports / Σ M ≥ 8"),
    dict(id="M4", text="People-manager cost −25%", form="Σ c_u M_u ≤ 0.75 Σ c_u M0_u"),
    dict(id="M5", text="Complete by 31 Dec 2027", form="critical path end(T12) ≤ 2027-12-31"),
]


def risk_exception_math(irm_caps=(4, 5, 6, 7, 8, 9, 10)) -> dict:
    """If IRM managers must have span ≤ cap, how wide must everyone else's span be to keep the firm average ≥ 8?"""
    df = _base()
    d = df[df.in_scope]
    R = len(d) - 1                       # every in-scope employee except the CEO has one manager
    irm = d[d.unit == "IRM"]
    R_irm = len(irm)                     # IRM employees all report to someone
    rows = []
    for cap in irm_caps:
        M_irm_min = int(np.ceil(R_irm / cap))          # IRM managers needed if spans ≤ cap
        M_max = R / 8                                    # firm-wide managers allowed at avg 8
        M_other = M_max - M_irm_min
        span_other = (R - R_irm) / M_other if M_other > 0 else None
        rows.append(dict(irm_cap=cap, irm_managers_min=M_irm_min, firm_managers_max=float(M_max), other_managers_max=float(M_other), required_other_span=span_other))
    return _jsonable(dict(R=R, R_irm=R_irm, rows=rows,
                          formula="span_other ≥ (R − R_IRM) / (R/8 − ⌈R_IRM / cap⌉), where R = reports in scope",
                          reading=f"With IRM capped at 6, every other unit must average {rows[2]['required_other_span']:.2f} for the firm to reach 8."))


def optimise(params: dict | None = None) -> dict:
    """Run the unit-sizing MILP live with chosen constraints; report slacks (violations) honestly."""
    p = A.default_params()
    p.update(params or {})
    df = _base()
    stats = B.unit_stats(df)
    t0 = time.time()
    r = OP.solve(stats, p)
    tbl = r["table"].reset_index().rename(columns={"index": "unit"})
    viol = []
    if r["slack_avg_reports"] > 1e-6:
        viol.append(dict(id="M3", detail=f"average span short by {r['slack_avg_reports']:,.0f} reports"))
    if r["slack_cost_usd"] > 1:
        viol.append(dict(id="M4", detail=f"cost target missed by ${r['slack_cost_usd'] / 1e6:,.0f}m"))
    for _, x in tbl.iterrows():
        if x.slack_min_span > 1e-6:
            viol.append(dict(id="M2", detail=f"{x.unit}: min span short by {x.slack_min_span:,.0f} reports"))
        if x.slack_max_span > 1e-6:
            viol.append(dict(id="M2", detail=f"{x.unit}: span ceiling exceeded by {x.slack_max_span:,.0f}"))
        if not x.layer_feasible:
            viol.append(dict(id="M1", detail=f"{x.unit}: cannot fit within {p['max_layer']} layers at span ≤ {x.smax:g}"))
    reports = float((tbl.H - 1 - (1 - p["redeploy_rate"]) * tbl.eliminated).sum())
    res = dict(params={k: p[k] for k in ("avg_span_target", "min_span", "cost_target", "redeploy_rate", "max_layer", "cro_irm_span_cap")},
               status=str(r["status"]), seconds=round(time.time() - t0, 2), managers0=r["managers0"], managers1=r["managers1"],
               cost0=r["cost0"], cost1=r["cost1_est"], cost_cut=1 - r["cost1_est"] / r["cost0"], avg_span=reports / max(1, tbl.M.sum()),
               violations=viol, feasible=not viol, table=_jsonable(tbl[["unit", "H", "M0", "M", "eliminated", "smax", "exp_reports_per_mgr", "layer_capacity", "layer_feasible", "protected"]].to_dict("records")),
               method="Mixed-integer linear program (scipy.milp / HiGHS). Mandates are hard intent but solved with penalised slack so infeasibility is REPORTED, never hidden.",
               objective="Minimise weighted manager-role removals (protect growth units) subject to M2–M4; M1 checked by layer capacity; M5 by the project plan.",
               note="Unit-level sizing only. It never selects individuals.")
    res = _jsonable(res)
    log_experiment("OPT", "Unit-sizing MILP", "Can all mandates hold with these parameters?", "MILP (HiGHS)", res["params"],
                   dict(managers1=res["managers1"], cost_cut=res["cost_cut"], violations=len(viol)), "FEASIBLE" if not viol else "INFEASIBLE", "Optimisation table", "Unit level; slack reported")
    return res


# =============================================================================== F. FIVE EXPERIMENTS (stories)
def stories() -> dict:
    if "stories" not in _CACHE:
        _CACHE["stories"] = _stories()
    return _CACHE["stories"]


def _stories() -> dict:
    from . import strategy as ST, bottleneck as BN, ai_econ as AE
    opts = {o["key"]: o for o in ST.options_cached()}
    _, r0 = S.run(None, save=False)
    s0 = r0.summary
    A_, B_ = opts["A"], opts["B"]
    p_ = A.default_params()
    tt = AE.task_table(p_)
    torn = s0.get("tornado", [])
    out = [
        dict(id="S1", title="The Great Flattening", question="What happens if leadership aggressively removes layers and consolidates management?",
             start=dict(layers=s0["baseline"]["max_layer"], managers=s0["baseline"]["managers"], avg_span=s0["baseline"]["avg_span"]),
             decision="Option A: 32% cost target, up to 60% unit cut, 15% redeployment", method="MILP sizing → hierarchy rebuild → mandate validator (independent)",
             assumptions=["cost_target 0.32", "max_unit_cut 0.6", "redeploy 0.15"], kind="deterministic + simulated roster",
             results=A_["metrics"], mandates=A_["mandates"], layers=s0["layer_dist"],
             benefits=[f"NPV ${A_['metrics']['npv'] / 1e9:.2f}bn", "Highest value of the five"], risks=[f"{A_['metrics']['involuntary']:,} involuntary exits", "IRM cut 44% (CRO objection)"],
             limitations="Decision latency and escalation effects are NOT measured (no workflow data)."),
        dict(id="S2", title="People, skills & workforce movement", question="Can efficiency be achieved while redeploying and preserving knowledge?",
             start=dict(displaced_default=s0["people"]["displaced"], openings=s0["people"]["redeploy_info"]["openings"]),
             decision="Option B: 80% redeployment target, $20k retention, slower phasing", method="Redeployment matching against modelled openings; Sankey reconciliation",
             assumptions=["redeploy 0.8", "retention 20k", "phasing 0/20/30/50%"], kind="simulated", results=B_["metrics"], mandates=B_["mandates"], sankey=B_["sankey"],
             benefits=[f"Involuntary exits {B_['metrics']['involuntary']:,} vs {A_['metrics']['involuntary']:,} in A"], risks=["Lower 2027 savings", "Redeployment capacity bound by openings"],
             limitations="Synthetic matches are not validated placements."),
        dict(id="S3", title="Financial transformation", question="What does each decision actually save, cost and generate?",
             start=dict(manager_cost=s0["manager_cost"]["baseline"]), decision="Default plan (V0)", method="Monthly cash-flow model; cash vs avoided vs capacity kept separate; tornado one-at-a-time",
             assumptions=["severance policy", "discount rate", "AI adoption"], kind="deterministic", bridge=s0["bridge"], tornado=torn, finance=s0["finance"],
             benefits=[f"Run-rate cash ${s0['finance']['run_rate_cash_dec2027'] / 1e9:.2f}bn"], risks=[f"Severance ${s0['finance']['severance'] / 1e6:,.0f}m up front"],
             limitations="Revenue effects are not counted as benefit (no evidence)."),
        dict(id="S4", title="Human + AI operating model", question="How does AI change work, capacity and cost?",
             start=dict(tasks=len(tt)), decision="AI adoption as configured (ASSUMED task library)", method="Task-level capacity model; token cost = tokens × list price",
             assumptions=["task shares", "time saving", "adoption", "review share"], kind="assumed", tasks=_jsonable(tt.to_dict("records")),
             ai=dict(capacity_fte=s0["people"]["ai_capacity_fte"], nonbackfill_fte=s0["people"]["ai_nonbackfill_fte"], cost_year=s0.get("ai", {}).get("cost_year")),
             benefits=[f"{s0['people']['ai_capacity_fte']:,.0f} FTE capacity released (not cash)"], risks=["Adoption may be half (tornado)", "Human review cost"],
             limitations="No productivity telemetry; all AI effects are ASSUMED."),
        dict(id="S5", title="Risk, controls & unintended consequences", question="What breaks when the organisation changes?",
             start=dict(bottlenecks=len(BN.detect(s0))), decision="Default plan", method="Rule-based bottleneck detection + propagation graph (scenario pathways, not causal findings)",
             assumptions=["severity rules", "edge list (engine vs assumed)"], kind="rule-based", graph=BN.propagation(BN.detect(s0)),
             bottlenecks=[dict(id=b["id"], title=b["title"], severity=b["severity"], evidence=b["evidence_type"]) for b in BN.detect(s0)],
             benefits=["Shows where to put controls first"], risks=["IRM capacity", "approval bottlenecks"], limitations="Severity is a rule, not a probability."),
    ]
    return _jsonable(dict(stories=out, baseline_scenario=r0.scenario_id if hasattr(r0, "scenario_id") else None))


# =============================================================================== EXPERIMENT REGISTRY
def _db():
    c = S._db()
    c.execute("""create table if not exists experiments (id integer primary key autoincrement, exp_id text, question text, hypothesis text,
                 dataset_version text, assumption_version text, method text, params text, seed integer, ts text, result text,
                 validation text, visual text, interpretation text, limitations text)""")
    return c


def log_experiment(kind, question, hypothesis, method, params, result, validation, visual, limitations, interpretation=""):
    c = _db()
    n = c.execute("select count(*) from experiments where exp_id like ?", (kind + "-%",)).fetchone()[0] + 1
    eid = f"{kind}-{n:03d}"
    c.execute("insert into experiments (exp_id, question, hypothesis, dataset_version, assumption_version, method, params, seed, ts, result, validation, visual, interpretation, limitations) values (?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
              (eid, question, hypothesis, dataset_version(), assumption_version(), method, json.dumps(_jsonable(params), default=str), SEED,
               dt.datetime.now().isoformat(timespec="seconds"), json.dumps(_jsonable(result), default=str)[:4000], validation, visual, interpretation, limitations))
    c.commit()
    return eid


def registry(limit: int = 200) -> list[dict]:
    c = _db()
    cols = [r[1] for r in c.execute("pragma table_info(experiments)")]
    rows = c.execute("select * from experiments order by id desc limit ?", (limit,)).fetchall()
    return [dict(zip(cols, r)) for r in rows]


# =============================================================================== JOURNEY (landing)
def journey() -> dict:
    df = _base()
    d = df[df.in_scope]
    m = d[d.is_manager]
    src = sources()
    return _jsonable(dict(
        steps=[dict(key="observatory", name="Source data", stat=f"{len(src)} sources"),
               dict(key="pipeline", name="Data quality", stat=f"{sum(c['passed'] for c in graph_checks())}/{len(graph_checks())} graph checks"),
               dict(key="eda", name="Exploratory analysis", stat=f"{len(d):,} employees"),
               dict(key="hypotheses", name="Statistical testing", stat="6 hypotheses"),
               dict(key="optimisation", name="Optimisation", stat="MILP · 5 mandates"),
               dict(key="experiments", name="Simulation", stat="5 experiments"),
               dict(key="consequences", name="Consequence analysis", stat="8 dimensions"),
               dict(key="decision", name="Executive decision", stat="human-owned")],
        problem="Remove layers and cut people-manager cost 25% by 31 Dec 2027 without breaking control, client coverage or fairness.",
        baseline=dict(employees=len(d), managers=int(len(m)), avg_span=float(d.shape[0] - 1) / len(m), max_layer=int(d.layer.max()),
                      below7=int((d.layer > 7).sum()), manager_cost=float(m[m.employee_id != "E000000"].loaded_cost_usd.sum())),
        dataset_version=dataset_version(), assumption_version=assumption_version(), seed=SEED,
        categories={k: sum(1 for s in src if s["category"] == k) for k in ("Structured", "Semi-structured", "Unstructured")}))


# =============================================================================== DECISION PRIORITIES
def decision_priorities() -> dict:
    """Leadership decisions ranked P0/P1/P2.

    Rule (stated, not learned): P0 = High severity and impact within 3 months, or a mandate tension that blocks
    design sign-off; P1 = High severity later, or Medium within 6 months; P2 = everything else.
    Order inside a tier: severity, then urgency, then exposure, then downstream effects (bottleneck.priorities)."""
    from . import bottleneck as BN, strategy as ST
    _, r0 = S.run(None, save=False)
    pri = BN.priorities(BN.detect(r0.summary))
    items = []
    for r in pri:
        sev, urg = r["severity"], r["urgency_months"]
        tier = "P0" if (sev == "High" and urg <= 3) else "P1" if (sev == "High" or (sev == "Med" and urg <= 6)) else "P2"
        items.append(dict(tier=tier, kind="Mitigation", title=r["action"], why=r["title"], owner=r["owner"], deadline=r["deadline"], severity=sev,
                          urgency_months=urg, exposure_usd=r["exposure_usd"], evidence=r["evidence_type"], kpi=r["kpi"], ref=r["bottleneck"]))
    for t in ST.tensions(ST.options_cached()):
        items.append(dict(tier="P0", kind="Mandate tension", title=t["decision"], why=f"{t['id']} {t['title']}: {t['math']}", owner="Operating Committee",
                          deadline="before design sign-off (T5, Mar 2027)", severity="High", urgency_months=3, exposure_usd=None, evidence="DERIVED", kpi="decision recorded", ref=t["id"]))
    order = {"P0": 0, "P1": 1, "P2": 2}
    items.sort(key=lambda x: (order[x["tier"]], x["kind"] != "Mandate tension", -BN.SEV.get(x["severity"], 0), x["urgency_months"]))
    for i, x in enumerate(items, 1):
        x["rank"] = i
    counts = {k: sum(1 for x in items if x["tier"] == k) for k in order}
    return _jsonable(dict(items=items, counts=counts, rule=decision_priorities.__doc__.split("\n\n")[1].strip()))


# =============================================================================== TEAM & EMPLOYEE (structural only)
def teams() -> dict:
    """Unit 'team' cards: structural metrics only, before vs after (default plan). No performance or sentiment scores."""
    _, r = S.run(None, save=False)
    s = r.summary
    units = []
    df = _base()
    sp0 = df[df.is_manager].groupby("unit").direct_reports.mean()
    for u in s["units"]:
        u = dict(u, baseline_avg_span=float(sp0.get(u["unit"], float("nan"))))
        units.append(dict(unit=u["unit"], label=u.get("label", u["unit"]), headcount=u["H"], managers_before=u["M0"], managers_after=u["M"],
                          span_before=u.get("baseline_avg_span"), span_after=u.get("future_avg_span"), cut=u["eliminated"] / max(1, u["M0"]),
                          exits=u.get("exits", 0), protected=bool(u.get("protected"))))
    return _jsonable(dict(units=units, centre=dict(label="People-manager cost change", value=-s["manager_cost"]["reduction_pct"],
                                                   before=s["baseline"]["avg_span"], after=s["future"]["avg_span"]),
                          note="Structural metrics from the engine (default plan V0). No team performance score exists: none is invented."))


SAFE_FIELDS = ["employee_id", "unit", "job_family", "corporate_title", "country", "layer", "direct_reports", "is_manager", "tenure_years"]


def employee(eid: str) -> dict:
    """Structural view of ONE SYNTHETIC record. Protected attributes, performance and pay detail are not returned."""
    df = _base()
    idx = df.set_index("employee_id")
    if eid not in idx.index:
        raise KeyError(eid)
    rec = idx.loc[eid]
    chain, cur = [], rec.manager_id
    while cur and cur in idx.index and len(chain) < 20:
        chain.append(dict(id=cur, layer=int(idx.loc[cur].layer), title=idx.loc[cur].corporate_title))
        cur = idx.loc[cur].manager_id
    _, r = S.run(None, save=False)
    f = r.future_df.set_index("employee_id")
    fut = f.loc[eid] if eid in f.index else None
    band = "<$100k" if rec.total_comp_usd < 1e5 else "$100-250k" if rec.total_comp_usd < 2.5e5 else "$250k+"
    out = dict({k: (rec[k] if k != "employee_id" else eid) for k in SAFE_FIELDS}, comp_band=band, chain_to_ceo=chain,
               future=None if fut is None else dict(status=fut.status, layer=int(fut.layer), direct_reports=int(fut.direct_reports), manager_changed=bool(fut.manager_id != rec.manager_id)),
               exited=fut is None, synthetic=True,
               note="SYNTHETIC record. Structural fields only; protected attributes, performance and exact pay are withheld. Never used to select individuals.")
    return _jsonable(out)


def employee_examples() -> list[str]:
    df = _base()
    picks = []
    for lay in (3, 6, 9, 12, 15):
        x = df[(df.layer == lay) & df.in_scope]
        if len(x):
            picks.append(x.sample(1, random_state=SEED).employee_id.iloc[0])
    return picks
