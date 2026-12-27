import { useState } from "react";
import {
  ArrowRight,
  Download,
  ExternalLink,
  Search,
  ChevronLeft,
  ChevronRight,
  FlaskConical,
  FileText,
} from "lucide-react";
import {
  Day,
  Study,
  num,
  pct,
  win,
  factors,
  rules,
  dateText,
  exportReport,
  repo,
  tone,
} from "./data";
import Chart from "./Chart";
import { Calendar, Reconcile, worst } from "./Inspect";
export function Log({
  rows,
  choose,
}: {
  rows: Day[];
  choose: (d: Day) => void;
}) {
  return (
    <div className="table">
      <table>
        <thead>
          <tr>
            {[
              "Session",
              "Close",
              "Decision",
              "Fill",
              "Units held",
              "Fees",
              "Account",
              "Drawdown",
              "",
            ].map((t) => (
              <th key={t}>{t}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((d) => (
            <tr key={d.date} onClick={() => choose(d)}>
              <td>
                <button>{dateText(d.date)}</button>
              </td>
              <td>{num(d.close)}</td>
              <td
                className={
                  d.action === "BUY"
                    ? "mint"
                    : d.action === "SELL"
                      ? "rose"
                      : "soft"
                }
              >
                {d.action}
              </td>
              <td>{d.forced ? "FINAL EXIT" : d.fill || "—"}</td>
              <td>{num(d.units, 4)}</td>
              <td>{num(d.fee)}</td>
              <td>{num(d.value)}</td>
              <td>{pct(d.drawdown)}</td>
              <td>
                <ArrowRight />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && (
        <p>No matching sessions. Try another date or decision.</p>
      )}
    </div>
  );
}
function Metrics({ items }: { items: string[][] }) {
  return (
    <div className="metrics">
      {items.map(([title, value, note]) => (
        <div key={title}>
          <span>{title}</span>
          <strong>{value}</strong>
          <small>{note}</small>
        </div>
      ))}
    </div>
  );
}
export function Lab({
  s,
  day,
  mute,
  change,
  example,
  small,
}: {
  s: Study;
  day: Day;
  mute: number;
  change: (n: number) => void;
  example: () => void;
  small: boolean;
}) {
  const trial = s.experiments[mute],
    base = s.summary,
    alt = day.alternatives[mute],
    delta = base.rate - trial.rate;
  return (
    <>
      <section className="panel block">
        <div className="row">
          <h2>
            <FlaskConical />
            Flip test
          </h2>
          <button className="text" onClick={example}>
            Replay example <ArrowRight />
          </button>
        </div>
        <div className="pills">
          {factors.map((f, j) => (
            <button key={f} onClick={() => change(j)} aria-pressed={mute === j}>
              {f}{" "}
              <span className={tone(day.votes[j])}>
                {["−1", "0", "+1"][day.votes[j] + 1]}
              </span>
            </button>
          ))}
        </div>
        <div className="lab">
          <div>
            <strong>
              {day.action} <ArrowRight /> <span className="purple">{alt}</span>
            </strong>
            <p>
              {alt === day.action
                ? "The decision holds"
                : "The decision changes"}{" "}
              without {factors[mute].toLowerCase()} on {dateText(day.date)}.
              With this vote muted,{" "}
              {day.votes.filter((v, j) => j !== mute && v === 1).length} support
              and {day.votes.filter((v, j) => j !== mute && v === -1).length}{" "}
              oppose. The starting position and three-vote threshold stay fixed.
            </p>
          </div>
          <div>
            <b>
              {factors[mute]} · {day.labels[mute]}
            </b>
            <p>{rules[mute]}</p>
          </div>
        </div>
      </section>
      <section className="panel block">
        <h2>Full period without {factors[mute].toLowerCase()}</h2>
        <p>
          This time the account starts in cash and every session is replayed.
          Positions can diverge. A change in trading frequency can also change
          costs.
        </p>
        <Metrics
          items={[
            ["Return difference", num(delta * 100) + " pp", "Full minus muted"],
            [
              "Decision changes",
              num(trial.changed, 0),
              "Including later effects",
            ],
            [
              "Closed positions",
              base.count + " → " + trial.count,
              "Full → muted",
            ],
            [
              "Worst drawdown",
              pct(trial.drawdown),
              "Full run " + pct(base.drawdown),
            ],
          ]}
        />
        <div className="legend">
          <span>
            <b className="linekey" />
            Full {pct(base.rate)}
          </span>
          <span>
            <b className="linekey gold" />
            Muted {pct(trial.rate)}
          </span>
        </div>
        <Chart rows={s.daily} comparison={trial.curve} equity zoom={small} />
        <p>
          The full run finished {num(Math.abs(base.net - trial.net))} units{" "}
          {delta > 0 ? "above" : delta < 0 ? "below" : "level with"} this
          experiment. One synthetic path cannot establish that a factor will
          help elsewhere.
        </p>
      </section>
      <section className="panel block">
        <h2>Compare all omissions</h2>
        <div className="table">
          <table>
            <thead>
              <tr>
                <th>Muted vote</th>
                <th>Return</th>
                <th>Full − muted</th>
                <th>Drawdown</th>
                <th>Trades</th>
                <th>Changed days</th>
              </tr>
            </thead>
            <tbody>
              {s.experiments.slice(0, 5).map((r, j) => (
                <tr
                  key={r.name}
                  onClick={() => {
                    change(j);
                    window.scrollTo(0, 0);
                  }}
                  className={mute === j ? "selected" : ""}
                >
                  <td>
                    <button>{r.name}</button>
                  </td>
                  <td>{pct(r.rate)}</td>
                  <td className={tone(base.rate - r.rate)}>
                    {num((base.rate - r.rate) * 100)} pp
                  </td>
                  <td>{pct(r.drawdown)}</td>
                  <td>{r.count}</td>
                  <td>{r.changed}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
export function Performance({
  s,
  small,
  inspect,
  replay,
}: {
  s: Study;
  small: boolean;
  inspect: (t: Study["trades"][number]) => void;
  replay: (day: Day) => void;
}) {
  const [mode, setMode] = useState(0),
    [list, setList] = useState(0);
  const b = s.summary,
    stress = s.experiments[5],
    hold = s.daily.at(-1)!.benchmark / 10000 - 1;
  return (
    <>
      <section className="panel block">
        <div className="row">
          <h2>Account history</h2>
          <div className="switch">
            {["Value", "Drawdown", "Double cost"].map((m, j) => (
              <button
                key={m}
                aria-pressed={mode === j}
                onClick={() => setMode(j)}
              >
                {m}
              </button>
            ))}
          </div>
        </div>
        <Metrics
          items={[
            ["Net return", pct(b.rate), num(b.net) + " units after fees"],
            ["Win rate", win(b), b.wins + " wins in " + b.count + " trades"],
            [
              "Max drawdown",
              pct(b.drawdown),
              "5% halt " + (b.halted ? "triggered" : "not triggered"),
            ],
            [
              "Target months",
              b.hits + " / " + s.months.length,
              "At least 0.5% net",
            ],
          ]}
        />
        <div className="legend">
          <span>
            <b className={"linekey " + (mode === 1 ? "red" : "")} />
            {mode === 1 ? "Drawdown from peak" : "QUORUM " + pct(b.rate)}
          </span>
          {mode !== 1 && (
            <span>
              <b className="linekey gold" />
              {mode === 0
                ? "Buy & hold " + pct(hold)
                : "Double cost " + pct(stress.rate)}
            </span>
          )}
        </div>
        <Chart
          rows={s.daily}
          comparison={
            mode === 0
              ? s.daily.map((d) => d.benchmark)
              : mode === 2
                ? stress.curve
                : undefined
          }
          equity
          draw={mode === 1}
          zoom={small}
        />
        <p>
          {mode === 0
            ? "Both accounts start with 10,000 simulated units. Buy & hold commits the full balance on the first close. Cash alone returns 0%."
            : mode === 1
              ? "The decline is measured from the highest account value so far, with open positions marked at each close."
              : "Replay with costs raised from 0.05% to 0.10% on both entry and exit. The vote rules stay fixed."}
        </p>
      </section>
      <section className="panel block">
        <div className="row">
          <h2>Risk and cost checks</h2>
          <button className="text" onClick={() => inspect(worst(s))}>
            Investigate worst loss <ArrowRight />
          </button>
        </div>
        <Metrics
          items={[
            ["Total fees", num(b.fees), "Simulation units"],
            [
              "Worst trade",
              b.worst === null ? "N/A" : pct(b.worst),
              "After entry and exit fees",
            ],
            ["Losses beyond 2%", String(b.breaches), "Closed positions"],
            ["Double-cost return", pct(stress.rate), "0.10% per side"],
          ]}
        />
        <p>
          The 2% position trigger and 5% account halt are checked at the close.
          A loss can cross a trigger before the next closing fill. The
          thresholds do not cap realized losses.
        </p>
      </section>
      <Calendar s={s} inspect={inspect} replay={replay} />
      <section className="panel block">
        <div className="row">
          <div className="switch">
            <button aria-pressed={!list} onClick={() => setList(0)}>
              Monthly results
            </button>
            <button aria-pressed={!!list} onClick={() => setList(1)}>
              Closed trades
            </button>
          </div>
          <button className="text" onClick={() => exportReport(s)}>
            <Download />
            Report CSV
          </button>
        </div>
        <div className="table scroll">
          {!list ? (
            <table>
              <thead>
                <tr>
                  <th>Month</th>
                  <th>Profit in units</th>
                  <th>Net return</th>
                  <th>0.5% target</th>
                </tr>
              </thead>
              <tbody>
                {s.months.map((m) => (
                  <tr key={m.month}>
                    <td>{m.month}</td>
                    <td>{num(m.net)}</td>
                    <td className={tone(m.rate)}>{pct(m.rate)}</td>
                    <td>{m.met ? "Met" : "Missed"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Entered</th>
                  <th>Exited</th>
                  <th>Sessions</th>
                  <th>Net</th>
                  <th>Return</th>
                  <th>Exit reason</th>
                </tr>
              </thead>
              <tbody>
                {s.trades.map((t) => (
                  <tr key={t.entry} onClick={() => inspect(t)}>
                    <td>
                      <button className="text">
                        {t.entry} <ArrowRight />
                      </button>
                    </td>
                    <td>{t.exit}</td>
                    <td>{t.duration}</td>
                    <td>{num(t.net)}</td>
                    <td className={tone(t.pct)}>{pct(t.pct)}</td>
                    <td>{t.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </>
  );
}
export function Audit({ s, open }: { s: Study; open: (d: Day) => void }) {
  const [q, query] = useState(""),
    [filter, select] = useState("All decisions"),
    [start, page] = useState(0);
  const matches = s.daily
    .filter(
      (d) =>
        d.date.includes(q.trim()) &&
        (filter === "All decisions" || d.action === filter),
    )
    .reverse();
  return (
    <>
      <section className="panel block">
        <div className="row">
          <h2>Daily ledger</h2>
          <div className="controls">
            <label className="control">
              <Search />
              <input
                placeholder="YYYY-MM-DD"
                aria-label="Filter date"
                value={q}
                onChange={(e) => {
                  query(e.target.value);
                  page(0);
                }}
              />
            </label>
            <select
              className="control"
              aria-label="Filter decision"
              value={filter}
              onChange={(e) => {
                select(e.target.value);
                page(0);
              }}
            >
              {["All decisions", "BUY", "SELL", "STAY OUT", "HOLD"].map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </div>
        </div>
        <p>
          Select any row to replay the day. Fills reflect the previous session’s
          decision or a scheduled final exit.
        </p>
        <Log rows={matches.slice(start, start + 12)} choose={open} />
        <div className="row pager">
          <span>
            {matches.length ? start + 1 : 0}–
            {Math.min(start + 12, matches.length)} of {matches.length} sessions
          </span>
          <div>
            <button
              disabled={start === 0}
              aria-label="Previous page"
              onClick={() => page(start - 12)}
            >
              <ChevronLeft />
            </button>
            <button
              aria-label="Next page"
              disabled={start + 12 >= matches.length}
              onClick={() => page(start + 12)}
            >
              <ChevronRight />
            </button>
          </div>
        </div>
      </section>
      <Reconcile s={s} />
      <section className="panel block">
        <h2>Evidence and provenance</h2>
        <p>
          One fictional US equity, with every weekday treated as a session.
          Generated once from a fixed seed ({s.seed}). No market feeds or
          external price inputs. Development 2016–20, validation 2021–22, final
          test 2023–25. Each period starts in cash. Warm-up data provide prior
          context only.
        </p>
        <p>Archive SHA-256</p>
        <code>{s.dataset}</code>
        <div className="pills">
          <button onClick={() => exportReport(s)}>
            <Download />
            Study CSV
          </button>
          <a href={"./" + s.period + ".json"} download>
            <Download />
            Evidence JSON
          </a>
          <a href="./report.pdf">
            <FileText />
            Final test PDF
          </a>
          <a href="./design.pdf">
            <FileText />
            Design & AI log
          </a>
          <a href={repo} target="_blank" rel="noreferrer">
            Code <ExternalLink />
          </a>
        </div>
      </section>
    </>
  );
}
