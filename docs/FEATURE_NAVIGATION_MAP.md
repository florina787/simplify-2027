# Feature navigation map

Every existing page belongs to exactly one navigation group. A test enforces this (`tests/test_leadership_story.py`). Existing routes are unchanged (`#lab`, `#strategy`, and so on). New deep links:

- `#lab/<tab>` opens a laboratory tab: `observatory`, `pipeline`, `eda`, `hypotheses`, `optimisation`, `experiments`, `priorities`, `registry`.
- `#story/<route>/<step>/<screen>` opens the Leadership Story. Routes: `full`, `board`, `work`, `tech`.

Status comes from the capability registry (`/api/capabilities`, page **Capability Map**). "Backend" means the page needs the Python server.

| Group | Page (route) | Story chapter | Backed by | Registry status |
|---|---|---|---|---|
| Briefing | Executive Brief (`#brief`) | 01 | /api/run, /api/strategy, /api/session/agenda | presentation view of IMPLEMENTED_TESTED outputs |
| Briefing | Present (`#present`) | – | existing slides | IMPLEMENTED |
| Evidence | Data Science Lab (`#lab`, `#lab/<tab>`) | 02, 03, 04 | /api/lab/* | CAP-LAB IMPLEMENTED_TESTED |
| Evidence | Provenance Summary (`#facts`) | 02 | /api/evidence | presentation view |
| Evidence | Evidence & Research (`#evidence`) | 02 | /api/evidence | CAP-RAG / CAP-ASSUME |
| Evidence | Data Map (`#datamap`) | 02 | /api/datamap | IMPLEMENTED |
| Evidence | Data & ML (`#data`) | 02 | /api/lake, /api/ml, /api/connectors | CAP-ML IMPLEMENTED |
| Organisation | Workforce & Org (`#teams`) | 03, 07 | /api/lab/teams | CAP-PEOPLE |
| Organisation | Org Design Studio (`#studio`) | 03 | /api/studio | IMPLEMENTED |
| Organisation | Digital Twin (`#twin`) | 03 | /api/twin | IMPLEMENTED |
| Scenarios | Live Assumption Change (`#change`) | 04 | /api/run | presentation of the existing what-if run |
| Scenarios | Decision Simulator (`#consequences`) | 04 | /api/consequences | IMPLEMENTED |
| Scenarios | What-if (`#whatif`) | 04 | /api/run, /api/compare | CAP-BRANCH IMPLEMENTED |
| Scenarios | Live Change (`#live`) | 04 | /api/live/* | IMPLEMENTED (synthetic documents) |
| Scenarios | Scenario Compare (`#compare`) | 04, 05 | /api/strategy | CAP-BRANCH |
| Scenarios | Exceptions (`#exceptions`) | 04, 08 | /api/run | IMPLEMENTED |
| Scenarios | New Info (`#newinfo`) | 08 | /api/newinfo | CAP-PROACTIVE PROTOTYPE |
| Strategy | Strategy Frontier (`#strategy`) | 05 | /api/strategy | CAP-STRAT IMPLEMENTED_TESTED |
| Strategy | Strategy Trade-offs (`#tradeoffs`) | 05 | /api/strategy, /api/run | presentation view |
| Strategy | War Room (`#war`) | 05 | /api/warroom | IMPLEMENTED |
| Strategy | Challenge (`#challenge`) | 05, 09 | /api/warroom, /api/chat | CAP-CHALLENGER PROTOTYPE |
| Impact | Financial Impact (`#finance`) | 06 | /api/run, /api/ledger | CAP-FIN IMPLEMENTED_TESTED, CAP-LEDGER |
| Impact | Money Explained (`#money`) | 06 | /api/run | presentation view + reconciliation checks |
| Impact | People Impact (`#people`) | 07 | /api/run | CAP-PEOPLE IMPLEMENTED_TESTED |
| Impact | Workforce Flows (`#humanflow`) | 07 | /api/run | presentation view + reconciliation |
| Risk & Governance | Risk & Controls (`#radar`) | 08 | /api/bottlenecks | CAP-FAIR / CAP-LEGAL / CAP-CRO |
| Risk & Governance | Approvals & Delay Test (`#approvals`) | 08 | /api/run, /api/feasibility | presentation view (CAP-FEAS) |
| Risk & Governance | Transformation Roadmap (`#feas`) | 08, 10 | /api/feasibility, /api/governance | CAP-FEAS IMPLEMENTED |
| Intelligence | Decision Copilot (`#copilot`) | 09 | /api/copilot | CAP-RAG, CAP-GUARD IMPLEMENTED_TESTED |
| Intelligence | Executive Copilot (`#ask`) | 09 | /api/chat | IMPLEMENTED |
| Intelligence | Qwen Lab (`#qwen`) | – | /api/benchmark | CAP-PHRASE-QWEN BLOCKED here (no local model) |
| Decisions | Decision Summary (`#decide`) | 10 | meta.decision, /api/run, /api/decisions | presentation of the decision record |
| Decisions | Leadership Session (`#session`) | 10 | /api/session/* | CAP-SESSION IMPLEMENTED_TESTED |
| Assurance | System Observatory (`#observatory`) | 11 | /api/observatory/* | CAP-OBS IMPLEMENTED_TESTED |
| Assurance | Capability Map (`#capabilities`) | 11 | /api/capabilities | IMPLEMENTED |
| Assurance | Platform Roadmap (`#roadmap`) | 11 | /api/roadmap | PLANNED items shown as planned |

Overlays that were kept: `#home` (cinematic front page) and `#features` (feature tour).

## Not built, and not presented as built

From the registry:

- **PLANNED:** CAP-AGENTS, CAP-KG, CAP-ACTIONS.
- **RESEARCH:** CAP-LEARN.
- **BLOCKED here:** CAP-PHRASE-QWEN.
- **Workforce Flows:** role-level skills matching is labelled NOT COMPUTED because the synthetic roster has no skills data.
