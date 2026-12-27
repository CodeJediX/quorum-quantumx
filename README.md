# QUORUM by QuantumX

![QUORUM symbol and custom lettering](docs/quorum.png)

**Five votes. One decision. Every reason on record.**

[Open the simulation](https://codejedix.github.io/quorum-quantumx/) · [Watch on YouTube](https://youtu.be/edIv4YOz38I) · [Android APK](https://github.com/CodeJediX/quorum-quantumx/releases/download/v2.3.0/QUORUM-Android.apk) · [81-second highlights](https://codejedix.github.io/quorum-quantumx/demo.mp4) · [Try the flip test](https://codejedix.github.io/quorum-quantumx/#view=lab&p=final&d=2025-12-04&mute=Trend) · [Read the study](public/report.pdf) · [Design and AI disclosure](public/design.pdf)

![QUORUM decision replay on a simulated December session](docs/replay.png)

QUORUM is a classroom experiment for Dumroo Problem 1. It follows a single fictional stock over a fixed synthetic US market calendar. A Python study computes every result offline. A React and TypeScript viewer lets you question the results without changing the original run. There are no accounts, real securities, order connections or live prices.

## Native Android app

[Download the signed Android APK](https://github.com/CodeJediX/quorum-quantumx/releases/download/v2.3.0/QUORUM-Android.apk) · [Build from source](android/README.md)

Replay the fictional study on Android 8.0 or later. Drag across a chart, star a date and share a link to that session. The three study periods, 200 extra histories, both narrated videos and the reports are bundled for offline use. Codex assisted with the native app and its build scripts.

[![QUORUM walkthrough on YouTube](docs/tour-cover.jpg)](https://youtu.be/edIv4YOz38I)

## Follow a decision through the website

Choose **Watch demo** in the footer. The four-minute tour shows the site in use with AI narration, English captions and a chapter menu. Switch to **Highlights** for the shorter video. Both are included offline.

| Time | What to follow |
| --- | --- |
| 0:00 | Open the guide and choose a deciding vote. |
| 0:20 | Change periods, inspect the chart and play the simulation. |
| 0:40 | Open each of the five factor rules. |
| 1:00 | Compare the decision date with the fill date. |
| 1:20 | Mute one vote and compare the full-period experiments. |
| 1:40 | Inspect the account, drawdown and double-cost views. |
| 2:00 | Select a month, inspect positions and export a report. |
| 2:20 | Trace the largest loss and replay a timeline step. |
| 2:40 | Inspect the distribution across 200 additional histories. |
| 3:00 | Interpret the counts and download the runs. |
| 3:20 | Filter the ledger and find the checks and documentation. |
| 3:40 | Reopen the selected day and copy its link. |

[Full video](docs/walkthrough.mp4) · [English captions](public/walkthrough.vtt)

## Visual identity

Use **Replay intro** in the footer to show the five lights and the animated Q again. The intro is inline, works offline and honors reduced motion. A tap or Escape dismisses the animation once data is available. Ordinary navigation skips it.

[Download the logo kit](https://github.com/CodeJediX/quorum-quantumx/releases/download/v2.1.0/QUORUM-Brand.zip) · [Symbol](public/quorum.svg) · [Dark background](public/quorum-logo.svg) · [Light background](public/quorum-ink.svg)

The original SVG geometry is in [scripts/identity.mjs](scripts/identity.mjs). Run `npm run identity` after editing it. The Vite plugin uses the same paths in [the intro](src/intro.html). Motion is defined in [intro.css](src/intro.css). OpenAI Codex also created the vector artwork, animation and exports for this update.

## New in 2.0

- [Inspect the worst loss](https://codejedix.github.io/quorum-quantumx/#view=replay&p=final&d=2024-02-15&trade=2024-02-15). The exit vote came first. A price change before settlement pushed the net position loss to 3.43%. Select any step to replay that date.
- [Explore monthly returns](https://codejedix.github.io/quorum-quantumx/#view=performance&p=final). Pick a calendar cell to see the month’s account change and each position closed within it.
- [Compare 200 extra histories](https://codejedix.github.io/quorum-quantumx/#view=evidence&p=final). Switch the histogram between net return, double cost and drawdown. Select an interval for an exact count or download the paired results.
- [Verify the ledger](https://codejedix.github.io/quorum-quantumx/#view=audit&p=final). The browser checks position values, cash, final balances, fees, fill timing and monthly totals.
- Choose **Highlights** inside the video player for the 81-second overview. The [video](docs/demo.mp4) includes AI-generated English narration and optional [captions](public/demo.vtt). The offline bundle includes the video, both PDFs, all data and fonts.

![Results for 200 additional synthetic histories](docs/evidence.png)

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

## Follow-up experiment

The original 2023–25 result and both earlier archives are unchanged. The follow-up is exploratory and was designed after reviewing the held-out period. [The protocol](https://github.com/CodeJediX/quorum-quantumx/commit/bd64ade) uses every seed from 27122027 to 27122226, excluding the original seed. Each history uses the same weekday calendar, drift, volatility cycle and artificial activity process. Only random draws change. No histories were removed.

The median net return was 3.31%. The 10th and 90th percentiles were −2.52% and +11.18%. The 5% account halt activated in 48 of 200 histories. Positive outcomes fell from 147 to 118 at double cost. The counts describe this generator only.

Run `python -m study.replications --check` to verify the full follow-up against [the included results](public/replications.json). The study uses the same three-vote threshold for every omission and compares matched runs. Each row contains both net returns, worst drawdown, account halt status, number of trades, target months, buy-and-hold return and the five muted returns in the order shown in the app.

## Code map

- [Study engine](study/engine.py) generates and checks observations, computes votes and processes the account.
- [Evidence builder](study/run.py) runs factor omissions, benchmarks and double costs.
- [Replay](src/main.tsx), [charts](src/Chart.tsx) and [analysis screens](src/Screens.tsx) read the same JSON files. [Exports](src/data.ts) use those same records.
- [Tests](tests) include synthetic edge cases and a desktop and mobile browser walkthrough.
- [Third-party notices](public/NOTICES.txt) cover the bundled fonts, components and icons.

## Credits and boundaries

An AI-assisted QuantumX project. OpenAI Codex contributed planning, implementation, tests, reporting and deployment. Codex also scripted and edited the demo. OpenAI Sound generated the English narration. The previous AEGIS project inspired the recovery question and replay concept. No prior AEGIS code was copied. Read the [one-page design and AI log](public/design.pdf) for corrections, omissions and limits. This repository is an educational simulation, with no connection to a broker.

