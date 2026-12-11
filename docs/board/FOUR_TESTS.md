# Simplify 2027: the four tests

**What to tell the board, the facts behind it, and how to show it live in the tool**

_Speaker notes and evidence pack · Independent case study prototype · All employee records are synthetic; only public information is used · Numbers as of 10 December 2026_

## How to use this pack

The panel is testing four things: **research**, **modeling under ambiguity**, **judgment** and **ownership**. This pack takes them one at a time. Each section has the same seven parts, so you can find your place quickly in the room:

1. **What they are really asking**, in plain words.
2. **Your answer in one sentence.** Learn this by heart.
3. **What I did, step by step.** The story behind the answer.
4. **The facts.** The numbers, where each one comes from, and what it is used for.
5. **Show it live.** The exact page in the tool to open, and what to point at.
6. **What to say.** A short script in your own voice.
7. **Questions they may ask**, with answers, and **what is not done**: say it before they find it.

One habit for the whole meeting: **say the number, say where it comes from, then show it.** The board trusts a number it has watched being produced.

#### Before the meeting (10 minutes)

1. Start the app: `python -m uvicorn app.api:app --port 8027`. Wait 45 seconds while it pre-computes the main scenarios.
2. Open the front page (http://localhost:8027). The status pill should say “Live · engine ready”.
3. Open these tabs in order, so you never search during the meeting: Evidence & Research, Data Science Lab, Org Design Studio, Financial Impact, Strategy Frontier, Exceptions, People Impact, Transformation Roadmap, Decision Copilot.
4. The day before, run `python -m pytest -q` and confirm “128 passed”, so you can say it truthfully.

#### Your opening (about 60 seconds)

> **Say:** _The board asked for four things by the end of 2027: nobody below layer 7, every manager with at least six direct reports and an average of eight, and a quarter off the cost of people managers. I treated this as four jobs. First, find the facts from the bank’s own filings and the law. Second, build a model where every assumption is visible and can be changed. Third, decide what to recommend when the targets and the executives conflict. Fourth, make sure I can explain and change any part of it in front of you. Everything you will see runs live. The workforce is synthetic, built to match Wells Fargo’s reported headcount of 194,369, because no real employee data was used._

## Test 1. Research

### What they are really asking

Can you find the **original documents**, not news stories about them? Can you read them properly, down to the page? And can you check that different documents agree, and say so honestly when you cannot find something?

### Your answer in one sentence

> **Say:** _I built a fact base of 36 facts from Wells Fargo’s own SEC filings, its annual report and website, and the employment laws themselves. 28 are verified to the page, one is from a news report and labelled as such, and seven I could not find. Those I show as unresolved rather than guess._

### What I did, step by step

1. **Listed the questions the model needs answered.** How many people work there? Where are they? What do they cost? How is the bank organized? What does the law require when roles are cut?
2. **Went to primary sources first.** SEC EDGAR filings: the 3Q26 and 4Q25 Quarterly Supplements (filed as Exhibit 99.2 to Form 8-K), the 2025 Form 10-K, the 3Q26 Form 10-Q and the 2026 Proxy Statement. Then the 2025 Annual Report, wellsfargo.com and the careers site, and the statutes themselves (US Code, eCFR, state labour departments, UK and Philippine law).
3. **Recorded every fact with its exact location:** page or section, URL, publication date and a status of VERIFIED, SECONDARY or UNRESOLVED.
4. **Checked documents against each other**, for example the year-end headcount in the 10-K against the quarterly supplement.
5. **Marked what I could not find as UNRESOLVED** and replaced it in the model with a named, labelled assumption, never a silent guess.

### The facts

**Where the sources came from:** 14 facts from SEC EDGAR filings, 6 from wellsfargo.com, 2 from the careers site, and 11 from laws and regulators (US Code, eCFR, EEOC, California and New York labour departments, UK and Philippine legislation, India). One is a press report (Banking Dive).

| Fact | Value | Source and exact location | Used in the model for |
|---|---|---|---|
| Headcount at 30 Sep 2026 | 194,369 | 3Q26 Quarterly Supplement, p.4 (F01) | Sizes the synthetic bank exactly |
| Headcount trend, Q4 2024 to Q3 2026 | 217,502 → 194,369 (about −10.6% in 7 quarters) | 4Q25 and 3Q26 Supplements, p.4 (F02) | How much attrition is normally backfilled (A-FIN-09) |
| Employees at 31 Dec 2025 and US share | About 205,000; about 76% in the US | 2025 Form 10-K, Item 1, Human Capital (F03) | Country mix |
| Median employee pay, 2025 | $82,044 | 2026 Proxy Statement, p.83 (F14) | Cost of every role (managers cost 2.1× the median, given in the case) |
| Retail branches | 4,068 | 3Q26 Supplement, p.11 (F13) | Branch structure |
| Personnel expense, first 9 months | $27,189m (2026) vs $27,204m (2025) | 3Q26 Supplement, p.5 (F11) | Sanity check on the cost scale |
| Q3 2026 revenue, expense, efficiency ratio | $21,870m; $13,743m; 63% | 3Q26 Supplement, p.3 (F10) | Context for the board |
| AI inside the bank | About 190,000 staff with Copilot Chat access | 2025 Annual Report, CEO letter, p.9 (F18) | Shows access, not measured productivity, so AI adoption stays an assumption |
| Federal WARN notice | 60 days | 29 U.S.C. 2102(a) (F21) | Notice calendar |
| California / New York WARN | 75+ employees, 60 days / 50+ employees, 90 days | Cal. Labor Code 1400.5 via EDD (F25); NY DOL (F26) | Notice calendar |
| Over-40 waivers (OWBPA) | 45 days to consider, 7 to revoke | 29 U.S.C. 626(f) (F23) | Notice calendar and disclosures |
| Adverse-impact rule of thumb | Selection rate below 80% of the highest group (four-fifths rule) | 29 CFR 1607.4(D) (F24) | Fairness screen |
| UK and Philippines | UK 30 or 45 days consultation; Philippines one month’s notice | TULRCA 1992 s.188 (F27); PD 442 Art. 298 (F28) | Non-US notice rules |

#### An example of reconciling sources

The 10-K says “approximately 205,000” employees at the end of 2025. The 4Q25 Quarterly Supplement says 205,198 for the same date. They agree, so I used the exact quarterly figure for headcount and the 10-K for the US share. A press report of the CEO’s remarks (275,000 down to 205,000, F20) is kept as context and labelled **SECONDARY**, so it is never mistaken for a filing.

#### The seven facts I could not find, and what the model does instead

| ID | Not publicly available | What the model uses instead (visible in the register) |
|---|---|---|
| U01 | Detailed EEO-1 workforce data (2023 addendum) | Workforce mix from the 10-K Human Capital section (F04) |
| U02 | Non-US headcount by country | Country mix assumption A-GEO-02 (India, Philippines named on the careers site) |
| U03 | Headcount by business segment or function | Unit shares A-ORG-01, set from segment expense (F07). Marked HIGH sensitivity |
| U04 | How corporate titles relate to managing people | Title pyramid from careers postings; managers defined by having direct reports |
| U05 | US headcount by state | State mix A-GEO-03, used only to apply state WARN rules |
| U06 | Which Indian retrenchment law now applies | Industrial Disputes Act rules applied, flagged for counsel |
| U07 | Wells Fargo severance plan terms | Severance formula A-FIN-03: 2 weeks per year of service, minimum 8, maximum 52 |

### Show it live

1. Open **Evidence & Research** (http://localhost:8027/#evidence). Scroll to **Fact base (36)**. Point at the status column (VERIFIED / SECONDARY / UNRESOLVED) and at one page reference, for example F01 “p.4”. Click its link to show the filing itself.
2. On the same page, open the **Assumption register** and find **A-ORG-01**. Show that its source says “Not disclosed (U03)”. That is how an unresolved fact becomes a visible assumption.
3. Open **Decision Copilot** (http://localhost:8027/#copilot) and type **“Which facts are unresolved?”** It lists the seven, with what is used instead.
4. Optional: **Data Map** (http://localhost:8027/#datamap) shows the pipeline from source files to the model.

### What to say

> **Say:** _I started from the bank’s own filings, not from articles. Every fact has a page reference, and you can click through to the document. Where two documents cover the same thing, I checked that they agree: the 10-K says about 205,000 at year end, and the quarterly supplement says 205,198. Seven things are not public, such as headcount by business unit and the severance plan. I did not guess them quietly. Each one is marked unresolved, and the model uses a labelled assumption you can see and change._

### Questions they may ask

| Question | Answer |
|---|---|
| Why not use LinkedIn or news for headcount by unit? | They are not primary sources and cannot be verified. I used segment expense from the filing as an explicit assumption (A-ORG-01) and marked it high sensitivity, so you can see how much it matters. |
| How do you know the synthetic bank looks like the real one? | It is calibrated to the public totals: exact headcount, median pay, branch count and a branch depth of 16 layers (given in the case). Below that level, everything is labelled synthetic. |
| What if one of your facts is wrong? | Change it in the register. Every number recalculates, and the original baseline is kept, not overwritten (Reproducibility Guide, section 6). |

### What is not done: say it before they find it

- **Bank regulatory reports** such as the Federal Reserve’s FR Y-9C were not used. They would cross-check total salaries and benefits, but they do not give headcount by unit, so they would not change the design. They are listed as a next step.
- **One reconciliation table.** Sources are checked fact by fact, but there is not yet a single page listing every case where two sources were compared. That is the next document to add.

## Test 2. Modeling under ambiguity

### What they are really asking

You do not have all the facts. Can you still build a working simulation, and be completely open about which parts are facts, which are calculations and which are your judgement?

### Your answer in one sentence

> **Say:** _Every input to the model sits in one register of 61 assumptions, each labelled Given, Researched, Derived or Assumed, with its source, its range and how much it matters. You can change any of them live, and the whole plan recalculates in about four seconds._

### What I did, step by step

1. **Built a synthetic bank:** 194,369 people in 14 business units, up to 16 layers deep today, with titles, pay, locations and performance ratings. It is synthetic because no real employee data was allowed. It is labelled synthetic on every screen.
2. **Wrote down every input as a labelled assumption:** 24 **Given** (from the case), 5 **Researched** (public source), 6 **Derived** (calculated from other facts) and 26 **Assumed** (my judgement, with the reason written next to it).
3. **Let a mathematical optimiser decide how many managers each unit needs** to hit the targets at the lowest cost. Then the engine rebuilds every reporting line. It decides who is redeployed and who leaves using only role need, performance rating and critical skills, never age, gender or race. Finally it calculates the money month by month, the legal notices, a fairness check and a timeline.
4. **Showed the uncertainty three ways:** a range (600 random runs give a 5-year value between $5.28bn and $6.18bn for option C), a tornado chart of which assumption moves the answer most, and what-if questions you can ask live.
5. **Checked it:** 128 automated tests, an independent recount of team sizes outside the engine, and a fresh rebuild that produces identical files.

### The facts: today versus the recommended plan (option C)

| Measure (employees in scope: 191,842) | Today | After the plan |
|---|---|---|
| People below layer 7 (mandate M1) | 132,623 | 0 |
| Deepest layer | 16 | 7 |
| Average team size per manager (M3, target 8) | 6.35 | 8.08 |
| Managers with fewer than 6 direct reports (M2) | 17,640 | 191 (all in requested exceptions) |
| People managers | 30,228 | 23,327 |
| People-manager cost per year (M4, target −25%) | $6.75bn | $5.06bn (−25.1%, $1.69bn) |

#### Money (option C)

| Item | Value |
|---|---|
| One-time cost (includes $180m severance) | $426m |
| 2027 net benefit after one-time costs | $302m |
| Annual cash saving rate by December 2027 | $1.13bn |
| Hiring avoided by redeploying managers (cost avoidance, not cash) | $0.61bn a year |
| 5-year value today (NPV at 10%) | $5.96bn; range $5.28–6.18bn (P10–P90) |
| Payback | September 2027 |

_Time freed by AI is reported in full-time equivalents, never as cash. Savings appear only from the month they actually start._

#### People (option C)

| Item | Number |
|---|---|
| Manager roles removed | 6,901 |
| Of those, managers redeployed into other roles | 3,450 |
| Of those, people who leave | 3,451 (3,261 involuntary, 190 voluntary) |
| Employees who get a new manager | 52,817 |

#### What moves the answer most (tornado chart, effect on 5-year value)

| Assumption changed | Swing in 5-year value |
|---|---|
| AI adoption halved or up by half | $1.30bn |
| Discount rate 6% to 14% | $1.28bn |
| Roles removed ±20% | $0.90bn |
| Manager pay ±10% (2.1× median) | $0.56bn |
| A 3-month delay | −$0.46bn |

#### The most important judgement calls (Assumed), and why

- **Unit sizes (A-ORG-01):** headcount by segment is not public (U03), so I set it from segment expense. High sensitivity.
- **Severance formula (A-FIN-03):** plan terms are not public (U07). I used a conservative bank-style rule.
- **AI adoption of 25% (A-AI-01):** the CEO letter shows wide tool access but no measured productivity.
- **Performance ratings 20% / 70% / 10% (A-PERF):** needed to model losing top-rated managers. There is no public data.
- **Exits phased 0 / 30 / 40 / 30% across the 2027 quarters (A-FIN-02):** follows the legal and design timeline.

### Show it live

1. **Data Science Lab** (http://localhost:8027/#lab): “Where the bank starts”, the shape of the organization today.
2. **Evidence & Research** (http://localhost:8027/#evidence) → Assumption register: point at the tag column (Given / Researched / Derived / Assumed) and the source column.
3. **Org Design Studio** (http://localhost:8027/#studio): “Before → after”, the layer distribution and the units table. Each unit shows its managers today, in the future, and whether it meets its constraints.
4. **Financial Impact** (http://localhost:8027/#finance): the savings bridge, then the Monte Carlo range, then the tornado chart.
5. **Decision Copilot** (http://localhost:8027/#copilot): type **“What if AI adoption is 50%?”**. The 5-year value moves from $5.96bn to $7.27bn, and the 2027 net from $302m to $509m.

### What to say

> **Say:** _I could not get everything I needed from public sources, so I made the gaps visible instead of hiding them. There are 61 inputs. Each one says whether it is given, researched, derived or my own assumption, and why. The model then rebuilds the whole organization, every reporting line, and gives you the money, the people, the legal notices and the timeline. You can see the uncertainty too. The 5-year value of the plan is $5.96bn, but on my stated ranges it could be anywhere from $5.28bn to $6.18bn. The thing that moves it most is AI adoption, which is exactly the input with the least evidence. Watch: if AI adoption doubles, the value goes to $7.27bn. That is why I did not bank on it._

### Questions they may ask

| Question | Answer |
|---|---|
| Why a synthetic workforce? | No real employee data may be used. The synthetic bank matches the public totals exactly and is labelled synthetic everywhere. |
| Is the $5.28–6.18bn range a confidence interval? | No. It is the spread implied by my stated assumption ranges. The tool says so next to the chart. |
| Does the model choose individual people? | No. It models the totals using role need, rating and critical skills. Every employment decision stays with human leaders. |
| Why do managers cost 2.1× the median? | That ratio is given in the case. It is tagged Given in the register. |

### What is not done: say it before they find it

- The task durations in the timeline are assumptions, so the deadline result (M5) is conditional.
- Unit sizes and severance terms are assumptions, as explained above, because the facts are not public.

## Test 3. Judgment

### What they are really asking

The board’s targets conflict with each other, and the executives want different things. Can you see which conflicts matter and which numbers decide the question? And can you make a recommendation knowing that not everyone will win?

### Your answer in one sentence

> **Say:** _I recommend option C, the differentiated redesign. It meets the targets with about half the involuntary exits of the radical option and protects independent risk management, at a visible price of $1.51bn in 5-year value. This is my judgement, not the model’s ranking, and I will show you the ranking too._

### What I did, step by step

1. **Found the conflicts that matter**:

- **The CRO’s request is mathematically impossible as stated.** Independent Risk Management (IRM) wants teams of at most 6 and at most 7 layers. One leader at layer 2 with teams of 6 can reach at most 9,331 people within 7 layers (1 + 6 + 36 + 216 + 1,296 + 7,776). IRM has 15,549.
- **Minimum team size versus units that need small teams.** In option C, 191 managers in IRM and Corporate and Investment Banking (CIB) stay below 6 reports. They need named exceptions approved by the Operating Committee, and the tool shows compliance both with and without exceptions, so the denominator never changes silently.
- **The deadline is the tightest constraint.** Every option is conditional on time, and option E fails (its exits finish in June 2028). Option C finishes on 6 Dec 2027 with 3.6 weeks to spare. A 3-month slip turns that into 20.4 weeks late.
- **The CFO’s “25% is about 14,000 roles”.** 14,092 is 25% of **VP-and-above officers**. 25% of **people managers** is 7,557. The mandate is a **cost** target, which C meets by removing 6,901 roles, because the cuts fall on higher-paid layers. We do not say the CFO is wrong; we show which denominator gives which number.

1. **Built five complete options** and ran all of them on one engine, one baseline and one set of definitions (table below).
2. **Ranked them under different leadership priorities.** The model ranks A first on most weightings (table below).
3. **Recommended C anyway**, for three reasons the score does not capture: independent risk, evidence and people.
4. **Stated the price, the fallback and what would change my mind.**

### The facts

|  | A Radical flattening | C Differentiated redesign | D AI-led |
|---|---|---|---|
| Manager-cost cut (target 25%) | 32.1% | 25.1% | 25.0% |
| 5-year value (P10–P90) | $7.47bn ($6.68–7.74bn) | $5.96bn ($5.28–6.18bn) | $7.39bn ($6.22–7.88bn) |
| 2027 net after one-time costs | $373m | $302m | $615m |
| Involuntary exits | 6,126 | 3,261 | 3,133 |
| IRM / CIB manager roles cut | 44% / 48% | 1% / 8% | 40% / 40% |
| Mandate status | M5 conditional | M2, M5 conditional | M5 conditional |
| Score on default weights | 0.667 (1st) | 0.465 (3rd) | 0.639 (2nd) |

Option B (people-first) has 1,206 involuntary exits and a 5-year value of $5.65bn. Option E (phased) fails the deadline.

#### How the ranking changes with leadership priorities

| Priority (value / risk / disruption / timing) | A | B | C | D | Top |
|---|---|---|---|---|---|
| Default (35 / 25 / 25 / 15) | 0.667 | 0.431 | 0.465 | 0.639 | A |
| Value first, CFO (60 / 15 / 15 / 10) | 0.800 | 0.303 | 0.384 | 0.769 | A |
| Risk first, CRO (20 / 50 / 20 / 10) | 0.633 | 0.318 | 0.432 | 0.415 | A |
| People first, CHRO (20 / 20 / 50 / 10) | 0.433 | 0.618 | 0.507 | 0.597 | B |
| Equal (25 each) | 0.667 | 0.522 | 0.540 | 0.643 | A |

#### Why C, when the model ranks A first

1. **Independent risk.** A removes 44% of IRM manager roles, which is exactly the CRO’s objection, yet the risk score barely registers it (33 for A, 34 for C). C cuts 1% of IRM manager roles and keeps teams near 6.
2. **Evidence.** D’s extra value depends on 55% AI adoption, which has no public evidence. A’s comes from overshooting the target (32% against 25%) and redeploying only 15% of displaced managers, below the 35% history.
3. **People.** C has 2,865 fewer involuntary exits than A, and no California WARN sites against A’s five.

#### The price, stated plainly

- C gives up **$1.51bn** of 5-year value against A, about **$0.53m per avoided exit**.
- C needs the Operating Committee to approve exceptions for **191 managers** in IRM and CIB (EX-01, EX-03). **If refused, C fails M2**, and my fallback is D with IRM teams of up to 10, not A.

#### Fairness, legal and retention for option C

- **Fairness:** 2 of 9 adverse-impact screens are flagged for counsel review. These are flags for review, not legal findings, and no protected characteristic is used to select anyone.
- **Legal notices:** no WARN sites (federal, California or New York); 2,531 over-40 disclosures (OWBPA); 501 exits in India and 83 in the Philippines under local rules. The latest notice date for a 2027 exit is 2 Oct 2027.
- **Retention:** $115m of awards for top-rated managers reduce the extra regretted leavers to 161, against 307 under A.

#### What would change my recommendation

- The Operating Committee refuses the IRM and CIB exceptions: switch to D with IRM teams of up to 10.
- Real evidence of AI adoption (pilot data): D overtakes C on value with fewer exits than A.
- Severance more than 25% above plan, or redeployment below 25%: re-check the value and the deadline.
- The timeline buffer falls below 2 weeks: phase the work or reduce scope.

### Show it live

1. **Strategy Frontier** (http://localhost:8027/#strategy): the frontier chart, then the **Five mandates × five futures** grid, then the **Weights** sliders. Drag “value” up and watch A pull ahead. Finish on **Six mandate tensions**.
2. **Exceptions** (http://localhost:8027/#exceptions): **Raw compliance vs compliance with approved exceptions**, the 191 managers.
3. **Challenge** (http://localhost:8027/#challenge): each executive’s position and their stance on each option.
4. **People Impact** (http://localhost:8027/#people): the adverse-impact screen and the notice plan. **Transformation Roadmap** (http://localhost:8027/#feas): the critical path to 31 Dec 2027.
5. **Decision Copilot** (http://localhost:8027/#copilot): type **“Is the CFO right about 14,000 VPs?”**, then **“Can IRM keep spans of 6 and stay within 7 layers?”**, then **“Are all five mandates met?”**

### What to say

> **Say:** _The targets cannot all be met for everyone, so the real question is who gives what. I ran five complete options on the same engine. On most weightings the model prefers the radical option, A, because it creates the most value. I recommend C instead, for three reasons. A cuts almost half of risk management’s managers, which is exactly what the CRO warned against. A’s extra value comes from overshooting the target. And C has 2,865 fewer people leaving involuntarily. The price is $1.51bn of value over five years, about half a million dollars per job saved. That trade is yours to make, not the model’s. I am asking you for four decisions today._

#### The four asks

1. Choose between A, C and D. I recommend C.
2. Decide the IRM and CIB exceptions (EX-01, EX-03).
3. Commission legal and adverse-impact review of the unit designs by 15 Mar 2027.
4. Fund a redeployment office for 50% redeployment, against 35% historically.

### Questions they may ask

| Question | Answer |
|---|---|
| The model ranks A first. Why not A? | The score does not measure how much independent-risk capacity an option removes, and A removes 44% of IRM managers. I show the ranking so you can see I am overriding it, and why. |
| Why not D? It earns more in 2027. | Its extra value rests on 55% AI adoption with no public evidence. If pilot data supports it, D becomes the better choice, and I have said so. |
| Is the CFO wrong? | No. 14,000 is 25% of VP-and-above officers. The mandate is about manager cost, which C meets by removing 6,901 roles. Both numbers are on screen. |
| What if we refuse the exceptions? | Then C fails M2, and I would move to D with IRM teams of up to 10. |

## Test 4. Ownership

### What they are really asking

Is this really your work? Can you explain any number, change any part of it while they watch, and be honest about how it was built?

### Your answer in one sentence

> **Say:** _Every number comes from one engine and can be traced to one file. Any input can be changed in this room, and the plan recalculates in about four seconds. I used an AI coding assistant to build it, and a log records exactly what it did and how I checked it._

### What makes it ownable, step by step

1. **One source of truth.** A deterministic engine: the same inputs always give the same answer. The random ranges use a fixed seed, so they repeat too.
2. **Every number has a home** (table below), so “where does that come from?” always has a one-line answer.
3. **It is tested.** 128 automated tests pass, team sizes are recounted independently outside the engine, and a fresh rebuild gives identical files.
4. **The Copilot cannot invent numbers.** It answers from the engine and shows the numbers, evidence and assumptions behind each answer. An optional language model may only reword an answer, never calculate.
5. **It is honest about itself.** The research and AI log, the known-limitations document and the capability map show what works, what is a prototype and what is only planned.

### Where every number lives

| Number | Computed in | Show it on |
|---|---|---|
| Headcount, layers and team sizes today | simplify/baseline.py, orgmetrics.py | Data Science Lab, Org Design Studio |
| Managers needed per unit | simplify/optimize.py, solve() | Org Design Studio, units table |
| Redeployed versus leaving (totals) | simplify/design.py (select_keepers, redeploy) | People Impact, Org Design Studio |
| Cash flow, 5-year value, range, tornado | simplify/finance.py | Financial Impact |
| Mandate pass / fail | simplify/engine.py; independent recount in strategy.py | Strategy Frontier |
| Fairness screen | simplify/fairness.py, screen() | People Impact |
| Legal notice calendar | simplify/engine.py, _notice_plan() | People Impact |
| Timeline and deadline (M5) | simplify/decisions.py, feasibility() | Transformation Roadmap |
| Ranking with weights | simplify/decisions.py rank(); strategy.py frontier() | Strategy Frontier |
| Facts and assumptions | outputs/fact_base.csv; simplify/assumptions.py | Evidence & Research |

### Show it live: five changes to rehearse

Type each question into **Decision Copilot** (http://localhost:8027/#copilot). Each takes about four seconds. The results below were produced by the tool on 10 Dec 2026.

| Type this | What happens | What to say |
|---|---|---|
| What if 60% of displaced managers are redeployed? | Exits 3,451 → 2,764. 5-year value $5.96bn → $5.90bn. 2027 net $302m → $319m. | Redeploying more costs almost nothing and keeps about 690 people. It needs a redeployment office, which is ask 4. |
| What if severance is 25% higher? | 2027 net $302m → $257m. 5-year value $5.96bn → $5.92bn. | Severance terms are not public (U07). Even 25% more does not change the decision. |
| What if we delay by 3 months? | Deadline buffer 3.6 → −20.4 weeks (M5 missed). 2027 net $302m → $3m. Value → $5.50bn. | Time is the real risk. That is why I need the exception decision today. |
| What if AI adoption is 50%? | 5-year value $5.96bn → $7.27bn. 2027 net → $509m. | Large upside, but no evidence yet. I did not bank on it. |
| Is the CFO right about 14,000 VPs? | Shows 14,092 = 25% of VP+ officers and 7,557 = 25% of people managers. | Two honest numbers, two denominators. The mandate is about cost. |

To change an assumption permanently, use **What-if** (http://localhost:8027/#whatif) or the assumption register. The original baseline is kept, and every scenario is saved with its own ID.

### What to say about how it was built

> **Say:** _I used an AI coding assistant for much of the code and the first drafts. I set the design and the rules: public information only, no real employee data, no automated decisions about people. Then I checked every number against the engine and the sources. When something was wrong, I fixed it and recorded it. For example, an early draft of the memo quoted the value of the wrong scenario. I caught it, reconciled it, and the correction is in the audit folder. The research and AI log lists what the assistant did and how I checked it._

### Rehearsal checklist

- Say each of the four one-sentence answers out loud, without notes.
- Run the five changes above twice, and say the result before it appears.
- For any number on the Strategy Frontier, say which file computes it (table above).
- Know the four honest gaps: no bank regulatory reports yet, no single reconciliation table yet, assumed task durations, assumed unit sizes and severance.
- Be honest about this: the pack cannot make you own the work. Rehearsing the changes and explaining the model in your own words does.

### Closing (about 30 seconds)

> **Say:** _To sum up: the facts come from the bank’s own filings and the law, and the gaps are labelled. Every assumption is visible and can be changed. The targets conflict, so I made the trade-offs explicit and recommended C at a stated price. And everything you saw today ran live, from one engine you can question. The decision, and every decision about people, stays with you._

## Appendix A. Where each test lives in the tool

| Page | Address | What it proves | Test |
|---|---|---|---|
| Front page | http://localhost:8027 | Live status, the synthetic organization twin | All |
| Evidence & Research | http://localhost:8027/#evidence | Fact base, assumption register, calculation registry | 1, 2 |
| Data Map | http://localhost:8027/#datamap | Data lineage from source to model | 1 |
| Data Science Lab | http://localhost:8027/#lab | Where the bank starts; hypotheses tested | 2 |
| Org Design Studio | http://localhost:8027/#studio | Before and after, layers, team sizes, units | 2 |
| Financial Impact | http://localhost:8027/#finance | Savings bridge, range, tornado, savings ledger | 2 |
| What-if | http://localhost:8027/#whatif | Change any lever and see the result | 2, 4 |
| Strategy Frontier | http://localhost:8027/#strategy | Five options, weights, mandate grid, tensions | 3 |
| Exceptions | http://localhost:8027/#exceptions | Compliance with and without approved exceptions | 3 |
| Challenge | http://localhost:8027/#challenge | Executive positions and stances | 3 |
| People Impact | http://localhost:8027/#people | Fairness screen, notice plan, retention | 3 |
| Risk & Controls | http://localhost:8027/#radar | Bottlenecks, stress tests, completion forecast | 3 |
| Transformation Roadmap | http://localhost:8027/#feas | Critical path to 31 Dec 2027 | 3 |
| Decision Copilot | http://localhost:8027/#copilot | Questions answered from the engine, with evidence | 1–4 |
| Capability Map | http://localhost:8027/#capabilities | What works, what is a prototype, what is planned | 4 |
| System Observatory | http://localhost:8027/#observatory | Measured health and speed | 4 |

## Appendix B. Plain-English glossary

| Term | Meaning |
|---|---|
| Layer | How many steps someone is below the CEO. The CEO is layer 1. M1 says nobody below layer 7. |
| Span of control | How many people report directly to one manager. M2: at least 6. M3: an average of 8. |
| People manager | Anyone with at least one direct report. |
| Mandates M1–M5 | The board’s five targets: layers, minimum team size, average team size, a 25% cut in manager cost, all by 31 Dec 2027. |
| NPV (5-year value) | Five years of net savings, expressed in today’s money (discounted at 10% a year). |
| P10–P90 range | After 600 random runs, 10% came out below the low number and 10% above the high number. |
| Monte Carlo | Running the model many times with inputs drawn from their stated ranges, to see the spread of results. |
| Tornado chart | A chart ranking which single assumption moves the answer most. |
| Optimiser (MILP) | A mathematical solver that finds the cheapest manager numbers per unit that still meet every target. |
| Redeployment | A manager whose role is removed moves into another open role instead of leaving. |
| Cash versus cost avoidance | Cash is money no longer spent. Cost avoidance is hiring that no longer has to happen. They are reported separately and never added twice. |
| WARN | US laws requiring advance notice of large layoffs: 60 days federally, 90 days in New York. |
| OWBPA | A US law giving workers aged 40 and over time to consider (45 days) and revoke (7 days) a severance waiver in a group programme. |
| Four-fifths rule | A screening test: if one group is selected at less than 80% of the rate of the most-selected group, it is flagged for review. |
| Synthetic data | Made-up employee records built to match public totals. Not real people. |
| Exception | A named, approved case where a unit may miss a target, for example IRM keeping small teams. |

## Appendix C. Sources inside the repository

- Fact base: outputs/fact_base.csv (36 facts). Assumption register: outputs/assumption_register.csv (61 assumptions).
- Decision memo: docs/DECISION_MEMO.md. Recommendation reconciliation: docs/audit/RECOMMENDATION_RECONCILIATION.md.
- Research and AI log: docs/RESEARCH_AND_AI_LOG.md. Reproducibility guide: docs/REPRODUCIBILITY_GUIDE.md. Known limitations: docs/KNOWN_LIMITATIONS.md.
- Copilot design and response times: docs/COPILOT.md. Test report: docs/audit/TEST_EXECUTION_REPORT.md.
