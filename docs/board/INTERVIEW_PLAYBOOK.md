# Simplify 2027: the working session playbook

**The nine research facts, the six deliverables, and the two-hour session: what to say, what to click, which chart to show**

_Speaker notes for the candidate · Independent case study prototype · Synthetic employees, public information only · Not legal advice · Numbers as of 10 December 2026_

## How to use this playbook

The case brief asks for three things, and this playbook follows the same order:

1. **Part A. The nine research facts** the brief says you must find and cite. For each one: the answer, where it came from, how honest the evidence is, and where to show it.
2. **Part B. The six deliverables.** Where each one lives, whether it meets the brief, and what to fix before you submit.
3. **Part C. The two-hour working session**, segment by segment: what to say word for word, what to click, which chart or table to show, what numbers will appear, and how to handle the questions.

Three habits for the whole two hours:

- **Number, source, show.** Say the number, say where it comes from, then put it on the screen.
- **Say the gap before they find it.** Three research items are only partly found. Saying so first earns more trust than any number.
- **The tool calculates, people decide.** The model says how many manager roles each unit could remove. It never says which person leaves.

#### Set up on your own machine (the morning of the session)

1. Open a terminal in the repository folder. Run `python -m pytest -q`. Wait about 1.5 minutes. You should see **124 passed**. Only say "all tests pass" if you saw it today.
2. Start the app: `python -m uvicorn app.api:app --port 8027`. Wait about 45 seconds while it pre-computes the five options.
3. Open http://localhost:8027. The status pill should read “Live · engine ready”.
4. Open these tabs in this order, so you never search during the session: Strategy Frontier, Financial Impact, Evidence & Research, Data Science Lab, Org Design Studio, What-if, New Info, Exceptions, Challenge, People Impact, Transformation Roadmap, Leadership Session, Decision Copilot.
5. Open in a second window: `docs/DECISION_MEMO.md`, `outputs/fact_base.csv`, `outputs/assumption_register.csv`, `outputs/calibration_table.csv`.
6. Turn off notifications. Set the browser zoom so a chart fills the screen.

_If the app is slow on first load, keep talking: the first request after start-up can take a few seconds. Every later page answers in under 2 seconds and every what-if in about 4 seconds._

## Part A. The nine research facts

