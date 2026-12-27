"""Deterministic classroom experiment on a fixed, fictional daily tape."""

from datetime import date, timedelta
from math import exp, sin
from statistics import median
from random import Random

SEED = 27122026
CAPITAL, SIZE, COST = 10000.0, 0.25, 0.0005
STOP, HALT, TARGET, MAX_AGE = 0.02, 0.05, 0.005, 10
FACTORS = ["Trend", "Momentum", "Volume", "Close location", "Recovery"]
PERIODS = {
    "development": (2016, 2020),
    "validation": (2021, 2022),
    "final": (2023, 2025),
}


def archive(seed=SEED):
    """One synthetic equity, weekdays including holidays. No downloaded observations."""
    rng = Random(seed)
    price = 100.0
    rows = []
    day = date(2015, 8, 3)
    while day.year <= 2025:
        if day.weekday() < 5:
            t = len(rows)
            sigma = 0.009 + 0.003 * sin(t / 35)
            start = price * exp(0.38 * sigma * rng.gauss(0, 1))
            shock = rng.gauss(0, 1)
            change = 0.00022 + 0.0016 * sin(t / 53) + shock * sigma
            price = start * exp(change)
            high = max(start, price) * (1 + sigma * rng.random())
            low = min(start, price) * (1 - sigma * rng.random())
            vol = round(600000 * (1 + 0.32 * abs(shock) + rng.random()))
            rows.append(
                dict(
                    date=day.isoformat(),
                    open=round(start, 4),
                    high=round(high, 4),
                    low=round(low, 4),
                    close=round(price, 4),
                    volume=vol,
                )
            )
        day += timedelta(days=1)
    return rows


def check(rows):
    prior = None
    for row in rows:
        d = date.fromisoformat(row["date"])
        if prior and (d - prior).days != (3 if prior.weekday() == 4 else 1):
            raise ValueError("Duplicate, unsorted or missing fictional session")
        if d.weekday() >= 5 or not (
            0
            < row["low"]
            <= min(row["open"], row["close"])
            <= max(row["open"], row["close"])
            <= row["high"]
            < float("inf")
            and 0 < row["volume"] < float("inf")
        ):
            raise ValueError("Invalid synthetic observation")
        prior = d


def observe(rows, i):
    """Use only completed observations through i. Recovery excludes today's declines."""
    if i < 49:
        raise ValueError("Insufficient history")
    history = rows[i - 49 : i + 1]
    c = [r["close"] for r in history]
    r = history[-1]
    trend = c[-1] / (sum(c) / 50) - 1
    mom = c[-1] / c[-6] - 1
    activity = r["volume"] / median(a["volume"] for a in history[-21:-1])
    span = r["high"] - r["low"]
    location = (r["close"] - r["low"]) / span if span else 0.5
    declines = [j for j in range(-21, -1) if c[j] < c[j - 1]]
    recovered = sum(c[j + 1] >= c[j - 1] for j in declines)
    ratio = recovered / len(declines) if len(declines) >= 5 else 0.5

    def sign(x):
        return int(x > 0) - int(x < 0)

    votes = [
        sign(trend),
        sign(mom),
        sign(c[-1] - c[-2]) if activity > 1 else 0,
        int(location > 0.75) - int(location < 0.25),
        int(ratio >= 0.6) - int(ratio <= 0.4),
    ]
    labels = [
        f"{trend:+.2%} vs 50-day mean",
        f"{mom:+.2%} in 5 sessions",
        f"{activity:.2f}× median · {c[-1]/c[-2]-1:+.2%} day",
        f"{location:.1%} of daily range" if span else "Flat range",
        f"{recovered} of {len(declines)} dips reversed",
    ]
    return dict(**r, votes=votes, labels=labels)


