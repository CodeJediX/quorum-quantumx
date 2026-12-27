import { useState, useEffect } from "react";
import { Download, ChartColumn, Layers, ArrowUpRight } from "lucide-react";
import { factors, pct, save, num, Study } from "./data";
import { load } from "./loader";
type Path = {
  seed: number;
  rate: number;
  double: number;
  drawdown: number;
  hold: number;
  muted: number[];
  halted: boolean;
  trades: number;
  hits: number;
};
const views = ["rate", "double", "drawdown"] as const;
const names = ["Net return", "Double cost", "Drawdown"];
const quantile = (sorted: number[], q: number) => {
  const index = q * (sorted.length - 1),
    a = Math.floor(index);
  return sorted[a] + (sorted[Math.ceil(index)] - sorted[a]) * (index - a);
};
export function Evidence({ study }: { study: Study }) {
  const [paths, setPaths] = useState<Path[]>([]),
    [err, error] = useState(false);
  const [mode, select] = useState(0),
    [bin, focus] = useState<number | null>(null);
  useEffect(() => {
    load<Path[]>("replications")
      .then(setPaths)
      .catch(() => error(true));
  }, []);
  if (err)
    return (
      <p>
        Could not load the additional histories.{" "}
        <button onClick={() => location.reload()}>Retry</button>
      </p>
    );
  if (!paths.length) return <p role="status">Loading comparison histories…</p>;
  const values = paths.map((p) => p[views[mode]]).sort((a, b) => a - b);
  const reference = [
    study.summary.rate,
    study.experiments[5].rate,
    study.summary.drawdown,
  ][mode];
  const step = mode === 2 ? 0.005 : 0.02;
  const start = Math.floor(values[0] / step),
    end = Math.ceil(values.at(-1)! / step);
  const bars = Array.from({ length: end - start }, (_, i) => {
    const from = (i + start) * step,
      to = from + step;
    return {
      from,
      to,
      count: values.filter((v) => Math.floor(v / step) === i + start).length,
    };
  });
  const max = Math.max(...bars.map((b) => b.count)),
    marker = Math.floor(reference / step) - start;
  const index = bin ?? marker,
    selected = bars[index];
  const above = values.filter((v) => v > 0).length;
  const exportPaths = () =>
    save("replications", [
      [
        "seed",
        "net_return",
        "double_cost_return",
        "drawdown",
        "halted",
        "trades",
        "target_months",
        "hold_return",
        ...factors.map((a) => "without " + a),
      ],
      ...paths.map((p) => [
        p.seed,
        p.rate,
        p.double,
        p.drawdown,
        p.halted,
        p.trades,
        p.hits,
        p.hold,
        ...p.muted,
      ]),
    ]);
  return (
    <>
      <div className="evidence-grid">
        <section className="panel dist">
          <div className="row">
            <h2>
              <ChartColumn />
              Distribution across histories
            </h2>
            <button className="text" onClick={exportPaths}>
              <Download />
              200 runs CSV
            </button>
          </div>
          <div className="switch">
            {names.map((label, j) => (
              <button
                key={label}
                aria-pressed={mode === j}
                onClick={() => {
                  select(j);
                  focus(null);
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="rangeStats">
            {[
              [0.1, "10th percentile"],
              [0.5, "Median"],
              [0.9, "90th percentile"],
            ].map(([q, text]) => (
              <div key={q}>
                <small>{text}</small>
                <b>{pct(quantile(values, Number(q)))}</b>
              </div>
            ))}
          </div>
          <div
            className="histogram"
            aria-label="Select an interval to inspect its count"
          >
            {bars.map(({ count, from, to }, i) => (
              <button
                type="button"
                key={i}
                className={i === marker ? "refbar" : from < 0 ? "below" : ""}
                aria-label={
                  pct(from) + " to " + pct(to) + ", " + count + " paths"
                }
                aria-pressed={i === index}
                onClick={() => focus(bin === i ? null : i)}
              >
                <span style={{ height: Math.max(1, (count / max) * 87) + "%" }}>
                  <b>{count || ""}</b>
                </span>
              </button>
            ))}
          </div>
          <div className="row bounds">
            <span>{pct(start * step)}</span>
            <span>{num(step * 100, 1)} percentage points per bar</span>
            <span>{pct(end * step)}</span>
          </div>
          <p className="readout" aria-live="polite">
            <b>
              {selected.count} of {paths.length}
            </b>{" "}
            results are at least {pct(selected.from)} and below{" "}
            {pct(selected.to)}.
          </p>
          <button className="text" onClick={() => focus(null)}>
            Purple marks the original result of {pct(reference)}{" "}
            <ArrowUpRight />
          </button>
        </section>
        <section className="panel stability">
          <h2>
            <Layers />
            Does each vote help?
          </h2>
          <p>
            How often the full run finished above the same history with one vote
            muted.
          </p>
          {factors.map((name, i) => {
            const hits = paths.filter((p) => p.rate > p.muted[i]).length;
            return (
              <div className="paired" key={name}>
                <div className="row">
                  <b>{name}</b>
                  <span>
                    {hits} / {paths.length}
                  </span>
                </div>
                <div>
                  <i style={{ width: (hits / paths.length) * 100 + "%" }} />
                </div>
              </div>
            );
          })}
          <p>
            The center mark is 50%. These are paired comparisons. Removing a
            vote can also change costs and time in the market.
          </p>
        </section>
      </div>
      <section className="panel block">
        <h2>How to read the evidence</h2>
        <div className="metrics">
          {[
            [
              mode === 2 ? "Below −5%" : "Positive results",
              mode === 2 ? values.filter((v) => v < -0.05).length : above,
              names[mode],
            ],
            [
              "Account halts",
              paths.filter((p) => p.halted).length,
              "Original cost model",
            ],
            [
              "Above buy & hold",
              paths.filter((p) => p.rate > p.hold).length,
              "Different exposure",
            ],
            [
              "Gain lost at double cost",
              paths.filter((p) => p.rate > 0 && p.double <= 0).length,
              "Positive to flat or worse",
            ],
          ].map(([a, b, c]) => (
            <div key={a}>
              <span>{a}</span>
              <strong>{b} / 200</strong>
              <small>{c}</small>
            </div>
          ))}
        </div>
        <p>
          The original test used seed {study.seed}. After seeing it, we ran the
          same rules on the next 200 consecutive seeds ({paths[0].seed}–
          {paths.at(-1)!.seed}). Each generated history covers the same 783
          weekdays in 2023–25 with earlier warm-up data. The original is
          excluded from these counts.
        </p>
        <p>
          These outcomes depend on the fictional generator. It repeats the same
          drift and volatility pattern with new random shocks. Percentiles
          describe these runs only. They cannot establish real-market
          probabilities.
        </p>
      </section>
    </>
  );
}
