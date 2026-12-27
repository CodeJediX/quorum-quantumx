"""Create the final study handouts. Requires reportlab. Text describes the frozen run."""

import json
from pathlib import Path
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.colors import HexColor
from reportlab.lib.utils import simpleSplit

OUT = Path(__file__).resolve().parents[1] / "public"
s = json.loads((OUT / "final.json").read_text(encoding="utf8"))
base = s["summary"]
ink, dim, purple, pale, teal = "#171828", "#494e65", "#6140bf", "#efedf9", "#087255"
H = 842
W = 595
B = "Helvetica-Bold"
R = "Helvetica"


def start(name):
    global pdf
    pdf = Canvas(str(OUT / (name + ".pdf")), pagesize=(W, H), invariant=1)
    pdf.setTitle("QUORUM | " + name.title())
    pdf.setAuthor("QuantumX")


def rect(x, y, w, h, color):
    pdf.setFillColor(HexColor(color))
    pdf.rect(x, H - y - h, w, h, fill=1, stroke=0)


def text(x, y, label, size=10, font=R, color=ink, right=False):
    pdf.setFont(font, size)
    pdf.setFillColor(HexColor(color))
    (pdf.drawRightString if right else pdf.drawString)(x, H - y, str(label))


def head(title, kind, number):
    rect(0, 0, W, 65, ink)
    text(38, 39, "QUORUM   /   QUANTUMX", 13, B, "#d7ccff")
    text(557, 39, kind, 10, B, "#ffffff", True)
    text(38, 109, title, 24, B)
    rect(38, 800, 519, 1, pale)
    text(38, 820, "FICTIONAL STOCK   /   EDUCATIONAL SIMULATION ONLY", 8, B, dim)
    text(557, 820, number, 9, B, purple, True)


def section(y, label):
    text(38, y, label, 13, B, purple)


def para(y, copy, sz=10.6, spacing=14.6):
    for line in simpleSplit(copy, R, sz, 518):
        text(38, y, line, sz, R, dim)
        y += spacing
    return y


def table(y, labels, rows, cols, height=22, sz=9.5):
    for i, row in enumerate([labels] + rows):
        rect(38, y, 519, height, ink if i == 0 else pale if i % 2 else "#f8f8fb")
        for j, item in enumerate(row):
            text(
                cols[j],
                y + height / 2 + 3,
                item,
                sz,
                B if not i or not j else R,
                "#ffffff" if not i else ink,
                j > 0,
            )
        y += height
    return y


def pct(x):
    return f"{x:+.2%}"


start("report")
head("What did the five votes add?", "FINAL TEST    /    2023 - 2025", "01   /   04")
para(
    137,
    "Lumen Systems is a fictional equity. This study used 783 simulated weekdays. The five-vote account ended above cash and below buy and hold. Doubling assumed costs erased its gain.",
)
for j, (title, value) in enumerate(
    [
        ("NET RETURN", pct(base["rate"])),
        ("NET UNITS", f"{base['net']:.2f}"),
        ("WINS", f"{base['wins']} / {base['count']}"),
        ("WORST DRAWDOWN", pct(base["drawdown"])),
    ]
):
    x = 38 + 131 * j
    rect(x, 181, 126, 58, pale)
    text(x + 9, 200, title, 8, B, dim)
    text(x + 9, 224, value, 16, B)
section(269, "Account value after costs")
text(39, 289, "QUORUM", 9, B, purple)
text(111, 289, "BUY AND HOLD", 9, B, teal)
text(546, 289, "UNITS", 8, B, dim, True)
series = [[r[k] for r in s["daily"]] for k in ["value", "benchmark"]]
low = min(map(min, series)) - 100
high = max(map(max, series)) + 100
for f in [0, 0.25, 0.5, 0.75, 1]:
    rect(40, 310 + f * 142, 458, 0.7, "#dfe2ed")
    text(552, 313 + f * 142, f"{high-f*(high-low):,.0f}", 9, R, dim, True)
for values, c in zip(series, [purple, teal]):
    path = pdf.beginPath()
    for j, x in enumerate(values):
        (path.moveTo if j == 0 else path.lineTo)(
            40 + j * 458 / (len(values) - 1), H - 310 - (high - x) * 142 / (high - low)
        )
    pdf.setStrokeColor(HexColor(c))
    pdf.setLineWidth(1.15)
    pdf.drawPath(path)
for j, d in enumerate(["Jan 2023", "Jan 2024", "Jan 2025", "Dec 2025"]):
    text(40 + 146 * j, 471, d, 9, R, dim)
