import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  X,
  CheckCircle2,
} from "lucide-react";
import { Study, Day, dateText, pct, num, tone } from "./data";
type Trade = Study["trades"][number];
export const worst = (s: Study) =>
  s.trades.reduce((a, b) => (a.pct < b.pct ? a : b));
export function Trace({
  s,
  trade,
  choose,
  close,
  replay,
}: {
  s: Study;
  trade: Trade;
  choose: (t: Trade) => void;
  close: () => void;
  replay: (d: Day) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  useEffect(() => {
    ref.current?.scrollTo(0, 0);
  }, [trade]);
  const idx = s.trades.indexOf(trade),
    a = s.daily.findIndex((d) => d.date === trade.entry),
    b = s.daily.findIndex((d) => d.date === trade.exit);
  const [signal, entry, trigger, exit] = [
    s.daily[a - 1],
    s.daily[a],
    s.daily[b - 1],
    s.daily[b],
  ];
  const gross = (exit.close - entry.close) * entry.qty,
    fees = entry.fee + exit.fee,
    slip = (exit.close - trigger.close) * entry.qty;
  const stages: [string, Day, string][] = [
    ["Decision", signal, signal.reason],
    [
      "Entry fill",
      entry,
      num(entry.qty, 4) +
        " units at " +
        num(entry.close, 4) +
        " with a " +
        num(entry.fee) +
        " unit fee.",
    ],
    ...(exit.forced
      ? []
      : [["Exit decision", trigger, trigger.reason] as [string, Day, string]]),
    [
      "Exit fill",
      exit,
      (exit.forced ? "Scheduled end of period. " : "") +
        "Closed at " +
        num(exit.close, 4) +
        " with a " +
        num(exit.fee) +
        " unit fee.",
    ],
  ];
  return (
    <dialog
      className="trace"
      ref={ref}
      onCancel={close}
      aria-label="Position timeline"
    >
      <div className="row">
        <h2>
          <Clock3 />
          Position {idx + 1} of {s.trades.length}
        </h2>
        <button aria-label="Close timeline" onClick={close}>
          <X />
        </button>
      </div>
      <div className="row result">
        <strong className={tone(trade.net)}>{pct(trade.pct)}</strong>
        <span>
          {trade.duration} session{trade.duration === 1 ? "" : "s"} held
        </span>
      </div>
      {trade.pct < -0.02 && (
        <div className="warning">
          The final loss exceeded 2%.{" "}
          {trade.reason.startsWith("Position")
            ? "The loss trigger fired before the fill."
            : "A different exit rule was already in effect."}
        </div>
      )}
      <div className="timeline">
        {stages.map(([name, d, text]) => (
          <button key={name} onClick={() => replay(d)}>
            <div>
              <b>{name}</b> · {dateText(d.date)}
              <small>{text}</small>
            </div>
            <ArrowRight />
          </button>
        ))}
      </div>
      <div className="math">
        {[
          ["Price change × quantity", gross],
          ["Entry and exit fees", -fees],
          ["Net change", trade.net],
        ].map(([name, n]) => (
          <div key={name} className="row">
            <span>{name}</span>
            <b>{num(Number(n), 3)}</b>
          </div>
        ))}
      </div>
      <p>
        {exit.forced
          ? "The scheduled close ends this study."
          : "Between the exit decision and the fill, the price move changed the gross result by " +
            num(slip) +
            " units. This is already included above."}{" "}
        Values are rounded for display.
      </p>
      <div className="row pager">
        <button disabled={idx === 0} onClick={() => choose(s.trades[idx - 1])}>
          <ChevronLeft /> Previous
        </button>
        <button className="text" onClick={() => replay(signal)}>
          Replay entry <ArrowRight />
        </button>
        <button
          disabled={idx === s.trades.length - 1}
          onClick={() => choose(s.trades[idx + 1])}
        >
          Next <ChevronRight />
        </button>
      </div>
    </dialog>
  );
}
const months = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
export function Calendar({
  s,
  inspect,
  replay,
}: {
  s: Study;
  inspect: (t: Trade) => void;
  replay: (d: Day) => void;
}) {
  const [index, set] = useState(
    s.months.findIndex((m) => m.month === worst(s).exit.slice(0, 7)),
  );
  const m = s.months[index],
    days = s.daily.filter((d) => d.date.startsWith(m.month)),
    trades = s.trades.filter((t) => t.exit.startsWith(m.month));
  const peak = Math.max(...s.months.map((row) => Math.abs(row.rate)));
  return (
    <section className="panel block">
      <div className="row">
        <h2>
          <CalendarDays />
          Monthly returns
        </h2>
        <small className="muted">Outlined months met the 0.5% target</small>
      </div>
      <div className="heatmap">
        {s.months.map((cell, j) => (
          <button
            key={cell.month}
            className={tone(cell.rate) + (cell.met ? " hit" : "")}
            aria-pressed={j === index}
            aria-label={cell.month + " " + pct(cell.rate)}
            onClick={() => set(j)}
            style={{
              background:
                "color-mix(in srgb,currentColor " +
                (5 + (Math.abs(cell.rate) / peak) * 19) +
                "%,transparent)",
            }}
          >
            <small>
              {months[j % 12]} ’{cell.month.slice(2, 4)}
            </small>
            {pct(cell.rate)}
          </button>
        ))}
      </div>
      <div className="row monthSummary">
        <div>
          <b>
            {months[index % 12]} {m.month.slice(0, 4)} · {num(m.net)} net units
          </b>
          <p>
            {m.met ? "Target met" : "Below target"} · {days.length} sessions ·{" "}
            {trades.length} closed positions
          </p>
        </div>
        <button className="text" onClick={() => replay(days[0])}>
          Replay month <ArrowRight />
        </button>
      </div>
      {trades.length > 0 && (
        <div className="pills">
          {trades.map((t) => (
            <button key={t.entry} onClick={() => inspect(t)}>
              {dateText(t.exit, false)}{" "}
              <span className={tone(t.pct)}>{pct(t.pct)}</span>
              <ArrowRight />
            </button>
          ))}
        </div>
      )}
      <p className="hint">
        Select a position to trace its exit. Position returns use entry cost.
        Month totals reflect the whole account, including positions still open.
      </p>
    </section>
  );
}
export function Reconcile({ s }: { s: Study }) {
  const check = (actual: number, expected: number) =>
    Math.abs(actual - expected) < 1e-5;
  const checks: [string, boolean][] = [
    [
      "Cash plus holdings match account value",
      s.daily.every((d) => check(d.cash + d.close * d.units, d.value)),
    ],
    [
      "Monthly changes add to the final result",
      check(
        s.months.reduce((a, m) => a + m.net, 0),
        s.summary.net,
      ),
    ],
    [
      "Closed positions add to the final result",
      check(
        s.trades.reduce((a, d) => a + d.net, 0),
        s.summary.net,
      ),
    ],
    [
      "All session fees reconcile",
      check(
        s.daily.reduce((a, d) => a + d.fee, 0),
        s.summary.fees,
      ),
    ],
    [
      "Fills follow prior decisions or the planned final exit",
      s.daily.every((d, j) =>
        d.forced
          ? j === s.daily.length - 1 && d.fill === "SELL"
          : d.fill ===
            (["BUY", "SELL"].includes(s.daily[j - 1]?.action)
              ? s.daily[j - 1].action
              : ""),
      ),
    ],
    [
      "Account finishes in cash",
      s.daily.at(-1)!.units === 0 &&
        check(s.daily.at(-1)!.cash, 10000 + s.summary.net),
    ],
  ];
  const total = checks.filter((pair) => pair[1]).length;
  return (
    <section className="panel block">
      <div className="row">
        <h2>
          <CheckCircle2 />
          Ledger checks
        </h2>
        <b className={total === checks.length ? "mint" : "rose"}>
          {total} / {checks.length} passed
        </b>
      </div>
      <p>
        Calculated in this browser from {s.daily.length} session records.
        Arithmetic comparisons allow rounding below 0.00001 unit.
      </p>
      {checks.map(([name, ok]) => (
        <div key={name} className="checkline">
          <span>{name}</span>
          <b className={ok ? "mint" : "rose"}>{ok ? "Pass" : "Review"}</b>
        </div>
      ))}
    </section>
  );
}
