"""Post-hoc teaching exercise. Preserve the original sample and all fixed rules."""

import argparse
from .engine import FACTORS, SEED, archive, check
from .run import ROOT, encode, evaluate

# Take every one of the next 200 seeds, without screening results.
SEEDS = range(SEED + 1, SEED + 201)


def replicate(seed):
    rows = archive(seed)
    check(rows)
    run = evaluate(rows, "final")
    b = run["summary"]
    return dict(
        seed=seed,
        rate=b["rate"],
        drawdown=b["drawdown"],
        halted=b["halted"],
        trades=b["count"],
        hits=b["hits"],
        double=run["experiments"][-1]["rate"],
        muted=[r["rate"] for r in run["experiments"][: len(FACTORS)]],
        hold=run["daily"][-1]["benchmark"] / 10000 - 1,
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    args = parser.parse_args()
    output = ROOT / "replications.json"
    payload = encode([replicate(s) for s in SEEDS])
    if args.check:
        if payload != output.read_bytes():
            raise SystemExit("Replication mismatch")
    else:
        output.write_bytes(payload)
    print(f"{len(SEEDS)} synthetic replications, {SEEDS.start} to {SEEDS.stop - 1}")