All facts live in **outputs/fact_base.csv** (36 rows) and on **Evidence & Research** (http://localhost:8027/#evidence) → **Fact base**. Each row has a fact ID (F01 to F29 for found facts, U01 to U07 for unresolved ones), the document, the page or section, the period the fact describes, the publication date, the date I accessed it (9 December 2026), a URL and a status.

| # | Research item | Status | One-line answer |
|---|---|---|---|
| 1 | Headcount at 30 Sep 2026 and 8-quarter trend | Found | 194,369. Down from 217,502 at Q4 2024, a fall of 23,133 (−10.6%) in seven quarters. |
| 2 | US vs non-US; largest non-US populations | Partly found | About 76% US (10-K). Country split not published; modelled as an assumption. |
| 3 | Segments, OC members, owner of each unit | Found | Four segments plus Corporate; CEO plus 14 OC members; each unit mapped to one owner. |
| 4 | Workforce composition from the EEO-1 report | Partly found | 10-K gives gender and race. The bank’s EEO-1 PDF returned 404; not used. |
| 5 | Median employee pay and how chosen | Found | $82,044, 2026 proxy p.83, with the method described. |
| 6 | Expense trend by segment | Found | Wealth (+10.0%) and CIB (+7.8%) growing; Commercial (−4.6%) and Corporate (−46%) shrinking. |
| 7 | Senior leaders on headcount, efficiency, AI | Found | CEO letter (Feb 2026) and CEO remarks (May 2026, press report). |
| 8 | Corporate titles vs managing people | Partly found | Postings returned 404. Case fact sheet: 44% of officers manage people. Title is not manager status. |
| 9 | Reduction-in-force rules | Found (one item open) | WARN, CA and NY WARN, OWBPA, four-fifths rule, UK, Philippines. India statute unresolved. |

> **Say:** _Six of the nine I found in primary documents, to the page. Three I could only partly find: the country split, the EEO-1 report and the title rules. For each of those I show you what I did find, what I tried, and the labelled assumption the model uses instead._

### Item 1. Headcount at 30 Sep 2026 and the quarterly trend

**In plain words:** how many people work at the bank now, and is that going up or down?

| Quarter end | Q4-24 | Q2-25 | Q3-25 | Q4-25 | Q2-26 | Q3-26 |
|---|---|---|---|---|---|---|
| Headcount | 217,502 | 212,804 | 210,821 | 205,198 | 197,466 | 194,369 |

Full eight quarters (F02): Q4-24 217,502; Q1-25 215,367; Q2-25 212,804; Q3-25 210,821; Q4-25 205,198; Q1-26 200,999; Q2-26 197,466; Q3-26 194,369.

- **Source:** 3Q26 Quarterly Supplement, page 4, published 13 Oct 2026 (F01). Earlier quarters from the 4Q25 Supplement, page 4 (F02). Both are Exhibit 99.2 to a Form 8-K on SEC EDGAR.
- **Cross-check:** Q3-25 and Q4-25 appear in both supplements and agree. The 10-K says “about 205,000” at year end, which matches 205,198.
- **Used in the model:** the synthetic bank has exactly 194,369 people (assumption R-HC). The falling trend sets how many leavers are not replaced (A-FIN-09, 85% backfilled).

**Show it:** **Evidence & Research** (http://localhost:8027/#evidence) → Fact base → rows F01 and F02 → click the URL. Then **Data Science Lab** (http://localhost:8027/#lab) to show the synthetic bank totals 194,369.

> **Say:** _At the end of September the bank had 194,369 employees. That is from the quarterly supplement, page 4. At the end of 2024 it was 217,502, so it has already shrunk by about eleven percent, mostly without announced layoffs. That matters: attrition is already doing a lot of work, and my plan leans on it._

### Item 2. US versus non-US, and the largest non-US populations

**In plain words:** how many people are outside the US, and where?

- **Found:** about 205,000 employees at 31 Dec 2025, about 76% in the US. 2025 Form 10-K, Item 1, Human Capital (F03).
- **Not found (U02):** the split by country. The careers site returned 403 to my requests. The careers site names Bengaluru, Hyderabad and Chennai in India, and Manila. Press estimates say about 10,000 in India, but I have not verified that.
- **What the model uses:** assumption A-GEO-02: India 16%, Philippines 5%, UK 1.5%, other 1.5% of all employees. Tagged **Assumed**. It only drives the non-US notice rules.

**Show it:** **Evidence & Research** (http://localhost:8027/#evidence) → Fact base → F03 and U02. Then Assumption register → A-GEO-02 and its source column.

> **Say:** _Three quarters of the staff are in the US; the 10-K says so. The bank does not publish the country split. I know from the careers site that India and the Philippines are the big hubs, so I made a labelled assumption: India about 16%, the Philippines 5%. If you have better data, it is one input, and the notice plan updates in seconds._

### Item 3. Segments, Operating Committee, and who owns what

**In plain words:** how is the bank organized, who runs each part, and who in the room owns each unit of my model?

- **Segments (F06):** Consumer Banking and Lending (CBL), Commercial Banking (CB), Corporate and Investment Banking (CIB), Wealth and Investment Management (WIM), plus Corporate. 3Q26 Supplement, page 8.
- **Operating Committee (F05):** the CEO plus 14 members, as of 2 Mar 2026. 2025 Annual Report, PDF page 195.

| Unit in the model | Owner (OC member) | Role |
|---|---|---|
| CBL_BRANCH | Kleber Santos | Co-CEO, Consumer Banking and Lending |
| CBL_LENDING | Saul Van Beurden | Co-CEO, CBL and Head of AI |
| CB | Kyle Hranicky | CEO, Commercial Banking |
| CIB | Fernando Rivas | CEO, Corporate and Investment Banking |
| WIM | Barry Sommers | CEO, Wealth and Investment Management |
| TECH | Bridget Engle | Head of Technology |
| OPS | Scott Powell | Chief Operating Officer |
| IRM | Derek Flowers | Chief Risk Officer |
| FIN | Michael Santomassimo | Chief Financial Officer |
| HR | Bei Ling | Head of Human Resources |
| LEGAL | Ellen Patterson | General Counsel |
| AUDIT (out of scope) | Paul Ricci | Chief Auditor |
| PUBAFF | Jason Rosenberg | Public Affairs |
| FININC | Kristy Fercho | Financial Inclusion |

The mapping of units to owners is mine, built from the OC titles. Headcount per unit is not published (U03), so unit sizes are assumption A-ORG-01, set from segment expense, branch count and typical bank structures.

**Show it:** **Org Design Studio** (http://localhost:8027/#studio) → units table (managers today and in future, per unit). **Challenge** (http://localhost:8027/#challenge) shows each owner’s position.

> **Say:** _Every unit in my model has one named owner on the Operating Committee, so every number has someone accountable for it. Audit is out of scope because its independence matters more than its span. Unit sizes are not public, so they are a labelled assumption, and I tested what happens if they are wrong by 20%._

### Item 4. Workforce composition from the EEO-1 report

**In plain words:** what does the government diversity report say about the workforce, and what does it leave out?

- **Not found (U01):** the bank’s own EEO-1 file at wellsfargo.com (`/assets/pdf/about/corporate-responsibility/2023-eeo1-data.pdf`) returned **404 on 9 and 10 Dec 2026**. Search snippets mention US totals of 180,926 (2023) and 196,262 (2022), but I could not open the document, so I do **not** use them.
- **What I use instead (F04):** the 10-K: 50% women, 50% men globally; in the US 50% white, 49% other races and ethnicities, 1% not declared. This is the bank’s own filing, but it is not the EEO-1.
- **What EEO-1 covers and does not (F29, EEOC):** US employers with 100+ employees file Component 1: headcount by job category, sex and race/ethnicity, US staff only. It does **not** include non-US staff, age, pay or contingent workers.
- **Why it matters here:** age is the key fairness question for older workers, and EEO-1 does not contain it. So EEO-1 could never have answered that question; the model screens age separately.

**Show it:** **Evidence & Research** (http://localhost:8027/#evidence) → U01, F04, F29. **People Impact** (http://localhost:8027/#people) → adverse-impact screen.

> **Say:** _I could not get the EEO-1 report itself. The link on the bank’s site returns “not found”, and I did not want to use a number from a search snippet I could not open. I used the 10-K’s gender and race figures instead and labelled them as such. Even the real EEO-1 would only cover US staff, and it has no age and no pay. Age is the main legal risk in a manager reduction, so I screen it separately._

_Before the session: try that URL once in your own browser. If it opens, read the totals and the date, and say “I checked again this morning”. If it does not, keep it unresolved._

### Item 5. Median employee pay, and how that employee was chosen

- **Value (F14):** median annual total compensation **$82,044** for 2025. CEO pay $94,522,642. Ratio 1,152 to 1. 2026 Proxy Statement, page 83, published 18 Mar 2026.
- **Method (F15):** the bank took the whole global workforce on 31 Dec 2025; used gross salary, wages and other non-equity pay from 2025 payroll; converted local currency to US dollars; annualised pay for new permanent hires; checked the result against the four employees just above and four just below; then computed that person’s total pay the way the Summary Compensation Table does.
- **Used in the model:** every role’s cost is scaled from $82,044. Managers cost 2.1× the median (given in the case). The calibration table matches both.

**Show it:** **Evidence & Research** (http://localhost:8027/#evidence) → F14, F15. Then `outputs/calibration_table.csv`: “Median pay” and “Manager pay multiple” rows, both within tolerance.

> **Say:** _The typical employee earns $82,044. That is from the 2026 proxy, page 83. The median person was picked from the whole global payroll, including India and the Philippines, which is why it is lower than a US-only number would be. I priced every role from that._

### Item 6. Expense by segment: which businesses grow and which shrink

| Segment | 9 months 2026 ($m) | 9 months 2025 ($m) | Change |
|---|---|---|---|
| Wealth and Investment Mgmt (WIM) | 9,708 | 8,824 | +10.0% (growing) |
| Corporate and Investment Bkg (CIB) | 7,643 | 7,089 | +7.8% (growing) |
| Consumer Banking and Lending (CBL) | 19,063 | 18,897 | +0.9% (flat) |
| Commercial Banking (CB) | 4,420 | 4,634 | −4.6% (shrinking) |
| Corporate | 900 | 1,672 | −46% (shrinking) |
| Total noninterest expense | 41,734 | 41,116 | +1.5% |

- **Source (F07):** 3Q26 Quarterly Supplement, page 9. Revenue by segment (F08) also rose in all four segments, total $65,938m vs $62,407m.
- **Why (F12, 10-Q):** lower severance and efficiency initiatives, offset by higher revenue-related pay in Wealth.
- **Used in the model:** segment expense helps set unit sizes (A-ORG-01). Revenue growth (A-REV) is for scenario charts only; it is **not** counted in the savings.

> **Say:** _Wealth and the investment bank are spending more, because they are growing revenue and paying for it. Commercial and Corporate are shrinking. So the flattening should not land evenly: it should be gentler where the business is growing and staffed for it, and that is what the unit cut limits do._

### Item 7. What senior leaders have said about headcount, efficiency and AI

| Date | Statement | Source (ID) |
|---|---|---|
| Feb 2026 | Expense $54.8bn in 2025 vs $54.6bn; about $15bn of gross expense removed since 2019. | CEO letter, 2025 Annual Report, PDF p.4 (F16) |
| Feb 2026 | Home Lending headcount down more than 50% over three years. | CEO letter, p.5 (F17) |
| Feb 2026 | About 190,000 staff have Copilot Chat; about 40,000 use M365 Copilot; about 25,000 use the internal GenAI platform. | CEO letter, p.9 (F18) |
| Feb 2026 | Virtual assistant Fargo handled about 600 million customer interactions in 2025 on its own. | CEO letter, p.8 (F19) |
| 28 May 2026 | Headcount 275,000 → 205,000 since late 2019. “We want to do as much through normal attrition as we can ... we’re far from done.” | Banking Dive report of CEO remarks (F20), **SECONDARY** |

> **Say:** _The CEO has said two things that frame this whole plan: “do as much through normal attrition as we can”, and “we’re far from done”. My recommendation follows the first one. That quote is from a press report, not a transcript, and I have marked it as secondary._

### Item 8. Corporate titles and whether they mean managing people

- **Not found (U04):** three careers-site postings (R-540453, R-574987, R-578864) returned 404 when I tried to cite them.
- **What I use (Given):** the case fact sheet: 29% of employees hold a VP-or-above title, and **44% of officers manage people**. So most officers do **not** manage anyone.
- **The point that matters:** a title such as Vice President is a pay and seniority grade, not a sign of managing people. The mandate is about people managers, so the model selects by number of direct reports, never by title.

**Show it:** **Decision Copilot** (http://localhost:8027/#copilot) → type **“Is the CFO right about 14,000 VPs?”**

> **Say:** _A VP title at a big bank is a grade, not a team. More than half of officers have nobody reporting to them. That is why I count managers by their direct reports, not their title. If you cut 25% of VPs you hit the wrong people: 14,092 roles. If you cut 25% of managers, it is 7,557._

### Item 9. Reduction-in-force rules (what a lead needs before calling counsel)

**Say this first, every time:** this is the level a people-analytics lead needs to plan and to brief counsel. It is not legal advice.

| Where | Rule in plain words | Source (ID) | In the model |
|---|---|---|---|
| US federal WARN | 60 days’ written notice. Covers employers with 100+ staff. A mass layoff is 50+ people and 33% of a site, or 500+. | F21, F22 (US Code) | 0 sites trigger it in option C |
| California WARN | 60 days. Covers 75+ employees; 50+ layoffs at a site. | F25 (agency guidance; statute site returned 403) | Applied to CA staff |
| New York WARN | 90 days. Covers 50+ full-time; 25+ if 33% of a site, or 250+. | F26 | Applied to NY staff |
| Older workers (OWBPA) | Staff aged 40+ signing a release in a group programme: 45 days to consider, 7 to revoke, plus a list of ages of who was and was not selected. | F23 | 2,531 disclosures needed |
| Adverse impact | Four-fifths rule: a group selected at under 80% of the top group’s rate is flagged. Age is checked separately. | F24 (29 CFR 1607.4(D)) | 2 of 9 screens flagged |
| UK | Collective consultation: 30 days for 20+ redundancies, 45 days for 100+. | F27 (TULRCA s.188) | Applied |
| Philippines | One month’s notice to the worker and the labour ministry; separation pay of at least one month or one month per year. | F28 (Labor Code Art. 298) | 83 affected |
| India | Industrial Disputes Act s.25F: one month’s notice and 15 days’ average pay per year of service. Which statute now applies is **unresolved**. | U06 | 501 affected |

**Show it:** **People Impact** (http://localhost:8027/#people) → notice plan (latest notice 2 Oct 2027) and the adverse-impact screen. **Transformation Roadmap** (http://localhost:8027/#feas) → legal review by 15 Mar 2027.

> **Say:** _No US site crosses the federal WARN line in my plan, because the cuts are spread thin. The bigger work is the older-worker rules: 2,531 people need the age disclosure, and that takes 45 days plus 7. Two of nine fairness screens are flagged for a lawyer to look at. And India is open: I know the old rule, but I am not sure which law now applies, so that is the first question for counsel._

## Part B. The six deliverables: where they are and whether they pass

| Deliverable | What the brief asks | Where it is | Status |
|---|---|---|---|
| Decision memo | 3 pages max, for the OC, recommendation first | docs/DECISION_MEMO.md (recommendation is §1) | **Fix: about 5 pages today** |
| Fact base | 15+ facts, each with document, page or section, as-of and access date | outputs/fact_base.csv: 36 rows; page, period, publication and retrieval (9 Dec 2026) columns | Meets |
| Assumption register | Every parameter tagged Researched / Given / Derived / Assumed, with source or rationale and sensitivity | outputs/assumption_register.csv: 61 rows (Given 24, Assumed 26, Derived 6, Researched 5) | Meets |
| Simulation | Code, current and future CSVs, fixed seed, calibration table against every target | simplify/ code; outputs/current_state.csv, future_state.csv; seed 2027 (org) and 7 (Monte Carlo); outputs/calibration_table.csv: 19 of 19 within tolerance | Meets |
| Decision tool | Runs from instructions in under 10 minutes; assumptions are inputs | README “Run it”: install, calibrate (~4 s), export (~25 s), start app (~45 s warm-up). Levers on What-if and New Info | Meets |
| Research and AI log | 1 page max: tools, what was verified, where a tool was wrong | docs/RESEARCH_AND_AI_LOG.md | **Fix: about 3 pages today** |

_Two length fixes before you submit: cut the decision memo to 3 pages (keep §1 recommendation, the mandate table, the money table and the four asks; move OC answers and risks to an appendix) and cut the AI log to 1 page. Do this yourself, or ask for it explicitly; it has not been done._

> **Say:** _Four of the six deliverables meet the brief as written. Two are too long: the memo and the AI log. I will cut them to length before submission. The content is right; the length is not._

## Part C. The two-hour working session

| # | Segment | Minutes | Open these pages | Goal |
|---|---|---|---|---|
| 1 | Recommendation | 20 | Strategy Frontier, Financial Impact, Exceptions | They know your answer and your four asks by minute 5 |
| 2 | Sources | 15 | Evidence & Research, the filing PDFs | Every fact traced to a page in under 30 seconds |
| 3 | Under the hood | 25 | Data Science Lab, Org Design Studio, What-if, code | Explain one part, change one thing live |
| 4 | New information | 25 | New Info, Decision Copilot | Update the answer aloud, say what changed and what did not |
| 5 | Pushback | 20 | Challenge, Strategy Frontier, Copilot | Disagree with evidence, not with opinion |
| 6 | Leading the work | 15 | Transformation Roadmap, Leadership Session | Show how a team runs this every quarter |

### Segment 1. Recommendation (20 minutes, as if to the OC)

#### Minute by minute

| Time | Say | Click and point |
|---|---|---|
| 0–2 | The answer and the four asks. | Nothing yet. Look at them. |
| 2–6 | What the five mandates mean in numbers. | **Strategy Frontier** (http://localhost:8027/#strategy) → “Five mandates × five futures” grid. Point at column C. |
| 6–10 | Why C and not A or D. | Same page: frontier chart, then the Weights sliders. Drag “value” up: A pulls ahead. |
| 10–14 | Money: one-time cost, 2027, run-rate, 5-year value. | **Financial Impact** (http://localhost:8027/#finance) → savings bridge, then Monte Carlo range, then tornado chart. |
| 14–17 | The two conditions: exceptions and the deadline. | **Exceptions** (http://localhost:8027/#exceptions) → “Raw compliance vs compliance with approved exceptions”. Then **Transformation Roadmap** (http://localhost:8027/#feas) → critical path. |
| 17–20 | Repeat the asks. Take questions. | Back to Strategy Frontier. |

#### Opening, word for word (first two minutes)

> **Say:** _My recommendation is option C: a balanced flattening that meets all five mandates by December 2027, with two conditions. It removes about a quarter of people-manager cost, $1.69 billion of $6.75 billion. It brings the average span from 6.35 to 8.08 and nobody sits below layer 7. About 6,900 manager roles are removed. Half of those people are redeployed; about 3,260 leave involuntarily. That is roughly half the exits of the most aggressive option. I need four decisions from you today. One: choose between A, C and D. Two: approve or reject the two exceptions, for Risk and the investment bank. Three: start legal review by 15 March 2027. Four: fund a redeployment office so that half the displaced managers find a new role._

#### The numbers you will point at (option C)

| Mandate | Result | What to say |
|---|---|---|
| M1 No one below layer 7 | PASS | The deepest layer is now 7. |
| M2 Every manager has 6+ reports | CONDITIONAL | 191 of 23,327 managers, in CIB and Risk, need an approved exception. |
| M3 Average span 8+ | PASS (8.08, from 6.35) | Most units go to 8–10; Risk stays smaller. |
| M4 Manager cost −25% | PASS (25.1%) | $1.69bn of $6.75bn. |
| M5 Done by 31 Dec 2027 | CONDITIONAL | Last exit 6 Dec 2027: only 3.6 weeks of buffer. |

| Money (option C) | Value | Plain words |
|---|---|---|
| One-time cost | $426m (severance $180m) | What we spend once to do it. |
| Net benefit in 2027 | $302m | Savings minus cost in the first year. |
| Cash run-rate, Dec 2027 | $1.13bn a year | Money no longer spent, per year, from 2028. |
| Cost avoidance | $0.61bn a year | Hiring we no longer need. Never added to cash. |
| 5-year value (NPV) | $5.96bn (P10–P90: $5.28–6.18bn) | Today’s value of five years of savings, with its range. |
| Payback | September 2027 | When cumulative savings exceed the one-time cost. |

#### Why C, said simply

| Option | 5-year value | Involuntary exits | One line |
|---|---|---|---|
| A | $7.47bn | 6,126 | Most value, most exits; Risk and CIB lose 44% and 48% of managers. |
| B | $5.65bn | 1,206 | Gentlest, least value. |
| C | $5.96bn | 3,261 | Recommended: all mandates, half of A’s exits. |
| D | $7.39bn | 3,133 | Close second; cuts Risk and CIB managers 40% each. |
| E | — | — | Fails the deadline (finishes June 2028). |

> **Say:** _Option A is worth $1.5 billion more over five years. It costs about 2,900 extra involuntary exits and takes nearly half the managers out of Risk and the investment bank, which their heads say is unsafe. That works out to about $0.53 million of value per exit avoided. I think that price is worth paying, but it is your call, and the tool shows you both sides. With the default weights, the score ranks A and D above C. I am recommending C because I weight risk and people harm more than the default does. I am telling you that openly, not hiding it in the weights._

_This is the honesty point that wins segment 1: the weighted score (A 0.667, D 0.639, C 0.465, B 0.431) does NOT pick C. Say it before they notice. Fallback if they reject C: D, with Risk spans allowed up to 10._

### Segment 2. Sources (15 minutes)

They will point at a number and ask “where is that from?” Use the same four-step answer every time:

1. **Say the ID and document:** “That is F14, the 2026 proxy statement.”
2. **Say the page and the dates:** “Page 83. It describes 2025. Published 18 March 2026. I accessed it on 9 December 2026.”
3. **Show it:** **Evidence & Research** (http://localhost:8027/#evidence) → Fact base → find the row → click the URL → scroll to the page.
4. **Say how it is used:** “It prices every role in the model. Assumption R-MED.”

#### The facts they are most likely to pick

| Number | ID | Document and location | Status |
|---|---|---|---|
| 194,369 employees | F01 | 3Q26 Quarterly Supplement, p.4 (pub. 13 Oct 2026) | Verified |
| 217,502 → 194,369 trend | F02 | 4Q25 and 3Q26 Supplements, p.4 | Verified, cross-checked |
| 76% in the US | F03 | 2025 Form 10-K, Item 1 Human Capital (pub. 24 Feb 2026) | Verified |
| $82,044 median pay | F14 | 2026 Proxy Statement, p.83 (pub. 18 Mar 2026) | Verified |
| CEO plus 14 OC members | F05 | 2025 Annual Report, PDF p.195 (as of 2 Mar 2026) | Verified |
| Segment expense table | F07 | 3Q26 Supplement, p.9 | Verified |
| “far from done” quote | F20 | Banking Dive, 28 May 2026 | Secondary (press report) |
| 60 days WARN | F21 | US Code, 29 U.S.C. 2102 | Verified |
| 45 + 7 days OWBPA | F23 | 29 U.S.C. 626(f) | Verified |
| EEO-1 composition | U01 | Bank PDF returned 404 | Unresolved |
| 44% of officers manage people | Given | Case fact sheet | Given by the case |
| Manager pay 2.1× median | Given | Case fact sheet | Given by the case |

#### Three tricky source questions

**“Is this number from you or from the bank?”**

> **Say:** _Every input has a tag. Researched means I found it in a public document. Given means the case gave it to me. Derived means I calculated it from those two. Assumed means I made a labelled choice because nothing public exists. 26 of 61 inputs are assumed, and every one of them has a range and a sensitivity._

Show: **Evidence & Research** (http://localhost:8027/#evidence) → Assumption register → tag column.

**“Did an AI find this?”**

> **Say:** _I used AI tools to search and to draft code. Every number in the fact base I opened in the original document myself. Where a tool was wrong, I logged it. For example, search snippets gave EEO-1 totals I could not open, so I did not use them._

Show: docs/RESEARCH_AND_AI_LOG.md.

**“Why should we trust a synthetic workforce?”**

> **Say:** _Because it is checked against 19 public or given targets, and all 19 are within tolerance: headcount, manager share, span distribution, layers, pay, gender, age and tenure. It is not the real bank. It is a bank with the same shape, so the decisions it supports are about structure, not about named people._

Show: outputs/calibration_table.csv, or the calibration card on Data Science Lab.

### Segment 3. Under the hood (25 minutes)

#### Explain the model in five sentences

> **Say:** _First, I build a synthetic bank of 194,369 people with a fixed seed, so it comes out the same every time, and check it against 19 targets. Second, for each unit, an optimiser finds how many manager roles to remove so the bank meets layers, spans and cost, within a maximum cut per unit. Third, the people in removed roles are redeployed into open roles where possible, and the rest exit, with timing set by notice rules. Fourth, the finance model turns that into monthly cash flows: one-time cost, savings, and a five-year value, plus a Monte Carlo of 600 runs for the range. Fifth, a fairness screen compares who is affected against who is not, by gender, race and age._

#### Where every number lives

| Question | File | Page to show |
|---|---|---|
| How is the synthetic bank built? | simplify/baseline.py (seed 2027) | Data Science Lab |
| Where are the inputs? | simplify/assumptions.py; outputs/assumption_register.csv | Evidence & Research → register |
| How many roles per unit? | simplify/optimize.py, simplify/design.py | Org Design Studio → units table |
| Who is redeployed? | simplify/design.py (redeploy) | People Impact |
| Cash flows, NPV, Monte Carlo | simplify/finance.py (seed 7, 600 runs) | Financial Impact |
| Spans, layers, tree check | simplify/orgmetrics.py | Org Design Studio → layer pyramid |
| Fairness screens | simplify/fairness.py | People Impact |
| Everything together | simplify/engine.py, simplify/service.py | Any page |

#### Change something live: three drills

**Drill 1, a lever (easiest).** Open **What-if** (http://localhost:8027/#whatif). Move **Redeployment rate** from 50% to 60%. Or type in the Copilot: **“What if 60% of displaced managers are redeployed?”**

- Exits 3,451 → 2,764. 5-year value $5.96bn → $5.90bn. 2027 net $302m → $319m.

> **Say:** _If we redeploy 60% instead of 50%, about 690 more people keep a job, and we lose almost no value. It needs a redeployment office, which is my fourth ask._

**Drill 2, a risk.** Copilot: **“What if we delay by 3 months?”**

- Deadline buffer 3.6 weeks → −20.4 weeks: M5 is missed. 2027 net $302m → $3m. 5-year value → $5.50bn.

> **Say:** _This is the one that worries me. A three-month delay breaks the deadline and wipes out 2027. That is why the exception decision has to happen today._

**Drill 3, an assumption (shows you own the code).** In `outputs/assumption_register.csv` find **A-AI-01**, AI adoption 25%. In the Copilot type **“What if AI adoption is 50%?”**

- 5-year value $5.96bn → $7.27bn. 2027 net → $509m. Tornado: AI adoption is the biggest single swing ($1.30bn).

> **Say:** _AI is the biggest uncertainty in the whole model. Staff have the tools, but the bank has published no measured productivity gain, so I set it at a modest 25% and I do not bank the upside._

_If they ask you to change code: open simplify/assumptions.py, change one default (for example the redeployment rate), restart the server, and show the What-if page. Say before you start: “This takes about a minute because the app re-computes the five options.” Change it back afterwards. Never edit the CSV outputs by hand._

#### The tornado chart, explained

**Financial Impact** (http://localhost:8027/#finance) → tornado. Each bar is one input moved across its range, with all others held still.

| Input | Swing in 5-year value |
|---|---|
| AI adoption | $1.30bn |
| Discount rate | $1.28bn |
| Number of roles removed ±20% | $0.90bn |
| Manager pay ±10% | $0.56bn |
| 3-month delay | −$0.46bn |

> **Say:** _The two things I would spend more time measuring are AI adoption and the bank’s discount rate. Neither changes the recommendation inside its range: C still meets every mandate._

### Segment 4. New information (25 minutes, think aloud)

They will hand you a new fact. Use the same five steps out loud every time. Say the step name as you do it, so they can follow your thinking.

1. **Is it verified?** “Where is this from, and what date?” If it is a rumour, say you will run it as a scenario, not change the baseline.
2. **Which input does it touch?** Name the assumption ID. “That is A-FIN-03, severance.”
3. **Run it.** **New Info** (http://localhost:8027/#newinfo): type the sentence in the box, pick the input, type the new value, click **Record and re-run**. Or use the Decision Copilot for inputs not on the list (severance).
4. **Read before and after.** Mandates table first (did any flip?), then the changed numbers.
5. **Say the decision.** “The recommendation holds” or “The recommendation must be revisited”, and why.

_The New Info page saves each change as a dated scenario input. It does not overwrite the assumption register. The page also lists two open questions every time: “Is the new information verified (source, date)?” and “Does it change the baseline (re-calibrate) or only a scenario input?” Read them aloud. That is the habit they want to see._

#### Five cases to rehearse (real results from the tool)

| New information | Input and value | What changes | Verdict |
|---|---|---|---|
| “Finance says redeployment was 25% in 2026, not 35%.” | Redeployment rate = 0.25 | Redeployed 3,450 → 1,723. Involuntary exits 3,261 → 4,895. Run-rate $1.13bn → $1.52bn. | Holds, but people cost rises |
| “Severance is 50% richer than you assumed.” | Copilot: “What if severance is 50% higher?” | One-time $426m → $516m. 2027 net $302m → $212m. 5-year value $5.96bn → $5.88bn. | Holds |
| “Legal review will take six more weeks.” | Implementation delay = 6 | M5 deadline no longer met. 2027 net → $185m. 5-year value → $5.80bn. | **Revisit** |
| “The OC wants 30%, not 25%.” | Manager cost target = 0.30 | Managers 23,327 → 21,021. Span 8.91. Involuntary exits → 4,340. Run-rate $1.25bn. | Holds, harder |
| “Headcount is now 190,000.” | Headcount = 190000 | Small shifts: displaced 6,572, involuntary exits 3,101. | Holds |

#### Think-aloud script for the hard one: a six-week delay

> **Say:** _First, is it verified? You are telling me legal needs six more weeks. I will treat that as confirmed for now and ask for the date it was agreed. Second, which input? It is implementation delay, currently zero. I set it to six weeks. Third, run it. [click Record and re-run] Fourth, read it. The mandates table shows M5, the deadline, has flipped to not met. We only had 3.6 weeks of buffer, so six weeks breaks it. Money also moves: 2027 net falls from $302 million to $185 million. Fifth, the decision. The recommendation must be revisited: not the option, but the plan. I would do three things. Start notices for units that do not need legal review now. Ask legal to review Risk and CIB first, because they hold the exceptions. And if that still does not fit, come back to you with the options: approve the exceptions faster, accept a smaller 2027 cut, or move the deadline. I would not quietly let it slip into 2028._

#### Script for the case where people cost rises: redeployment was only 25%

> **Say:** _If finance is right that only a quarter of displaced people found new roles last year, my plan has about 1,600 more involuntary exits, 4,895 instead of 3,261. The mandates are still met and cash savings rise, because fewer people are carried. But I would not present that as good news. The recommendation still holds, and the redeployment office becomes more important, not less. I would ask finance for the source, because it is the single input that most changes how many people leave._

_If they give you something the tool cannot model (for example, a new regulation), say so: “This is not a lever in the model. Here is what I would change by hand, and who I would ask.” Do not force it into an unrelated input._

### Segment 5. Pushback (20 minutes): the OC member who disagrees

The pattern for every answer: **agree with what is true, show the number, then hold or change your position, and say which.** Never say “you are wrong”. Say “here is what the data shows”.

Before you start, open **Challenge** (http://localhost:8027/#challenge): it shows each executive’s position and their stance on each option.

#### 1. The CFO (Michael Santomassimo)

**Objection:** “Option A is worth $1.5 billion more. Why leave that on the table? And the mandate means 14,000 VPs, not 7,000 managers.”

> **Say:** _You are right that A is worth more: $7.47 billion against $5.96 billion. The difference is about 2,900 extra involuntary exits, and taking nearly half the managers out of Risk and the investment bank. That is about half a million dollars of value per exit avoided. On the 14,000: 25% of VP-and-above officers is 14,092. But most officers do not manage anyone; only 44% do. 25% of people managers is 7,557. The mandate is about people-manager cost, and C cuts that cost by 25.1%. If you want more value, my fallback is D: $7.39 billion, only slightly fewer exits than C, but a 40% manager cut in Risk and CIB._

**Show:** **Strategy Frontier** (http://localhost:8027/#strategy) → frontier chart, A vs C. Copilot: **“Is the CFO right about 14,000 VPs?”**

**Then:** hold C, offer D as the fallback.

#### 2. The Chief Risk Officer (Derek Flowers)

**Objection:** “My teams need small spans. Six is my limit. Your average-span target will gut risk oversight.”

> **Say:** _I agree that Risk is different, and the plan treats it differently. At a span of 6, one leader reaches 9,331 people within 7 layers. Your organization has 15,549. So span 6 everywhere in Risk cannot meet the layer rule. That is arithmetic, not opinion. That is why option C exempts Risk from the cost cut: Risk managers go from 2,617 to only 2,589, with an average span of 6.0. What I need is an exception: Risk keeps smaller teams where you name the roles, and the other units carry a slightly higher average, about 8.24, so the bank still reaches 8. That is exception EX-01, and it needs this committee’s approval._

**Show:** **Exceptions** (http://localhost:8027/#exceptions) → “Raw compliance vs compliance with approved exceptions”. Copilot: **“Can IRM keep spans of 6 and stay within 7 layers?”**

**Then:** hold the layer rule, give ground on spans through the exception.

#### 3. Head of the investment bank (Fernando Rivas)

**Objection:** “We are growing. You are cutting my managers when my expense is up because revenue is up.”

> **Say:** _Your segment is growing: expense up 7.8% and revenue up too, on the 3Q supplement. That is why option C is gentle on CIB: manager roles go from 1,739 to 1,608. Option A would take you to 901. The managers who still have fewer than six reports in CIB are covered by exception EX-03, which I am asking the committee to decide today._

**Show:** **Org Design Studio** (http://localhost:8027/#studio) → units table, CIB row. **Strategy Frontier** (http://localhost:8027/#strategy) → mandate grid.

**Then:** hold. The cut is already the smallest.

#### 4. Head of Consumer Banking (Kleber Santos)

**Objection:** “Branch managers run 4,068 branches. You cannot have one manager running 15 people across two branches.”

> **Say:** _I agree, and the plan does not do that. Branches have a span cap of 12. About 11% of branch manager roles are removed, and no branch exception is needed. Which branches, and which people, is a decision for your leaders, not for my model._

**Show:** **Org Design Studio** (http://localhost:8027/#studio) → CBL_BRANCH row.

#### 5. Head of HR (Bei Ling)

**Objection:** “How do I know this will not hit older workers or women harder? And is the model picking people?”

> **Say:** _The model never picks people. It decides how many roles per unit. Selection is done by managers and HR, using span need, performance rating and critical skills only, never age, gender or race. I screen the outcome anyway. Two of nine screens are flagged, and those go to employment counsel before any notice. For workers aged 40 and over, 2,531 people need the age disclosure, with 45 days to consider and 7 to revoke._

**Show:** **People Impact** (http://localhost:8027/#people) → adverse-impact screen, then the notice plan.

_If asked which two screens are flagged: open People Impact and read them from the screen. Do not answer from memory._

#### 6. COO or Head of Technology (Scott Powell, Bridget Engle)

**Objection:** “Our managers also run contractors. Your span count leaves them out, so it makes us look worse than we are.”

> **Say:** _You are right that it matters. 8,552 of 21,381 contingent workers are directed by a manager. They add about 1.7 hidden reports to each of 4,964 managers. If I count them, the average span is 8.44, not 8.08 (decision memo, section 3). I report 8.08 because the mandate counts employees. I show both and I do not swap the denominator quietly._

Show: Copilot, **“What is the span including contingent workers?”** (it answers 21,381 contingent workers, 8,552 directed by 4,964 managers). The 8.44 figure is in docs/DECISION_MEMO.md §3.

#### If they will not move

> **Say:** _I hear the disagreement and I do not think we will settle it with more numbers. Here is the trade-off as plainly as I can put it: A buys about $1.5 billion of value with about 2,900 more people leaving and thinner risk oversight. That is a values decision for this committee, not for my model. I recommend C. If you choose A or D, the plan, the notices and the legal timeline are ready for either._

### Segment 6. Leading the work (15 minutes): running this every quarter

> **Say:** _This is not a one-off study. After the decision, a small team runs it every quarter, with the same code and the same seed, so any change in the answer comes from a change in the facts, not in the model._

#### The quarterly cycle

| Week | What happens | Output |
|---|---|---|
| 1 | Refresh facts: the new quarterly supplement, 10-Q, any law changes. Update the fact base with new access dates. | fact_base.csv, with changes highlighted |
| 2 | Refresh actuals from HR systems (in a real deployment): headcount, spans, exits, redeployments. Re-run calibration. | calibration_table.csv: all targets in tolerance, or a named gap |
| 3 | Re-run the five options from the fixed seed. Compare to last quarter. | Strategy reconciliation; mandate status M1–M5 |
| 4 | Fairness and legal screens; exceptions review. | Flags to counsel; exceptions renewed or closed |
| 5 | Two-page update to the OC: what changed and why, the decision needed. | Memo, recommendation first |

#### The team

| Role | Owns |
|---|---|
| People-analytics lead (you) | The recommendation, the memo, the OC conversation. |
| Data engineer | Feeds from HR systems; data quality checks. |
| Analyst or data scientist | Calibration, model changes, tests (124 today). |
| Research analyst | Fact base and assumption register, every quarter. |
| HR business partners | Unit-level validation and exceptions. |
| Employment counsel (partner) | WARN, OWBPA, non-US rules, fairness flags. |
| Finance partner | Severance, pay, discount rate; signs off the money. |

#### Controls I would put in

- **Every input has an owner and a date.** Nothing changes without a new row in the register.
- **Tests must pass before a new number goes to the OC.** Today: 124 passed.
- **Same seed, same answer.** If last quarter’s run gives a different number with last quarter’s inputs, something is broken.
- **Human decision on every person.** The model never names who leaves.
- **Lead indicators each month:** span and layer by unit, exits vs plan, redeployment rate, regretted leavers, notice dates.

**Show:** **Transformation Roadmap** (http://localhost:8027/#feas) → critical path and operating cycle. **Leadership Session** (http://localhost:8027/#session) → the agenda: purpose, data, five futures, OC tensions, money, people, decision.

> **Say:** _If you hired me, the first quarter would be about replacing my assumptions with your data: the unit sizes, the country split, the severance plan. Those are the three biggest unknowns. After that, the job is keeping the board honest: same model, new facts, every quarter._

## Appendix. One-page cheat sheet

| If they ask… | Say, then show |
|---|---|
| What do you recommend? | Option C, all five mandates, two conditions, four asks. → Strategy Frontier |
| How many people leave? | 3,261 involuntary, 190 voluntary; 3,450 redeployed of 6,901 displaced. → People Impact |
| What does it save? | $1.13bn cash run-rate; $0.61bn avoidance (separate); NPV $5.96bn. → Financial Impact |
| What does it cost? | $426m one-time, $180m of it severance; payback Sep 2027. → Financial Impact |
| Where is headcount from? | F01, 3Q26 supplement p.4, 194,369. → Evidence |
| Where is median pay from? | F14, 2026 proxy p.83, $82,044. → Evidence |
| What could not you find? | Seven unresolved facts, U01–U07; each replaced by a labelled assumption. → Evidence |
| Biggest uncertainty? | AI adoption ($1.30bn swing). → Financial Impact tornado |
| Biggest risk? | Time: a 6-week delay breaks the deadline. → New Info |
| Is it fair? | 2 of 9 screens flagged for counsel; model never selects people. → People Impact |
| Why not A? | $1.5bn more for about 2,900 more exits; Risk and CIB lose almost half their managers. → Strategy Frontier |
| Does the score pick C? | No. Default weights rank A and D higher. I weight risk and people harm more, openly. → Weights sliders |

#### What not to say

- Do not say the data is real. It is synthetic, matched to public totals.
- Do not say the model decides who leaves.
- Do not add cash savings and cost avoidance together.
- Do not give legal advice. Say “the level a lead needs before counsel”.
- Do not quote the EEO-1 snippet numbers; they are unverified.
- Do not claim the memo and AI log meet the length limit until they are cut.
