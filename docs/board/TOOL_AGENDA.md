# Simplify 2027: what the decision tool is for

**The agenda, the three foundations that make it trustworthy, and the 11 features: what each one is, the story it tells, and what every chart is for**

_Independent case study prototype · Synthetic employees, public information only · Not legal advice · Numbers are the reference scenario (option C) as of 11 December 2026_

## The agenda in one page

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

## Why the answers can be trusted: three foundations

A decision tool is only as good as what it is fed and how it calculates. No fact base is perfect, and this one does not pretend to be. What it does is label everything, so nobody has to guess which numbers are solid and which are estimates. Three registers do that work, and a fourth check proves the simulated bank looks like the real one.

| Foundation | What it holds | Why it matters in the room |
|---|---|---|
| **Fact base** | 36 public facts, each with source and page. 28 verified, 1 secondary, 7 unresolved (U01–U07) and marked as such. | When someone asks “where did that come from?”, the answer is a document and a page, not an opinion. |
| **Assumption register** | 61 assumptions: 24 Given by the case, 26 Assumed, 6 Derived, 5 Researched. Each has a value, a range and an owner. | Anyone can change an assumption and see the result move. Nothing is hidden inside the model. |
| **Calculation registry** | 30 calculations (finance 11, organisation 5, AI 4, data quality 3, machine learning 3, fairness 2, people 2), each with its formula, its code function and its test. | Every number on a chart carries the calculation id that produced it, so any figure can be traced and re-run. |
| **Calibration** | 19 of 19 targets within tolerance: the synthetic bank matches the public headcount, segment mix and pay facts. | It shows the simulated bank is a fair stand-in for the real one before we use it to answer anything. |

Two more rules keep the tool from drifting. **One engine is the numerical authority**: every page, the Copilot and the documents read the same deterministic engine, with fixed seeds (2027 for the organisation, 7 for the 600 Monte Carlo runs), so the same question always gets the same number. **The language model only rewords**: it never calculates, invents a value or overrides the engine. The test suite (128 tests) checks both rules.

## How the 11 features tell one story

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

## 1. Data Science Lab

