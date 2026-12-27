# QUORUM by QuantumX

**Five votes. One decision. Every reason on record.**

[Open the simulation](https://codejedix.github.io/quorum-quantumx/) · [Watch the 59-second demo](docs/demo.mp4) · [Try the flip test](https://codejedix.github.io/quorum-quantumx/#view=lab&p=final&d=2025-12-04&mute=Trend) · [Read the study](public/report.pdf) · [Design and AI disclosure](public/design.pdf)

![QUORUM decision replay on a simulated December session](docs/replay.png)

QUORUM is a classroom experiment for Dumroo Problem 1. It follows a single fictional stock over a fixed synthetic US market calendar. A Python study computes every result offline. A React and TypeScript viewer lets you question the results without changing the original run. There are no accounts, real securities, order connections or live prices.

## Start with the deciding vote

1. Open **Replay** on 4 December 2025. Trend, volume and close location support entry. Momentum opposes and recovery is neutral.
2. Select **Run flip test**. Muting trend leaves two supporters. BUY becomes STAY OUT. The first comparison holds the position fixed.
3. Scroll down for the full-period experiment. Removing a vote also changes later positions, turnover and fees. Try muting volume for a different result.
4. Open **Performance**, select **Double cost**, then inspect the months that missed the target.
5. Filter **Audit trail** by date. Select a row to replay it or export the full CSV.

## Run the offline bundle

Download the [complete release](https://github.com/CodeJediX/quorum-quantumx/releases/latest/download/QUORUM-QuantumX.zip), extract it and run `python offline.py` inside the extracted QUORUM folder. The bundled viewer needs only Python 3.11 and a browser. It serves local files on loopback and opens a browser tab. Stop it with Ctrl+C.

## Reproduce locally

Use Node 22.18+ with npm and Python 3.11. The Python experiment and tests use only the standard library. No keys or database setup.

```sh
git clone https://github.com/CodeJediX/quorum-quantumx.git
cd quorum-quantumx
npm ci
npm run dev
```

The local address appears in the terminal. Frozen study files are included. For a production build run `npm run build` and then `npm run preview`. Serve the resulting dist directory over HTTP.

| Command | Purpose |
| --- | --- |
| `npm test` | Check timing, missing sessions, fees, exits, halts and reconciliation |
| `python -m study.run --check` | Regenerate in memory and compare all three JSON files byte for byte |
| `python -m study.run --period development` | Rebuild only the development archive after an experimental change |
| `python -m study.run` | Rebuild all three archives. Preserve the original before experimenting |
| `python -m pip install reportlab==4.5.1` and `python -m study.papers` | Rebuild the original PDF handouts. The commentary is specific to the frozen study |
| `npm install --no-save playwright@1.66.1`, `npx playwright install chromium`, `node tests/browser.cjs` | Smoke-test the built app in a browser after building. Pass the public URL as a final argument to test the deployment |

## Study protocol

The fictional Lumen Systems series starts in August 2015. Each weekday is a session including holidays. A seeded process generates price gaps, changing drift and volatility, daily ranges and volume. No vendor data was used. All measurements are in fictional units. The archive checksum is visible in Audit trail.

| Stage | Dates | Use |
| --- | --- | --- |
| Warm-up | Aug–Dec 2015 | Prior context |
| Development | 2016–20 | Implementation |
| Validation | 2021–22 | Checks before the final run |
| Final test | 2023–25 | Fixed rules and comparisons, 783 observations |

The generator and rules were frozen before viewing final results. The [initial study commit](https://github.com/CodeJediX/quorum-quantumx/commit/6d527b3) records that specification. Each evaluation begins with 10,000 units in cash. The five votes are trend, momentum, volume, close location and recovery. See [the rule definitions](study/engine.py) or click a factor in the app. Three votes in the same direction are required. While holding, a lack of exit triggers means HOLD. In cash, a lack of entry support means STAY OUT.

Signals use only completed sessions and settle at the following close. Entries use 25% of cash including cost. One position maximum. Simulated cost is 0.05% each way. Time exits trigger after ten sessions. A 2% position loss or 5% account drawdown triggers an exit. The account halt prevents re-entry. These thresholds can be exceeded before settlement. The last session liquidates any remaining position by prior agreement. Buy and hold invests all capital at the first close and pays both fees. Its exposure differs from QUORUM's.

## What failed?

The full synthetic test gained **1.27%** over three years. Buy and hold gained **12.93%**. Only **8 of 36** months reached the 0.5% target. There were **26 wins in 67** closed positions. Peak-to-trough decline was **3.78%**. Five positions lost more than 2%. Double costs reduced the return to **−0.42%**.

Removing trend reduced the result. Removing any one of the other four factors improved it on this path. We keep all five in the frozen report. This is a single synthetic sample, with no taxes, intraday execution, liquidity constraints, dividends or market impact. The results do not establish real-market performance.

## Code map

- [Study engine](study/engine.py) generates and checks observations, computes votes and processes the account.
- [Evidence builder](study/run.py) runs factor omissions, benchmarks and double costs.
- [Replay](src/main.tsx), [charts](src/Chart.tsx) and [analysis screens](src/Screens.tsx) read the same JSON files. [Exports](src/data.ts) use those same records.
- [Tests](tests) include synthetic edge cases and a desktop and mobile browser walkthrough.
- [Third-party notices](public/NOTICES.txt) cover the bundled fonts, components and icons.

## Credits and boundaries

An AI-assisted QuantumX project. OpenAI Codex contributed planning, implementation, tests, reporting and deployment. The previous AEGIS project inspired the recovery question and replay concept. No prior AEGIS code was copied. Read the [one-page design and AI log](public/design.pdf) for corrections, omissions and limits. This repository is an educational simulation, with no connection to a broker.