section(502, "What the headline misses")
y = para(
    523,
    f"Of {base['count']} closed positions, {base['wins']} earned a profit after costs ({base['wins']/base['count']:.2%}). Fees totaled {base['fees']:.2f} units. The 0.5% monthly objective was met in {base['hits']} of 36 months. The account started at 10,000 units. Cash stayed flat. Buy and hold gained {s['daily'][-1]['benchmark']/10000-1:.2%} with full exposure. QUORUM used only a quarter of available cash per entry.",
)
y = para(
    y + 8,
    f"The 5% account halt did not activate. Five positions lost more than 2%. The worst closed at {base['worst']:.2%}. A close-based trigger and delayed fill cannot enforce a hard cap. At 0.10% per side instead of 0.05%, the same rules returned {s['experiments'][5]['rate']:.2%}.",
)
section(y + 18, "Test design")
end = para(
    y + 39,
    "The simulation uses a seeded fictional process with varying drift, volatility and volume. Development covered 2016-2020 and validation covered 2021-2022. Commit 6d527b3 fixed the rules before the final evaluation. Every period starts in cash with earlier observations for warm-up. Only completed rows inform each decision. No settings were retuned on final results.",
)
assert end < 798
pdf.showPage()
head("What happened each month?", "FINAL TEST    /    2023 - 2025", "02   /   04")
para(
    137,
    "Net units include modeled costs and changes in open positions. The target is 0.50% per month. A plus sign in the last column of each year marks a month that met the target.",
)
rows = []
for j, month in enumerate("Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()):
    row = [month]
    for k in (0, 12, 24):
        m = s["months"][k + j]
        row.extend([f"{m['net']:+.2f}", f"{m['rate']:.2%}", "+" if m["met"] else "-"])
    rows.append(row)
table(
    180,
    [
        "Month",
        "2023 units",
        "Return",
        "Hit",
        "2024 units",
        "Return",
        "Hit",
        "2025 units",
        "Return",
        "Hit",
    ],
    rows,
    [46, 148, 199, 222, 304, 352, 374, 459, 516, 543],
    25,
    9.1,
)
section(545, "Annual reconciliation")
annual = []
for j in range(3):
    months = s["months"][12 * j : 12 * j + 12]
    net = sum(m["net"] for m in months)
    start_value = 10000 + sum(m["net"] for m in s["months"][: 12 * j])
    annual.append(
        [
            str(2023 + j),
            f"{start_value:,.2f}",
            f"{net:+,.2f}",
            pct(net / start_value),
            f"{sum(m['met'] for m in months)} / 12",
        ]
    )
table(
    564,
    ["Year", "Opening balance", "Net units", "Annual return", "Months met"],
    annual,
    [46, 238, 338, 446, 545],
    25,
)
para(
    700,
    "All units are fictional. Annual returns use each year’s opening balance. Monthly changes sum to the total change in account value before rounding. The last position is closed on the scheduled final date. Download the study CSV from Performance for all trades and the daily ledger from Audit trail for individual fees and decisions.",
)
pdf.showPage()
head("Did each factor help?", "FINAL TEST    /    2023 - 2025", "03   /   04")
para(
    138,
    "Each comparison neutralizes one vote for the entire period while keeping the three-vote requirement. Differences are full return minus muted return in percentage points. Changes count days with a different recorded action, including downstream position changes.",
)
table(
    199,
    ["Vote removed", "Return", "Difference", "Drawdown", "Closed", "Changes"],
    [
        [
            r["name"],
            pct(r["rate"]),
            f"{100*(base['rate']-r['rate']):+.2f} pp",
            pct(r["drawdown"]),
            r["count"],
            r["changed"],
        ]
        for r in s["experiments"][:5]
    ],
    [46, 216, 302, 390, 469, 545],
    27,
)
section(394, "One vote helped net performance on this path")
y = para(
    416,
    "Removing trend reduced the return. Omitting any of the other four votes improved it. The largest improvement came from muting volume. Omissions also changed participation and fees. These comparisons measure the effect of the complete rule change. They cannot isolate a causal effect or justify selecting a new model on the final test.",
)
section(y + 20, "A session to reproduce")
y = para(
    y + 41,
    "On 4 December 2025, trend, volume and close location supported entry. Momentum opposed and recovery was neutral. Removing trend left two supporters, changing BUY to STAY OUT. The full simulation recorded its entry on the next close. The replay and Factor lab show both the local decision and the separate period-wide comparison.",
)
section(y + 20, "How the fictional history was made")
y = para(
    y + 41,
    "The generator starts in August 2015 at 100 units, with seed 27122026. All weekdays are sessions, including holidays. Opening gaps and session moves use separate Gaussian draws. A sine wave changes drift and volatility. Intraday ranges and volume are artificial. Volume depends partly on the absolute session shock, so factors can overlap.",
)
end = para(
    y + 6,
    "The comparison excludes dividends, taxes, real-world liquidity, intraday execution and market impact. This single generated path cannot establish performance on real stocks. All figures describe the fixed synthetic exercise.",
)
assert end < 796

pdf.showPage()
head(
    "How much did one history matter?", "FOLLOW-UP    /    200 HISTORIES", "04   /   04"
)
para(
    137,
    "After reviewing the original result, we repeated the fixed rules on 200 additional synthetic histories. We used every seed from 27122027 through 27122226. The original sample is excluded. Each replay covers the same 783 simulated weekdays.",
)
from statistics import median, quantiles

extra = json.loads((OUT / "replications.json").read_text(encoding="utf8"))
section(207, "Variation across artificial histories")
stats = []
for key, label, ref in [
    ("rate", "Net return", base["rate"]),
    ("double", "Double cost", s["experiments"][5]["rate"]),
    ("drawdown", "Worst drawdown", base["drawdown"]),
]:
    vals = [r[key] for r in extra]
    deciles = quantiles(vals, n=10, method="inclusive")
    stats.append(
        [label, pct(ref), pct(deciles[0]), pct(median(vals)), pct(deciles[-1])]
    )
table(
    226,
    ["Measure", "Original", "10th percentile", "Median", "90th percentile"],
    stats,
    [46, 222, 339, 420, 544],
    25,
)
para(
    352,
    "The account finished above cash in 147 histories. Doubling the assumed costs reduced that count to 118. The 5% account halt activated in 48 histories. It never activated in the original test. The original sample alone concealed how frequently this rule could matter in the model.",
)
section(427, "Full run versus the same history with one vote removed")
for j, label in enumerate(
    ["Trend", "Momentum", "Volume", "Close location", "Recovery"]
):
    hits = sum(r["rate"] > r["muted"][j] for r in extra)
    y = 450 + 27 * j
    text(39, y + 9, label, 10, B)
    rect(151, y, 318, 11, pale)
    rect(151, y, 318 * hits / len(extra), 11, purple)
    rect(310, y - 2, 1, 15, ink)
    text(548, y + 9, f"{hits} / 200", 10, B, ink, True)
para(
    597,
    "The center line marks 100 histories. Each bar counts cases where the complete rule set beat the version without that vote. For example, removing trend hurt the result in 130 histories. Changing the number of active votes changes trading frequency, costs and exposure.",
)
section(668, "What this exercise can and cannot establish")
end = para(
    692,
    "These are follow-up comparisons using a common generator with new random shocks. Drift, volatility cycles and the artificial relationship between volume and shocks are shared. The 10th and 90th percentiles describe the outcomes in these simulations. They do not estimate the chance of a real-world gain or loss. The Evidence tab provides a CSV of all 200 results.",
)
assert end < 799

pdf.save()
start("design")
head("Five votes, one recorded decision", "DESIGN    /    AI LOG", "01   /   01")
y = para(
    136,
    "A student can pause a fictional US stock history, inspect five reasons and mute one vote. The lab separates a change on that date from the effect of rerunning the full period. The synthetic stock is Lumen Systems on a simulated weekday market.",
)
section(y + 13, "Why these five factors?")
y = para(
    y + 32,
    "Trend compares the close with its 50-session mean for a longer baseline. Momentum uses the five-session direction for a shorter view. Volume takes the daily direction only above the previous 20-session median to test participation. Close location tests whether the price finished in the top or bottom quarter of its daily range.",
)
y = para(
    y + 5,
    "Recovery grew out of a question about earlier AEGIS crisis replays. How often did a decline reverse the next day? Among the last 20 completed pairs, at least 60% full recoveries support entry and at most 40% oppose. Fewer than five declines give a neutral vote. This AI-assisted hypothesis was tested with one omission at a time.",
)
section(y + 13, "Simulation, controls and evidence")
y = para(
    y + 32,
    "Three supporting votes allow entry from cash. Three opposing votes, 10 elapsed sessions or a 2% position loss trigger an exit. A 5% account drawdown triggers liquidation and stops new entries. Fills occur at the next close. A final scheduled exit closes the book. Losses can overshoot. Each entry uses 25% of cash with no borrowing. Costs are 0.05% per side. The monthly objective is 0.5%.",
)
y = para(
    y + 5,
    "Python creates the fictional history and computes the ledger. React and TypeScript display fixed evidence. The 2023-2025 test followed development and validation. A 1.27% total return became a 0.42% loss at double cost. A later exercise used 200 more simulated paths with the same rules. Neither exercise establishes real-world performance.",
)
section(y + 13, "Scope and omissions")
y = para(
    y + 32,
    "Live feeds, brokers and real money are excluded. One synthetic stock keeps the exercise reproducible. No holidays, dividends, taxes or order-book model are included. These omissions simplify the timing and limit realism. No AEGIS source code was copied.",
)
section(y + 13, "AI use and corrections")
y = para(
    y + 32,
    "OpenAI Codex proposed the name and factors, wrote the Python simulator, frontend, tests, documentation and demo materials, and assisted with deployment. OpenAI Sound generated the narration. The proposed demo assumed recovery would supply the deciding vote. No final-period BUY depended on that vote alone. The example was corrected to use the observed trend vote on 4 December 2025.",
)
end = para(
    y + 5,
    "An early mobile chart squeezed the labels. The chart now sizes its coordinate system to the panel. The original Streamlit plan was replaced by a static viewer with a reproducible Python study. Codex also built the follow-up simulations and the timeline. Automated checks cover timing, fees and cash reconciliation. No independent human validation is claimed.",
)
assert end < 803, end
pdf.save()