def verdict(votes, holding, halted, pnl, age, last, penultimate):
    up, down = votes.count(1), votes.count(-1)
    if last:
        return "STAY OUT", "End of sample. The account is closed."
    if halted:
        return (
            "SELL" if holding else "STAY OUT"
        ), "Account drawdown reached 5%. Further entries are blocked."
    if holding:
        if pnl <= -STOP:
            return "SELL", "Position loss reached the 2% trigger after costs."
        if age >= MAX_AGE:
            return "SELL", "The position has reached its 10-session time limit."
        if down >= 3:
            return "SELL", f"{down} factors oppose. The exit threshold is three."
        return "HOLD", f"{down} opposing votes. The open position has no exit trigger."
    if penultimate:
        return "STAY OUT", "No entries on the final close."
    if up >= 3:
        return (
            "BUY",
            f"{up} factors support entry. Three votes are required while in cash.",
        )
    return "STAY OUT", f"Only {up} of 5 votes support entry. Three are required."


def replay(observations, mute=-1, cost=COST):
    """Settle yesterday's intent first. Sell at the final close by prior agreement."""
    cash = high = CAPITAL
    units = basis = fees = 0.0
    start = 0
    halted = False
    pending = None
    log, trades = [], []
    for i, bar in enumerate(observations):
        p = bar["close"]
        last = i == len(observations) - 1
        fee, fill, amount, result, qty = 0.0, "", 0.0, None, 0.0
        forced = bool(last and units and pending != "SELL")
        if units and (pending == "SELL" or last):
            amount = units * p
            fee = amount * cost
            cash += amount - fee
            result = amount - fee - basis
            trades.append(
                dict(
                    entry=observations[start]["date"],
                    exit=bar["date"],
                    net=result,
                    pct=result / basis,
                    duration=i - start,
                    reason="Period close" if forced else log[-1]["reason"],
                )
            )
            fill, qty, units = "SELL", units, 0.0
        elif pending == "BUY" and not last:
            start = i
            basis = cash * SIZE
            amount = basis / (1 + cost)
            fee = basis - amount
            units = amount / p
            cash -= basis
            fill, qty = "BUY", units
        fees += fee
        value = cash + units * p
        high = max(high, value)
        dd = value / high - 1
        halted = halted or dd <= -HALT
        pnl = units * p * (1 - cost) / basis - 1 if units else 0.0
        votes = bar["votes"].copy()
        if mute >= 0:
            votes[mute] = 0

        def decide(v):
            return verdict(
                v, bool(units), halted, pnl, i - start, last, i == len(observations) - 2
            )

        action, reason = decide(votes)
        alternatives = (
            [decide(votes[:j] + [0] + votes[j + 1 :])[0] for j in range(5)]
            if mute < 0
            else []
        )
        log.append(
            dict(
                date=bar["date"],
                action=action,
                reason=reason,
                value=value,
                drawdown=dd,
                cash=cash,
                units=units,
                fee=fee,
                fill=fill,
                forced=forced,
                qty=qty,
                net=result,
                halted=halted,
                alternatives=alternatives,
            )
        )
        pending = action
    months = []
    initial = CAPITAL
    for i, row in enumerate(log):
        if i == len(log) - 1 or row["date"][:7] != log[i + 1]["date"][:7]:
            ret = row["value"] / initial - 1
            months.append(
                dict(
                    month=row["date"][:7],
                    net=row["value"] - initial,
                    rate=ret,
                    met=ret >= TARGET,
                )
            )
            initial = row["value"]
    summary = dict(
        net=cash - CAPITAL,
        rate=cash / CAPITAL - 1,
        drawdown=min(d["drawdown"] for d in log),
        count=len(trades),
        fees=fees,
        wins=sum(t["net"] > 0 for t in trades),
        worst=min((t["pct"] for t in trades), default=None),
        halted=halted,
        breaches=sum(t["pct"] < -STOP for t in trades),
        hits=sum(m["met"] for m in months),
    )
    return dict(log=log, trades=trades, months=months, summary=summary)
