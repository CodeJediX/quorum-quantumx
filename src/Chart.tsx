import { useState, useRef, useEffect } from "react";
import { Day, num, dateText } from "./data";
type Props = {
  rows: Day[];
  pick?: (i: number) => void;
  comparison?: number[];
  equity?: boolean;
  draw?: boolean;
  candles?: boolean;
  zoom?: boolean;
};
export default function Chart({
  rows,
  pick,
  comparison,
  equity,
  draw,
  candles,
  zoom,
}: Props) {
  const [hover, setHover] = useState<number | null>(null);
  const ix = hover === null ? null : Math.min(hover, rows.length - 1);
  const ref = useRef<HTMLDivElement>(null);
  const [W, width] = useState(800);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width: w, height: h } = entry.contentRect;
      if (h > 0) width(Math.max(300, Math.round((316 * w) / h)));
    });
    observer.observe(ref.current!);
    return () => observer.disconnect();
  }, []);
  const H = 316,
    L = 12,
    R = W - (zoom ? 67 : 63),
    T = 17,
    B = equity ? 272 : 220;
  const vals = rows.map((r) =>
    draw ? r.drawdown * 100 : equity ? r.value : r.close,
  );
  const all = vals.concat(
    comparison ?? [],
    candles ? rows.flatMap((r) => [r.low, r.high]) : [],
  );
  const lo = Math.min(...all),
    hi = Math.max(...all),
    span = hi - lo || Math.max(0.01, hi * 0.02);
  const floor = lo - 0.06 * span,
    ceil = hi + 0.06 * span;
  const maxVol = Math.max(...rows.map((r) => r.volume));
  const X = (i: number) => L + (R - L) * (i / Math.max(1, rows.length - 1));
  const Y = (n: number) => B - ((B - T) * (n - floor)) / (ceil - floor);
  const line = (series: number[]) =>
    series
      .map((n, i) => (i ? "L" : "M") + X(i).toFixed(2) + " " + Y(n).toFixed(2))
      .join(" ");
  const last = rows.length - 1,
    step = Math.min(10, ((R - L) / rows.length) * 0.58);
  const cursor = (
    e: React.PointerEvent<SVGSVGElement> | React.MouseEvent<SVGSVGElement>,
  ) => {
    const box = e.currentTarget.getBoundingClientRect();
    return Math.max(
      0,
      Math.min(
        last,
        Math.round(
          ((((e.clientX - box.left) / box.width) * W - L) / (R - L)) * last,
        ),
      ),
    );
  };
  const n = zoom ? (last > 260 ? 3 : 4) : 6;
  const ticks = [
    ...new Set(
      Array.from({ length: n }, (_, j) => Math.round((last * j) / (n - 1))),
    ),
  ];
  const fmt = (v: number) => (draw ? num(v, 1) + "%" : num(v, equity ? 0 : 2));
  const color = draw ? "#ff8397" : "#a794ff";
  return (
    <div ref={ref} className={"plot " + (pick ? "interactive" : "")}>
      <svg
        role="img"
        aria-label={
          equity
            ? "Simulation performance over the selected period"
            : "Fictional closing prices and volume through " + rows[last].date
        }
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="none"
        onPointerMove={(e) => setHover(cursor(e))}
        onPointerLeave={() => setHover(null)}
        onClick={(e) => {
          pick?.(cursor(e));
          if (pick) setHover(null);
        }}
      >
        <defs>
          <linearGradient id="wash" x1="0" y1="0" x2="0" y2="1">
            <stop stopColor={color} stopOpacity=".32" />
            <stop offset="1" stopColor={color} stopOpacity=".01" />
          </linearGradient>
        </defs>
        {Array.from({ length: 5 }, (_, j) => {
          const v = floor + ((ceil - floor) * j) / 4;
          return (
            <g key={j}>
              <line
                x1={L}
                x2={R}
                y1={Y(v)}
                y2={Y(v)}
                stroke="var(--grid)"
                strokeDasharray="4 5"
              />
              <text x={W - 1} y={Y(v) + 4} textAnchor="end">
                {fmt(v)}
              </text>
            </g>
          );
        })}
        {ticks.map((i, k) => (
          <g key={i}>
            <line
              x1={X(i)}
              x2={X(i)}
              y1={T}
              y2={H - 34}
              stroke="var(--grid)"
              strokeOpacity=".6"
              strokeDasharray="3 6"
            />
            <text
              x={X(i)}
              y={H - 7}
              textAnchor={k === 0 ? "start" : i === last ? "end" : "middle"}
            >
              {last > 260
                ? rows[i].date.slice(0, 7)
                : dateText(rows[i].date, false)}
            </text>
          </g>
        ))}
        {!equity &&
          rows.map((r, i) => (
            <rect
              key={i}
              x={X(i) - step / 2}
              y={280 - (44 * r.volume) / maxVol}
              width={step}
              height={(44 * r.volume) / maxVol}
              fill={r.close >= r.open ? "var(--mint)" : "var(--rose)"}
              opacity=".42"
              rx="1"
            />
          ))}
        {!candles && (
          <>
            <path
              d={
                line(vals) +
                " L" +
                X(last) +
                " " +
                B +
                " L" +
                L +
                " " +
                B +
                " Z"
              }
              fill="url(#wash)"
            />
            <path
              d={line(vals)}
              fill="none"
              stroke={color}
              strokeWidth={equity ? 1.8 : 2.7}
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </>
        )}
        {candles &&
          rows.map((r, i) => {
            const c = r.close >= r.open ? "var(--mint)" : "var(--rose)";
            return (
              <g key={i}>
                <line
                  x1={X(i)}
                  x2={X(i)}
                  y1={Y(r.low)}
                  y2={Y(r.high)}
                  stroke={c}
                />
                <rect
                  x={X(i) - step / 2}
                  y={Math.min(Y(r.open), Y(r.close))}
                  width={step}
                  height={Math.max(1, Math.abs(Y(r.open) - Y(r.close)))}
                  fill={c}
                />
              </g>
            );
          })}
        {comparison && (
          <path
            d={line(comparison)}
            stroke="#eebf72"
            strokeWidth="1.7"
            fill="none"
          />
        )}
        {!equity &&
          rows.map((r, i) => {
            if (!r.fill) return null;
            const buy = r.fill === "BUY";
            return (
              <g
                key={i}
                transform={`translate(${X(i)},${Y(r.close) + (buy ? 14 : -14)}) rotate(${buy ? 0 : 180})`}
              >
                <path
                  d="M0 -6 L6 5 L-6 5Z"
                  fill={buy ? "var(--mint)" : "var(--rose)"}
                  stroke="var(--panel)"
                  strokeWidth="1.3"
                />
              </g>
            );
          })}
        {!candles && (
          <>
            <circle
              cx={X(last)}
              cy={Y(vals[last])}
              r="10"
              fill={color}
              opacity=".2"
            />
            <circle
              cx={X(last)}
              cy={Y(vals[last])}
              r="4.6"
              fill={color}
              stroke="white"
              strokeWidth="1.5"
            />
          </>
        )}
        {ix !== null && (
          <>
            <line
              x1={X(ix)}
              x2={X(ix)}
              y1={T}
              y2={H - 34}
              stroke="var(--soft)"
              strokeDasharray="4 4"
            />
            <circle cx={X(ix)} cy={Y(vals[ix])} r="4" fill="white" />
          </>
        )}
      </svg>
      {ix !== null && (
        <div
          className="tip"
          style={{
            left: Math.min(94, Math.max(3, (X(ix) / W) * 100)) + "%",
            transform: X(ix) > W * 0.5 ? "translateX(-100%)" : "",
          }}
        >
          {dateText(rows[ix].date)}
          <b>
            {fmt(vals[ix])} {rows[ix].fill}
          </b>
          {comparison && <span>Comparison {fmt(comparison[ix])}</span>}
          {!equity && (
            <>
              O {num(rows[ix].open)} · H {num(rows[ix].high)}
              <br />L {num(rows[ix].low)} · Vol {num(rows[ix].volume, 0)}
            </>
          )}
        </div>
      )}
    </div>
  );
}
