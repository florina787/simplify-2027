# Leadership Story

The Leadership Story is a guided presentation over the **existing** Simplify 2027 platform. It adds no analytical capability and no API. Each chapter puts a short narration bar above real platform pages. The pages share the same scenario state and the same engine as **Explore the Platform**.

Open it from the front page (**Begin the Leadership Story**), from the sidebar (**Leadership Story**), or directly at `#story`.

## Chapter order

| # | Chapter | Question leadership asks | Screens (real pages) |
|---|---|---|---|
| 01 | The Decision in Front of Us | What has the board asked for, and what must we decide? | Executive Brief |
| 02 | Establish the Facts | What is researched, given, derived, modelled, assumed, unresolved? | Provenance Summary, Evidence & Research, Data Map, Pipeline & Data Quality, Data Observatory, Hypothesis Tests, Data & ML (calibration) |
| 03 | Understand the Organisation | Where do layers, spans and manager cost come from today? | Workforce EDA, Workforce & Org, Digital Twin (current → future), Org Design Studio |
| 04 | Explore Possible Futures | What happens if we change an assumption? | Live Assumption Change, Optimisation Lab, What-if, Decision Simulator, Live Change, Scenario Compare, Exceptions |
| 05 | Five Strategies and Their Trade-offs | What does each option cost and buy? | Strategy Trade-offs, Strategy Frontier, Scenario Compare, War Room, Executive Challenger |
| 06 | Follow the Money | How much is cash, when, how certain? | Money Explained, Financial Impact |
| 07 | Understand the Human Impact | How many people are affected, and how? | Workforce Flows, People Impact, Workforce & Org |
| 08 | Challenge the Plan Before Approval | What could stop it; what must be approved? | Approvals & Delay Test, Risk & Controls, Transformation Roadmap, Exceptions, New Info |
| 09 | Ask the Decision System | Can we question the numbers directly? | Decision Copilot, Executive Copilot, Executive Challenger |
| 10 | Make and Record the Decision | What is proposed, on what conditions, owned by whom? | Decision Summary, Leadership Session, Transformation Roadmap |
| 11 | Can We Trust the System? | Is it reproducible, tested, honest about limits? | System Observatory, Capability Map, Platform Roadmap |

## What each chapter shows

1. **Question.** What leadership is asking.
2. **Why it matters.** A short explanation, labelled EXPLANATION.
3. **Calculates or displays, what it means, and what follows.** These sit behind an expandable detail, together with a recording of the screen in use from `app/static/media/`.
4. **Live engine output.** Three to five figures read from the active engine run. Each figure is labelled CALCULATED (engine), ASSUMPTION (input) or JUDGEMENT (the decision record). Underlined figures open the existing fact page.
5. **Screens.** The real pages for the chapter.

## Presentation routes

The routes use the same screens and the same state. Select one in **Chapters** (or press C).

- **Boardroom, about 7 minutes:** mandate → current organisation → five strategies → one live assumption change → financial and workforce consequences → risk and approvals → decision record.
- **Executive working session, about 20 minutes:** chapters 2–10.
- **Technical architecture, about 15 minutes:** data ingestion → data quality → synthetic calibration → optimisation engine → finance and workforce models → evidence-grounded Copilot → governance → observability.
- **Full Leadership Story:** all 11 chapters.

## Live scenario storytelling

Every scenario run goes through the existing `runScenario`, a full `/api/run`. Each run emits a change summary that compares the new engine output with the previous one:

- inputs: the previous and new value;
- improved, deteriorated and changed-without-direction metrics;
- mandate status changes;
- new or cleared risk flags;
- approvals that are newly required or no longer needed.

The approvals list is a rule-based reading of existing engine outputs (conditional mandates, active exceptions, WARN and consultation flags, counsel-review risks, critical-path buffer). It is not a governance determination. A metric the engine does not return is shown as UNAVAILABLE.

## Controls

- ← and →: previous and next step.
- 1–9: screens within a chapter.
- C: the chapters panel.
- Esc: close the panel.
- ⛶: full-screen presentation.
- **Explore platform ↗**: opens the current screen in Explore mode. A **Resume story** pill brings you back.

Reduced motion (the operating-system setting or the header switch) disables the slide transitions and chart entrances.
