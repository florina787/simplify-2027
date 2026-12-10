"""Combine the QA campaigns into the four required deliverables' data files.

    python qa/build_qa_report.py            # reads qa/campaigns/*/ and writes qa/randomized_20_run_results.csv + _config.json

Every campaign is kept: the initial (pre-fix) campaign's rows are never overwritten by a later one.
The 'campaign' column says which campaign a row belongs to. The two markdown reports
(randomized_20_run_summary.md, randomized_20_run_failures.md) quote the tables this script prints.
"""
import csv
import glob
import json
import os
from collections import Counter

QA = os.path.dirname(os.path.abspath(__file__))
ORDER = ["initial", "postfix"]


def main():
    camps = sorted(glob.glob(os.path.join(QA, "campaigns", "*", "results.csv")),
                   key=lambda p: (ORDER.index(os.path.basename(os.path.dirname(p))) if os.path.basename(os.path.dirname(p)) in ORDER else 99, p))
    rows, configs = [], {}
    for p in camps:
        label = os.path.basename(os.path.dirname(p))
        rows += list(csv.DictReader(open(p)))
        d = os.path.dirname(p)
        configs[label] = dict(config=json.load(open(os.path.join(d, "config.json"))),
                              isolation=json.load(open(os.path.join(d, "isolation.json"))))
    fields = ["campaign", "run_id", "seed", "scenario_id", "test_timestamp", "features_tested", "input_hash", "scenario_hash",
              "execution_status", "api_status", "calculation_status", "copilot_status", "visualization_status", "persistence_status",
              "export_status", "duration_seconds", "defect_count", "failure_details", "notes"]
    with open(os.path.join(QA, "randomized_20_run_results.csv"), "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=fields, extrasaction="ignore"); w.writeheader(); w.writerows(rows)
    json.dump(configs, open(os.path.join(QA, "randomized_20_run_config.json"), "w"), indent=1)
    for label in configs:
        rs = [r for r in rows if r["campaign"] == label]
        c = Counter(r["execution_status"] for r in rs)
        print(f"\n## {label}: {len(rs)} runs  Pass {c['Pass']}  Fail {c['Fail']}  Blocked {c['Blocked']}  "
              f"defect observations {sum(int(r['defect_count']) for r in rs)}  total time {sum(float(r['duration_seconds']) for r in rs) / 60:.1f} min")
        print("| Run | Seed | Status | API | Calc | Copilot | Visual | Persist | Export | Defects | Seconds |")
        print("|---|---|---|---|---|---|---|---|---|---|---|")
        for r in rs:
            print(f"| {r['run_id']} | {r['seed']} | {r['execution_status']} | {r['api_status']} | {r['calculation_status']} | {r['copilot_status']} | "
                  f"{r['visualization_status']} | {r['persistence_status']} | {r['export_status']} | {r['defect_count']} | {r['duration_seconds']} |")
        feats = Counter(f for r in rs for f in r["features_tested"].split(";") if f)
        print("\nfeature exercise counts:", dict(sorted(feats.items())))
        print("isolation:", configs[label]["isolation"])


if __name__ == "__main__":
    main()
