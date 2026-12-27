import unittest
from study.engine import archive, check, observe, replay, CAPITAL, verdict
from study.run import evaluate


class TestStudy(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tape = archive()
        cls.bars = [observe(cls.tape, i) for i in range(55, 790)]
        cls.sample = replay(cls.bars)

    def test_calendar(self):
        check(self.tape)
        with self.assertRaises(ValueError):
            check(self.tape[:4] + self.tape[5:])

    def test_causality(self):
        truncated = self.tape[:150]
        self.assertEqual(observe(truncated, 149), observe(self.tape, 149))
        changed = [dict(b) for b in self.bars]
        changed[300]["close"] = 1
        self.assertEqual(replay(changed)["log"][:300], self.sample["log"][:300])

    def test_flat(self):
        row = dict(high=100, low=100, close=100, volume=50)
        self.assertEqual(observe([row] * 50, 49)["votes"], [0] * 5)
        self.assertRaises(ValueError, observe, [row], 0)

    def test_reconciliation(self):
        run = self.sample
        self.assertAlmostEqual(
            sum(x["net"] for x in run["trades"]), run["summary"]["net"]
        )
        self.assertAlmostEqual(
            sum(x["net"] for x in run["months"]), run["summary"]["net"]
        )
        self.assertAlmostEqual(
            sum(x["fee"] for x in run["log"]), run["summary"]["fees"]
        )
        self.assertEqual(run["log"][-1]["units"], 0)
        for i, row in enumerate(run["log"]):
            if row["fill"] and not row["forced"]:
                self.assertGreater(i, 0)
                self.assertEqual(row["fill"], run["log"][i - 1]["action"])
            if row["action"] == "BUY":
                self.assertFalse(row["units"])
            if row["action"] == "SELL":
                self.assertGreater(row["units"], 0)

    def test_low_votes_and_halt(self):
        v = [1, 1, 1, 0, -1]
        self.assertEqual(verdict(v, False, False, 0, 0, False, False)[0], "BUY")
        self.assertEqual(verdict(v, False, True, 0, 0, False, False)[0], "STAY OUT")
        self.assertEqual(verdict(v, True, True, -0.03, 12, False, False)[0], "SELL")
        self.assertEqual(verdict(v, True, False, 0, 10, False, False)[0], "SELL")

    def test_manual_example(self):
        days = [
            dict(d, close=p, votes=[1, 1, 1, 0, -1])
            for d, p in zip(self.bars, [101, 100, 110])
        ]
        result = replay(days)
        self.assertEqual(result["log"][0]["alternatives"][0], "STAY OUT")
        self.assertEqual(result["log"][1]["fill"], "BUY")
        self.assertTrue(result["log"][2]["forced"])
        self.assertAlmostEqual(
            result["summary"]["net"], 2500 / 1.0005 * 1.1 * 0.9995 - 2500
        )
        self.assertEqual(replay(days, 0)["summary"]["count"], 0)
        self.assertEqual(replay(days, 0)["summary"]["worst"], None)

    def test_gap_and_halt(self):
        days = [
            dict(d, close=p, votes=[1, 1, 1, 0, 0])
            for d, p in zip(self.bars, [100, 100, 70, 60, 61, 62])
        ]
        run = replay(days)
        self.assertTrue(run["summary"]["halted"])
        self.assertTrue(run["log"][2]["halted"])
        self.assertEqual(run["log"][3]["fill"], "SELL")
        self.assertEqual(run["summary"]["count"], 1)
        self.assertEqual(run["summary"]["breaches"], 1)

    def test_independent_comparisons(self):
        result = evaluate(self.tape, "validation")
        self.assertEqual(len(result["experiments"]), 6)
        self.assertEqual(len(result["months"]), 24)
        self.assertEqual(result["daily"][0]["value"], CAPITAL)
        self.assertTrue(
            all(len(r["curve"]) == len(result["daily"]) for r in result["experiments"])
        )