Page: **Data Science Lab** (http://localhost:8027/#lab). Line: “Start from the data, not the conclusion.”

#### In plain words

- **What it is:** the laboratory where we look at the whole synthetic workforce of 194,369 people before making any decision.
- **What it is for:** to profile who works where, at which layer, with how many reports and at what cost, and to test our hunches with data.
- **The story it tells:** the bank is deep (up to 16 layers, 69% below layer 7) and narrow (average span 6.35), and manager cost is concentrated in some units.
- **The insight:** flattening is not one cut. Some units can flatten easily; others, such as IRM and CIB, hit limits that need an exception.
- **What it adds to the research:** it is the people-analytics base. It tests six hypotheses about cost, spans, depth, redeployment, attrition and AI before the plan is built.

#### How to present it

> **Say:** _Before anyone argues about the answer, here is the bank as the data shows it. Sixty-nine per cent of people sit below layer 7 today, and the average manager has six reports. Each hypothesis we tested is here, with the chart that answers it._

Walk the tabs left to right: Data Observatory, Pipeline & Governance, Workforce EDA, Hypothesis Tests, Optimisation Lab, Flattening Experiments, Decision Priorities, Experiment Registry. Spend most time on Workforce EDA and Hypothesis Tests.

#### Its charts

| Chart | What it tells us (one sentence) | Why we need it | How it moves the final decision |
|---|---|---|---|
| Data universe (3D) | Each planet is a data source, sized by its records and coloured by ingestion status. | To show at a glance what data the tool stands on. | Leadership sees the decision rests on named sources, not on a black box. |
| Source outcomes, rule checks, missing values | How many records passed the quality rules and which fields have gaps. | Bad data gives bad decisions. | Known data gaps are stated up front, so no one is surprised later. |
| 1 Workforce by business unit | How many people work in each unit. | To size each unit before cutting anything. | Shows where a change touches the most people. |
| 2 Managers vs individual contributors | The share of people who manage others. | Flattening works on the manager share. | Sets how many manager roles are in play. |
| 3 Layer distribution | How many people sit at each layer, with layer 7 marked. | This is mandate M1 in one picture. | Shows how much of the bank must move up to meet M1. |
| 4 Span of control | How many managers have 1, 2, 3 … direct reports. | This is mandates M2 and M3. | Shows how many managers are below 6 reports today. |
| 5 Compensation and outliers | Pay by person on a log scale, with outliers visible. | Manager cost (M4) depends on who is cut. | Explains why removing fewer, higher-cost roles can still meet 25%. |
| 6 Tenure | How long people have been in the bank. | Tenure affects severance and attrition. | Feeds the cost of exits and the voluntary leaver estimate. |
| 7 Manager-cost concentration | What share of manager cost sits with what share of managers. | Shows whether cost is concentrated. | Points the plan at where the money is, not just the headcount. |
| 8 Unit comparison: span vs manager cost | Each unit by average span and manager cost. | Finds the units that are both narrow and expensive. | Those units are where flattening pays off first. |
| 9 Employee → manager network (sample) | A sample of reporting lines as a network. | Makes the hierarchy visible and real. | Shows how deep chains of command are in practice. |
| 10 Reporting hierarchy: pay band by layer | Pay bands at each layer. | Checks that layers and pay line up. | Shows where layers can merge without breaking the pay structure. |
| 11 Correlation (Spearman) | Which workforce measures move together. | To spot links worth testing, not to claim cause. | Guides which hypotheses to test; it never proves a cause. |
| 12 Before vs after (default plan) | Layer counts today and after the default plan. | The first look at the end state. | Shows the mandate is reachable before the options are compared. |
| Hypothesis H1–H6 charts | H1 manager-cost bars, H2 span box plot, H3 depth vs manager share, H4 role-similarity heatmap, H5 manager attrition vs expected leavers, H6 AI task-time shares. | Each hypothesis gets one chart and a plain verdict. | Turns opinions into tested statements before the plan is built. |
| Optimisation Lab: IRM span cap and managers kept by unit | How a span cap in IRM forces higher spans elsewhere, and how many managers each unit keeps. | Shows the CRO exception has a cost elsewhere. | Frames the IRM exception as a trade-off leadership must approve. |
| Flattening Experiments (five stories) | Layers, people flows (Sankey), savings waterfall, NPV, AI cost per user and risk for five themes. | Tells the case as five short stories. | Prepares leadership for the strategy choice. |
| Decision Priorities donuts | How many decisions are “decide now”, “decide next” and “monitor”. | Not every decision is urgent. | Sets the order of the leadership agenda. |

## 2. Data pipeline (Data Map)

Page: **Data Map** (http://localhost:8027/#datamap). Line: “Every number has a lineage.”

#### In plain words

- **What it is:** a map of every data source the tool uses and the steps each one goes through.
- **What it is for:** to show where each number comes from: land the data, clean it, resolve it, check its quality, then feed the engine.
- **The story it tells:** the tool runs on a synthetic HR roster of 194,369 people, 21,381 contingent workers, six public HR datasets and a fact base of 36 cited facts.
- **The insight:** structured, semi-structured and unstructured data are kept apart and labelled; downloaded filings are optional local copies and show 0 until fetched.
- **What it adds to the research:** it makes the people-analytics work auditable. The public attrition datasets used for modelling are named, sized and separate from the synthetic bank.

#### How to present it

> **Say:** _Any figure you see today can be followed back to its source. Here is the source list, how big each one is, and why it matters to the decision._

#### Its charts

| Chart | What it tells us (one sentence) | Why we need it | How it moves the final decision |
|---|---|---|---|
| Records by source (log scale) | How many records each source holds, from 36 facts to 194,369 employees. | A log scale lets small and large sources sit on one chart. | Shows which sources carry the weight of the decision. |
| Pipeline (land → clean → resolve → check → engine → dashboard) | The steps every source passes through. | Proves data is checked before it is used. | Gives leadership confidence the numbers are processed the same way every time. |
| Why it matters (table) | For each source, what decision it supports. | Connects data to purpose. | Stops data being used for something it cannot support. |

## 3. Org Design Studio

Page: **Org Design Studio** (http://localhost:8027/#studio). Line: “Redraw the bank, layer by layer.”

#### In plain words

- **What it is:** the drawing board for the future organisation, per option and per unit.
- **What it is for:** to change span targets, layer caps and exceptions and watch the five mandates recalculate straight away.
- **The story it tells:** under option C the bank goes from up to 16 layers to 7, and from an average span of 6.35 to 8.08.
- **The insight:** the hierarchy can be flattened, but not evenly. 191 managers in IRM and CIB stay below 6 reports unless the Operating Committee approves an exception.
- **What it adds to the research:** it answers the flattening question directly: how the layers and spans change, unit by unit, and where displaced managers go.

#### How to present it

> **Say:** _This is the bank before and after. Watch the layers above 7 disappear. Now look at IRM: the CRO wants a lower span there for control reasons, and the studio shows what that costs everyone else._

#### Its charts

| Chart | What it tells us (one sentence) | Why we need it | How it moves the final decision |
|---|---|---|---|
| Before → after tiles | Headline layers, span, managers and cost today and after. | The one-glance summary. | Tells leadership whether the option meets the mandate. |
| Layer distribution | People at each layer today and after. | This is mandate M1. | Proves no one is left below layer 7. |
| Span of control | Managers by number of direct reports, today and after. | This is mandates M2 and M3. | Shows how many managers still sit below 6 and need a decision. |
| Where displaced managers go (Sankey) | Displaced managers flowing into redeployment or exit. | Removing a box is not the same as removing a person. | Shows how much of the change is absorbed by redeployment. |
| Units table with constraint status | Managers today and after per unit, and which constraints bind. | Shows where the plan is tight. | Points leadership to the units that need an exception or more time. |

## 4. Scenario Compare

Page: **Scenario Compare** (http://localhost:8027/#compare). Line: “Two futures, side by side.”

#### In plain words

- **What it is:** a side-by-side view of the options on the same scale.
- **What it is for:** to compare cost, people and mandate status without flicking between pages.
- **The story it tells:** option A earns the most (NPV $7.47bn) but has 6,126 involuntary exits; option B has the fewest exits (1,206) and the lowest NPV of the passing options ($5.65bn); C sits between.
- **The insight:** every option has a price. More money means more people leave; fewer exits means less money or more time.
- **What it adds to the research:** it puts people outcomes and financial outcomes on one page, which is the core of people analytics in a restructuring.

#### How to present it

> **Say:** _Same constraints, five answers. Read across: the option that saves the most is also the one where the most people leave. That is the trade-off you are being asked to make._

#### Its charts

| Chart | What it tells us (one sentence) | Why we need it | How it moves the final decision |
|---|---|---|---|
| Normalised trade-offs (radar) | Each option scored on each dimension, where 1 is the best of the five. | Shows strengths and weaknesses in one shape. | Helps leadership see which option is balanced and which is extreme. |
| Money and people, side by side (bars) | NPV next to involuntary exits for each option. | Puts the two things that matter most next to each other. | Makes the price of each option visible. |
| Full comparison (table) | Every measure for every option. | For anyone who wants the detail. | Lets finance, HR and risk check their own number. |

## 5. Strategy Frontier

Page: **Strategy Frontier** (http://localhost:8027/#strategy). Line: “Five strategies. No automatic winner.”

#### In plain words

- **What it is:** the five strategies (radical, people-first, differentiated, AI-led, phased) placed on one frontier of value, people, risk and time.
- **What it is for:** to let leadership set its own weights and see how the ranking moves.
- **The story it tells:** with the default weights A scores 0.667, D 0.639, C 0.465, B 0.431. Option E fails the deadline (June 2028).
- **The insight:** the ranking depends on what leadership values. The tool never picks the winner; it shows the price of each choice, such as $0.53m of NPV per involuntary exit avoided by C against A.
- **What it adds to the research:** it links flattening strategy to its people cost and shows the six tensions between the mandates (for example the layer cap against the IRM span cap).

#### How to present it

> **Say:** _Move the weights. If you care most about money, A rises. If you care about people and control risk, C and B rise. The tool will not choose for you. It tells you exactly what each choice costs._

#### Its charts

| Chart | What it tells us (one sentence) | Why we need it | How it moves the final decision |
|---|---|---|---|
| Strategy frontier (3D) | Each option placed by NPV, involuntary exits and risk. | Shows which options are efficient and which are dominated. | Narrows the choice to options worth discussing. |
| Five mandates × five futures (grid) | PASS, CONDITIONAL or FAIL for every mandate in every option. | An option that fails a mandate is not a real option. | Removes E (fails M5) and flags the conditional mandates. |
| Weights (sliders and heatmap) | How the ranking changes as leadership changes its priorities. | Makes the values behind the choice explicit. | The ranking is leadership’s, not the tool’s. |
| Six mandate tensions | Where meeting one mandate makes another harder. | Prevents surprises later. | Tells leadership which exceptions it will have to approve. |
| Waterfall | Savings build-up for the selected option. | Shows where the money comes from. | Checks the savings are made of real items. |
| Span distribution | Managers by direct reports for the selected option. | Checks M2 and M3. | Shows how many managers are left below 6. |
| People in motion (Sankey) | How people move: stay, new manager, redeployed, exit. | The human view of the option. | Shows the people cost of the chosen option. |
| Cumulative net cash | Cash over time for the selected option. | Shows when the option pays back. | Separates fast-paying options from slow ones. |

## 6. Financial Impact

Page: **Financial Impact** (http://localhost:8027/#finance). Line: “Savings only when they are real.”

#### In plain words

- **What it is:** the money view: savings, one-time costs, cash flow, NPV and its uncertainty.
- **What it is for:** to show what the plan really saves, what it costs to get there and when the savings start.
- **The story it tells:** option C saves $1.13bn a year in cash by December 2027, costs $426m once (severance $180m), nets $302m in 2027 and pays back in September 2027. NPV is $5.96bn, with a P10–P90 range of $5.28–6.18bn.
- **The insight:** freed-up capacity ($0.61bn of cost avoidance) is not cash and is kept apart. Savings appear only from their effective dates, and savings already in the 2027 plan are counted once.
- **What it adds to the research:** it tests M4 (manager cost down 25.1%, $1.69bn of $6.75bn) and shows which assumptions move the answer most.

#### How to present it

> **Say:** _One point one three billion a year of this is cash. The other point six one is capacity, and I keep it apart because capacity only becomes cash if someone decides not to backfill. Payback is September 2027._

#### Its charts

| Chart | What it tells us (one sentence) | Why we need it | How it moves the final decision |
|---|---|---|---|
| Savings bridge (waterfall) | The annual run-rate saving in December 2027, built item by item, against the one-time cost. | Shows what the savings are made of. | Lets the CFO challenge each item, not a single total. |
| Monthly cash flow and cumulative net | Money out and in each month, and when the running total turns positive. | Savings arrive over time, not on day one. | Shows payback in September 2027. |
| Monte Carlo (600 runs, seed 7) | The range of NPV when uncertain assumptions vary together. | A single number hides the risk. | Shows how sure we can be: P10 $5.28bn to P90 $6.18bn. |
| Tornado: NPV sensitivity | Which assumption moves NPV most: AI adoption ($1.30bn), discount rate ($1.28bn), roles ±20% ($0.90bn), manager pay ±10% ($0.56bn), a 3-month delay (−$0.46bn). | Shows where to focus checking. | Tells leadership which assumptions to watch and own. |
| Savings attribution ledger (table) | Which savings are already in the 2027 plan. | Answers the CFO concern about counting savings twice. | Makes sure the savings claimed are new. |
| Revenue scenario (bars) | A possible revenue effect, shown separately and excluded from the savings bridge. | Revenue is not profit and is uncertain. | Keeps the decision on cost, not on hoped-for revenue. |

## 7. Workforce & redeployment

Pages: **Teams** (http://localhost:8027/#teams) and its companion **People Impact** (http://localhost:8027/#people). Line: “Count the people, not just the boxes.”

#### In plain words

- **What it is:** the people view of the plan, unit by unit, shown as totals and never as recommendations about named individuals.
- **What it is for:** to count who is affected, how many managers are redeployed and how many exits remain.
- **The story it tells:** 6,901 manager roles go; 3,450 managers are redeployed; 3,451 leave (3,261 involuntary, 190 voluntary); 52,817 people get a new manager.
- **The insight:** about half of the displaced managers can be redeployed, but only if a redeployment office is funded for a 50% rate against 35% historically. Attrition of top-rated managers after the announcement is a real risk.
- **What it adds to the research:** it covers attrition and internal mobility, the two people levers that reduce involuntary exits, and makes the human cost visible next to the savings.

#### How to present it

> **Say:** _Fifty-two thousand people get a new manager. That is the number most plans forget. Behind the 6,901 roles, half the managers move into new jobs, and that only happens if we fund the redeployment office._

Use the synthetic employee view only to show what a change looks like for one simulated role: layer today and after, reports today and after, chain to the CEO. Say clearly that these are synthetic records.

#### Its charts

| Chart | What it tells us (one sentence) | Why we need it | How it moves the final decision |
|---|---|---|---|
| Unit orbit (cards per unit) | Headcount, managers before → after and span before → after for each unit, around the enterprise total. | Shows every unit at once. | Shows which units carry most of the change. |
| Synthetic employee view | What changes for one simulated role, from layer to manager to chain of command. | Makes the change concrete without using real people. | Helps leadership picture the experience of the change. |
| Layer pyramid (People Impact) | People at each layer, today against the future. | The hierarchy change in one shape. | Confirms M1 at people level. |
| Span distribution (People Impact) | Managers by number of direct reports, with lines at 6 and 8. | Shows M2 and M3 against the thresholds. | Shows what is left to fix. |
| Displaced managers flow (People Impact) | Where displaced managers go: redeployed or exit. | The human outcome of removing roles. | Sizes the redeployment effort. |
| Top-rated manager retention after restructuring (People Impact) | How many top-rated managers stay, month by month, after the announcement. | Good people leave first in a restructuring. | Argues for retention measures in the plan. |

## 8. Risk & Controls

Pages: **Risk & Controls** (http://localhost:8027/#radar), with the fairness screen and notice plan on **People Impact** (http://localhost:8027/#people). Line: “Fairness and law, checked early.”

#### In plain words

- **What it is:** the early-warning panel for everything that could stop or damage the plan.
- **What it is for:** to check fairness, legal notice duties, control concerns and the deadline before the plan is approved, not after.
- **The story it tells:** 2 of 9 fairness screens are flagged for counsel. No WARN sites are triggered, but 2,531 OWBPA disclosures and notices in India (501 exits) and the Philippines (83) are needed; the latest notice is due 2 October 2027.
- **The insight:** the deadline is the tightest risk. Exits end 6 December 2027, only 3.6 weeks of buffer, so M5 is CONDITIONAL.
- **What it adds to the research:** it tests the plan for adverse impact on groups and for control risk from wider spans, so the flattening is lawful and safe as well as cheaper.

#### How to present it

> **Say:** _Two of nine fairness screens are flagged. That is not a finding of discrimination. It is a flag for counsel to review before we approve. And the deadline: we finish with three and a half weeks to spare, which is not much._

#### Its charts

| Chart | What it tells us (one sentence) | Why we need it | How it moves the final decision |
|---|---|---|---|
| Transformation bottleneck radar | The worst severity on each risk dimension (1 low, 2 medium, 3 high). | One picture of where the plan is weakest. | Tells leadership which risks to deal with first. |
| Propagation network | How one root cause spreads to other risks; solid links are computed, dotted links are assumptions. | Risks are connected. | Shows that fixing one root cause can clear several risks. |
| Unit × category heatmap | Risk indicators for every unit and category. | Finds the units with the most exposure. | Targets controls at the right units. |
| Mitigation priority engine and simulator | Which mitigation helps most, and what happens when it is applied (the engine re-runs). | Turns risk into action. | Lets leadership test a fix before committing to it. |
| Completion forecast (Monte Carlo) | When the final exit wave ends at P10, P50 and P90, and the share of runs that miss the deadline. | M5 depends on assumed task durations. | Shows how likely the deadline is to slip. |
| Stress tests A–F | How the plan holds up under six bad-day scenarios. | Plans fail under pressure, not on average. | Shows which shocks break the plan. |
| AI adoption funnel | How many eligible staff are trained, actively use AI, have outputs accepted and turn released time into cash. | AI savings depend on adoption. | Warns against counting AI savings too early. |
| Early warning indicators | The signals to watch once the plan starts. | Risks change during delivery. | Gives leadership the triggers for stepping in. |
| Adverse-impact screen (table, People Impact) | Impact ratios and significance tests by group, with flags for counsel. | Fairness must be checked before decisions are made. | Flags the 2 screens counsel must review before approval. |
| Notice plan (People Impact) | Which notices are needed where, and by when. | Legal duties have dates. | Sets the latest date by which decisions must be final. |

## 9. Decision Copilot

Page: **Decision Copilot** (http://localhost:8027/#copilot). Line: “Ask in plain words. Get the evidence.”

#### In plain words

- **What it is:** a question box where anyone can ask about the plan in ordinary language.
- **What it is for:** to get a straight answer with the number, the evidence and the assumptions behind it, without needing to know where to click.
- **The story it tells:** every answer comes from the same engine as the dashboards: 112 catalogued questions mapped to 67 calculation functions, plus a glossary for terms such as NPV.
- **The insight:** it cannot make up numbers. Questions are routed to deterministic calculations; the optional language model only rewords the answer, and if it is off the Copilot still answers.
- **What it adds to the research:** it makes the analysis usable by leadership in the session, and it says “outside scope” instead of guessing when a question cannot be answered.

#### How to present it

> **Say:** _Ask it anything about the plan. Watch the answer: there is the number, there is the source, there is the assumption. If it does not know, it says so._

Its accuracy is measured, not claimed: on the last full run it answered 490 of 490 catalogue phrasings and 81 of 88 held-out phrasings it had never seen.

#### Its charts (drawn next to an answer when one helps; the same charts the engine draws elsewhere)

| Chart | What it tells us (one sentence) | Why we need it | How it moves the final decision |
|---|---|---|---|
| Savings bridge | The saving built item by item. | Answers “how much does it save?”. | Lets a question be checked against the parts. |
| Layer pyramid | People by layer, today and after. | Answers “how does the hierarchy change?”. | Shows M1 on demand. |
| Displaced managers: redeployment vs exit | How displaced managers split. | Answers “how many people leave?”. | Keeps the people cost in the conversation. |
| Reconciling the 14,000 | Why 25% of officers (14,092) is not the same as 25% of managers (7,557 of 30,228). | Clears up a common misunderstanding. | Stops the discussion running on the wrong number. |
| IRM: span cap vs layer limit | The conflict between the CRO span cap in IRM and the layer limit. | Explains the IRM exception. | Frames the decision the Operating Committee must make. |
| AI capacity vs cash conversion | How much AI-released capacity becomes cash. | Capacity is not cash. | Stops AI savings being over-counted. |
| NPV frontier (3D) | Options by NPV, involuntary exits and risk. | Answers “which option is best for…?”. | Shows the trade-off, not a winner. |
| Critical path | The tasks that decide when exits finish. | Answers “will it finish on time?”. | Shows what must not slip. |

## 10. Leadership Session

Page: **Leadership Session** (http://localhost:8027/#session). Line: “Decide together, on the record.”

#### In plain words

- **What it is:** a guided working session for the leadership team, with an agenda and a log.
- **What it is for:** to capture questions, challenges and decisions as they happen, so they can be reviewed later.
- **The story it tells:** each executive’s position (from the case’s fictional fact sheet) sits next to the stance the engine derives for each option, so disagreements are visible.
- **The insight:** the tool does not make consensus up. Where the CFO, CRO and business heads disagree, it shows the disagreement and the evidence on each side.
- **What it adds to the research:** it closes the loop: feedback from leadership is recorded, and any challenge can be sent straight to the Copilot for an evidence-based answer.

#### How to present it

> **Say:** _This is where you decide, and it goes on the record. Raise a challenge here and the tool answers it with evidence. Decisions stay with you._

#### What it shows (no charts, by design)

This page uses tables and a log, not charts. Decisions need words on the record, not pictures.

| Panel | What it tells us (one sentence) | Why we need it | How it moves the final decision |
|---|---|---|---|
| Agenda | The order of decisions for the session. | Keeps the session to time. | Makes sure urgent decisions are taken first. |
| Capture (log) | Questions, challenges and decisions with a time stamp. | Decisions must be traceable. | Leaves an audit trail of who decided what. |
| Positions | Each fictional executive’s stated position. | People start from different places. | Brings the real concerns into the room. |
| Stakeholder stance (engine-derived) | Whether each stakeholder would support, object to or have concerns about each option, with the reason. | Shows where resistance will come from. | Helps leadership choose an option it can carry. |
| Challenge the plan | Sends a challenge to the Copilot for an evidence-based answer. | Challenges deserve answers, not opinions. | Tests the plan in the room before it is approved. |

## 11. System Observatory

Page: **System Observatory** (http://localhost:8027/#observatory). Line: “Measured, never imagined.”

#### In plain words

- **What it is:** the health monitor of the tool itself.
- **What it is for:** to show how fast the tool answers, which models are available and whether the data pipeline is healthy, all from real measurements.
- **The story it tells:** each panel says whether its numbers are measured, probed or estimated; anything not available is shown as unavailable.
- **The insight:** a decision tool must be honest about itself as well as about the bank. It never shows a model as working unless it has checked.
- **What it adds to the research:** it gives the governance evidence for using analytics and AI in a people decision: what ran, how long it took and what it cost.

#### How to present it

> **Say:** _You have seen the answers. This page shows you can trust the machine that produced them: every number here is measured, and anything not available says so._

#### Its charts

| Chart | What it tells us (one sentence) | Why we need it | How it moves the final decision |
|---|---|---|---|
| Service dependency map | Which parts of the tool depend on which, and whether each one answered a live check. | A failure in one part can affect others. | Shows the tool is working before it is used to decide. |
| Copilot request journey (waterfall) | How long each step of the last Copilot answer took. | Shows where time goes. | Builds confidence that answers are computed, not canned. |
| Latency by route category | Response time for each kind of request, on a log scale. | A slow tool is not used in a meeting. | Confirms the tool is fast enough for a live session. |
| Stage latency percentiles | Typical and worst-case time for each step. | Averages hide slow cases. | Shows the worst case leadership could see. |
| Experiment executions (heatmap) | Which experiments ran, when, and with what result. | Shows the work was actually done. | Proves results come from real runs. |
| Cost: actual vs estimated (waterfall) | What running the tool costs against the estimate. | AI and computing have a cost. | Keeps the cost of the tool itself in view. |

## How it all comes together in the final decision

1. **The data** (Lab, Data Map) shows where the bank starts and proves the numbers are sourced and calibrated.
2. **The design** (Org Design Studio) shows the flattened bank and where it is tight.
3. **The choice** (Scenario Compare, Strategy Frontier) shows five options and the price of each, without picking one.
4. **The money** (Financial Impact) shows what is real cash, what is capacity and when each arrives.
5. **The people** (Workforce & redeployment) counts who is affected and how many can be redeployed.
6. **The risks** (Risk & Controls) flags fairness, notice and deadline issues before approval.
7. **The conversation** (Copilot, Leadership Session) lets leadership ask, challenge and decide on the record.
8. **The tool itself** (System Observatory) proves the machine is working and honest.

The decision itself stays with leadership. The tool’s job is to make sure that decision is taken with the right facts, a clear view of the trade-offs and nothing hidden.

#### What the tool will not do

- It will not choose a strategy for you.
- It will not recommend any person for exit or score any individual.
- It will not count capacity as cash or show savings before they are real.
- It will not invent a number, a source or a model result. Unresolved facts and unavailable services are shown as such.
