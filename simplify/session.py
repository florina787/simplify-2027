"""Two-hour leadership working session: a time-boxed agenda wired to the platform's pages, and a capture log.

The agenda drives the conversation; every segment names the question to settle, the evidence to show,
the page that shows it and the decision it needs. The capture log records decisions, questions,
objections, actions and assumption changes by ROLE (no personal data). Decisions are made by people;
the log only records them.
"""
from __future__ import annotations

import datetime as dt
import json

from . import decision_record as DR, service as S

AGENDA = [
    dict(id="S0", start=0, minutes=10, title="Purpose, mandate and the decision we need today", page="ask",
         question="What has the board asked for, and what must the OC decide by 31 Jan 2027?",
         evidence=["F01", "M1-M5", "DECISION_MEMO §1"], decision="Confirm the five mandates as written and the decision deadline",
         prompts=["Are all five mandates met?", "What does the CFO's 14,000 mean?"]),
    dict(id="S1", start=10, minutes=15, title="Can we trust the data?", page="lab",
         question="Which numbers are researched, given, derived, assumed or synthetic, and what is still unresolved?",
         evidence=["Lab: Data Observatory", "Pipeline & Governance", "U01-U07"], decision="Accept the fact base for decision purposes, with the unresolved items named",
         prompts=["What data is missing?", "Which facts are unresolved?"]),
    dict(id="S2", start=25, minutes=20, title="Five futures on one engine", page="strategy",
         question="How do options A-E compare on value, risk, disruption and timing, and which fail a mandate?",
         evidence=["Strategy frontier", "RECOMMENDATION_RECONCILIATION.md"], decision="Shortlist (proposed: A, C, D; E fails M5)",
         prompts=["Which strategy should we choose?", "What would make Option C fail?"]),
    dict(id="S3", start=45, minutes=20, title="Operating Committee tensions", page="challenge",
         question="CFO 14,000; CRO IRM spans; CIB coverage; branch depth; CHRO redeployment; contingent load",
         evidence=["T1-T6", "ORG-04", "D-OFFICERS"], decision="Choose the IRM solution (spans up to 10 / second IRM head / time-bound exception)",
         prompts=["Can IRM keep spans of 6 and meet layer 7?", "What does exempting IRM from the cost target cost us?"]),
    dict(id="S4", start=65, minutes=15, title="Money: savings, timing and uncertainty", page="finance",
         question="What is cash, what is avoidance, what is capacity, and how wide is the range?",
         evidence=["FIN-01..FIN-11", "Savings ledger", "Monte Carlo", "Tornado"], decision="Agree the savings ledger treatment (gross -> in plan -> incremental)",
         prompts=["Explain the savings bridge", "What drives the NPV most?", "Is anything double counted?"]),
    dict(id="S5", start=80, minutes=15, title="People, fairness, legal and the timeline", page="people",
         question="Who is affected, is the screen clean, which notices drive the date, and how much buffer is left?",
         evidence=["PPL-01", "FAIR-01", "Legal notices", "DQ-02"], decision="Set the redeployment target and the Q2 2027 trigger",
         prompts=["How many people are affected and how?", "Which notices drive the timeline?", "Can we finish by 31 Dec 2027?"]),
    dict(id="S6", start=95, minutes=15, title="The decision: proposal versus model ranking", page="strategy",
         question=f"Memo proposes option {DR.PROPOSAL['option']}; the default weights rank A first. Which priorities does the OC hold?",
         evidence=["DECISION_MEMO §1", "priority table"], decision="Choose the option; decide exceptions EX-01 and EX-03",
         prompts=["Challenge this strategy", "What if redeployment is 50%?"]),
    dict(id="S7", start=110, minutes=10, title="Decisions, owners and next steps", page="session",
         question="What did we decide, who owns each action, and what would make us revisit it?",
         evidence=["Capture log"], decision="Approve the decision record and the review triggers", prompts=[]),
]
KINDS = ["DECISION", "QUESTION", "OBJECTION", "ACTION", "ASSUMPTION_CHANGE"]
ROLES = ["CEO", "CFO", "CRO", "CHRO", "COO", "General Counsel", "CIB", "Consumer", "Tech/Ops", "Head of People Analytics"]


def _db():
    c = S._db()
    c.execute("create table if not exists session_log(id integer primary key autoincrement, session_id text, ts text, segment text, kind text, role text, text text, owner text, due text)")
    return c


def agenda() -> dict:
    return dict(minutes=sum(a["minutes"] for a in AGENDA), segments=AGENDA, kinds=KINDS, roles=ROLES, proposal=DR.PROPOSAL,
                rule="People decide; the platform records. Capture by role, not by name.")


def capture(session_id: str, segment: str, kind: str, role: str, text: str, owner: str = "", due: str = "") -> dict:
    if kind not in KINDS:
        raise ValueError(f"kind must be one of {KINDS}")
    if role not in ROLES:
        raise ValueError(f"role must be one of {ROLES}")
    if segment not in {a["id"] for a in AGENDA}:
        raise ValueError("unknown segment")
    text = (text or "").strip()[:1000]
    if not text:
        raise ValueError("empty entry")
    c = _db()
    c.execute("insert into session_log(session_id, ts, segment, kind, role, text, owner, due) values (?,?,?,?,?,?,?,?)",
              (session_id[:40], dt.datetime.now().isoformat(timespec="seconds"), segment, kind, role, text, (owner or "")[:60], (due or "")[:20]))
    c.commit()
    return dict(ok=True)


def log(session_id: str) -> list[dict]:
    c = _db()
    cols = ["id", "session_id", "ts", "segment", "kind", "role", "text", "owner", "due"]
    return [dict(zip(cols, r)) for r in c.execute("select * from session_log where session_id = ? order by id", (session_id[:40],))]


def markdown(session_id: str) -> str:
    rows = log(session_id)
    out = [f"# Leadership working session record: {session_id}", "",
           f"Proposal under discussion: option {DR.PROPOSAL['option']} ({DR.PROPOSAL['status']}).", ""]
    for a in AGENDA:
        seg = [r for r in rows if r["segment"] == a["id"]]
        out.append(f"## {a['id']} · {a['title']} ({a['minutes']} min)")
        out.append(f"*Decision needed:* {a['decision']}")
        if not seg:
            out.append("- nothing recorded")
        for r in seg:
            extra = f" (owner {r['owner']}, due {r['due']})" if r["owner"] or r["due"] else ""
            out.append(f"- **{r['kind']}** · {r['role']}: {r['text']}{extra}")
        out.append("")
    return "\n".join(out)
