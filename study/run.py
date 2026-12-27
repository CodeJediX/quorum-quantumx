"""Regenerate evidence from the frozen settings, or verify the published outputs."""

import argparse
import hashlib
import json
from pathlib import Path
from .engine import (
    archive,
    check,
    observe,
    replay,
    FACTORS,
    CAPITAL,
    PERIODS,
    COST,
    SEED,
)

ROOT = Path(__file__).resolve().parents[1] / "public"


def normalize(x):
    if isinstance(x, float):
        return round(x, 10)
    if isinstance(x, list):
        return list(map(normalize, x))
    if isinstance(x, dict):
        return {k: normalize(v) for k, v in x.items()}
    return x


def encode(data):
    return json.dumps(
        normalize(data), separators=(",", ":"), ensure_ascii=False
    ).encode()


def evaluate(tape, period):
    low, high = PERIODS[period]
    bars = [
        observe(tape, i)
        for i, row in enumerate(tape)
        if low <= int(row["date"][:4]) <= high
    ]
    base = replay(bars)
    experiments = []
    for j, label in enumerate(FACTORS + ["Double cost"]):
        trial = replay(bars, j) if j < 5 else replay(bars, cost=COST * 2)
        experiments.append(
            dict(
                name=label,
                **trial["summary"],
                changed=sum(
                    a["action"] != b["action"]
                    for a, b in zip(base["log"], trial["log"])
                ),
                curve=[round(r["value"], 4) for r in trial["log"]],
            )
        )
    buy_hold = [CAPITAL / (1 + COST) * bar["close"] / bars[0]["close"] for bar in bars]
    buy_hold[-1] *= 1 - COST
    daily = [
        dict(**bar) | record | {"benchmark": value}
        for bar, record, value in zip(bars, base.pop("log"), buy_hold)
    ]
    return dict(
        period=period,
        seed=SEED,
        dataset=hashlib.sha256(encode(tape)).hexdigest(),
        daily=daily,
        experiments=experiments,
        **base,
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    parser.add_argument("--period", choices=PERIODS)
    args = parser.parse_args()
    tape = archive()
    check(tape)
    for name in [args.period] if args.period else PERIODS:
        result = evaluate(tape, name)
        dest = ROOT / f"{name}.json"
        data = encode(result)
        if args.check:
            if data != dest.read_bytes():
                raise SystemExit(f"Mismatch: {name}")
        else:
            dest.write_bytes(data)
        print(name, normalize(result["summary"]))
