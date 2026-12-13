# Demo runbook

## Start

```bash
pip install -r requirements.txt
python -m uvicorn app.api:app --port 8027
```

Open `http://localhost:8027/`, then choose **Begin the Leadership Story**, or go straight to `http://localhost:8027/#story/board/1`.

## Before the audience arrives (2 minutes)

1. Open `#story/full/1` and wait for the live chips to fill. The first engine run warms the cache in about 5 seconds.
2. Open `#story/full/5` once. It runs the five options through the engine, so it is slower the first time; the results are reused afterwards.
3. Reset the scenario: open **Live Assumption Change** and choose **Reset to the proposal**.
4. Optional: press ⛶ for full screen.

## Boardroom route, about 7 minutes (`#story/board/1`)

| Step | Say | Do |
|---|---|---|
| 1 Mandate | Read the headline sentence. It is computed from the baseline. | Point at M1–M5 and the days remaining. |
| 2 Organisation | "16 layers today; layer 7 is the limit." | Screen 2: Digital Twin → **Transform to future**. |
| 3 Strategies | "The model's top score is A; the proposal is C. Here is the price." | Show the price per avoided involuntary exit and the weighting table. |
| 4 Live change | "Let's change one assumption." | Move **Redeployment rate** to 70% → **Recalculate**. Read Improved and Deteriorated. |
| 5 Consequences | Cash versus avoidance versus capacity; displaced roles reconcile. | Screen 1: Money Explained; screen 2: Workforce Flows. |
| 6 Risk | "These approvals are needed before notices; a 4-week approval delay breaks the deadline." | Show the delay table. |
| 7 Decision | "PROPOSED, not approved. Here are the conditions, owners and fallback." | **Download decision summary**, then open Leadership Session. |

Afterwards, reset the scenario (step 4, **Reset to the proposal**) so the next audience starts from the reference.

## If something fails

- A chip shows UNAVAILABLE: the engine did not answer. Reload; nothing is fabricated in its place.
- The 3D twin doesn't render (no WebGL): the 2D heatmap beside it shows the same data.
- The Copilot is in template mode: the answers are deterministic and cited, and no model phrasing is used.
