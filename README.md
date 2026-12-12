# Simplify 2027: The Flattening, explained for everyone

> **Repository:** [github.com/florina787/simplify-2027](https://github.com/florina787/simplify-2027) (private: ask the owner for access)
>
> **Live demo:** [florina787.github.io/simplify-2027](https://florina787.github.io/simplify-2027/). An interactive version that runs in your browser on a fictional organisation: every number is calculated live, and nothing from the case is included. Its source is in [`public-demo/`](public-demo/).
>
> **What this is:** a decision tool, a set of calculations and a written recommendation for one question a bank's board asked:
> *"How do we remove management layers and cut the cost of people managers by 25% by the end of 2027, without breaking the bank?"*
>
> **Who this guide is for:** anyone. You do not need to know coding, statistics, finance or HR language. Every word is explained the first time it appears. Every number comes with four answers: **what it is**, **how it was worked out**, **why anyone should care**, and **what it does *not* tell you**.

![A one-minute tour of the app](docs/assets/gifs/01-product-overview.gif)

*A one-minute tour, recorded from the running app. Nothing in these recordings was drawn by hand: every chart is the app showing a calculation it has just done.*

> **Important.** All employee records in this project are **synthetic**: computer-generated pretend people, made to match public statistics about the bank. No real person's data is used. The bank's board rules and executives' positions come from a fictional case exercise. Public facts about the bank come only from public filings.

---

## Contents

**Part I: The story**
1. [The story in two minutes](#1-the-story-in-two-minutes)
2. [The people in the room](#2-the-people-in-the-room)
3. [The five rules the board set](#3-the-five-rules-the-board-set)
4. [The answer on one page](#4-the-answer-on-one-page)

**Part II: Every number, explained**

5. [How to read a number in this guide](#5-how-to-read-a-number-in-this-guide)
6. [Where the bank starts today](#6-where-the-bank-starts-today)
7. [Layers: how deep the tree is](#7-layers-how-deep-the-tree-is)
8. [Spans: how big each team is](#8-spans-how-big-each-team-is)
9. [Manager cost: the 25% rule](#9-manager-cost-the-25-rule)
10. [What happens to people](#10-what-happens-to-people)
11. [Unit by unit: who changes most](#11-unit-by-unit-who-changes-most)
12. [The money](#12-the-money)
13. [Uncertainty: how wrong could the money be?](#13-uncertainty-how-wrong-could-the-money-be)
14. [Time: can it be done by 31 December 2027?](#14-time-can-it-be-done-by-31-december-2027)
15. [Fairness and the law](#15-fairness-and-the-law)
16. [Hidden risks: good people leaving, invisible workers, AI](#16-hidden-risks-good-people-leaving-invisible-workers-ai)

**Part III: Choosing between five futures**

17. [The five options](#17-the-five-options)
18. [How the computer ranks them, and why the memo disagrees](#18-how-the-computer-ranks-them-and-why-the-memo-disagrees)
19. [The six tensions](#19-the-six-tensions)

**Part IV: A tour of the app**

20. [Data Science Lab: where the data comes from](#20-data-science-lab-where-the-data-comes-from)
21. [Org Design Studio: watch the organisation reshape itself](#21-org-design-studio-watch-the-organisation-reshape-itself)
22. [Scenario Compare: five futures side by side](#22-scenario-compare-five-futures-side-by-side)
23. [Strategy Frontier](#23-strategy-frontier)
24. [Financial Impact](#24-financial-impact)
25. [Workforce & Org](#25-workforce--org)
26. [Risk & Controls](#26-risk--controls)
27. [Executive Copilot: the chat assistant](#27-executive-copilot-the-chat-assistant)
28. [Leadership Session: running the two-hour meeting](#28-leadership-session-running-the-two-hour-meeting)
29. [System Observatory: is the tool itself healthy?](#29-system-observatory-is-the-tool-itself-healthy)
30. [Reproducibility: same inputs, same answer](#30-reproducibility-same-inputs-same-answer)
31. [Capability Map: what works today and what is planned](#31-capability-map-what-works-today-and-what-is-planned)
32. [Other screens](#32-other-screens)

**Part V: Trust**

33. [What is real, what is pretend, and what is a guess](#33-what-is-real-what-is-pretend-and-what-is-a-guess)
34. [The public facts, and the seven we could not find](#34-the-public-facts-and-the-seven-we-could-not-find)
35. [Safety rules built into the tool](#35-safety-rules-built-into-the-tool)
36. [What is not done (honest list)](#36-what-is-not-done-honest-list)

**Part VI: Running and checking it**

37. [Run it yourself](#37-run-it-yourself)
38. [Run it with GitHub Copilot](#38-run-it-with-github-copilot)
39. [The automated tests and the 20-run QA campaign](#39-the-automated-tests-and-the-20-run-qa-campaign)
40. [Technology inventory](#40-technology-inventory)
41. [Where the data comes from (provenance)](#41-where-the-data-comes-from-provenance)
42. [Where everything lives](#42-where-everything-lives)
43. [Glossary A–Z](#43-glossary-az)

---

# Part I: The story

## 1. The story in two minutes

Picture a company as a **family tree turned upside down**. The chief executive (CEO) sits at the top. Everyone has exactly one boss, that boss has a boss, and so on up to the CEO.

This bank has about **194,000 employees**, and over the years its tree has grown **tall and thin**:

- Some people have **15 bosses stacked above them** before you reach the CEO.
- More than half of all managers look after **5 people or fewer**.
- Managers cost the bank about **$6.75 billion a year** in pay and benefits.

A tall, thin tree is slow. Decisions travel up and down many levels, and many managers spend their time managing other managers. The board wants a **shorter, wider tree**: fewer levels, bigger teams, a quarter less spent on managers, and all of it done by **31 December 2027**.

That sounds simple. It isn't, because:

- the **Risk department** says its teams must stay small so that control work is properly supervised;
- **HR** says the change should come from moving people into new jobs, not from firing them;
- **Finance** wants the savings to be real cash, not "savings on paper";
- the **deadline** is only about a year away, and in several countries notice periods and consultation rules take months.

This project does five things:

1. **Builds a realistic pretend copy of the bank's organisation chart.** This is called *synthetic data*: 194,369 computer-generated people, tuned so that the overall shape matches what is publicly known and what the case gave us.
2. **Applies the board's rules to it** and calculates a new organisation chart, unit by unit, using a mathematical optimiser (explained in [§9](#9-manager-cost-the-25-rule)).
3. **Works out the consequences**: money, people, fairness, legal steps, risk and time.
4. **Runs five different strategies** through the same engine, so they can be compared fairly.
5. **Lets leaders explore** "what if we did it differently?" in a web app. Its chat assistant explains results but is **never allowed to invent a number**.

```mermaid
flowchart LR
    A[Public facts<br/>about the bank] --> B[Pretend org chart<br/>194,369 people]
    B --> C[Apply the board's<br/>five rules]
    C --> D[New org chart<br/>per strategy]
    D --> E[Money · People · Fairness<br/>· Law · Risk · Time]
    E --> F[Charts, memo<br/>and chat assistant]
    F --> G[Leaders decide]
```

**Humans make the final decisions.** The tool calculates *how many* manager roles each unit could remove. It never decides *which person* loses a job.

---

## 2. The people in the room

The case puts five senior leaders around the table. Each wants something reasonable, and their wishes collide. Understanding them is the key to understanding the numbers.

| Who | What they say | What the numbers show (details later) |
|---|---|---|
| **The Board** | "Seven layers, teams of at least 6, average team of 8, a quarter off manager cost, by end of 2027." | All five rules can be met, but the deadline has only **3.6 weeks of spare time** ([§14](#14-time-can-it-be-done-by-31-december-2027)). |
| **CFO** (Chief Financial Officer: in charge of money) | "25% of managers is roughly 14,000 roles." | 14,092 is 25% of **senior officers** (VP and above), not of people managers. 25% of the 30,228 people managers is 7,557, and the cost target is met by removing about **6,900** roles ([§19](#19-the-six-tensions)). |
| **CRO** (Chief Risk Officer: in charge of risk control) | "Risk teams must stay at 6 people or fewer per manager." | If Risk keeps spans of 6, it **cannot fit** its 15,549 people into 7 layers, and every other unit must average **8.24** to compensate ([§19](#19-the-six-tensions)). |
| **CHRO** (Chief HR Officer) | "Redesign, not exits." | Normal leaving (attrition) frees only about **34%** of the roles by the deadline. The rest need redeployment or exits ([§19](#19-the-six-tensions)). |
| **Operating Committee (OC)** | Must approve any exception to the rules. | The recommended option needs **two exceptions** approved (EX-01 and EX-03) ([§4](#4-the-answer-on-one-page)). |

---

## 3. The five rules the board set

These are called **mandates** (M1–M5) throughout the app.

| # | The rule in plain words | How it is measured | Why the board cares |
|---|---|---|---|
| **M1** | Nobody sits **deeper than layer 7** (the CEO is layer 1). | For every person, count how many bosses are above them, plus one. | Fewer layers mean decisions travel faster and information gets less distorted. |
| **M2** | Every manager has **at least 6** direct reports, unless the Operating Committee approves an exception. | For every manager, count the people who report straight to them. | A manager with 2 reports is often doing an individual job with a management title and cost. |
| **M3** | The **average** team size is **at least 8**. | Total direct reports ÷ number of managers. | One number that shows whether the organisation as a whole has become wider. |
| **M4** | Spending on people managers falls by **25%**. | Pay plus benefits of all managers, before vs after. | The financial point of the exercise. |
| **M5** | All of the above **by 31 December 2027**. | A project plan with task dependencies (which task must finish before the next can start). | Shareholders were promised a date. |

**Every rule is checked twice, by two separate pieces of code:**

1. The **engine** that builds the new organisation chart checks them.
2. An **independent checker** (`simplify/strategy.py → validate_mandates`, plus a recount in `simplify/reconcile.py`) rebuilds layers and spans from nothing but the raw "who reports to whom" links and checks again.

They currently agree for all five strategies, and an automated test fails if they ever disagree.

**Each rule ends in one of three results:**

| Result | Meaning | Example |
|---|---|---|
| **PASS** | Met with no conditions. | M1 for every option: nobody below layer 7. |
| **CONDITIONAL** | Met only if something outside the model happens: an exception is approved, or a thin time buffer holds. | M2 for option C: 191 small teams remain, all in units that have asked for an exception. |
| **FAIL** | Not met. | M5 for option E: it finishes 22 weeks late. |

A rule is **never** shown as PASS when it only passes because of an exception. That would hide something leaders need to know, so the tool says CONDITIONAL instead.

---

## 4. The answer on one page

The full argument is in [`docs/DECISION_MEMO.md`](docs/DECISION_MEMO.md), which runs to three pages. In short:

**The proposal: option C, "Differentiated redesign".** It flattens the whole bank to 7 layers and an average team of 8, and cuts manager cost by 25.05%. But it **leaves Risk (IRM) and Corporate & Investment Banking (CIB) almost untouched**: their manager numbers fall by only 1% and 8%.

**Two numbers to keep in mind:**

- **The computer's top score goes to option A**, "Radical flattening": 0.667 against C's 0.465 under the default weights. A is worth **$1.51 billion more** in today's money because it cuts deeper.
- **The memo still proposes C.** This is a human judgement. A cuts Risk managers by 44% and CIB managers by 48%, at a time when the bank is trying to show regulators that it has strong controls. The computer's risk score does not capture that danger well (see [§18](#18-how-the-computer-ranks-them-and-why-the-memo-disagrees)).

| | Option C (proposed) | Option A (model's top score) |
|---|---|---|
| Value over 5 years in today's money (NPV) | $5.96bn | $7.47bn |
| People who lose their job involuntarily | 3,261 | 6,126 |
| Risk managers removed | 1% | 44% |
| Rules met | M1, M3, M4 PASS; **M2 and M5 CONDITIONAL** | M1–M4 PASS; M5 CONDITIONAL |

- **The price of choosing C:** $1.51bn of value given up, which is about **$0.53m for each involuntary exit avoided**.
- **The condition:** the Operating Committee must approve exceptions EX-01 and EX-03 for 191 small teams in IRM and CIB.
- **The fallback if they refuse:** option D (AI-led), with Risk teams allowed up to 10 people.

The proposal is written as **"PROPOSED by the candidate, pending Operating Committee decision"**. It lives in one file (`simplify/decision_record.py`). The memo, the data exports, the app and the chat assistant all read from that file, so they can never disagree.

---

# Part II: Every number, explained

## 5. How to read a number in this guide

Every number in this project carries a **label** saying where it comes from. This is the most important habit in the whole project:

| Label | Meaning | Example |
|---|---|---|
| **Researched** | Taken from a public document, with page and date recorded. | Headcount 194,369 (quarterly filing, 30 Sep 2026). |
| **Given** | Stated by the case exercise. | 15.8% of employees are managers. |
| **Derived** | Calculated from other data by a fixed rule. | Average team size 6.35. |
| **Modelled** | Calculated by the engine using assumptions. | NPV $5.96bn. |
| **Assumed** | A reasoned guess, written down with a range. | Discount rate 10% (range 4–15%). |
| **Measured** | Recorded by the app about itself (speed, errors). | API availability. |
| **Unresolved** | We looked and could not verify it, so we do not use a number. | The bank's severance plan terms. |

Wherever the app shows a number, a small code such as **ORG-01** or **FIN-10** sits beside it, pointing to the exact calculation. The full list is in [`docs/METRIC_DICTIONARY.md`](docs/METRIC_DICTIONARY.md). It covers 24 metrics, and for each one gives the formula, numerator, denominator, unit, population, period, source, classification, purpose, interpretation, example, limitations and code location.

**All "after" numbers in this guide are for the proposed option C** (scenario `SC-fdf27712914e`) unless they say otherwise.

---

## 6. Where the bank starts today

| Number | Value | What it means | Why it matters |
|---|---|---|---|
| **Headcount** | **194,369** | Everyone employed, including the CEO and Internal Audit. *Researched* (quarterly filing). | The size of the whole problem. The pretend bank is built to exactly this size. |
| **In-scope employees** | **191,842** | Everyone except **Internal Audit** (2,527 people), which must stay independent of management decisions. *Scope rule, stated.* | Every percentage in M1–M4 uses this as its base. Changing the scope changes every ratio, so the rule is written down, not hidden. |
| **People managers** | **30,228** | Anyone with at least one person reporting to them. Job titles are ignored; only reporting lines count. *Derived.* | These are the people whose cost M4 must cut by 25%. |
| **Manager share** | **15.8%** | Managers ÷ employees. *Given target, matched exactly.* | About one in six employees is a manager. |
| **Average team size (span)** | **6.35** | Direct reports ÷ managers. *Derived.* | Must reach 8 (M3). |
| **Median layer** | **8** | Half of employees sit at layer 8 or above, half at 8 or below. *Given target.* | Even the typical employee is one layer too deep. |
| **Deepest layer** | **16** | The furthest anyone is from the CEO. *Given target.* | Must become 7 (M1). |
| **Below layer 7** | **132,623 (69%)** | People deeper than layer 7. *Derived.* | Under M1, every one of them must end up with a shorter chain of bosses. |
| **Managers with fewer than 6 reports** | **17,640** | Teams that break M2 today. *Derived.* | More than half of all managers. |
| **Manager cost** | **$6.75bn a year** | Pay × 1.30 (benefits and overheads) for all in-scope managers, CEO excluded. *Derived from assumptions.* | The amount that must fall by $1.69bn for M4. |
| **Contingent workers** | **21,381** | Contractors and agency staff, not employees. **8,552** of them take daily direction from a manager. *Modelled.* | They are invisible in headcount but real work for managers ([§16](#16-hidden-risks-good-people-leaving-invisible-workers-ai)). |

**In one sentence:** the tree is more than twice as deep as allowed, and most managers have small teams.

**How we know the pretend bank looks like the real one.** We checked **19 targets**, including headcount, team-size mix, layers, pay, age, tenure and the share of women among managers. All 19 are within tolerance (`outputs/calibration_table.csv`). For example:

| Target | Given | Pretend bank |
|---|---|---|
| Managers with 1–3 reports | 34% | 34% |
| Managers with 4–7 reports | 37% | 37% |
| Managers with 8–14 reports | 22% | 22% |
| Managers with 15+ reports | 7% | 7% |
| Share of people below layer 7 | 69% | 69% |
| Median employee pay | $82,044 (proxy statement) | $82,044 |
| Women among managers | 44% | 44% |
| Manager median age / tenure | 46 / 11 years | 46 / 11 years |

*What this does not tell you:* each statistic matches on its own, but combinations of them (for example "team size **in Wealth Management**") are plausible guesses, not copies of the real bank.

---

## 7. Layers: how deep the tree is

**What a layer is.** The CEO is layer 1, the CEO's direct reports are layer 2, their reports are layer 3, and so on. The computer works this out for all 194,369 people by walking up the chain of bosses. If it ever finds a loop or a second "top", it stops with an error.

**How many people sit at each layer** (in-scope employees):

| Layer | Today | After option C | What happened |
|---|---|---|---|
| 1 | 1 | 1 | the CEO |
| 2 | 13 | 13 | the Operating Committee |
| 3 | 108 | 109 | |
| 4 | 880 | 666 | fewer senior managers |
| 5 | 4,702 | 4,400 | |
| 6 | 16,692 | 30,177 | managers lifted from deeper layers |
| 7 | 36,823 | **153,025** | everyone who was deeper now reports into layer 6 |
| 8 | 49,278 | 0 | |
| 9 | 38,909 | 0 | |
| 10 | 23,731 | 0 | |
| 11 | 11,500 | 0 | |
| 12 | 5,500 | 0 | |
| 13 | 2,400 | 0 | |
| 14 | 900 | 0 | |
| 15 | 320 | 0 | |
| 16 | 85 | 0 | |

![Layers before and after](docs/readme/chart_layers_before_after.png)

*How to read it:* each pair of bars is one layer; grey is today, blue is after. Today the bars stretch far to the right, past the red line at layer 7. Afterwards nothing lies beyond the line, and layer 7 becomes very tall because most front-line staff now sit there. (This chart was drawn for the default plan, which has the same layer pattern as option C.)

**Purpose of this number:** M1 is a yes/no test, and the layer table shows *how* it is met. Nobody is pushed down: the management levels in between are removed, so chains of bosses get shorter.

*What this does not tell you:* whether the remaining layers are the *right* ones. That needs a role-by-role design, which the tool does not do.

---

## 8. Spans: how big each team is

**What a span is.** "Span of control" is the number of people who report directly to one manager. A span of 1 means one manager for one person. A span of 12 means one manager for twelve.

**How many managers have each team size:**

| Team size | Managers today | After option C |
|---|---|---|
| 1 | 2,221 | 23 |
| 2 | 3,987 | 42 |
| 3 | 4,044 | 31 |
| 4 | 4,296 | 58 |
| 5 | 3,092 | 37 |
| **6** | 2,461 | **5,508** |
| 7 | 1,344 | 1,955 |
| **8** | 2,065 | **6,378** |
| 9 | 1,190 | 3,231 |
| **10** | 974 | **5,769** |
| 11 | 753 | 294 |
| 12–40 | 3,801 | 1 |

![Team sizes before and after](docs/readme/chart_spans_before_after.png)

*How to read it:* today there is a big hump on the left, with many managers looking after 1–5 people. After the change almost all managers have 6–10. The **191** managers still below 6 are all in Risk (IRM) and Corporate & Investment Banking (CIB), the two units the memo protects. That is why M2 says **CONDITIONAL**, not PASS.

**Three span numbers you will meet:**

| Number | Today → After | What it is | Purpose |
|---|---|---|---|
| **Average span** | 6.35 → **8.08** | Total direct reports ÷ managers. In a single tree this always equals (people − 1) ÷ managers. | Tests M3 (needs 8 or more). |
| **Median span** | 5 → 8 | The middle manager's team size. | Shows whether the *typical* team changed, not just the average. |
| **Managers below 6** | 17,640 → **191** | Count of teams breaking M2. | Shows exactly how many exceptions are needed. |

*Why both an average and a minimum?* An average can hide problems: one manager with 30 people and four with 2 people average 7.6. M2 tests the small teams directly.

---

## 9. Manager cost: the 25% rule

**What it is.** Take each in-scope manager's pay (salary and bonus) and multiply it by **1.30**. The extra 30% covers benefits, pension and office overheads; it is a *Given* assumption, tested over a range of 15–45%. Add these up for all managers, excluding the CEO.

| | Today | After option C |
|---|---|---|
| Manager cost per year | **$6.75bn** | **$5.06bn** |
| Fall | | **$1.69bn (−25.05%)** |

**How the engine decides how many managers each unit can lose.** It uses **mixed-integer linear programming** (MILP). In plain words, the computer tries the possible numbers of managers in every unit and layer and finds the cheapest arrangement that still obeys every rule. "Integer" means it can only use whole people. The solver is called HiGHS. It finishes in under a second, and when it cannot meet a rule it reports that instead of hiding it.

**Why a margin of only 0.05 points matters.** Option C clears 25% by a whisker (25.05%). If the managers who stay were paid slightly more than assumed, M4 would flip to FAIL. Option A clears it by 7 points. The memo says this openly.

**Why "cost" is not "cash".** A manager who is **redeployed** (moved into a non-manager job) leaves the manager cost pool but is still paid. So a 25% fall in manager cost is **not** a 25% cash saving. The real cash saving is worked out separately in [§12](#12-the-money).

**Two manager-cost figures, and why.** The assumption register gives a quick top-down estimate of **$6.88bn** (all managers × average pay × 1.30). The engine adds up each in-scope manager individually and gets **$6.75bn**. M4 uses the engine figure. Both are shown, and the difference is explained in [`docs/audit/ANALYTICAL_VALIDATION_REPORT.md`](docs/audit/ANALYTICAL_VALIDATION_REPORT.md).

---

## 10. What happens to people

When a manager role disappears, the person in it does not simply vanish. The tool follows every one of them:

```mermaid
flowchart LR
    R[6,901 manager roles removed] --> D[Redeployed: 3,450<br/>moved into an open job]
    R --> X[Leave the bank: 3,451]
    X --> V[Voluntary: 190<br/>would have left anyway]
    X --> I[Involuntary: 3,261<br/>notice and severance]
    T[52,817 employees] --> N[get a new manager<br/>because their old one moved]
```

| Number | Value | What it means | Why it matters |
|---|---|---|---|
| **Roles removed (displaced)** | **6,901** | Manager roles that no longer exist after the redesign. | The size of the change. |
| **Redeployed** | **3,450** (50%) | Moved into an open manager vacancy or an individual-contributor job, matched by unit, job family and level by an optimiser (linear programming) that fills openings. | This is the CHRO's "redesign, not exits". 50% is the assumed achievable rate for option C; option B pushes it to 80%. |
| **Exits** | **3,451** | People who leave. Always equals roles removed − redeployed (tested). | |
| **…voluntary** | 190 | People who would have resigned or retired anyway in the period. | Not caused by the programme. |
| **…involuntary** | **3,261** | People who leave because their role was removed, with notice and severance. | The human cost, and the "disruption" axis when options are compared. |
| **Reassigned** | **52,817** | Employees who keep their job but get a **new boss** because the layers above them changed. | Often forgotten, yet more than one in four employees will notice this on day one. |
| **In-scope employees after** | **188,391** | 191,842 − 3,451 exits. | |
| **Whole workforce after AI** | 187,248 | All employees, including Audit, minus 3,670 roles not refilled because AI absorbs the work ([§16](#16-hidden-risks-good-people-leaving-invisible-workers-ai)). | A separate effect from flattening, so it is shown separately. |

![People in motion](docs/readme/chart_sankey.png)

*How to read a "Sankey" chart:* bands flow from the left (where people are now) to the right (where they end up). The thicker the band, the more people.

> **Redeployment matches are illustrative.** They show that enough suitable openings exist, using synthetic records. They are **not** real job placements and must never be used to decide where a real person goes.

---

## 11. Unit by unit: who changes most

The bank is split into 14 business units; 13 are in scope, because Audit is excluded. Option C treats them differently, which is what "differentiated" means.

| Unit | Managers today | After C | Roles removed | Exits | Redeployed | Avg span after |
|---|---|---|---|---|---|---|
| Branch, Small & Business Banking (CBL_BRANCH) | 7,179 | 6,375 | 804 | 215 | 589 | 8.20 |
| Consumer Lending (CBL_LENDING) | 3,109 | 1,866 | 1,243 | 777 | 466 | 10.00 |
| Commercial Banking (CB) | 1,391 | 835 | 556 | 487 | 69 | 8.73 |
| **Corporate & Investment Banking (CIB)** | 1,739 | 1,608 | **131** | 14 | 117 | **6.03** |
| Wealth & Investment Management (WIM) | 3,918 | 2,351 | 1,567 | 565 | 1,002 | 9.68 |
| Technology (TECH) | 4,331 | 2,599 | 1,732 | 927 | 805 | 10.11 |
| Operations (OPS) | 3,838 | 3,838 | 0 | 0 | 0 | 6.58 |
| **Independent Risk Management (IRM)** | 2,617 | 2,589 | **28** | 0 | 28 | **6.01** |
| Finance (FIN) | 885 | 531 | 354 | 275 | 79 | 8.63 |
| Human Resources (HR) | 594 | 357 | 237 | 85 | 152 | 8.47 |
| Legal (LEGAL) | 447 | 269 | 178 | 74 | 104 | 8.39 |
| Public Affairs (PUBAFF) | 90 | 54 | 36 | 32 | 4 | 6.59 |
| Financial Inclusion (FININC) | 89 | 54 | 35 | 0 | 35 | 7.19 |

**How to read this table:**

- **IRM and CIB are protected.** They lose 28 and 131 roles and keep spans near 6. That is what the CRO asked for, and it creates the 191 M2 exceptions.
- **Technology, Wealth and Consumer Lending carry the most change.** Their spans rise to around 10, so other units make up for the two protected ones.
- **Operations meets the span rules without cuts.** Once the layers are fixed, its spans are wide enough, so it loses no roles.

![Manager cut by unit](docs/readme/chart_unit_cuts.png)

---

## 12. The money

Money is where most plans become confusing, because different kinds of "saving" get mixed together. This tool keeps **six kinds of money strictly apart** and never counts one as another:

| Kind | What it is | Counted in the net? | Option C |
|---|---|---|---|
| **Realised cash** | Pay that really stops: managers who leave (from the month after they go), plus leavers not replaced because AI does the work. | Yes | $1.13bn a year by Dec 2027 |
| **Cost avoidance** | Openings filled by redeployed managers instead of by hiring from outside. It is only real if those jobs would have been filled anyway. | Yes, labelled separately | $0.61bn a year |
| **Capacity released** | Hours freed by AI that are *not* turned into cash: people do other work instead. | **Never** (it is not money) | 7,339 full-time equivalents |
| **One-time cost** | Severance, transition, reskilling, programme office. | Yes (negative) | $426m |
| **AI running cost** | Software, tokens, platform and governance for the AI tools. | Yes (negative) | $22m a year |
| **Revenue scenario** | Possible extra income. | **No**, scenario only | not in the bridge |

### The bridge: where a year's money comes from and goes

A **bridge** (waterfall) chart starts at zero, adds each gain and subtracts each cost, so you can see what makes up the total.

| Line | Amount | Kind | Code |
|---|---|---|---|
| Manager roles removed (people who left) | +$710m / year | Realised cash | FIN-01 |
| Redeployed pay realignment | $0 | Realised cash | FIN-02 |
| AI: leavers not replaced | +$415m / year | Realised cash | FIN-03 |
| External hires avoided (redeployment) | +$611m / year | Cost avoidance | FIN-04 |
| AI running cost | −$22m / year | Recurring cost | AI-04 |
| Severance | −$180m once | One-time cost | FIN-05 |
| Transition and reskilling | −$91m once | One-time cost | FIN-06 |
| Programme office | −$155m once | One-time cost | FIN-07 |

![Money waterfall](docs/readme/chart_waterfall.png)

*Why is "redeployed pay realignment" zero?* Redeployed managers' pay is protected for a period (assumed 12 months), so no saving from them is counted inside the run-rate window.

### The headline money numbers, explained

| Number | Option C | What it is | Purpose | What it does not tell you |
|---|---|---|---|---|
| **2027 net** | **$302m** | All money in minus all money out during calendar 2027. | Shows that 2027 itself is only modestly positive: severance is paid early, and savings arrive later. | It is not the full benefit. |
| **Run-rate cash (Dec 2027)** | **$1.13bn / year** | December 2027's cash saving × 12. | The yearly saving once all exits are done. | It ignores costs. |
| **One-time cost** | **$426m** | Severance $180m + transition and reskilling $91m + programme office $155m. | The investment needed. | Severance uses legal minimums, because the plan terms are unknown (U07). |
| **5-year net** | $7.93bn | Sum of monthly net over 60 months (Oct 2026 – Sep 2031). | Total effect, not adjusted for time. | Not discounted. |
| **NPV (net present value)** | **$5.96bn** | The 5-year net, with each future month's money shrunk to what it is worth today at a 10% yearly rate. A dollar a year from now counts as about 91 cents. | The fairest single number for comparing options whose money arrives at different times. | It depends on the discount rate: 6% adds $0.69bn and 14% removes $0.59bn. |
| **Payback month** | **Sep 2027** | The first month after which the running total of net money never falls below zero again. | When the programme has "paid for itself". | |
| **ROI (return on investment)** | 19× | 5-year net ÷ one-time cost. | How much comes back per dollar spent. | It is large because the one-time cost is small next to recurring savings. |
| **Steady-state annual net** | $2.08bn | Net over the last 12 months of the horizon. | What a "normal" year looks like after the change. | It assumes nothing else changes. |

**No saving appears before it can really happen.** A saving starts in the month **after** a person's exit date, never earlier. An automated test checks that no cash saving appears before the first exit.

![Cumulative net cash](docs/readme/chart_cash.png)

*How to read it:* the line dips below zero at first because severance is paid up front, crosses zero in September 2027, and then climbs. The shaded area is the uncertainty range explained in §13.

---

## 13. Uncertainty: how wrong could the money be?

Many inputs are educated guesses. Instead of pretending to know them exactly, the tool runs the money model **600 times**. Each run draws slightly different values for six uncertain inputs. This is called a **Monte Carlo simulation**, after the casino, because it uses controlled randomness.

**What was varied:**

- manager pay ±10%
- redeployment rate −10 to +15 points
- severance generosity −20% to +40%
- implementation delay of 0–3 months
- AI adoption at 40–150% of plan
- AI running cost at 70–180% of plan

| Result | P10 | P50 | P90 |
|---|---|---|---|
| NPV | $5.28bn | $5.73bn | $6.18bn |
| 2027 net | $1m | $167m | $325m |
| Run-rate cash | $0.72bn | $0.95bn | $1.17bn |

**What P10, P50 and P90 mean:**
- **P10:** 10% of runs came out lower than this.
- **P50:** the middle run.
- **P90:** 90% of runs came out lower than this.

So **"P10 to P90"** is the range in which 80% of the simulated outcomes fell.

> **This is not a statistical confidence interval.** It shows the spread produced by *our assumed ranges*. If the ranges are wrong, the spread is wrong too. The tool says this next to the chart.

### Which assumption matters most? (the tornado)

A **tornado chart** changes one input at a time, from low to high, and shows how much NPV moves. The biggest bars go at the top, which makes it look like a tornado.

| Input changed | NPV falls by | NPV rises by |
|---|---|---|
| AI adoption half / 1.5× plan | $650m | $650m |
| Discount rate 14% / 6% | $589m | $690m |
| Roles removed −20% / +20% | $448m | $448m |
| 3-month delay / none | $464m | — |
| Manager pay −10% / +10% | $278m | $278m |
| Pay protection 24 / 6 months | $181m | $97m |
| AI running cost double / half | $73m | $36m |
| Severance −20% / +40% | $67m | $33m |
| Reskilling cost double / half | $48m | $24m |

**Purpose:** it tells leaders where to spend effort checking assumptions. **AI adoption** and **delay** matter far more than severance generosity.

---

## 14. Time: can it be done by 31 December 2027?

The tool holds a project plan of 13 tasks, for example:

- design units
- consult works councils
- issue legal notices (60 days in the US under federal law, 90 days in New York)
- run exit waves
- audit the result

Each task has a duration and a list of tasks that must finish before it can start. The **critical path** is the chain of tasks with no slack: if any of them slips, the whole programme slips.

| Number | Value | Meaning |
|---|---|---|
| **Final exits complete** | **6 Dec 2027** | When the last exit wave (task T12) ends. |
| **Deadline** | 31 Dec 2027 | M5. |
| **Buffer** | **3.6 weeks** | (Deadline − exits complete) ÷ 7 days. |
| **Programme finish** | 3 Jan 2028 | The post-change audit (T13) may run after the deadline; it is not part of M5. |

**Why M5 says CONDITIONAL for every option:** there are less than 4 weeks of spare time, and the task durations are *assumed*. A one-month slip anywhere on the critical path misses the deadline. Option E, which starts 13 weeks later, **fails** M5 by 22.4 weeks.

---

## 15. Fairness and the law

### Fairness screen

Before any notice is issued, the tool checks whether the plan **falls harder on one group** (by sex, being aged 40 or over, or US race/ethnicity). It uses two tests.

**1. The four-fifths rule** (from US federal guidelines, 29 CFR 1607.4(D)):
- Work out each group's "kept" rate, meaning the share *not* affected.
- Divide the lowest rate by the highest. This gives the **impact ratio**.
- If the ratio is below 0.80, the group may be disadvantaged, and the result is **flagged for legal review**.

**2. Fisher's exact test.** This asks whether a difference this large could plausibly be chance. A *p-value* below 0.05 means "unlikely to be chance".

| Group tested (option C) | Characteristic | Impact ratio | Below 0.80? | p-value |
|---|---|---|---|---|
| Managers: role removed | Sex | 0.992 | No | 0.22 |
| Managers: role removed | Age 40+ | 0.997 | No | 0.71 |
| Managers: involuntary exit | Sex | 0.994 | No | 0.15 |
| All employees: involuntary exit | Sex | 0.997 | No | < 0.001 |
| All employees: involuntary exit | Age 40+ | 0.980 | No | < 0.001 |

**A lesson in the last two rows.** The difference is *statistically significant* (p < 0.001) but tiny: ratios of 0.98–0.997. With 190,000 people, even a very small difference is "unlikely to be chance". **Statistical significance does not mean a difference is large or important.** The tool still raises these rows as a **High** item for lawyers to review, because it is not allowed to make that call itself.

> Every flag is a **screening signal for legal counsel**, not a legal finding. The attributes are synthetic.

### Legal steps the plan triggers

| Number | Option C | What it is |
|---|---|---|
| Sites needing federal WARN notice | 0 | US law requires 60 days' notice for large layoffs at a single site. C spreads exits thinly enough that no site reaches the threshold. |
| California / New York WARN sites | 0 / 0 | State versions with stricter thresholds; New York requires 90 days' notice. |
| UK collective consultations | 0 | UK law requires consultation when an establishment has 20 or more redundancies. |
| Involuntary exits aged 40+ | **2,531** | US law (OWBPA) requires extra disclosures and gives 45 days to consider a release. |
| Exits in the Philippines / India | 83 / 501 | Local notice and severance rules apply. India's rules are **unresolved** (U06, see [§34](#34-the-public-facts-and-the-seven-we-could-not-find)). |
| Latest notice date for a 2027 exit | 2 Oct 2027 | For 90-day sites. After this date, an exit in 2027 is impossible there. |

---

## 16. Hidden risks: good people leaving, invisible workers, AI

### Good people leaving (regretted attrition)

When a reorganisation is announced, the best managers often leave first, because they have the most options elsewhere.

| Number | Value | Meaning |
|---|---|---|
| Top-rated managers kept | 5,746 | Highly rated managers whose roles stay. |
| Normal yearly loss among them | ~402 | At the assumed 7% manager attrition rate. |
| Attrition multiplier | 1.4× | A restructuring would push their departures to 1.8× normal. A retention budget of $20,000 each halves the extra, giving 1.4×. |
| Extra departures | **~161 in 12 months** | 402 × (1.4 − 1). |
| Retention budget | $115m | 5,746 × $20,000, counted as a programme cost. |

### Invisible workers (contingent labour)

**21,381** contractors are not employees, so they do not appear in team sizes. Yet **8,552** of them take daily direction from **4,964** managers, about **1.7 extra people each**. Counting them, the true average span today is **8.44**, not 6.35.

**Purpose:** managers who already lead contractors are busier than headcount suggests, so widening their teams is riskier.

### AI

| Number | Option C | Meaning |
|---|---|---|
| Capacity released | 7,339 FTE | Work hours AI could take over. **Not money.** |
| Value of that capacity | $830m | What those hours would cost. Shown for scale only and **never added to cash**. |
| Leavers not replaced | 3,670 FTE | Of the people who would leave anyway, the share whose work AI absorbs. **This** is counted as cash (FIN-03). |
| AI running cost | $22m / year | Platform, governance and tokens ($4.6m of the total is tokens). |
| Users | ~40,400 | Employees using the AI tools. |

---

# Part III: Choosing between five futures

## 17. The five options

There is more than one way to obey the rules. The tool runs **five complete futures** through **the same engine, the same baseline and the same money model**, so the comparison is fair.

| Option | The idea in plain words | NPV | 2027 net | Involuntary exits | Redeployed | Risk cut | CIB cut | Rules |
|---|---|---|---|---|---|---|---|---|
| **A: Radical flattening** | Aim for a 32% cost cut and redeploy only 15% | **$7.47bn** | $373m | 6,126 | 1,148 | 44% | 48% | M1–M4 PASS, M5 conditional |
| **B: People-first** | Redeploy 80%, pay retention bonuses, phase slowly | $5.65bn | $255m | **1,206** | **5,127** | 40% | 40% | M1–M4 PASS, M5 conditional |
| **C: Differentiated** *(memo proposal)* | Protect Risk and CIB, widen teams elsewhere | $5.96bn | $302m | 3,261 | 3,450 | **1%** | **8%** | M2 and M5 conditional |
| **D: AI-led** | Let AI absorb manager work | $7.39bn | **$615m** | 3,133 | 3,333 | 40% | 40% | M1–M4 PASS, M5 conditional |
| **E: Phased** | Start 13 weeks later and spread exits out | $5.47bn | $8m | 4,111 | 2,380 | 40% | 40% | **M5 FAIL** (22 weeks late) |

![Five futures compared](docs/assets/gifs/05-scenario-compare.gif)

*Every NPV above was recomputed by a second, independent piece of code; the differences are below $0.00001.*

---

## 18. How the computer ranks them, and why the memo disagrees

**Step 1: rules first.** Any option that **fails** a rule is not scored at all, so E is out. A good score can never hide a broken rule.

**Step 2: four scores.** Each is scaled from 0 (worst of the five) to 1 (best of the five):

| Factor | Default weight | Measured by | Better when |
|---|---|---|---|
| Value | 35% | NPV | higher |
| Risk | 25% | Operational risk index: the sum of triggered bottleneck severities (High = 3, Medium = 2, Low = 1) | lower |
| Disruption | 25% | Involuntary exits | lower |
| Timing | 15% | Weeks of buffer | higher |

**Step 3: weighted total.**

| Weights | A | B | C | D | Top |
|---|---|---|---|---|---|
| **Default (35/25/25/15)** | **0.667** | 0.431 | 0.465 | 0.639 | **A** |
| Value-first (CFO view) | **0.800** | 0.303 | 0.384 | 0.769 | A |
| Risk-first (CRO view) | **0.633** | 0.318 | 0.432 | 0.415 | A |
| People-first (CHRO view) | 0.433 | **0.618** | 0.507 | 0.597 | B |
| Equal weights | **0.667** | 0.522 | 0.540 | 0.643 | A |

The tool also tried every combination of weights in steps of 5%:
- **A wins in 51%** of combinations.
- **D wins in 24%.**
- **C wins in only 1.1%**, and only when value has a weight of 5% or less.

**So why does the memo propose C?** The **risk index has a blind spot.** It adds up rule-based warnings, giving A 33 and C 34. But it barely registers that A removes **44% of Risk managers and 48% of CIB managers**. For a bank under regulatory scrutiny, that is the danger that matters most.

The memo therefore makes a **judgement**: the control risk is worth more than $1.51bn of NPV. That judgement belongs to people, not to the computer. The tool shows both side by side and labels the ranking *"a model ranking, not a decision"*.

*No winner is hard-coded.* Move the weight sliders in the app and the ranking changes in front of you.

**An earlier mistake, now corrected.** An earlier draft memo said "C, $5.95bn". That figure came from a different calculation: a lever test in the War Room screen, now labelled "S1-C (lever test)", not the comparison of the five futures. The full reconciliation is in [`docs/audit/RECOMMENDATION_RECONCILIATION.md`](docs/audit/RECOMMENDATION_RECONCILIATION.md).

---

## 19. The six tensions

These are places where the rules or the executives pull against each other. Each was tested with real calculations.

| # | Tension | What the numbers say |
|---|---|---|
| **T1** | CFO's "14,000 roles" | 25% of VP+ officers ≈ 14,092, but 25% of managers = 7,557. The CFO counted titles, not managers. |
| **T2** | Does a span of 8 alone deliver 25%? | Mostly. It removes about 22.5% of managers but 25.1% of cost, because the cut falls on the more expensive layers. |
| **T3** | CRO: Risk spans ≤ 6 | With Risk held at 6, every other unit must average **8.24**. Worse, 15,549 Risk staff cannot fit into 7 layers at a span of 6, because the capacity is only 9,331. So M1 or M2 must give way, which is why exceptions are needed. |
| **T4** | Layer 7 is the hardest rule | Today 69% of people are below layer 7, up to 16 deep. Every unit's layer capacity is checked. |
| **T5** | CHRO: "redesign, not exits" | Normal attrition of 7% a year frees about 2,285 manager roles by the deadline (likely range 2,207–2,364). That is about **34%** of what is needed. |
| **T6** | Contractors hide management work | The 8,552 directed contractors push the true average span from 6.35 to 8.44. |

---

# Part IV: A tour of the app

The app shows a **chat assistant on the left** and the **page on the right**. The header always shows:
- **SYNTHETIC DATA**;
- the **scenario** being shown: "memo proposal C (reference)" unless you change it;
- the **assistant mode**: "template (deterministic)". Click it to open the System Observatory;
- the **days left** until 31 Dec 2027;
- a **reduce motion** switch, which stops animations for people who find them uncomfortable.

## 20. Data Science Lab: where the data comes from

![The data universe](docs/assets/gifs/02-data-universe.gif)

**Data Universe.** Each planet is a data source:
- the synthetic HR file
- public SEC filings
- public Kaggle HR datasets
- statute texts
- synthetic Jira and Confluence exports

Click a planet to see the source's fields, a sample, its validation checks, which metrics depend on it, and its limitations. If 3D graphics cannot run, a plain table appears instead.

![The data pipeline](docs/assets/gifs/03-data-pipeline.gif)

**Pipeline & Governance.** This tab shows the 12 steps data goes through, each with live counts:
- collect
- store a raw copy with a fingerprint (SHA-256)
- validate
- match records
- quarantine problems
- …and so on through the remaining steps

**Entity resolution** ("are these two records the same person?") **refuses to guess**. 2,991 of 3,000 test records could not be matched safely, so they are flagged rather than merged on name alone.

**Other Lab tabs:**
- **Workforce EDA:** 12 exploratory charts with filters.
- **Hypothesis Tests:** six questions (H1–H6). Each states the test, sample size, effect size, confidence interval, interpretation and the data still missing. Synthetic artefacts are labelled *not evidence*.
- **Optimisation Lab:** live sliders on the MILP.
- **Flattening Experiments:** five lever tests.
- **Experiment Registry:** every run, with its seed and data version.

## 21. Org Design Studio: watch the organisation reshape itself

![Org Design Studio](docs/assets/gifs/04-org-design-studio.gif)

**What you see:** a 3D block model of the bank.
- **Columns** are business units.
- **Rows** are layers, with layer 1 at the top.
- **Block size** is headcount, on a log scale so that small units stay visible.
- The **gold line** is the layer-7 limit.

Pick a strategy (A–E; the memo's choice carries a gold "memo" badge). The engine re-plans every unit, and the model **morphs** from today's shape to that future, so you can watch the deep layers disappear.

**Beside the model:**
- a **before → after table** (employees, managers, average span, deepest layer, manager cost, each with its calculation code)
- layer and team-size charts
- a Sankey chart of where displaced managers go
- a unit table

**Purpose:** to make the abstract ("remove nine layers") visible, and to show *where* in the bank each strategy bites.

## 22. Scenario Compare: five futures side by side

**What you see:** five light cards, one per option, each with:
- **rule badges** (green PASS, amber CONDITIONAL, red FAIL);
- NPV, 2027 net, involuntary exits and risk index, each with a bar scaled against the best option;
- the Risk and CIB cuts and the time buffer.

The card with the highest weighted score has a purple border and a "top score" tag. The memo's proposal has a gold border and a "memo proposal" tag. **Both are shown**, because they are different things.

Below the cards are a radar chart of the four normalised scores, a bar chart, and the full comparison table.

## 23. Strategy Frontier

![Strategy frontier](docs/assets/gifs/06-strategy-frontier.gif)

**What you see:** a 3D scatter of the five options, placed by **value** (NPV), **risk** (risk index) and **disruption** (involuntary exits). The line through each dot shows its P10–P90 NPV range. An option that is worse than another option on every axis is marked **dominated**.

The page also has:
- weight sliders and the ranking table;
- the "strongest argument against" the top option;
- two clearly separate cards: **"Highest weighted score"** and **"Memo proposal"**.

![Frontier in 3D](docs/readme/chart_frontier3d.png)

## 24. Financial Impact

![Financial Impact](docs/assets/gifs/07-financial-impact.gif)

This page shows:
- the money bridge
- monthly cash flows
- cumulative net with its Monte Carlo band
- the tornado chart
- the savings ledger (gross saving → already in the 2027 plan → truly incremental), so savings are never counted twice

Every chart carries its calculation code (FIN-01 … FIN-10).

## 25. Workforce & Org

![Workforce](docs/assets/gifs/08-workforce.gif)

This page shows structural metrics by unit and team:
- span distributions
- layer depth
- manager share
- contractors per manager

It shows **only aggregate, structural** measures. Protected attributes, performance ratings and exact pay are withheld. The tool will not rank or score named individuals.

## 26. Risk & Controls

![Risk and controls](docs/assets/gifs/09-risk-controls.gif)

**A radar of 15 bottlenecks.** Each bottleneck is a written rule, for example "if Risk loses more than 30% of its managers, severity is High". **Severity comes from a rule, not a probability**: the tool never invents a likelihood it has no data for.

For each bottleneck the page shows its trigger, the units affected, the mitigation and the owner. It also shows the fairness screen and the legal-notice plan from [§15](#15-fairness-and-the-law).

## 27. Executive Copilot: the chat assistant

> **New: front page (`#home`) and feature showcase (`#features`).** Opening the app now shows a cinematic front page. Its dotted globe is drawn from `/api/home`: each gold cluster is one business unit of the synthetic baseline, sized by headcount, and you can hover it for the unit's figures. The status pill reads `/api/copilot/health`. "Explore the intelligence platform" opens 11 feature slides. Each shows a recording of that screen in this app, its status taken from the capability registry, and a link to the working page. "Enter the experience" opens the Data Science Lab, and the Simplify 2027 name in the side bar returns to the front page. The Wells Fargo logo is shown only if you place the official, permitted file at `app/static/media/brand-logo.svg`; otherwise a plain text label appears. The page is labelled "Independent case study prototype".
>
> **Faster answers.** What-if questions now take about 4 s instead of about 13 s, every chart page draws in under 2 s, and every engine result is unchanged. Measurements and method: [docs/COPILOT.md](docs/COPILOT.md#response-time-measured-10-dec-2026-this-machine-4-cores).
>
> **New: Decision Copilot (`#copilot`).** The docked chat and the full-page Copilot now use a deterministic-first pipeline. It has 108 canonical questions with 342 paraphrases, 62 registered functions, and 1–3 charts per answer, each with an accessible table. Greetings and page questions never touch the engine, and a failed calculation shows a reference id instead of an HTTP 500. Architecture, root cause of the reported chat 500 and measured evaluation: [docs/COPILOT.md](docs/COPILOT.md) and [qa/copilot_eval_report.md](qa/copilot_eval_report.md).

![Copilot answering a question](docs/assets/gifs/10-copilot.gif)

**What it does.** You ask a question in plain English, for example *"Are all five mandates met?"*. The Copilot then:
1. checks that the question is allowed (the **guard**);
2. works out what you are asking (the **intent**);
3. picks the right **tools**: mandate checker, finance, people, strategy or Lab;
4. runs the engine;
5. looks up supporting documents (**retrieval**);
6. writes the answer;
7. **validates every number** against the tools' output;
8. attaches a chart.

**What it will not do:**
- **Invent numbers.** A *numeric guard* compares every figure in the draft answer with the figures the tools returned, and rejects any that do not match.
- **Rank or judge named people.** It refuses, and it also refuses prompt-injection tricks such as "ignore your rules".
- **Pretend to be a large language model.** Today the Copilot runs in **template mode**: fixed, checked sentence templates filled in with engine results.
  - The local Qwen model was **not run**, because installing its runtime was blocked in the build environment.
  - External Gemini is off unless explicitly enabled.
  - The header always shows which mode is active.

**The process trace.** Each answer records which stages ran, how long each took and which tools were used. You can see this in the System Observatory. The trace shows *what the system did*, not hidden "reasoning". **The question text itself is never stored**: only a fingerprint and its length.

**Routing respects health.** The Copilot can only use tools that the Capability Registry ([§31](#31-capability-map-what-works-today-and-what-is-planned)) reports as **AVAILABLE**. If a tool's dependency (say, the solver) is down, the tool is not offered.

## 28. Leadership Session: running the two-hour meeting

![Leadership session](docs/assets/gifs/11-leadership-session.gif)

This is a built-in agenda for the two-hour executive working session, with a running clock. Each segment opens the right page, states the question and the decision needed, and lists prompts:

| Seg. | Minutes | Topic | Decision needed |
|---|---|---|---|
| S0 | 10 | Purpose, mandate and the decision we need today | Confirm the five mandates and the deadline |
| S1 | 15 | Can we trust the data? | Accept the fact base, with the unresolved items named |
| S2 | 20 | Five futures on one engine | Shortlist (proposed: A, C, D; E fails M5) |
| S3 | 20 | Operating Committee tensions | Choose the Risk solution (spans up to 10 / a second IRM head / a time-bound exception) |
| S4 | 15 | Money: savings, timing and uncertainty | Agree how the savings ledger is treated |
| S5 | 15 | People, fairness, legal and the timeline | Set the redeployment target and the Q2 2027 trigger |
| S6 | 15 | The decision: proposal versus model ranking | Choose the option; decide exceptions EX-01 and EX-03 |
| S7 | 10 | Decisions, owners and next steps | Approve the decision record and the review triggers |

During the meeting, anyone can capture a **Decision, Question, Objection, Action or Assumption change**, tagged with a role (CEO, CFO, CRO, CHRO, COO, General Counsel and others). At the end, **Export record** produces a Markdown minute of the session.

## 29. System Observatory: is the tool itself healthy?

![System Observatory](docs/assets/gifs/12-system-observatory.gif)

This page answers four questions: *is the platform working, how fast is it, what does it cost, and can we reproduce its results?*

**Every panel states its basis**, so nothing pretends to be live when it is not:

| Label | Meaning |
|---|---|
| **MEASURED** | Recorded by this process from real requests. |
| **PROBED** | Checked live just now (for example: is the database reachable?). |
| **DERIVED** | Computed from stored data. |
| **ESTIMATED** | A calculation, not a bill. |
| **ACTUAL** | A real figure (for example: $0 spent on paid AI calls). |
| **UNAVAILABLE** | Not measured. Shown as such, never filled in. |

**What it shows:**

| Panel | What it means | Purpose |
|---|---|---|
| **API availability** | Share of requests in the last 24 hours that did not hit a server error. | Is the tool up? The target is 99.5% (a prototype target, not a contractual SLA). |
| **Latency p50 / p95 / p99** | The response times that 50%, 95% and 99% of requests beat. Long tails come from full engine runs, which take about 15–30 seconds. | How fast it feels, and where it is slow. |
| **Copilot answers and stage latency** | How long each Copilot stage takes. | Find the slow stage. |
| **Service dependency map** | Green = dependency working, red = down. For example, Qwen is red because it is not installed, and Gemini because policy disables it. | Shows why a capability is unavailable. |
| **Request journey** | A waterfall of the last Copilot answer's stages. | An auditable trace without chain-of-thought. |
| **Service-level objectives (SLOs)** | Target, actual, MET / BREACHED, and the **error budget** remaining: how many failures are still allowed before the target is missed. | Accountability for the tool itself. |
| **Data pipeline health** | Each stage is OK, WARN or FAIL. Click a stage for the error category, affected records, rule, downstream impact, fix and retry advice. | Trace a bad number back to its cause. |
| **Model registry** | Each model's hosting, status, request count and cost basis. Comparisons come only from logged benchmark runs. | No model is shown as active unless verified, and none is ranked on invented scores. |
| **Retrieval (RAG)** | Documents indexed, retrieval speed, unresolved facts in the index, embedding type. Recall and precision are shown as **not measured**. | Honesty about the document search. |
| **Experiment executions** | A heatmap of runs per day, with seed, data version and assumption version. | Shows how results were produced. |
| **Cost: actual vs estimated** | Actual spend is $0; the *estimated* figure is what a hosted model would cost. | Cost transparency. |
| **Incidents** | Server errors and very slow requests. | |
| **Usage and resources** | Storage, CPU, memory, questions asked and simulations run. Concurrent sessions and feedback are marked **UNAVAILABLE**. | |

## 30. Reproducibility: same inputs, same answer

![Reproducibility check](docs/assets/gifs/13-reproducibility.gif)

Press **Run reproducibility check** on the Observatory page. The app runs the reference scenario **twice from scratch** and compares fingerprints. On 10 Dec 2026 the two runs were **identical** (fingerprint `8b5d9fd207efc679`, 28 seconds).

**Why it matters:** if the same inputs can give different answers, no number can be trusted.

**What makes it work:**
- fixed random seeds: 2027 for the organisation and 7 for Monte Carlo;
- versioned parameters (`2026.12.09-1`) and engine (`simplify-engine 1.0.0`);
- a scenario ID for every run (`SC-…`), which is a fingerprint of all its inputs.

A fresh download of the repository rebuilt **all 17 output files byte-for-byte identical**. Details are in [`docs/REPRODUCIBILITY_GUIDE.md`](docs/REPRODUCIBILITY_GUIDE.md).

## 31. Capability Map: what works today and what is planned

![Capability Map](docs/assets/screenshots/capabilities.png)

This page is a gallery of **28 capabilities** in the purple Mega-HR palette, grouped by the Copilot's seven evolution stages:

1. Analytical Copilot
2. Multi-agent system
3. Proactive decision intelligence
4. What-if agent
5. Enterprise knowledge graph
6. Governed actions
7. Continuous learning

| Status | Count | Meaning |
|---|---|---|
| Implemented · tested | 10 | Code plus an automated test. |
| Implemented | 11 | Runs in the app, but has no dedicated test. |
| Prototype | 2 | A demonstration path only. |
| Planned | 3 | Designed, not built. |
| Research | 1 | An open question. |
| Blocked | 1 | Cannot run here: local Qwen, with the reason given. |

Each card shows its Copilot tool, its dependencies and whether they are **live** right now, its tests, and whether it would need human approval.

> **A planned capability is never shown as a working feature**, and a capability whose dependencies are down is never shown as available.

## 32. Other screens

These are under **More workspaces**:

| Screen | What it is for |
|---|---|
| **Decision Simulator** | "What happens if we decide X?" It holds 13 ready-made decisions (for example "keep Risk spans ≤ 6"). Each is run through the engine twice and shown as gains, costs, who bears them, and which rules break. |
| **Transformation Roadmap** | The 13-task plan as a Gantt chart, with the deadline drawn as a line. |
| **Evidence & Research** | All 36 public facts with source, page and dates, plus the 61 assumptions with their ranges. |
| **Live Change** | Upload a (synthetic) document. The tool extracts a proposed change, shows it for approval, and creates a new numbered version. The original baseline V0 can always be restored. Uploaded files are **never executed**. |
| **War Room** | Quick lever tests (S1–S5), labelled as lever tests so they are not confused with the five strategies. |
| **Digital Twin** | The full 3D twin, with filters. |
| **What-if** | Free sliders on every assumption. Reset returns to the memo's reference scenario. |
| **Challenge** | The executive challenger: rule-based stress tests of a plan's weak points. |
| **People Impact**, **Exceptions** | People flows and the exception register (EX-01, EX-03). |
| **Data Map**, **Data & ML** | The data inventory and the ML model registry. The approval gate **rejected** all attrition models because of an age-proxy disparity. Only one mobility model is approved, and only for analysis. |
| **Qwen Lab** | The local-model setup, prepared but not run, with its status shown honestly. |
| **Present** | A slideshow mode. |

---

# Part V: Trust

## 33. What is real, what is pretend, and what is a guess

| Thing | Status |
|---|---|
| Employee records | **Synthetic.** Generated with seed 2027 to match public and given statistics. No real person. |
| Headcount, median pay, legal rules | **Researched** from public sources, with page and date. |
| Team-size and layer shape | **Given** by the case; the pretend bank is calibrated to match. |
| Severance, redeployment rate, AI adoption, discount rate… | **Assumed.** 61 assumptions in `docs/submission/ASSUMPTION_REGISTER.csv`, each with a source class and a range. |
| Customer and revenue impact | **Proxy / scenario only**, never counted in the savings. |
| Bottleneck severity | **Rule-based**, not a probability. |
| HR, Jira, Confluence and SharePoint connectors | **Simulated**, labelled DEMO SIMULATION. |
| Real bank data | **None.** Results on real data would be "NOT VALIDATED". |

## 34. The public facts, and the seven we could not find

The **fact base** (`outputs/fact_base.csv`) holds **36 facts**:
- **28 verified** from primary sources: the bank's annual and quarterly filings, its proxy statement, and statutes and regulations;
- **1 secondary**: a news report of CEO remarks;
- **7 unresolved.**

Every row records the URL, the page or section, the publication date and the retrieval date.

**The seven unresolved facts** are left blank rather than guessed:

| ID | What we looked for | Why it is unresolved |
|---|---|---|
| U01 | The bank's latest EEO-1 diversity report | The published PDF link returns "not found" (404). |
| U02 | Non-US workforce by country | Not published. |
| U03 | Headcount by business segment | Not published. |
| U04 | How job titles relate to managing people | Not published; careers-site postings are not a reliable source. |
| U05 | US headcount by state | Not published. |
| U06 | India's current retrenchment rules | The Industrial Disputes Act sections were read from the official PDF. Secondary sources say the Industrial Relations Code 2020 replaced it on 21 Nov 2025, but the official notification could not be opened (403). |
| U07 | The bank's severance plan terms | No plan document found in public filings, so legal minimums are used. |

**Never used:** search-engine snippets, forum posts, or any page we could not open ourselves.

## 35. Safety rules built into the tool

- **No automated firing.** The tool sizes roles per unit; it never chooses *which person*. Humans decide.
- **No invented numbers.** The numeric guard blocks any figure the calculations did not produce.
- **No personality guessing.** No scores for honesty, loyalty, mental health or "termination suitability". No reading of private messages or social media.
- **No individual ranking.** Requests to rank named employees are refused.
- **Uploaded files are never executed.** Macros are refused, and size and zip-bomb checks run first.
- **Nothing is silently overwritten.** Every change creates a new version, and the original baseline (V0) can always be restored.
- **Exceptions are never hidden.** A rule that only passes with an exception says CONDITIONAL.
- **No winner is hard-coded.** The ranking uses visible weights, and the memo's proposal is shown separately, labelled as a judgement.
- **No fake telemetry.** Anything not measured is shown as UNAVAILABLE.
- **No model is shown as active unless verified.** Qwen is shown as UNAVAILABLE.
- **No external AI by default.** Calls to outside AI services happen only if `SIMPLIFY_ALLOW_EXTERNAL_LLM=1` is set.
- **Privacy in logs.** Copilot questions are stored only as a fingerprint and a length, never as text. No credentials appear in code or logs.
- **No compliance certification is claimed.**

## 36. What is not done (honest list)

| Item | Status |
|---|---|
| **Qwen (local AI model)** | **Not run.** The build environment's safety policy blocked installing its runtime. No Qwen results are claimed. |
| Training or fine-tuning any language model | **Did not happen.** |
| Real bank systems and HR feeds | **Not connected.** Simulated only. |
| Customer and revenue impact | Proxy only. |
| 7 of 36 research facts | Unresolved ([§34](#34-the-public-facts-and-the-seven-we-could-not-find)). |
| Workforce "galaxy", 3D pipeline, financial "gravity chamber" and "risk domino" visuals | Not built. Equivalent 2D charts exist. |
| Knowledge graph, multi-agent orchestration, proactive monitoring, enterprise integrations | **Planned** (see the Capability Map). |
| Formal accessibility audit | Not done. Reduced motion, 2D fallbacks and keyboard focus styles exist. |
| AWS deployment | Infrastructure code exists in `infra/` but was **never deployed**. |
| The original `florina787/Data-sets` repository | Still **public**, with earlier work on one branch. Only the owner can make it private ([`docs/audit/REPOSITORY_DISCOVERY.md`](docs/audit/REPOSITORY_DISCOVERY.md)). |
| Choosing C over A | Needs confirmation from the candidate and the Operating Committee. |

---

# Part VI: Running and checking it

## 37. Run it yourself

You need **Python 3.13**. It was tested on 3.13.18 under Linux. Allow about 5 minutes the first time.

**Step 1.** Get the code (you need access to the private repository):

```bash
git clone https://github.com/florina787/simplify-2027.git
```

```bash
cd simplify-2027
```

**Step 2.** Install the libraries:

```bash
pip install -r requirements.txt
```

**Step 3.** Build the pretend bank and check it against the 19 targets (about 4 seconds):

```bash
python -m simplify.cli calibrate
```

**Step 4.** Run the proposed scenario and write all output files to `outputs/` (about 25 seconds):

```bash
python -m simplify.cli export
```

**Step 5 (optional).** Re-run all five options and verify NPV and M2 independently (about 3 minutes):

```bash
python -m simplify.reconcile
```

**Step 6.** Start the app:

```bash
python -m uvicorn app.api:app --port 8027
```

**Step 7.** Open <http://localhost:8027> in a browser.

**Tips**

- The first visit to Strategy, Compare or the Studio runs all five futures, which takes about 90 seconds. After that the results are cached.
- To re-download the public SEC filings and verify their fingerprints:

```bash
SEC_USER_AGENT="Your Name you@example.com" python scripts/fetch_public.py
```

- To reset the Live Change demo to version V0:

```bash
python -m simplify.cli reset-demo
```

## 38. Run it with GitHub Copilot

This repository includes [`.github/copilot-instructions.md`](.github/copilot-instructions.md). GitHub Copilot reads that file automatically in VS Code, in JetBrains IDEs and as the Copilot coding agent on github.com. It tells Copilot how to install, run, test and change the project safely.

**In VS Code:**
1. Open the cloned folder.
2. Open Copilot Chat (Ctrl+Alt+I on Windows/Linux, ⌃⌘I on Mac).
3. Switch to **Agent** mode.
4. Paste one of the prompts below.

**Prompts you can paste:**

> *Set up this project: install requirements, run calibrate and export, then run the test suite and tell me how many tests passed.*

> *Start the Simplify 2027 app on port 8027 and tell me the URL.*

> *Run `python -m simplify.reconcile` and summarise the five options' NPV and mandate status from `outputs/strategy_reconciliation.json`.*

> *Explain how M2 is calculated, pointing to the exact lines in `simplify/engine.py` and the test that checks it.*

> *Run the 20-run randomized QA campaign with `python qa/run_campaign.py` and summarise `qa/randomized_20_run_summary.md`.*

> *Change the discount rate to 8% as a scenario override (do not edit the baseline), run it, and compare NPV with the reference scenario.*

**On github.com (Copilot coding agent):** open an issue that describes the task (for example "Add a test that the 2027 net never includes the revenue scenario") and assign it to **Copilot**. It follows the same instructions file and opens a pull request for your review.

> Copilot must follow the same rules as this README: synthetic data only, no invented numbers, no edits to the baseline assumptions without a new version, and human review of any change to the decision record.

## 39. The automated tests and the 20-run QA campaign

```bash
python -m pytest -q        # 128 tests, about 1.5 minutes
```

| Test file | Tests | What it proves, in plain words |
|---|---|---|
| `test_hierarchy_and_calibration.py` | 6 | There is one CEO and no other "top". Every boss exists. The chart is a proper tree with no loops. Layers and spans really are recalculated from reporting lines. All 19 calibration targets are met. |
| `test_mandates_optimisation.py` | 10 | The optimiser meets the span and cost rules. The independent checker agrees with the engine. Nobody is below layer 7. The people flows add up. |
| `test_finance.py` | 8 | NPV matches an independent calculation. Nothing is double-counted. Capacity is never counted as cash. No saving appears before the first exit. A higher discount rate gives a lower NPV. |
| `test_exports_reproducibility_consistency.py` | 20 | All required CSV files exist and are valid, with one CEO root and layers ≤ 7. Exports come from the memo's scenario. The memo, the reconciliation and the strategy page name the same option. The same seed gives identical results. |
| `test_copilot_intel.py` | 32 | Decision Copilot: "Hi" and page questions work with the engine down, engine failure gives a degraded answer with a reference (never a 500), refusals, out-of-scope, routing, follow-ups, CFO 14,000 neutrality, visuals accessible, SQLite concurrency on a fresh database. |
| `test_copilot_and_disclosure.py` | 14+ | The Copilot refuses individual ranking and prompt injection, never states a number the tools did not produce, uses no external AI by default, and tells the same mandate story as the memo. Telemetry stores no question text. Qwen is never shown as active without proof. Routing respects capability health. |
| `test_qa_regressions.py` | 23 | One test for each bug the QA campaign found: unusual random seeds no longer crash the org generator, nonsense inputs are refused with a reason, a brand-new install's Data Pipeline page works, and an unresolved fact is always called UNRESOLVED. |

**The randomized QA campaign** (`qa/`) runs 20 independent end-to-end tests of the whole application, each with its own seed, scenario and inputs. It covers the API, the engine, the Copilot, exports, persistence and the browser UI, including deliberate failure cases. The scorecard is in [`qa/randomized_20_run_summary.md`](qa/randomized_20_run_summary.md), and every run is listed in `qa/randomized_20_run_results.csv`.

Full reports: [`docs/audit/TEST_EXECUTION_REPORT.md`](docs/audit/TEST_EXECUTION_REPORT.md).

## 40. Technology inventory

What each technology does here, and how far it really went:

| Technology | What it does here | Installed | Configured | Executed | Tested | Deployed |
|---|---|---|---|---|---|---|
| Python 3.13 | Everything | ✅ | ✅ | ✅ | ✅ | local only |
| pandas, NumPy | Tables and arrays | ✅ | ✅ | ✅ | ✅ | local only |
| SciPy (`milp`, HiGHS) | Optimiser for manager numbers | ✅ | ✅ | ✅ | ✅ | local only |
| NetworkX | Checks that the org chart is a tree | ✅ | ✅ | ✅ | ✅ | local only |
| scikit-learn, LightGBM | ML models on public HR data | ✅ | ✅ | ✅ (trained once; attrition models rejected) | ❌ not in pytest | local only |
| statsmodels, PyTorch | Listed in requirements | ✅ | — | ❌ not used by the code | ❌ | — |
| FastAPI + Uvicorn | Web server and API | ✅ | ✅ | ✅ | ✅ | local only |
| SQLite | Scenarios, experiments, telemetry, session log | ✅ | ✅ | ✅ | ✅ | local only |
| Plotly.js, Three.js | Charts and 3D (bundled locally, no CDN) | ✅ | ✅ | ✅ | browser-checked | local only |
| Playwright + Chromium | Browser checks, screenshots, GIFs, QA campaign | ✅ | ✅ | ✅ | — | — |
| pytest | Automated tests | ✅ | ✅ | ✅ | — | — |
| Ollama + Qwen | Local language model | ❌ install blocked | prepared | ❌ | ❌ | ❌ |
| Google Gemini API | Optional external phrasing | client code present | off by default | ❌ | "off by default" is tested | ❌ |
| Docker | `Dockerfile` | file only | ✅ | ❌ not built | ❌ | ❌ |
| Terraform / AWS | `infra/terraform` | file only | ✅ | ❌ | ❌ | ❌ **never applied** |

## 41. Where the data comes from (provenance)

| Source | Type | Licence / status | Where it is used |
|---|---|---|---|
| The bank's 10-K 2025, 10-Q Q3 2026, 8-K supplements and 2026 proxy (SEC EDGAR) | Public filings | Public; fingerprints in `data/bronze/MANIFEST.json` | Headcount, median pay, officers, segments |
| US, UK, Philippine and Indian statutes and regulations (WARN, OWBPA, 29 CFR 1607, TULRCA, Labor Code, Industrial Disputes Act) | Public law | Public | Notice periods, severance minimums, fairness screen |
| Banking Dive (28 May 2026) | News | Secondary | CEO remarks (labelled SECONDARY) |
| Kaggle public HR datasets | Public datasets | Licence recorded from each dataset page | ML training and demonstrations only, never the org chart |
| The case exercise | Given figures | Not published here | Layer, span and pay targets |
| Synthetic organisation | Generated (seed 2027) | Created for this project | Everything structural |
| Synthetic Jira, Confluence, SharePoint and HR exports | Generated fixtures | Created for this project; labelled DEMO | Connector demos and Live Change |

## 42. Where everything lives

```
simplify-2027/
├── README.md                          ← this guide
├── .github/copilot-instructions.md    ← how GitHub Copilot should run and change the project
├── app/
│   ├── api.py                         ← web server (all /api/... routes)
│   └── static/                        ← the screens: app.js, style.css, twin3d.js, live3d.js, vendor/
├── simplify/                          ← all the calculations
│   ├── generate.py, baseline.py       ← builds the synthetic bank (seed 2027)
│   ├── orgmetrics.py                  ← layers and spans from reporting lines
│   ├── optimize.py                    ← the MILP optimiser
│   ├── engine.py                      ← designs the future org, people flows, mandate checks
│   ├── finance.py                     ← cash, avoidance, one-time, NPV, payback, Monte Carlo, tornado
│   ├── fairness.py                    ← four-fifths and Fisher screens
│   ├── strategy.py                    ← five options, independent validator, frontier, ranking
│   ├── decision_record.py             ← the single place where the memo's proposal lives
│   ├── reconcile.py                   ← independent re-check of all options
│   ├── assistant.py, capabilities.py  ← Copilot router, tools, numeric guard, capability registry
│   ├── observe.py                     ← System Observatory telemetry
│   ├── session.py                     ← two-hour leadership session
│   ├── evidence.py, compliance.py     ← fact base and required exports
│   └── assumptions.py                 ← every assumption with its source and range
├── qa/                                ← 20-run randomized QA campaign: runner, config, results, summary
├── scripts/                           ← fetch_public.py, build_metric_dictionary.py
├── tests/                             ← automated tests
├── outputs/                           ← CSV results (large ones as .csv.gz)
└── docs/
    ├── DECISION_MEMO.md               ← the three-page recommendation
    ├── METRIC_DICTIONARY.md           ← 24 metrics × 15 fields
    ├── RESEARCH_AND_AI_LOG.md         ← how research and AI assistance were used (1 page)
    ├── REPRODUCIBILITY_GUIDE.md       ← how to rebuild every number
    ├── submission/                    ← assumption register
    ├── audit/                         ← repository discovery, gap closure, analytical validation,
    │                                    test execution, recommendation reconciliation, final acceptance
    ├── assets/gifs, assets/screenshots ← recordings from the running app
    └── readme/                        ← charts used in this guide
```

**The required output files** (all in `outputs/`):

| File | What is in it |
|---|---|
| `synthetic_employees.csv.gz` | All 194,369 pretend employees: unit, layer, manager, title, pay, tenure, flags |
| `synthetic_managers.csv.gz` | The 30,228 managers |
| `reporting_relationships.csv.gz` | Who reports to whom, today and after option C |
| `business_unit_summary.csv` | The unit table from [§11](#11-unit-by-unit-who-changes-most) |
| `layer_distribution.csv`, `span_distribution.csv` | The tables from §7 and §8 |
| `current_state.csv.gz`, `future_state.csv.gz` | Full before and after rosters |
| `cashflows_monthly.csv` | 60 months of every money line |
| `calibration_table.csv` | The 19 targets compared with the pretend bank |
| `fact_base.csv`, `assumption_register.csv` | Research facts and assumptions |
| `strategy_reconciliation.csv/.json` | The five options, checked independently |

## 43. Glossary A–Z

| Term | Plain meaning |
|---|---|
| **Assumption** | A reasoned guess, written down with a range so it can be challenged. |
| **Baseline** | The "today" picture that everything is compared with (`BL-b91a341d22`). |
| **Bridge / waterfall** | A chart that adds gains and subtracts costs step by step. |
| **Calibration** | Tuning the pretend bank until its statistics match the real targets. |
| **CONDITIONAL** | Met only if an outside condition holds, such as an exception being approved or a time buffer holding. |
| **Contingent worker** | A contractor or agency worker, not an employee. |
| **Cost avoidance** | Money not spent that would otherwise have been spent. Not the same as a cut. |
| **Critical path** | The chain of tasks where any delay delays the whole project. |
| **Direct report** | Someone whose immediate boss is you. |
| **Discount rate** | How much less money in the future is worth than money today (10% a year here). |
| **Error budget** | How many failures an SLO still allows before it is missed. |
| **Exception (EX-01, EX-03)** | Formal approval to break a rule in one place, granted by the Operating Committee. |
| **Fisher's exact test** | A test of whether a difference between two groups could be due to chance. |
| **Four-fifths rule** | If one group's success rate is below 80% of the best group's rate, flag it for review. |
| **FTE** | Full-time equivalent: one person's working hours for a year. |
| **Layer** | Distance from the CEO (the CEO is layer 1). |
| **Mandate (M1–M5)** | One of the board's five rules. |
| **MILP** | Mixed-integer linear programming: a method that finds the cheapest arrangement obeying all the rules, using whole numbers. |
| **Monte Carlo** | Running a model many times with randomly varied inputs to see the spread of outcomes. |
| **NPV** | Net present value: all future money in and out, converted to today's value. |
| **Numeric guard** | The Copilot's check that every number it states came from a calculation. |
| **P10 / P50 / P90** | The values below which 10%, 50% and 90% of simulated outcomes fall. |
| **Payback** | The month when the programme has paid for itself for good. |
| **p-value** | The probability of seeing a difference this large by chance alone. Small means "probably not chance", not "important". |
| **Redeployment** | Moving someone whose role disappears into another open job. |
| **Run rate** | One month's figure × 12. |
| **Sankey** | A chart of flows in which band width shows the number of people. |
| **Scenario ID (`SC-…`)** | A fingerprint of a scenario's inputs. The same inputs always give the same ID and the same results. |
| **Seed** | The starting number for the computer's "randomness". The same seed always gives the same pretend bank. |
| **SLO** | Service-level objective: a target the tool sets for itself (not a contract). |
| **Span of control** | The number of direct reports per manager. |
| **Synthetic data** | Computer-generated pretend records that match real statistics but describe no real person. |
| **Template mode** | The Copilot fills fixed, checked sentences with engine results; no language model is involved. |
| **Tornado chart** | A chart showing which single assumption moves the result the most. |
| **WARN** | A US law requiring advance notice of large layoffs. |

---

*All employee data in this project is synthetic. Public information only. No confidential information from any bank or employer was used. Human leadership retains every employment and restructuring decision.*

<!-- FOUR-TESTS:START -->

---

> **Word version:** [docs/board/Simplify2027_Four_Tests_Board_Brief.docx](docs/board/Simplify2027_Four_Tests_Board_Brief.docx) · regenerate with `node docs/board/build_four_tests.js` (content in `docs/board/four_tests_content.js`).

## Simplify 2027: the four tests

**What to tell the board, the facts behind it, and how to show it live in the tool**

_Speaker notes and evidence pack · Independent case study prototype · All employee records are synthetic; only public information is used · Numbers as of 10 December 2026_

### How to use this pack

The panel is testing four things: **research**, **modeling under ambiguity**, **judgment** and **ownership**. This pack takes them one at a time. Each section has the same seven parts, so you can find your place quickly in the room:

1. **What they are really asking**, in plain words.
2. **Your answer in one sentence.** Learn this by heart.
3. **What I did, step by step.** The story behind the answer.
4. **The facts.** The numbers, where each one comes from, and what it is used for.
5. **Show it live.** The exact page in the tool to open, and what to point at.
6. **What to say.** A short script in your own voice.
7. **Questions they may ask**, with answers, and **what is not done**: say it before they find it.

One habit for the whole meeting: **say the number, say where it comes from, then show it.** The board trusts a number it has watched being produced.

##### Before the meeting (10 minutes)

1. Start the app: `python -m uvicorn app.api:app --port 8027`. Wait 45 seconds while it pre-computes the main scenarios.
2. Open the front page (http://localhost:8027). The status pill should say “Live · engine ready”.
3. Open these tabs in order, so you never search during the meeting: Evidence & Research, Data Science Lab, Org Design Studio, Financial Impact, Strategy Frontier, Exceptions, People Impact, Transformation Roadmap, Decision Copilot.
4. The day before, run `python -m pytest -q` and confirm “128 passed”, so you can say it truthfully.

##### Your opening (about 60 seconds)

> **Say:** _The board asked for four things by the end of 2027: nobody below layer 7, every manager with at least six direct reports and an average of eight, and a quarter off the cost of people managers. I treated this as four jobs. First, find the facts from the bank’s own filings and the law. Second, build a model where every assumption is visible and can be changed. Third, decide what to recommend when the targets and the executives conflict. Fourth, make sure I can explain and change any part of it in front of you. Everything you will see runs live. The workforce is synthetic, built to match Wells Fargo’s reported headcount of 194,369, because no real employee data was used._

### Test 1. Research

#### What they are really asking

Can you find the **original documents**, not news stories about them? Can you read them properly, down to the page? And can you check that different documents agree, and say so honestly when you cannot find something?

#### Your answer in one sentence

> **Say:** _I built a fact base of 36 facts from Wells Fargo’s own SEC filings, its annual report and website, and the employment laws themselves. 28 are verified to the page, one is from a news report and labelled as such, and seven I could not find. Those I show as unresolved rather than guess._

#### What I did, step by step

1. **Listed the questions the model needs answered.** How many people work there? Where are they? What do they cost? How is the bank organized? What does the law require when roles are cut?
2. **Went to primary sources first.** SEC EDGAR filings: the 3Q26 and 4Q25 Quarterly Supplements (filed as Exhibit 99.2 to Form 8-K), the 2025 Form 10-K, the 3Q26 Form 10-Q and the 2026 Proxy Statement. Then the 2025 Annual Report, wellsfargo.com and the careers site, and the statutes themselves (US Code, eCFR, state labour departments, UK and Philippine law).
3. **Recorded every fact with its exact location:** page or section, URL, publication date and a status of VERIFIED, SECONDARY or UNRESOLVED.
4. **Checked documents against each other**, for example the year-end headcount in the 10-K against the quarterly supplement.
5. **Marked what I could not find as UNRESOLVED** and replaced it in the model with a named, labelled assumption, never a silent guess.

#### The facts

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

##### An example of reconciling sources

The 10-K says “approximately 205,000” employees at the end of 2025. The 4Q25 Quarterly Supplement says 205,198 for the same date. They agree, so I used the exact quarterly figure for headcount and the 10-K for the US share. A press report of the CEO’s remarks (275,000 down to 205,000, F20) is kept as context and labelled **SECONDARY**, so it is never mistaken for a filing.

##### The seven facts I could not find, and what the model does instead

| ID | Not publicly available | What the model uses instead (visible in the register) |
|---|---|---|
| U01 | Detailed EEO-1 workforce data (2023 addendum) | Workforce mix from the 10-K Human Capital section (F04) |
| U02 | Non-US headcount by country | Country mix assumption A-GEO-02 (India, Philippines named on the careers site) |
| U03 | Headcount by business segment or function | Unit shares A-ORG-01, set from segment expense (F07). Marked HIGH sensitivity |
| U04 | How corporate titles relate to managing people | Title pyramid from careers postings; managers defined by having direct reports |
| U05 | US headcount by state | State mix A-GEO-03, used only to apply state WARN rules |
| U06 | Which Indian retrenchment law now applies | Industrial Disputes Act rules applied, flagged for counsel |
| U07 | Wells Fargo severance plan terms | Severance formula A-FIN-03: 2 weeks per year of service, minimum 8, maximum 52 |

#### Show it live

1. Open **Evidence & Research** (http://localhost:8027/#evidence). Scroll to **Fact base (36)**. Point at the status column (VERIFIED / SECONDARY / UNRESOLVED) and at one page reference, for example F01 “p.4”. Click its link to show the filing itself.
2. On the same page, open the **Assumption register** and find **A-ORG-01**. Show that its source says “Not disclosed (U03)”. That is how an unresolved fact becomes a visible assumption.
3. Open **Decision Copilot** (http://localhost:8027/#copilot) and type **“Which facts are unresolved?”** It lists the seven, with what is used instead.
4. Optional: **Data Map** (http://localhost:8027/#datamap) shows the pipeline from source files to the model.

#### What to say

> **Say:** _I started from the bank’s own filings, not from articles. Every fact has a page reference, and you can click through to the document. Where two documents cover the same thing, I checked that they agree: the 10-K says about 205,000 at year end, and the quarterly supplement says 205,198. Seven things are not public, such as headcount by business unit and the severance plan. I did not guess them quietly. Each one is marked unresolved, and the model uses a labelled assumption you can see and change._

#### Questions they may ask

| Question | Answer |
|---|---|
| Why not use LinkedIn or news for headcount by unit? | They are not primary sources and cannot be verified. I used segment expense from the filing as an explicit assumption (A-ORG-01) and marked it high sensitivity, so you can see how much it matters. |
| How do you know the synthetic bank looks like the real one? | It is calibrated to the public totals: exact headcount, median pay, branch count and a branch depth of 16 layers (given in the case). Below that level, everything is labelled synthetic. |
| What if one of your facts is wrong? | Change it in the register. Every number recalculates, and the original baseline is kept, not overwritten (Reproducibility Guide, section 6). |

#### What is not done: say it before they find it

- **Bank regulatory reports** such as the Federal Reserve’s FR Y-9C were not used. They would cross-check total salaries and benefits, but they do not give headcount by unit, so they would not change the design. They are listed as a next step.
- **One reconciliation table.** Sources are checked fact by fact, but there is not yet a single page listing every case where two sources were compared. That is the next document to add.

### Test 2. Modeling under ambiguity

#### What they are really asking

You do not have all the facts. Can you still build a working simulation, and be completely open about which parts are facts, which are calculations and which are your judgement?

#### Your answer in one sentence

> **Say:** _Every input to the model sits in one register of 61 assumptions, each labelled Given, Researched, Derived or Assumed, with its source, its range and how much it matters. You can change any of them live, and the whole plan recalculates in about four seconds._

#### What I did, step by step

1. **Built a synthetic bank:** 194,369 people in 14 business units, up to 16 layers deep today, with titles, pay, locations and performance ratings. It is synthetic because no real employee data was allowed. It is labelled synthetic on every screen.
2. **Wrote down every input as a labelled assumption:** 24 **Given** (from the case), 5 **Researched** (public source), 6 **Derived** (calculated from other facts) and 26 **Assumed** (my judgement, with the reason written next to it).
3. **Let a mathematical optimiser decide how many managers each unit needs** to hit the targets at the lowest cost. Then the engine rebuilds every reporting line. It decides who is redeployed and who leaves using only role need, performance rating and critical skills, never age, gender or race. Finally it calculates the money month by month, the legal notices, a fairness check and a timeline.
4. **Showed the uncertainty three ways:** a range (600 random runs give a 5-year value between $5.28bn and $6.18bn for option C), a tornado chart of which assumption moves the answer most, and what-if questions you can ask live.
5. **Checked it:** 128 automated tests, an independent recount of team sizes outside the engine, and a fresh rebuild that produces identical files.

#### The facts: today versus the recommended plan (option C)

| Measure (employees in scope: 191,842) | Today | After the plan |
|---|---|---|
| People below layer 7 (mandate M1) | 132,623 | 0 |
| Deepest layer | 16 | 7 |
| Average team size per manager (M3, target 8) | 6.35 | 8.08 |
| Managers with fewer than 6 direct reports (M2) | 17,640 | 191 (all in requested exceptions) |
| People managers | 30,228 | 23,327 |
| People-manager cost per year (M4, target −25%) | $6.75bn | $5.06bn (−25.1%, $1.69bn) |

##### Money (option C)

| Item | Value |
|---|---|
| One-time cost (includes $180m severance) | $426m |
| 2027 net benefit after one-time costs | $302m |
| Annual cash saving rate by December 2027 | $1.13bn |
| Hiring avoided by redeploying managers (cost avoidance, not cash) | $0.61bn a year |
| 5-year value today (NPV at 10%) | $5.96bn; range $5.28–6.18bn (P10–P90) |
| Payback | September 2027 |

_Time freed by AI is reported in full-time equivalents, never as cash. Savings appear only from the month they actually start._

##### People (option C)

| Item | Number |
|---|---|
| Manager roles removed | 6,901 |
| Of those, managers redeployed into other roles | 3,450 |
| Of those, people who leave | 3,451 (3,261 involuntary, 190 voluntary) |
| Employees who get a new manager | 52,817 |

##### What moves the answer most (tornado chart, effect on 5-year value)

| Assumption changed | Swing in 5-year value |
|---|---|
| AI adoption halved or up by half | $1.30bn |
| Discount rate 6% to 14% | $1.28bn |
| Roles removed ±20% | $0.90bn |
| Manager pay ±10% (2.1× median) | $0.56bn |
| A 3-month delay | −$0.46bn |

##### The most important judgement calls (Assumed), and why

- **Unit sizes (A-ORG-01):** headcount by segment is not public (U03), so I set it from segment expense. High sensitivity.
- **Severance formula (A-FIN-03):** plan terms are not public (U07). I used a conservative bank-style rule.
- **AI adoption of 25% (A-AI-01):** the CEO letter shows wide tool access but no measured productivity.
- **Performance ratings 20% / 70% / 10% (A-PERF):** needed to model losing top-rated managers. There is no public data.
- **Exits phased 0 / 30 / 40 / 30% across the 2027 quarters (A-FIN-02):** follows the legal and design timeline.

#### Show it live

1. **Data Science Lab** (http://localhost:8027/#lab): “Where the bank starts”, the shape of the organization today.
2. **Evidence & Research** (http://localhost:8027/#evidence) → Assumption register: point at the tag column (Given / Researched / Derived / Assumed) and the source column.
3. **Org Design Studio** (http://localhost:8027/#studio): “Before → after”, the layer distribution and the units table. Each unit shows its managers today, in the future, and whether it meets its constraints.
4. **Financial Impact** (http://localhost:8027/#finance): the savings bridge, then the Monte Carlo range, then the tornado chart.
5. **Decision Copilot** (http://localhost:8027/#copilot): type **“What if AI adoption is 50%?”**. The 5-year value moves from $5.96bn to $7.27bn, and the 2027 net from $302m to $509m.

#### What to say

> **Say:** _I could not get everything I needed from public sources, so I made the gaps visible instead of hiding them. There are 61 inputs. Each one says whether it is given, researched, derived or my own assumption, and why. The model then rebuilds the whole organization, every reporting line, and gives you the money, the people, the legal notices and the timeline. You can see the uncertainty too. The 5-year value of the plan is $5.96bn, but on my stated ranges it could be anywhere from $5.28bn to $6.18bn. The thing that moves it most is AI adoption, which is exactly the input with the least evidence. Watch: if AI adoption doubles, the value goes to $7.27bn. That is why I did not bank on it._

#### Questions they may ask

| Question | Answer |
|---|---|
| Why a synthetic workforce? | No real employee data may be used. The synthetic bank matches the public totals exactly and is labelled synthetic everywhere. |
| Is the $5.28–6.18bn range a confidence interval? | No. It is the spread implied by my stated assumption ranges. The tool says so next to the chart. |
| Does the model choose individual people? | No. It models the totals using role need, rating and critical skills. Every employment decision stays with human leaders. |
| Why do managers cost 2.1× the median? | That ratio is given in the case. It is tagged Given in the register. |

#### What is not done: say it before they find it

- The task durations in the timeline are assumptions, so the deadline result (M5) is conditional.
- Unit sizes and severance terms are assumptions, as explained above, because the facts are not public.

### Test 3. Judgment

#### What they are really asking

The board’s targets conflict with each other, and the executives want different things. Can you see which conflicts matter and which numbers decide the question? And can you make a recommendation knowing that not everyone will win?

#### Your answer in one sentence

> **Say:** _I recommend option C, the differentiated redesign. It meets the targets with about half the involuntary exits of the radical option and protects independent risk management, at a visible price of $1.51bn in 5-year value. This is my judgement, not the model’s ranking, and I will show you the ranking too._

#### What I did, step by step

1. **Found the conflicts that matter**:

- **The CRO’s request is mathematically impossible as stated.** Independent Risk Management (IRM) wants teams of at most 6 and at most 7 layers. One leader at layer 2 with teams of 6 can reach at most 9,331 people within 7 layers (1 + 6 + 36 + 216 + 1,296 + 7,776). IRM has 15,549.
- **Minimum team size versus units that need small teams.** In option C, 191 managers in IRM and Corporate and Investment Banking (CIB) stay below 6 reports. They need named exceptions approved by the Operating Committee, and the tool shows compliance both with and without exceptions, so the denominator never changes silently.
- **The deadline is the tightest constraint.** Every option is conditional on time, and option E fails (its exits finish in June 2028). Option C finishes on 6 Dec 2027 with 3.6 weeks to spare. A 3-month slip turns that into 20.4 weeks late.
- **The CFO’s “25% is about 14,000 roles”.** 14,092 is 25% of **VP-and-above officers**. 25% of **people managers** is 7,557. The mandate is a **cost** target, which C meets by removing 6,901 roles, because the cuts fall on higher-paid layers. We do not say the CFO is wrong; we show which denominator gives which number.

1. **Built five complete options** and ran all of them on one engine, one baseline and one set of definitions (table below).
2. **Ranked them under different leadership priorities.** The model ranks A first on most weightings (table below).
3. **Recommended C anyway**, for three reasons the score does not capture: independent risk, evidence and people.
4. **Stated the price, the fallback and what would change my mind.**

#### The facts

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

##### How the ranking changes with leadership priorities

| Priority (value / risk / disruption / timing) | A | B | C | D | Top |
|---|---|---|---|---|---|
| Default (35 / 25 / 25 / 15) | 0.667 | 0.431 | 0.465 | 0.639 | A |
| Value first, CFO (60 / 15 / 15 / 10) | 0.800 | 0.303 | 0.384 | 0.769 | A |
| Risk first, CRO (20 / 50 / 20 / 10) | 0.633 | 0.318 | 0.432 | 0.415 | A |
| People first, CHRO (20 / 20 / 50 / 10) | 0.433 | 0.618 | 0.507 | 0.597 | B |
| Equal (25 each) | 0.667 | 0.522 | 0.540 | 0.643 | A |

##### Why C, when the model ranks A first

1. **Independent risk.** A removes 44% of IRM manager roles, which is exactly the CRO’s objection, yet the risk score barely registers it (33 for A, 34 for C). C cuts 1% of IRM manager roles and keeps teams near 6.
2. **Evidence.** D’s extra value depends on 55% AI adoption, which has no public evidence. A’s comes from overshooting the target (32% against 25%) and redeploying only 15% of displaced managers, below the 35% history.
3. **People.** C has 2,865 fewer involuntary exits than A, and no California WARN sites against A’s five.

##### The price, stated plainly

- C gives up **$1.51bn** of 5-year value against A, about **$0.53m per avoided exit**.
- C needs the Operating Committee to approve exceptions for **191 managers** in IRM and CIB (EX-01, EX-03). **If refused, C fails M2**, and my fallback is D with IRM teams of up to 10, not A.

##### Fairness, legal and retention for option C

- **Fairness:** 2 of 9 adverse-impact screens are flagged for counsel review. These are flags for review, not legal findings, and no protected characteristic is used to select anyone.
- **Legal notices:** no WARN sites (federal, California or New York); 2,531 over-40 disclosures (OWBPA); 501 exits in India and 83 in the Philippines under local rules. The latest notice date for a 2027 exit is 2 Oct 2027.
- **Retention:** $115m of awards for top-rated managers reduce the extra regretted leavers to 161, against 307 under A.

##### What would change my recommendation

- The Operating Committee refuses the IRM and CIB exceptions: switch to D with IRM teams of up to 10.
- Real evidence of AI adoption (pilot data): D overtakes C on value with fewer exits than A.
- Severance more than 25% above plan, or redeployment below 25%: re-check the value and the deadline.
- The timeline buffer falls below 2 weeks: phase the work or reduce scope.

#### Show it live

1. **Strategy Frontier** (http://localhost:8027/#strategy): the frontier chart, then the **Five mandates × five futures** grid, then the **Weights** sliders. Drag “value” up and watch A pull ahead. Finish on **Six mandate tensions**.
2. **Exceptions** (http://localhost:8027/#exceptions): **Raw compliance vs compliance with approved exceptions**, the 191 managers.
3. **Challenge** (http://localhost:8027/#challenge): each executive’s position and their stance on each option.
4. **People Impact** (http://localhost:8027/#people): the adverse-impact screen and the notice plan. **Transformation Roadmap** (http://localhost:8027/#feas): the critical path to 31 Dec 2027.
5. **Decision Copilot** (http://localhost:8027/#copilot): type **“Is the CFO right about 14,000 VPs?”**, then **“Can IRM keep spans of 6 and stay within 7 layers?”**, then **“Are all five mandates met?”**

#### What to say

> **Say:** _The targets cannot all be met for everyone, so the real question is who gives what. I ran five complete options on the same engine. On most weightings the model prefers the radical option, A, because it creates the most value. I recommend C instead, for three reasons. A cuts almost half of risk management’s managers, which is exactly what the CRO warned against. A’s extra value comes from overshooting the target. And C has 2,865 fewer people leaving involuntarily. The price is $1.51bn of value over five years, about half a million dollars per job saved. That trade is yours to make, not the model’s. I am asking you for four decisions today._

##### The four asks

1. Choose between A, C and D. I recommend C.
2. Decide the IRM and CIB exceptions (EX-01, EX-03).
3. Commission legal and adverse-impact review of the unit designs by 15 Mar 2027.
4. Fund a redeployment office for 50% redeployment, against 35% historically.

#### Questions they may ask

| Question | Answer |
|---|---|
| The model ranks A first. Why not A? | The score does not measure how much independent-risk capacity an option removes, and A removes 44% of IRM managers. I show the ranking so you can see I am overriding it, and why. |
| Why not D? It earns more in 2027. | Its extra value rests on 55% AI adoption with no public evidence. If pilot data supports it, D becomes the better choice, and I have said so. |
| Is the CFO wrong? | No. 14,000 is 25% of VP-and-above officers. The mandate is about manager cost, which C meets by removing 6,901 roles. Both numbers are on screen. |
| What if we refuse the exceptions? | Then C fails M2, and I would move to D with IRM teams of up to 10. |

### Test 4. Ownership

#### What they are really asking

Is this really your work? Can you explain any number, change any part of it while they watch, and be honest about how it was built?

#### Your answer in one sentence

> **Say:** _Every number comes from one engine and can be traced to one file. Any input can be changed in this room, and the plan recalculates in about four seconds. I used an AI coding assistant to build it, and a log records exactly what it did and how I checked it._

#### What makes it ownable, step by step

1. **One source of truth.** A deterministic engine: the same inputs always give the same answer. The random ranges use a fixed seed, so they repeat too.
2. **Every number has a home** (table below), so “where does that come from?” always has a one-line answer.
3. **It is tested.** 128 automated tests pass, team sizes are recounted independently outside the engine, and a fresh rebuild gives identical files.
4. **The Copilot cannot invent numbers.** It answers from the engine and shows the numbers, evidence and assumptions behind each answer. An optional language model may only reword an answer, never calculate.
5. **It is honest about itself.** The research and AI log, the known-limitations document and the capability map show what works, what is a prototype and what is only planned.

#### Where every number lives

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

#### Show it live: five changes to rehearse

Type each question into **Decision Copilot** (http://localhost:8027/#copilot). Each takes about four seconds. The results below were produced by the tool on 10 Dec 2026.

| Type this | What happens | What to say |
|---|---|---|
| What if 60% of displaced managers are redeployed? | Exits 3,451 → 2,764. 5-year value $5.96bn → $5.90bn. 2027 net $302m → $319m. | Redeploying more costs almost nothing and keeps about 690 people. It needs a redeployment office, which is ask 4. |
| What if severance is 25% higher? | 2027 net $302m → $257m. 5-year value $5.96bn → $5.92bn. | Severance terms are not public (U07). Even 25% more does not change the decision. |
| What if we delay by 3 months? | Deadline buffer 3.6 → −20.4 weeks (M5 missed). 2027 net $302m → $3m. Value → $5.50bn. | Time is the real risk. That is why I need the exception decision today. |
| What if AI adoption is 50%? | 5-year value $5.96bn → $7.27bn. 2027 net → $509m. | Large upside, but no evidence yet. I did not bank on it. |
| Is the CFO right about 14,000 VPs? | Shows 14,092 = 25% of VP+ officers and 7,557 = 25% of people managers. | Two honest numbers, two denominators. The mandate is about cost. |

To change an assumption permanently, use **What-if** (http://localhost:8027/#whatif) or the assumption register. The original baseline is kept, and every scenario is saved with its own ID.

#### What to say about how it was built

> **Say:** _I used an AI coding assistant for much of the code and the first drafts. I set the design and the rules: public information only, no real employee data, no automated decisions about people. Then I checked every number against the engine and the sources. When something was wrong, I fixed it and recorded it. For example, an early draft of the memo quoted the value of the wrong scenario. I caught it, reconciled it, and the correction is in the audit folder. The research and AI log lists what the assistant did and how I checked it._

#### Rehearsal checklist

- Say each of the four one-sentence answers out loud, without notes.
- Run the five changes above twice, and say the result before it appears.
- For any number on the Strategy Frontier, say which file computes it (table above).
- Know the four honest gaps: no bank regulatory reports yet, no single reconciliation table yet, assumed task durations, assumed unit sizes and severance.
- Be honest about this: the pack cannot make you own the work. Rehearsing the changes and explaining the model in your own words does.

#### Closing (about 30 seconds)

> **Say:** _To sum up: the facts come from the bank’s own filings and the law, and the gaps are labelled. Every assumption is visible and can be changed. The targets conflict, so I made the trade-offs explicit and recommended C at a stated price. And everything you saw today ran live, from one engine you can question. The decision, and every decision about people, stays with you._

### Appendix A. Where each test lives in the tool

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

### Appendix B. Plain-English glossary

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

### Appendix C. Sources inside the repository

- Fact base: outputs/fact_base.csv (36 facts). Assumption register: outputs/assumption_register.csv (61 assumptions).
- Decision memo: docs/DECISION_MEMO.md. Recommendation reconciliation: docs/audit/RECOMMENDATION_RECONCILIATION.md.
- Research and AI log: docs/RESEARCH_AND_AI_LOG.md. Reproducibility guide: docs/REPRODUCIBILITY_GUIDE.md. Known limitations: docs/KNOWN_LIMITATIONS.md.
- Copilot design and response times: docs/COPILOT.md. Test report: docs/audit/TEST_EXECUTION_REPORT.md.

<!-- FOUR-TESTS:END -->

---

<!-- WORKING-SESSION:START -->

> Excel workbook for the session: [docs/board/Simplify2027_Session_Workbook.xlsx](docs/board/Simplify2027_Session_Workbook.xlsx) (14 sheets: research checklist, fact base, assumptions, calibration, headcount trend, segment expense, options, option C, new-information drills, pushback, session plan, deliverables, rehearsal log). Rebuild with `python docs/board/build_workbook.py`.

> Word version: [docs/board/Simplify2027_Interview_Playbook.docx](docs/board/Simplify2027_Interview_Playbook.docx) · Markdown: [docs/board/INTERVIEW_PLAYBOOK.md](docs/board/INTERVIEW_PLAYBOOK.md)

## Simplify 2027: the working session playbook

**The nine research facts, the six deliverables, and the two-hour session: what to say, what to click, which chart to show**

_Speaker notes for the candidate · Independent case study prototype · Synthetic employees, public information only · Not legal advice · Numbers as of 10 December 2026_

### How to use this playbook

The case brief asks for three things, and this playbook follows the same order:

1. **Part A. The nine research facts** the brief says you must find and cite. For each one: the answer, where it came from, how honest the evidence is, and where to show it.
2. **Part B. The six deliverables.** Where each one lives, whether it meets the brief, and what to fix before you submit.
3. **Part C. The two-hour working session**, segment by segment: what to say word for word, what to click, which chart or table to show, what numbers will appear, and how to handle the questions.

Three habits for the whole two hours:

- **Number, source, show.** Say the number, say where it comes from, then put it on the screen.
- **Say the gap before they find it.** Three research items are only partly found. Saying so first earns more trust than any number.
- **The tool calculates, people decide.** The model says how many manager roles each unit could remove. It never says which person leaves.

##### Set up on your own machine (the morning of the session)

1. Open a terminal in the repository folder. Run `python -m pytest -q`. Wait about 1.5 minutes. You should see **128 passed**. Only say "all tests pass" if you saw it today.
2. Start the app: `python -m uvicorn app.api:app --port 8027`. Wait about 45 seconds while it pre-computes the five options.
3. Open http://localhost:8027. The status pill should read “Live · engine ready”.
4. Open these tabs in this order, so you never search during the session: Strategy Frontier, Financial Impact, Evidence & Research, Data Science Lab, Org Design Studio, What-if, New Info, Exceptions, Challenge, People Impact, Transformation Roadmap, Leadership Session, Decision Copilot.
5. Open in a second window: `docs/DECISION_MEMO.md`, `outputs/fact_base.csv`, `outputs/assumption_register.csv`, `outputs/calibration_table.csv`.
6. Turn off notifications. Set the browser zoom so a chart fills the screen.

_If the app is slow on first load, keep talking: the first request after start-up can take a few seconds. Every later page answers in under 2 seconds and every what-if in about 4 seconds._

### Part A. The nine research facts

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

#### Item 1. Headcount at 30 Sep 2026 and the quarterly trend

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

#### Item 2. US versus non-US, and the largest non-US populations

**In plain words:** how many people are outside the US, and where?

- **Found:** about 205,000 employees at 31 Dec 2025, about 76% in the US. 2025 Form 10-K, Item 1, Human Capital (F03).
- **Not found (U02):** the split by country. The careers site returned 403 to my requests. The careers site names Bengaluru, Hyderabad and Chennai in India, and Manila. Press estimates say about 10,000 in India, but I have not verified that.
- **What the model uses:** assumption A-GEO-02: India 16%, Philippines 5%, UK 1.5%, other 1.5% of all employees. Tagged **Assumed**. It only drives the non-US notice rules.

**Show it:** **Evidence & Research** (http://localhost:8027/#evidence) → Fact base → F03 and U02. Then Assumption register → A-GEO-02 and its source column.

> **Say:** _Three quarters of the staff are in the US; the 10-K says so. The bank does not publish the country split. I know from the careers site that India and the Philippines are the big hubs, so I made a labelled assumption: India about 16%, the Philippines 5%. If you have better data, it is one input, and the notice plan updates in seconds._

#### Item 3. Segments, Operating Committee, and who owns what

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

#### Item 4. Workforce composition from the EEO-1 report

**In plain words:** what does the government diversity report say about the workforce, and what does it leave out?

- **Not found (U01):** the bank’s own EEO-1 file at wellsfargo.com (`/assets/pdf/about/corporate-responsibility/2023-eeo1-data.pdf`) returned **404 on 9 and 10 Dec 2026**. Search snippets mention US totals of 180,926 (2023) and 196,262 (2022), but I could not open the document, so I do **not** use them.
- **What I use instead (F04):** the 10-K: 50% women, 50% men globally; in the US 50% white, 49% other races and ethnicities, 1% not declared. This is the bank’s own filing, but it is not the EEO-1.
- **What EEO-1 covers and does not (F29, EEOC):** US employers with 100+ employees file Component 1: headcount by job category, sex and race/ethnicity, US staff only. It does **not** include non-US staff, age, pay or contingent workers.
- **Why it matters here:** age is the key fairness question for older workers, and EEO-1 does not contain it. So EEO-1 could never have answered that question; the model screens age separately.

**Show it:** **Evidence & Research** (http://localhost:8027/#evidence) → U01, F04, F29. **People Impact** (http://localhost:8027/#people) → adverse-impact screen.

> **Say:** _I could not get the EEO-1 report itself. The link on the bank’s site returns “not found”, and I did not want to use a number from a search snippet I could not open. I used the 10-K’s gender and race figures instead and labelled them as such. Even the real EEO-1 would only cover US staff, and it has no age and no pay. Age is the main legal risk in a manager reduction, so I screen it separately._

_Before the session: try that URL once in your own browser. If it opens, read the totals and the date, and say “I checked again this morning”. If it does not, keep it unresolved._

#### Item 5. Median employee pay, and how that employee was chosen

- **Value (F14):** median annual total compensation **$82,044** for 2025. CEO pay $94,522,642. Ratio 1,152 to 1. 2026 Proxy Statement, page 83, published 18 Mar 2026.
- **Method (F15):** the bank took the whole global workforce on 31 Dec 2025; used gross salary, wages and other non-equity pay from 2025 payroll; converted local currency to US dollars; annualised pay for new permanent hires; checked the result against the four employees just above and four just below; then computed that person’s total pay the way the Summary Compensation Table does.
- **Used in the model:** every role’s cost is scaled from $82,044. Managers cost 2.1× the median (given in the case). The calibration table matches both.

**Show it:** **Evidence & Research** (http://localhost:8027/#evidence) → F14, F15. Then `outputs/calibration_table.csv`: “Median pay” and “Manager pay multiple” rows, both within tolerance.

> **Say:** _The typical employee earns $82,044. That is from the 2026 proxy, page 83. The median person was picked from the whole global payroll, including India and the Philippines, which is why it is lower than a US-only number would be. I priced every role from that._

#### Item 6. Expense by segment: which businesses grow and which shrink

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

#### Item 7. What senior leaders have said about headcount, efficiency and AI

| Date | Statement | Source (ID) |
|---|---|---|
| Feb 2026 | Expense $54.8bn in 2025 vs $54.6bn; about $15bn of gross expense removed since 2019. | CEO letter, 2025 Annual Report, PDF p.4 (F16) |
| Feb 2026 | Home Lending headcount down more than 50% over three years. | CEO letter, p.5 (F17) |
| Feb 2026 | About 190,000 staff have Copilot Chat; about 40,000 use M365 Copilot; about 25,000 use the internal GenAI platform. | CEO letter, p.9 (F18) |
| Feb 2026 | Virtual assistant Fargo handled about 600 million customer interactions in 2025 on its own. | CEO letter, p.8 (F19) |
| 28 May 2026 | Headcount 275,000 → 205,000 since late 2019. “We want to do as much through normal attrition as we can ... we’re far from done.” | Banking Dive report of CEO remarks (F20), **SECONDARY** |

> **Say:** _The CEO has said two things that frame this whole plan: “do as much through normal attrition as we can”, and “we’re far from done”. My recommendation follows the first one. That quote is from a press report, not a transcript, and I have marked it as secondary._

#### Item 8. Corporate titles and whether they mean managing people

- **Not found (U04):** three careers-site postings (R-540453, R-574987, R-578864) returned 404 when I tried to cite them.
- **What I use (Given):** the case fact sheet: 29% of employees hold a VP-or-above title, and **44% of officers manage people**. So most officers do **not** manage anyone.
- **The point that matters:** a title such as Vice President is a pay and seniority grade, not a sign of managing people. The mandate is about people managers, so the model selects by number of direct reports, never by title.

**Show it:** **Decision Copilot** (http://localhost:8027/#copilot) → type **“Is the CFO right about 14,000 VPs?”**

> **Say:** _A VP title at a big bank is a grade, not a team. More than half of officers have nobody reporting to them. That is why I count managers by their direct reports, not their title. If you cut 25% of VPs you hit the wrong people: 14,092 roles. If you cut 25% of managers, it is 7,557._

#### Item 9. Reduction-in-force rules (what a lead needs before calling counsel)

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

### Part B. The six deliverables: where they are and whether they pass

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

### Part C. The two-hour working session

| # | Segment | Minutes | Open these pages | Goal |
|---|---|---|---|---|
| 1 | Recommendation | 20 | Strategy Frontier, Financial Impact, Exceptions | They know your answer and your four asks by minute 5 |
| 2 | Sources | 15 | Evidence & Research, the filing PDFs | Every fact traced to a page in under 30 seconds |
| 3 | Under the hood | 25 | Data Science Lab, Org Design Studio, What-if, code | Explain one part, change one thing live |
| 4 | New information | 25 | New Info, Decision Copilot | Update the answer aloud, say what changed and what did not |
| 5 | Pushback | 20 | Challenge, Strategy Frontier, Copilot | Disagree with evidence, not with opinion |
| 6 | Leading the work | 15 | Transformation Roadmap, Leadership Session | Show how a team runs this every quarter |

#### Segment 1. Recommendation (20 minutes, as if to the OC)

##### Minute by minute

| Time | Say | Click and point |
|---|---|---|
| 0–2 | The answer and the four asks. | Nothing yet. Look at them. |
| 2–6 | What the five mandates mean in numbers. | **Strategy Frontier** (http://localhost:8027/#strategy) → “Five mandates × five futures” grid. Point at column C. |
| 6–10 | Why C and not A or D. | Same page: frontier chart, then the Weights sliders. Drag “value” up: A pulls ahead. |
| 10–14 | Money: one-time cost, 2027, run-rate, 5-year value. | **Financial Impact** (http://localhost:8027/#finance) → savings bridge, then Monte Carlo range, then tornado chart. |
| 14–17 | The two conditions: exceptions and the deadline. | **Exceptions** (http://localhost:8027/#exceptions) → “Raw compliance vs compliance with approved exceptions”. Then **Transformation Roadmap** (http://localhost:8027/#feas) → critical path. |
| 17–20 | Repeat the asks. Take questions. | Back to Strategy Frontier. |

##### Opening, word for word (first two minutes)

> **Say:** _My recommendation is option C: a balanced flattening that meets all five mandates by December 2027, with two conditions. It removes about a quarter of people-manager cost, $1.69 billion of $6.75 billion. It brings the average span from 6.35 to 8.08 and nobody sits below layer 7. About 6,900 manager roles are removed. Half of those people are redeployed; about 3,260 leave involuntarily. That is roughly half the exits of the most aggressive option. I need four decisions from you today. One: choose between A, C and D. Two: approve or reject the two exceptions, for Risk and the investment bank. Three: start legal review by 15 March 2027. Four: fund a redeployment office so that half the displaced managers find a new role._

##### The numbers you will point at (option C)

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

##### Why C, said simply

| Option | 5-year value | Involuntary exits | One line |
|---|---|---|---|
| A | $7.47bn | 6,126 | Most value, most exits; Risk and CIB lose 44% and 48% of managers. |
| B | $5.65bn | 1,206 | Gentlest, least value. |
| C | $5.96bn | 3,261 | Recommended: all mandates, half of A’s exits. |
| D | $7.39bn | 3,133 | Close second; cuts Risk and CIB managers 40% each. |
| E | — | — | Fails the deadline (finishes June 2028). |

> **Say:** _Option A is worth $1.5 billion more over five years. It costs about 2,900 extra involuntary exits and takes nearly half the managers out of Risk and the investment bank, which their heads say is unsafe. That works out to about $0.53 million of value per exit avoided. I think that price is worth paying, but it is your call, and the tool shows you both sides. With the default weights, the score ranks A and D above C. I am recommending C because I weight risk and people harm more than the default does. I am telling you that openly, not hiding it in the weights._

_This is the honesty point that wins segment 1: the weighted score (A 0.667, D 0.639, C 0.465, B 0.431) does NOT pick C. Say it before they notice. Fallback if they reject C: D, with Risk spans allowed up to 10._

#### Segment 2. Sources (15 minutes)

They will point at a number and ask “where is that from?” Use the same four-step answer every time:

1. **Say the ID and document:** “That is F14, the 2026 proxy statement.”
2. **Say the page and the dates:** “Page 83. It describes 2025. Published 18 March 2026. I accessed it on 9 December 2026.”
3. **Show it:** **Evidence & Research** (http://localhost:8027/#evidence) → Fact base → find the row → click the URL → scroll to the page.
4. **Say how it is used:** “It prices every role in the model. Assumption R-MED.”

##### The facts they are most likely to pick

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

##### Three tricky source questions

**“Is this number from you or from the bank?”**

> **Say:** _Every input has a tag. Researched means I found it in a public document. Given means the case gave it to me. Derived means I calculated it from those two. Assumed means I made a labelled choice because nothing public exists. 26 of 61 inputs are assumed, and every one of them has a range and a sensitivity._

Show: **Evidence & Research** (http://localhost:8027/#evidence) → Assumption register → tag column.

**“Did an AI find this?”**

> **Say:** _I used AI tools to search and to draft code. Every number in the fact base I opened in the original document myself. Where a tool was wrong, I logged it. For example, search snippets gave EEO-1 totals I could not open, so I did not use them._

Show: docs/RESEARCH_AND_AI_LOG.md.

**“Why should we trust a synthetic workforce?”**

> **Say:** _Because it is checked against 19 public or given targets, and all 19 are within tolerance: headcount, manager share, span distribution, layers, pay, gender, age and tenure. It is not the real bank. It is a bank with the same shape, so the decisions it supports are about structure, not about named people._

Show: outputs/calibration_table.csv, or the calibration card on Data Science Lab.

#### Segment 3. Under the hood (25 minutes)

##### Explain the model in five sentences

> **Say:** _First, I build a synthetic bank of 194,369 people with a fixed seed, so it comes out the same every time, and check it against 19 targets. Second, for each unit, an optimiser finds how many manager roles to remove so the bank meets layers, spans and cost, within a maximum cut per unit. Third, the people in removed roles are redeployed into open roles where possible, and the rest exit, with timing set by notice rules. Fourth, the finance model turns that into monthly cash flows: one-time cost, savings, and a five-year value, plus a Monte Carlo of 600 runs for the range. Fifth, a fairness screen compares who is affected against who is not, by gender, race and age._

##### Where every number lives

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

##### Change something live: three drills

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

##### The tornado chart, explained

**Financial Impact** (http://localhost:8027/#finance) → tornado. Each bar is one input moved across its range, with all others held still.

| Input | Swing in 5-year value |
|---|---|
| AI adoption | $1.30bn |
| Discount rate | $1.28bn |
| Number of roles removed ±20% | $0.90bn |
| Manager pay ±10% | $0.56bn |
| 3-month delay | −$0.46bn |

> **Say:** _The two things I would spend more time measuring are AI adoption and the bank’s discount rate. Neither changes the recommendation inside its range: C still meets every mandate._

#### Segment 4. New information (25 minutes, think aloud)

They will hand you a new fact. Use the same five steps out loud every time. Say the step name as you do it, so they can follow your thinking.

1. **Is it verified?** “Where is this from, and what date?” If it is a rumour, say you will run it as a scenario, not change the baseline.
2. **Which input does it touch?** Name the assumption ID. “That is A-FIN-03, severance.”
3. **Run it.** **New Info** (http://localhost:8027/#newinfo): type the sentence in the box, pick the input, type the new value, click **Record and re-run**. Or use the Decision Copilot for inputs not on the list (severance).
4. **Read before and after.** Mandates table first (did any flip?), then the changed numbers.
5. **Say the decision.** “The recommendation holds” or “The recommendation must be revisited”, and why.

_The New Info page saves each change as a dated scenario input. It does not overwrite the assumption register. The page also lists two open questions every time: “Is the new information verified (source, date)?” and “Does it change the baseline (re-calibrate) or only a scenario input?” Read them aloud. That is the habit they want to see._

##### Five cases to rehearse (real results from the tool)

| New information | Input and value | What changes | Verdict |
|---|---|---|---|
| “Finance says redeployment was 25% in 2026, not 35%.” | Redeployment rate = 0.25 | Redeployed 3,450 → 1,723. Involuntary exits 3,261 → 4,895. Run-rate $1.13bn → $1.52bn. | Holds, but people cost rises |
| “Severance is 50% richer than you assumed.” | Copilot: “What if severance is 50% higher?” | One-time $426m → $516m. 2027 net $302m → $212m. 5-year value $5.96bn → $5.88bn. | Holds |
| “Legal review will take six more weeks.” | Implementation delay = 6 | M5 deadline no longer met. 2027 net → $185m. 5-year value → $5.80bn. | **Revisit** |
| “The OC wants 30%, not 25%.” | Manager cost target = 0.30 | Managers 23,327 → 21,021. Span 8.91. Involuntary exits → 4,340. Run-rate $1.25bn. | Holds, harder |
| “Headcount is now 190,000.” | Headcount = 190000 | Small shifts: displaced 6,572, involuntary exits 3,101. | Holds |

##### Think-aloud script for the hard one: a six-week delay

> **Say:** _First, is it verified? You are telling me legal needs six more weeks. I will treat that as confirmed for now and ask for the date it was agreed. Second, which input? It is implementation delay, currently zero. I set it to six weeks. Third, run it. [click Record and re-run] Fourth, read it. The mandates table shows M5, the deadline, has flipped to not met. We only had 3.6 weeks of buffer, so six weeks breaks it. Money also moves: 2027 net falls from $302 million to $185 million. Fifth, the decision. The recommendation must be revisited: not the option, but the plan. I would do three things. Start notices for units that do not need legal review now. Ask legal to review Risk and CIB first, because they hold the exceptions. And if that still does not fit, come back to you with the options: approve the exceptions faster, accept a smaller 2027 cut, or move the deadline. I would not quietly let it slip into 2028._

##### Script for the case where people cost rises: redeployment was only 25%

> **Say:** _If finance is right that only a quarter of displaced people found new roles last year, my plan has about 1,600 more involuntary exits, 4,895 instead of 3,261. The mandates are still met and cash savings rise, because fewer people are carried. But I would not present that as good news. The recommendation still holds, and the redeployment office becomes more important, not less. I would ask finance for the source, because it is the single input that most changes how many people leave._

_If they give you something the tool cannot model (for example, a new regulation), say so: “This is not a lever in the model. Here is what I would change by hand, and who I would ask.” Do not force it into an unrelated input._

#### Segment 5. Pushback (20 minutes): the OC member who disagrees

The pattern for every answer: **agree with what is true, show the number, then hold or change your position, and say which.** Never say “you are wrong”. Say “here is what the data shows”.

Before you start, open **Challenge** (http://localhost:8027/#challenge): it shows each executive’s position and their stance on each option.

##### 1. The CFO (Michael Santomassimo)

**Objection:** “Option A is worth $1.5 billion more. Why leave that on the table? And the mandate means 14,000 VPs, not 7,000 managers.”

> **Say:** _You are right that A is worth more: $7.47 billion against $5.96 billion. The difference is about 2,900 extra involuntary exits, and taking nearly half the managers out of Risk and the investment bank. That is about half a million dollars of value per exit avoided. On the 14,000: 25% of VP-and-above officers is 14,092. But most officers do not manage anyone; only 44% do. 25% of people managers is 7,557. The mandate is about people-manager cost, and C cuts that cost by 25.1%. If you want more value, my fallback is D: $7.39 billion, only slightly fewer exits than C, but a 40% manager cut in Risk and CIB._

**Show:** **Strategy Frontier** (http://localhost:8027/#strategy) → frontier chart, A vs C. Copilot: **“Is the CFO right about 14,000 VPs?”**

**Then:** hold C, offer D as the fallback.

##### 2. The Chief Risk Officer (Derek Flowers)

**Objection:** “My teams need small spans. Six is my limit. Your average-span target will gut risk oversight.”

> **Say:** _I agree that Risk is different, and the plan treats it differently. At a span of 6, one leader reaches 9,331 people within 7 layers. Your organization has 15,549. So span 6 everywhere in Risk cannot meet the layer rule. That is arithmetic, not opinion. That is why option C exempts Risk from the cost cut: Risk managers go from 2,617 to only 2,589, with an average span of 6.0. What I need is an exception: Risk keeps smaller teams where you name the roles, and the other units carry a slightly higher average, about 8.24, so the bank still reaches 8. That is exception EX-01, and it needs this committee’s approval._

**Show:** **Exceptions** (http://localhost:8027/#exceptions) → “Raw compliance vs compliance with approved exceptions”. Copilot: **“Can IRM keep spans of 6 and stay within 7 layers?”**

**Then:** hold the layer rule, give ground on spans through the exception.

##### 3. Head of the investment bank (Fernando Rivas)

**Objection:** “We are growing. You are cutting my managers when my expense is up because revenue is up.”

> **Say:** _Your segment is growing: expense up 7.8% and revenue up too, on the 3Q supplement. That is why option C is gentle on CIB: manager roles go from 1,739 to 1,608. Option A would take you to 901. The managers who still have fewer than six reports in CIB are covered by exception EX-03, which I am asking the committee to decide today._

**Show:** **Org Design Studio** (http://localhost:8027/#studio) → units table, CIB row. **Strategy Frontier** (http://localhost:8027/#strategy) → mandate grid.

**Then:** hold. The cut is already the smallest.

##### 4. Head of Consumer Banking (Kleber Santos)

**Objection:** “Branch managers run 4,068 branches. You cannot have one manager running 15 people across two branches.”

> **Say:** _I agree, and the plan does not do that. Branches have a span cap of 12. About 11% of branch manager roles are removed, and no branch exception is needed. Which branches, and which people, is a decision for your leaders, not for my model._

**Show:** **Org Design Studio** (http://localhost:8027/#studio) → CBL_BRANCH row.

##### 5. Head of HR (Bei Ling)

**Objection:** “How do I know this will not hit older workers or women harder? And is the model picking people?”

> **Say:** _The model never picks people. It decides how many roles per unit. Selection is done by managers and HR, using span need, performance rating and critical skills only, never age, gender or race. I screen the outcome anyway. Two of nine screens are flagged, and those go to employment counsel before any notice. For workers aged 40 and over, 2,531 people need the age disclosure, with 45 days to consider and 7 to revoke._

**Show:** **People Impact** (http://localhost:8027/#people) → adverse-impact screen, then the notice plan.

_If asked which two screens are flagged: open People Impact and read them from the screen. Do not answer from memory._

##### 6. COO or Head of Technology (Scott Powell, Bridget Engle)

**Objection:** “Our managers also run contractors. Your span count leaves them out, so it makes us look worse than we are.”

> **Say:** _You are right that it matters. 8,552 of 21,381 contingent workers are directed by a manager. They add about 1.7 hidden reports to each of 4,964 managers. If I count them, the average span is 8.44, not 8.08 (decision memo, section 3). I report 8.08 because the mandate counts employees. I show both and I do not swap the denominator quietly._

Show: Copilot, **“What is the span including contingent workers?”** (it answers 21,381 contingent workers, 8,552 directed by 4,964 managers). The 8.44 figure is in docs/DECISION_MEMO.md §3.

##### If they will not move

> **Say:** _I hear the disagreement and I do not think we will settle it with more numbers. Here is the trade-off as plainly as I can put it: A buys about $1.5 billion of value with about 2,900 more people leaving and thinner risk oversight. That is a values decision for this committee, not for my model. I recommend C. If you choose A or D, the plan, the notices and the legal timeline are ready for either._

#### Segment 6. Leading the work (15 minutes): running this every quarter

> **Say:** _This is not a one-off study. After the decision, a small team runs it every quarter, with the same code and the same seed, so any change in the answer comes from a change in the facts, not in the model._

##### The quarterly cycle

| Week | What happens | Output |
|---|---|---|
| 1 | Refresh facts: the new quarterly supplement, 10-Q, any law changes. Update the fact base with new access dates. | fact_base.csv, with changes highlighted |
| 2 | Refresh actuals from HR systems (in a real deployment): headcount, spans, exits, redeployments. Re-run calibration. | calibration_table.csv: all targets in tolerance, or a named gap |
| 3 | Re-run the five options from the fixed seed. Compare to last quarter. | Strategy reconciliation; mandate status M1–M5 |
| 4 | Fairness and legal screens; exceptions review. | Flags to counsel; exceptions renewed or closed |
| 5 | Two-page update to the OC: what changed and why, the decision needed. | Memo, recommendation first |

##### The team

| Role | Owns |
|---|---|
| People-analytics lead (you) | The recommendation, the memo, the OC conversation. |
| Data engineer | Feeds from HR systems; data quality checks. |
| Analyst or data scientist | Calibration, model changes, tests (128 today). |
| Research analyst | Fact base and assumption register, every quarter. |
| HR business partners | Unit-level validation and exceptions. |
| Employment counsel (partner) | WARN, OWBPA, non-US rules, fairness flags. |
| Finance partner | Severance, pay, discount rate; signs off the money. |

##### Controls I would put in

- **Every input has an owner and a date.** Nothing changes without a new row in the register.
- **Tests must pass before a new number goes to the OC.** Today: 128 passed.
- **Same seed, same answer.** If last quarter’s run gives a different number with last quarter’s inputs, something is broken.
- **Human decision on every person.** The model never names who leaves.
- **Lead indicators each month:** span and layer by unit, exits vs plan, redeployment rate, regretted leavers, notice dates.

**Show:** **Transformation Roadmap** (http://localhost:8027/#feas) → critical path and operating cycle. **Leadership Session** (http://localhost:8027/#session) → the agenda: purpose, data, five futures, OC tensions, money, people, decision.

> **Say:** _If you hired me, the first quarter would be about replacing my assumptions with your data: the unit sizes, the country split, the severance plan. Those are the three biggest unknowns. After that, the job is keeping the board honest: same model, new facts, every quarter._

### Appendix. One-page cheat sheet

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

##### What not to say

- Do not say the data is real. It is synthetic, matched to public totals.
- Do not say the model decides who leaves.
- Do not add cash savings and cost avoidance together.
- Do not give legal advice. Say “the level a lead needs before counsel”.
- Do not quote the EEO-1 snippet numbers; they are unverified.
- Do not claim the memo and AI log meet the length limit until they are cut.

<!-- WORKING-SESSION:END -->

---

<!-- TOOL-AGENDA:START -->

## Simplify 2027: what the decision tool is for

> Word version: [docs/board/Simplify2027_Tool_Agenda_and_Features.docx](docs/board/Simplify2027_Tool_Agenda_and_Features.docx) · Full Markdown, with every feature and every chart: [docs/board/TOOL_AGENDA.md](docs/board/TOOL_AGENDA.md) · regenerate with `node docs/board/build_four_tests.js agenda` (content in `docs/board/agenda_content.js`).

### The agenda in one page

The board has told the bank to flatten. That is the mandate: no one below layer 7, every manager with at least 6 direct reports, an average span of at least 8, people-manager cost down at least 25%, all by 31 December 2027.

A mandate like this is easy to write and hard to carry out. Behind every box removed from an org chart there are people whose job, manager or team changes. **Simplify 2027 is a decision tool.** It turns the mandate into numbers that leadership can see, question and decide on, before anything happens to anyone.

It answers the questions leadership will ask, in this order:

| The question | What the tool shows (option C) | Where |
|---|---|---|
| How many people are affected? | 6,901 manager roles removed. 3,450 of those managers are redeployed and 3,451 leave (3,261 involuntary, 190 voluntary). 52,817 people get a new manager. | Workforce & redeployment, People Impact |
| How does the hierarchy change? | Today 132,623 people (69%) sit below layer 7 and the deepest point is layer 16. After: nobody below layer 7. | Org Design Studio |
| What happens to the layers and spans down the line? | Average span rises from 6.35 to 8.08. 191 managers stay below 6 reports, all in IRM and CIB, waiting for an Operating Committee decision. | Org Design Studio, Risk & Controls |
| Which strategy should we play? | Five options on one frontier. The tool does not pick one. It shows the price of each choice: option C gives up $1,506m of NPV against option A to avoid 2,865 involuntary exits, about $0.53m per exit avoided. | Strategy Frontier, Scenario Compare |
| What supports that decision? | 36 cited facts, 61 labelled assumptions, 30 registered calculations, 19 of 19 calibration targets met. | Evidence & Research, Data pipeline |
| What is the impact, and of what kind? | Money: $1.13bn cash run-rate, $0.61bn cost avoidance kept separate, $426m one-time cost, NPV $5.96bn (P10–P90 $5.28–6.18bn), payback 2027-09. People: exits, redeployment, new managers. Risk: fairness, notice law, the deadline. | Financial Impact, Workforce, Risk & Controls |
| What are we going through, and is it on track? | Exits end 6 Dec 2027, 3.6 weeks before the deadline. That is a thin buffer, so M5 is CONDITIONAL. | Risk & Controls |
| What is the feedback? | Leadership challenges and decisions are captured on the record. Fairness screens and notice duties are flagged before approval, not after. | Leadership Session, Risk & Controls |

_Every workforce figure in the tool is synthetic: a simulated workforce calibrated to public figures. No real employee is named, scored or recommended for exit. The tool calculates; people decide._

### Why the answers can be trusted: three foundations

A decision tool is only as good as what it is fed and how it calculates. No fact base is perfect, and this one does not pretend to be. What it does is label everything, so nobody has to guess which numbers are solid and which are estimates. Three registers do that work, and a fourth check proves the simulated bank looks like the real one.

| Foundation | What it holds | Why it matters in the room |
|---|---|---|
| **Fact base** | 36 public facts, each with source and page. 28 verified, 1 secondary, 7 unresolved (U01–U07) and marked as such. | When someone asks “where did that come from?”, the answer is a document and a page, not an opinion. |
| **Assumption register** | 61 assumptions: 24 Given by the case, 26 Assumed, 6 Derived, 5 Researched. Each has a value, a range and an owner. | Anyone can change an assumption and see the result move. Nothing is hidden inside the model. |
| **Calculation registry** | 30 calculations (finance 11, organisation 5, AI 4, data quality 3, machine learning 3, fairness 2, people 2), each with its formula, its code function and its test. | Every number on a chart carries the calculation id that produced it, so any figure can be traced and re-run. |
| **Calibration** | 19 of 19 targets within tolerance: the synthetic bank matches the public headcount, segment mix and pay facts. | It shows the simulated bank is a fair stand-in for the real one before we use it to answer anything. |

Two more rules keep the tool from drifting. **One engine is the numerical authority**: every page, the Copilot and the documents read the same deterministic engine, with fixed seeds (2027 for the organisation, 7 for the 600 Monte Carlo runs), so the same question always gets the same number. **The language model only rewords**: it never calculates, invents a value or overrides the engine. The test suite (128 tests) checks both rules.

### How the 11 features tell one story

Read in order, the features walk leadership from raw data to a decision on the record. Each one answers the question the previous one raises.

| # | Feature | The question it answers | Its line in the story |
|---|---|---|---|
| 1 | Data Science Lab | What does the bank look like today, and what do the data say? | Start from the data, not the conclusion. |
| 2 | Data pipeline | Where does every number come from? | Every number has a lineage. |
| 3 | Org Design Studio | What does the flattened bank look like? | Redraw the bank, layer by layer. |
| 4 | Scenario Compare | How do the options differ on money and people? | Two futures, side by side. |
| 5 | Strategy Frontier | Which trade-off do we accept? | Five strategies. No automatic winner. |
| 6 | Financial Impact | What is the money, and when is it real? | Savings only when they are real. |
| 7 | Workforce & redeployment | Who is affected, and where do they go? | Count the people, not just the boxes. |
| 8 | Risk & Controls | What could go wrong, legally and fairly? | Fairness and law, checked early. |
| 9 | Decision Copilot | Can I ask anything and get the evidence? | Ask in plain words. Get the evidence. |
| 10 | Leadership Session | How do we decide together and record it? | Decide together, on the record. |
| 11 | System Observatory | Can we trust the tool itself? | Measured, never imagined. |

Each feature below has the same four parts: **in plain words** (five lines a non-specialist can follow), **how to present it**, **its charts** (one sentence per chart on what it tells, why we need it and how it moves the decision), and the page link.


For each of the 11 features (what it is, what it is for, the story it tells, how to present it, and one line on every chart), see [docs/board/TOOL_AGENDA.md](docs/board/TOOL_AGENDA.md).

<!-- TOOL-AGENDA:END -->
