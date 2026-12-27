"""Check the release artifacts independently of the chart and reporting code."""

import json
import unittest
from pathlib import Path
from study.engine import SEED, FACTORS, PERIODS
from study.replications import replicate

PUBLIC = Path(__file__).resolve().parents[1] / "public"


def read(name):
    return json.loads((PUBLIC / f"{name}.json").read_text(encoding="utf8"))


class EvidenceTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.runs = [read(name) for name in PERIODS]
        cls.extra = read("replications")

    def test_sample_boundaries(self):
        dates = set()
        for run in self.runs:
            self.assertEqual(run["seed"], SEED)
            self.assertEqual(run["daily"][0]["value"], 10000)
            for day in run["daily"]:
                self.assertNotIn(day["date"], dates)
                dates.add(day["date"])
            self.assertEqual(run["daily"][-1]["value"], run["daily"][-1]["cash"])

    def test_all_trace_balances(self):
        for run in self.runs:
            rows = {r["date"]: r for r in run["daily"]}
            for t in run["trades"]:
                a, b = rows[t["entry"]], rows[t["exit"]]
                self.assertEqual((a["fill"], b["fill"]), ("BUY", "SELL"))
                self.assertEqual(a["qty"], b["qty"])
                net = (b["close"] - a["close"]) * a["qty"] - a["fee"] - b["fee"]
                self.assertAlmostEqual(net, t["net"], places=6)
                self.assertAlmostEqual(
                    net / (a["qty"] * a["close"] + a["fee"]), t["pct"], places=7
                )

    def test_period_reconciliation(self):
        for run in self.runs:
            cash = 10000
            for m in run["months"]:
                last = next(
                    d
                    for d in reversed(run["daily"])
                    if d["date"].startswith(m["month"])
                )
                self.assertAlmostEqual(last["value"] - cash, m["net"], places=6)
                self.assertAlmostEqual(last["value"] / cash - 1, m["rate"], places=7)
                cash = last["value"]
            self.assertAlmostEqual(cash - 10000, run["summary"]["net"], places=6)

    def test_vote_experiment(self):
        run = read("final")
        day = next(r for r in run["daily"] if r["date"] == "2025-12-04")
        self.assertEqual(day["action"], "BUY")
        self.assertEqual(day["alternatives"][0], "STAY OUT")
        self.assertEqual(day["alternatives"][4], "BUY")

    def test_complete_seed_range(self):
        self.assertEqual(
            [r["seed"] for r in self.extra], list(range(SEED + 1, SEED + 201))
        )
        self.assertTrue(all(len(r["muted"]) == len(FACTORS) for r in self.extra))

    def test_generator_replays_original(self):
        run = read("final")
        example = replicate(SEED)
        self.assertAlmostEqual(run["summary"]["rate"], example["rate"], 8)
        for j, r in enumerate(run["experiments"][:5]):
            self.assertAlmostEqual(r["rate"], example["muted"][j], 8)

    def test_published_counts(self):
        self.assertEqual(sum(r["halted"] for r in self.extra), 48)
        self.assertEqual(sum(r["rate"] > 0 for r in self.extra), 147)
        self.assertEqual(sum(r["double"] > 0 for r in self.extra), 118)
        self.assertEqual(sum(r["rate"] > 0 >= r["double"] for r in self.extra), 29)
