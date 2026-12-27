export const repo = "https://github.com/CodeJediX/quorum-quantumx";
export const factors = [
  "Trend",
  "Momentum",
  "Volume",
  "Close location",
  "Recovery",
];
export const rules = [
  "Compare the close with its 50-session mean. Above supports, below opposes. This gives a longer baseline.",
  "Compare the close with five sessions ago. A rise supports and a fall opposes. Short moves may disagree with trend.",
  "Above the prior 20-session median volume, take the direction of today’s move. Otherwise stay neutral. This tests whether participation matters.",
  "A close above 75% of the daily range supports. Below 25% opposes. A flat range is neutral. This measures where the session finished.",
  "Look at 20 completed pairs of sessions. Of the declines, how many fully reversed the next day? At least 60% supports, at most 40% opposes. Fewer than five declines is neutral.",
];
export const periods = {
  final: "Final test · 2023–25",
  validation: "Validation · 2021–22",
  development: "Development · 2016–20",
};
export type Period = keyof typeof periods;
export type Day = {
  date: string;
  open: number;
  close: number;
  high: number;
  low: number;
  volume: number;
  votes: number[];
  labels: string[];
  action: string;
  reason: string;
  value: number;
  drawdown: number;
  cash: number;
  units: number;
  fee: number;
  fill: string;
  forced: boolean;
  qty: number;
  net: number | null;
  halted: boolean;
  alternatives: string[];
  benchmark: number;
};
export type Summary = {
  net: number;
  rate: number;
  drawdown: number;
  count: number;
  fees: number;
  wins: number;
  worst: number | null;
  halted: boolean;
  breaches: number;
  hits: number;
};
export type Study = {
  period: Period;
  seed: number;
  dataset: string;
  daily: Day[];
  experiments: (Summary & { name: string; changed: number; curve: number[] })[];
  months: { month: string; net: number; rate: number; met: boolean }[];
  trades: {
    entry: string;
    exit: string;
    net: number;
    pct: number;
    duration: number;
    reason: string;
  }[];
  summary: Summary;
};
export const num = (v: number, d = 2) =>
  v.toLocaleString("en-US", {
    minimumFractionDigits: d,
    maximumFractionDigits: d,
  });
export const pct = (v: number, sign = true) =>
  (v > 0 && sign ? "+" : "") + num(v * 100) + "%";
export const dateText = (s: string, year = true) =>
  new Date(s + "T12:00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: year ? "numeric" : undefined,
  });
export const tone = (v: number) => (v > 0 ? "mint" : v < 0 ? "rose" : "muted");
export const win = (s: Summary) =>
  s.count ? pct(s.wins / s.count, false) : "N/A";
export const save = (name: string, rows: unknown[][]) => {
  const data = rows
    .map((r) =>
      r.map((v) => '"' + String(v ?? "").replaceAll('"', '""') + '"').join(","),
    )
    .join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([data], { type: "text/csv;charset=utf-8" }),
  );
  link.download = "quorum-" + name + ".csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 500);
};
export function exportLog(s: Study) {
  save(s.period + "-ledger", [
    [
      "date",
      "synthetic_close",
      ...factors,
      "intent",
      "reason",
      "fill",
      "forced",
      "quantity",
      "fee",
      "cash",
      "units",
      "value",
      "drawdown",
      "closed_net",
    ],
    ...s.daily.map((d) => [
      d.date,
      d.close,
      ...d.votes,
      d.action,
      d.reason,
      d.fill,
      d.forced,
      d.qty,
      d.fee,
      d.cash,
      d.units,
      d.value,
      d.drawdown,
      d.net,
    ]),
  ]);
}
export function exportReport(s: Study) {
  save(s.period + "-study", [
    ["Synthetic study", s.period, "seed", s.seed, "SHA-256", s.dataset],
    [
      "Comparison",
      "net",
      "return",
      "drawdown",
      "trades",
      "wins",
      "fees",
      "months meeting target",
      "worst position",
      "halt",
      "below -2%",
      "action changes",
    ],
    ...[s.summary, ...s.experiments].map((v, i) => [
      i === 0 ? "Full" : i < 6 ? "Without " + factors[i - 1] : "Double cost",
      v.net,
      v.rate,
      v.drawdown,
      v.count,
      v.wins,
      v.fees,
      v.hits,
      v.worst,
      v.halted,
      v.breaches,
      i ? s.experiments[i - 1].changed : 0,
    ]),
    [
      "Buy & hold",
      s.daily.at(-1)!.benchmark - 10000,
      s.daily.at(-1)!.benchmark / 10000 - 1,
    ],
    ["Cash", 0, 0],
    [],
    ["Month", "Net units", "Return", "Target met"],
    ...s.months.map((m) => [m.month, m.net, m.rate, m.met]),
    [],
    ["Entry", "Exit", "Net units", "Net rate", "Duration", "Exit reason"],
    ...s.trades.map((t) => [
      t.entry,
      t.exit,
      t.net,
      t.pct,
      t.duration,
      t.reason,
    ]),
  ]);
}
