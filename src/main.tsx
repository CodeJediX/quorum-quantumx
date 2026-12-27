import { ready, replayIntro } from "./intro";
import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  ChartNoAxesCombined,
  FlaskConical,
  ChartSpline,
  ScrollText,
  CircleHelp,
  Github,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  ChevronDown,
  ArrowUpRight,
  ArrowDownRight,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  TrendingUp,
  Activity,
  ChartColumn,
  ScanLine,
  RotateCcw,
  ArrowRight,
  LineChart,
  ChartCandlestick,
  X,
  Check,
  Download,
  Clock3,
  Info,
  Layers,
  History,
  BookOpen,
  Link2,
} from "lucide-react";
import {
  Day,
  Study,
  Period,
  periods,
  num,
  pct,
  dateText,
  tone,
  factors,
  rules,
  repo,
  exportLog,
} from "./data";
import Chart from "./Chart";
import { Lab, Performance, Audit, Log } from "./Screens";
import { Evidence } from "./Evidence";
import { getStudy } from "./loader";
import { Trace, worst } from "./Inspect";
import { ChartColumnIncreasing, Route, ShieldAlert } from "lucide-react";
import "./style.css";
import "./research.css";

const sections = [
  "Decision replay",
  "Factor lab",
  "Performance",
  "Audit trail",
  "Evidence",
];
const paths = ["replay", "lab", "performance", "audit", "evidence"];
const icons = [
  ChartNoAxesCombined,
  FlaskConical,
  ChartSpline,
  ScrollText,
  ChartColumnIncreasing,
];
const symbols = [TrendingUp, Activity, ChartColumn, ScanLine, RotateCcw];
const initial = new URLSearchParams(location.hash.slice(1));
function App() {
  const [period, setPeriod] = useState<Period>(
    initial.get("view") === "evidence"
      ? "final"
      : Object.hasOwn(periods, initial.get("p") || "")
        ? (initial.get("p") as Period)
        : "final",
  );
  const [tradeId, trace] = useState(initial.get("trade") ?? "");
  const [study, setStudy] = useState<Study>();
  const [error, setError] = useState(false);
  const [i, seek] = useState(0),
    [page, go] = useState(
      Math.max(0, paths.indexOf(initial.get("view") || "")),
    );
  const [play, run] = useState(false),
    [speed, setSpeed] = useState(1),
    [range, setRange] = useState(63),
    [candles, setCandles] = useState(false);
  const [mute, setMute] = useState(
      Math.max(0, factors.indexOf(initial.get("mute") || "")),
    ),
    [help, setHelp] = useState(-2),
    [shared, share] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const [small, setSmall] = useState(innerWidth < 620);
  useEffect(() => {
    const onResize = () => setSmall(innerWidth < 620);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  useEffect(() => {
    let canceled = false;
    setError(false);
    setStudy(undefined);
    getStudy(period)
      .then((s: Study) => {
        if (canceled) return;
        const saved = s.daily.findIndex((d) => d.date === initial.get("d"));
        const example = s.daily.findLastIndex(
          (d) =>
            d.action === "BUY" &&
            d.votes.filter((x) => x > 0).length === 3 &&
            d.votes[0] === 1,
        );
        seek(saved >= 0 ? saved : Math.max(0, example));
        setStudy(s);
        ready();
        initial.delete("d");
      })
      .catch(() => {
        if (!canceled) {
          ready(true);
          setError(true);
        }
      });
    return () => {
      canceled = true;
    };
  }, [period]);
  useEffect(() => {
    if (help >= -1) dialog.current?.showModal();
    else dialog.current?.close();
  }, [help]);
  const last = (study?.daily.length ?? 1) - 1;
  function jump(j: number) {
    run(false);
    seek(Math.max(0, Math.min(last, j)));
  }
  function navigate(n: number) {
    run(false);
    if (n === 4) setPeriod("final");
    trace("");
    go(n);
    window.scrollTo(0, 0);
  }
  function show(j: number) {
    run(false);
    setHelp(j);
  }
  useEffect(() => {
    if (!play) return;
    if (i === last) {
      run(false);
      return;
    }
    const id = setTimeout(() => seek(i + 1), 1100 / speed);
    return () => clearTimeout(id);
  }, [i, last, play, speed]);
  useEffect(() => {
    if (!study || study.period !== period) return;
    history.replaceState(
      null,
      "",
      "#view=" +
        paths[page] +
        "&p=" +
        period +
        "&d=" +
        study.daily[i].date +
        (page === 1 ? "&mute=" + encodeURIComponent(factors[mute]) : "") +
        (tradeId ? "&trade=" + tradeId : ""),
    );
    document.title = sections[page] + " · QUORUM";
    const fn = (e: KeyboardEvent) => {
      if (
        tradeId ||
        page !== 0 ||
        help !== -2 ||
        e.altKey ||
        e.ctrlKey ||
        e.metaKey ||
        (e.target as Element).closest("input,button,select,a,dialog")
      )
        return;
      if (e.key === "ArrowRight") jump(i + 1);
      if (e.key === "ArrowLeft") jump(i - 1);
    };
    window.addEventListener("keydown", fn);
    return () => window.removeEventListener("keydown", fn);
  }, [i, study, page, help, mute, tradeId, period]);
  if (error)
    return (
      <main>
        <h1>Couldn’t load this study.</h1>
        <button onClick={() => location.reload()}>Retry</button>
      </main>
    );
  if (!study || study.period !== period)
    return (
      <main className="loading" role="status">
        <img src="./quorum.svg" width="58" alt="" />
        <span>Loading the {period} study…</span>
      </main>
    );
  const activeTrade = study.trades.find((t) => t.entry === tradeId);
  function inspect(t: Study["trades"][number]) {
    run(false);
    trace(t.entry);
  }
  const replay = (day: Day) => {
    jump(study!.daily.indexOf(day));
    navigate(0);
  };
  const rows = study.daily,
    d = rows[i],
    offset = Math.max(0, i - range + 1);
  const positives = d.votes.filter((x) => x > 0).length,
    against = d.votes.filter((x) => x < 0).length;
  const delta = d.close / (rows[i - 1]?.close ?? d.close) - 1;
  const example = () => {
    const idx = rows.findLastIndex(
      (r) =>
        r.action === "BUY" &&
        r.votes.filter((x) => x > 0).length === 3 &&
        r.votes[0] === 1,
    );
    if (idx >= 0) jump(idx);
    setMute(0);
    navigate(0);
    setHelp(-2);
  };
  function event(direction: number) {
    let j = i + direction;
    while (j >= 0 && j <= last) {
      if (["BUY", "SELL"].includes(rows[j].action)) {
        jump(j);
        return;
      }
      j += direction;
    }
    jump(j);
  }
  const dateControl = (
    <div className="datebox control">
      <button
        aria-label="Previous session"
        disabled={!i}
        onClick={() => jump(i - 1)}
      >
        <ChevronLeft />
      </button>
      <label>
        <CalendarDays />
        {dateText(d.date)}
        <input
          type="date"
          aria-label="Replay date"
          min={rows[0].date}
          max={rows[last].date}
          value={d.date}
          onClick={(e) => {
            try {
              e.currentTarget.showPicker?.();
            } catch {
              e.currentTarget.focus();
            }
          }}
          onChange={(e) => {
            const value = e.target.value;
            if (!value || value < rows[0].date || value > rows[last].date)
              return;
            const index = rows.findIndex((r) => r.date >= value);
            if (index >= 0) jump(index);
          }}
        />
      </label>
      <button
        aria-label="Next session"
        disabled={i === last}
        onClick={() => jump(i + 1)}
      >
        <ChevronRight />
      </button>
    </div>
  );
  const linked = study.trades.find(
    (t) =>
      (t.entry === rows[i + 1]?.date && d.action === "BUY") ||
      (t.entry <= d.date && t.exit >= d.date),
  );
  return (
    <>
      <header>
        <div className="bar">
          <button className="brand" onClick={() => navigate(0)}>
            <img width="174" height="35" src="./quorum-logo.svg" alt="QUORUM" />
          </button>
          <nav>
            {icons.map((Icon, n) => (
              <button
                aria-current={n === page ? "page" : undefined}
                className={page === n ? "active" : ""}
                key={n}
                onClick={() => navigate(n)}
              >
                <Icon />
                {n === 0 ? "Replay" : sections[n]}
              </button>
            ))}
          </nav>
          <div className="utilities">
            <span className="badge">
              <i />
              Simulation
            </span>
            <button
              onClick={() => show(-1)}
              aria-label="Study guide"
              title="Study guide"
            >
              <CircleHelp />
            </button>
            <a
              href={repo}
              target="_blank"
              rel="noreferrer"
              aria-label="Source on GitHub"
            >
              <Github />
            </a>
          </div>
        </div>
      </header>
      <main>
        <div className="heading">
          <div>
            <h1>{sections[page]}</h1>
            <p>
              {
                [
                  "Explore a session and see how five factors shaped the decision.",
                  "Mute one vote. Compare the selected decision and the full simulation.",
                  "Inspect results after simulated costs, including missed targets.",
                  "Trace each decision to its inputs, costs and outcome.",
                  "How much did the outcome depend on one synthetic history?",
                ][page]
              }
            </p>
          </div>
          {page === 4 ? (
            <span className="studyLabel">
              200 additional histories · 2023–25
            </span>
          ) : (
            <div className="controls">
              <label className="control picker">
                <Layers />
                <select
                  aria-label="Study period"
                  value={period}
                  onChange={(e) => {
                    run(false);
                    trace("");
                    setPeriod(e.target.value as Period);
                  }}
                >
                  {Object.entries(periods).map(([id, text]) => (
                    <option key={id} value={id}>
                      {text}
                    </option>
                  ))}
                </select>
                <ChevronDown />
              </label>
              {page < 2 ? (
                dateControl
              ) : (
                <button className="control" onClick={() => exportLog(study)}>
                  <Download />
                  Ledger CSV
                </button>
              )}
            </div>
          )}
        </div>
        {page === 0 && (
          <>
            <div className="replay">
              <section className="panel market">
                <div className="markethead">
                  <div>
                    <div className="stock">
                      <div className="mark">
                        <ChartNoAxesCombined />
                      </div>
                      <h2>Lumen Systems</h2>
                      <span className="tag">FICTIONAL</span>
                    </div>
                    <div className="price">
                      {num(d.close)}{" "}
                      {i > 0 && (
                        <span className={tone(delta)}>
                          {pct(delta)} <small>1D</small>
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="switch">
                    {[21, 63, 126, 252].map((v, j) => (
                      <button
                        key={v}
                        aria-pressed={range === v}
                        onClick={() => setRange(v)}
                      >
                        {["1M", "3M", "6M", "1Y"][j]}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="legend">
                  <span>
                    <b className="linekey" />
                    Close
                  </span>
                  <span>
                    <b className="tri" />
                    Buy fill
                  </span>
                  <span>
                    <b className="tri down" />
                    Sell fill
                  </span>
                  <div className="switch">
                    <button
                      aria-label="Line view"
                      aria-pressed={!candles}
                      onClick={() => setCandles(false)}
                    >
                      <LineChart />
                    </button>
                    <button
                      aria-label="Candlestick view"
                      aria-pressed={candles}
                      onClick={() => setCandles(true)}
                    >
                      <ChartCandlestick />
                    </button>
                  </div>
                </div>
                <Chart
                  rows={rows.slice(offset, i + 1)}
                  pick={(j) => jump(offset + j)}
                  candles={candles}
                  zoom={small}
                />
                <div className="player">
                  <div className="transport">
                    <button
                      title="Previous decision"
                      aria-label="Previous decision"
                      disabled={!i}
                      onClick={() => event(-1)}
                    >
                      <SkipBack />
                    </button>
                    <button
                      className="play"
                      aria-label={play ? "Pause replay" : "Play replay"}
                      onClick={() => {
                        if (i === last) seek(0);
                        run(!play);
                      }}
                    >
                      {play ? <Pause /> : <Play />}
                    </button>
                    <button
                      title="Next decision"
                      aria-label="Next decision"
                      disabled={i === last}
                      onClick={() => event(1)}
                    >
                      <SkipForward />
                    </button>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max={last}
                    value={i}
                    aria-label="Replay session"
                    style={{
                      background: `linear-gradient(to right,var(--purple) ${(i / last) * 100}%,var(--grid) ${(i / last) * 100}%)`,
                    }}
                    onChange={(e) => jump(+e.target.value)}
                  />
                  <span>
                    {i + 1} / {rows.length}
                  </span>
                  <button
                    className="speed"
                    aria-label="Playback speed"
                    onClick={() => setSpeed(speed === 4 ? 1 : speed * 2)}
                  >
                    {speed}×
                  </button>
                </div>
              </section>
              <section className="panel decision">
                <div className="row">
                  <h2>Decision</h2>
                  <button
                    className="dim"
                    onClick={() => show(-1)}
                    aria-label="How decisions work"
                  >
                    <Info />
                  </button>
                </div>
                <div className="row verdict">
                  <strong
                    className={
                      d.action === "BUY"
                        ? "mint"
                        : d.action === "SELL"
                          ? "rose"
                          : "purple"
                    }
                  >
                    {d.action === "BUY" ? (
                      <ArrowUpRight />
                    ) : d.action === "SELL" ? (
                      <ArrowDownRight />
                    ) : (
                      <Pause />
                    )}
                    {d.action}
                  </strong>
                  <div className="tally">
                    <div>
                      {d.votes.map((v, j) => (
                        <i key={j} className={tone(v)} />
                      ))}
                    </div>
                    {positives} support · {against} oppose
                  </div>
                </div>
                <p className="reason">{d.reason}</p>
                <div className="factors">
                  {symbols.map((Icon, j) => (
                    <button key={j} onClick={() => show(j)}>
                      <Icon />
                      <div>
                        {factors[j]}
                        <small>{d.labels[j]}</small>
                      </div>
                      <span className={"vote " + tone(d.votes[j])}>
                        {["Oppose", "Neutral", "Support"][d.votes[j] + 1]}
                      </span>
                    </button>
                  ))}
                </div>
                <button
                  className="primary"
                  onClick={() => {
                    setMute(
                      Math.max(
                        0,
                        d.alternatives.findIndex((a) => a !== d.action),
                      ),
                    );
                    navigate(1);
                  }}
                >
                  <FlaskConical />
                  Run flip test
                  <ArrowRight />
                </button>
              </section>
            </div>
            <div className="shortcuts">
              <button onClick={() => (linked ? inspect(linked) : event(1))}>
                <Route />
                <div>
                  {linked ? "Trace this position" : "Next decision"}
                  <small>
                    {linked
                      ? "From vote to final outcome"
                      : "Skip unchanged sessions"}
                  </small>
                </div>
                <ArrowRight />
              </button>
              <button onClick={() => inspect(worst(study))}>
                <ShieldAlert />
                <div>
                  Investigate worst loss
                  <small>
                    {pct(worst(study).pct)} · {dateText(worst(study).exit)}
                  </small>
                </div>
                <ArrowRight />
              </button>
              <button onClick={() => navigate(4)}>
                <ChartColumnIncreasing />
                <div>
                  Compare 200 histories<small>Test how results vary</small>
                </div>
                <ArrowRight />
              </button>
            </div>
            <section className="panel recent">
              <div className="row">
                <h2>
                  <History />
                  Recent sessions
                </h2>
                <button className="text" onClick={() => navigate(3)}>
                  Full audit trail <ArrowRight />
                </button>
              </div>
              <Log
                rows={rows.slice(Math.max(0, i - 4), i + 1).reverse()}
                choose={(day) => jump(rows.indexOf(day))}
              />
            </section>
          </>
        )}
        {page === 1 && (
          <Lab
            s={study}
            day={d}
            mute={mute}
            change={setMute}
            example={example}
            small={small}
          />
        )}
        {page === 2 && (
          <Performance
            s={study}
            small={small}
            inspect={inspect}
            replay={replay}
          />
        )}
        {page === 3 && (
          <Audit
            s={study}
            open={(day) => {
              jump(rows.indexOf(day));
              navigate(0);
            }}
          />
        )}
        {page === 4 && <Evidence study={study} />}
        {activeTrade && (
          <Trace
            trade={activeTrade}
            s={study}
            close={() => trace("")}
            choose={inspect}
            replay={replay}
          />
        )}
        <footer>
          <span>
            QUANTUMX 2.1 &nbsp; / &nbsp; Fictional data · Educational simulation
            only
          </span>
          <div>
            <button
              onClick={() => {
                run(false);
                replayIntro();
              }}
            >
              <RotateCcw /> Replay intro
            </button>
            <button onClick={() => show(5)}>
              <Play />
              Watch demo
            </button>
            <button onClick={() => show(-1)}>
              <BookOpen />
              Guide
            </button>
            <button
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(location.href);
                  share(true);
                  setTimeout(() => share(false), 2000);
                } catch {
                  window.prompt("Copy link", location.href);
                }
              }}
            >
              {shared ? <Check /> : <Link2 />}
              {shared ? "Copied" : "Copy link"}
            </button>
          </div>
        </footer>
      </main>
      <dialog
        ref={dialog}
        className={help === 5 ? "movie" : ""}
        onClose={() => setHelp(-2)}
      >
        <div className="row">
          <h2>
            {help === 5
              ? "QUORUM walkthrough"
              : help >= 0
                ? factors[help]
                : "A guide to QUORUM"}
          </h2>
          <button aria-label="Close guide" onClick={() => setHelp(-2)}>
            <X />
          </button>
        </div>
        {help === 5 ? (
          <>
            <video
              autoPlay
              controls
              playsInline
              src={import.meta.env.DEV ? "./docs/demo.mp4" : "./demo.mp4"}
              aria-label="QUORUM walkthrough with AI narration"
            >
              <track kind="captions" src="./demo.vtt" srcLang="en" label="English" />
            </video>
            <p>
              AI narration and English captions ·{" "}
              <a
                className="text"
                href={import.meta.env.DEV ? "./docs/demo.mp4" : "./demo.mp4"}
                download
              >
                Download MP4
              </a>
            </p>
          </>
        ) : help >= 0 ? (
          <>
            <p>{rules[help]}</p>
            <p>
              {dateText(d.date)} · {d.labels[help]} ·{" "}
              {["Oppose", "Neutral", "Support"][d.votes[help] + 1]}
            </p>
            <button
              className="primary"
              onClick={() => {
                setMute(help);
                navigate(1);
                setHelp(-2);
              }}
            >
              Mute this factor <ArrowRight />
            </button>
          </>
        ) : (
          <>
            <p>
              <b>Start with a past session.</b> Lumen Systems is a fictional
              stock. The chart shows the closing level in simulation units and
              volume below. Arrows mark fills. Choose a weekday, use the arrow
              keys or play the timeline.
            </p>
            <p>
              <b>Five votes.</b> Three supporting votes permit entry from cash.
              Three opposing votes trigger an exit. HOLD means keeping an
              existing position. Select any factor for its rule.
            </p>
            <p>
              <b>Timing matters.</b> Simulated fills occur at the next close.
              Entries use 25% of cash including costs. Each side costs 0.05%.
              Exit triggers include 10 sessions, a 2% position loss or a 5%
              account drawdown. Losses can overshoot. A halt blocks new entries.
            </p>
            <p>
              <b>Test the explanation.</b> Mute one factor in the lab. The first
              comparison fixes the day’s starting position. The second replays
              every session. No actual securities, orders or live data are
              involved.
            </p>
            <button className="text movieLink" onClick={() => setHelp(5)}>
              <Play />
              Watch the narrated walkthrough
            </button>
            <button className="primary" onClick={example}>
              <Clock3 />
              Show a deciding vote <ArrowRight />
            </button>
          </>
        )}
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
