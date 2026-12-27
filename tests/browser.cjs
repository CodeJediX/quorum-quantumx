// Launch a temporary local server for the production bundle, or test a published URL.
const { chromium } = require("playwright");
const { createServer } = require("node:http");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const types = {
  html: "text/html",
  css: "text/css",
  js: "text/javascript",
  json: "application/json",
  woff2: "font/woff2",
  svg: "image/svg+xml",
  mp4: "video/mp4",
  vtt: "text/vtt",
  gz: "application/gzip",
  pdf: "application/pdf",
};
const server = createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  const path = "dist" + (url.pathname === "/" ? "/index.html" : url.pathname);
  if (!fs.existsSync(path) || !fs.statSync(path).isFile()) {
    res.writeHead(404);
    res.end();
    return;
  }
  res.setHeader(
    "Content-Type",
    types[path.split(".").at(-1)] || "application/octet-stream",
  );
  const size = fs.statSync(path).size;
  const range = /^bytes=(\d+)-(\d*)$/.exec(req.headers.range || "");
  res.setHeader("Accept-Ranges", "bytes");
  if (range) {
    const start = Number(range[1]);
    const end = Math.min(range[2] ? Number(range[2]) : size - 1, size - 1);
    if (start > end) {
      res.writeHead(416, { "Content-Range": "bytes */" + size }).end();
      return;
    }
    res.writeHead(206, {
      "Content-Range": `bytes ${start}-${end}/${size}`,
      "Content-Length": end - start + 1,
    });
    fs.createReadStream(path, { start, end }).pipe(res);
    return;
  }
  res.setHeader("Content-Length", size);
  fs.createReadStream(path).pipe(res);
});
async function main() {
  const remote = process.argv[2];
  if (!remote) await new Promise((r) => server.listen(0, "127.0.0.1", r));
  const base = remote || "http://127.0.0.1:" + server.address().port + "/";
  const browser = await chromium.launch({
    channel: process.env.CHROME_CHANNEL || undefined,
  });
  try {
    const p = await browser.newPage({
      viewport: { width: 1440, height: 960 },
      reducedMotion: "reduce",
    });
    const errors = [];
    p.on("pageerror", (e) => {
      console.log(e);
      errors.push(e.message);
    });
    p.setDefaultTimeout(remote ? 55000 : 10000);
    await p.goto(base, { timeout: 90000 });
    await p.locator(".decision").waitFor();
    await p.evaluate(() => document.fonts.ready);
    await p.locator("#qx-intro").waitFor({ state: "hidden" });
    assert(
      await p
        .locator(".brand img")
        .evaluate((el) => el.complete && el.naturalWidth > 0),
    );
    assert(await p.locator("#root").evaluate((el) => !el.inert));
    await p.emulateMedia({ reducedMotion: "no-preference" });
    await p.getByRole("button", { name: "Replay intro" }).click();
    await p.locator("#qx-intro").waitFor();
    assert.equal(await p.locator(".qx-star").count(), 5);
    await p.keyboard.press("Escape");
    await p.locator("#qx-intro").waitFor({ state: "hidden" });
    await p.emulateMedia({ reducedMotion: "reduce" });
    await p.evaluate(() => window.scrollTo(0, 0));
    const shot = async (name, fullPage = false) => {
      if (process.env.SHOTS)
        await p.screenshot({
          path: process.env.SHOTS + "/" + name + ".png",
          fullPage,
        });
    };
    await shot("desktop");
    assert.deepEqual(errors, []);
    await p.setViewportSize({ width: 390, height: 844 });
    await p.waitForTimeout(150);
    await shot("phone", true);
    const click = async (name) =>
      p.getByRole("button", { name, exact: true }).click();
    const validate = async () =>
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        "Page overflows",
      );
    await validate();
    await p.locator(".shortcuts button").nth(1).click();
    await p.locator(".trace").waitFor();
    await validate();
    await shot("trace-mobile");
    await click("Previous");
    await click("Next");
    await click("Close timeline");
    await click("Run flip test");
    await p.locator(".lab").waitFor();
    assert((await p.locator(".lab strong").innerText()).includes("STAY OUT"));
    await validate();
    await p.setViewportSize({ width: 1440, height: 960 });
    await p.waitForTimeout(100);
    await shot("lab");
    await p.locator(".pills button").last().click();
    assert(p.url().includes("mute=Recovery"));
    await p.reload();
    await p.locator(".lab").waitFor();
    assert.equal(
      await p.locator(".pills button").last().getAttribute("aria-pressed"),
      "true",
    );
    await click("Performance");
    await p.waitForTimeout(100);
    await shot("performance");
    await click("Double cost");
    await shot("costs");
    await click("Drawdown");
    await p.locator(".heatmap button").first().click();
    await shot("calendar", true);
    await click("Closed trades");
    assert.equal(await p.locator("tbody tr").count(), 67);
    async function download(button, pattern) {
      const waiting = p.waitForEvent("download");
      await click(button);
      const file = await waiting;
      assert.match(file.suggestedFilename(), pattern);
      assert((await file.createReadStream()) !== null);
    }
    await download("Report CSV", /study.csv/);
    await p.locator("tbody button").first().click();
    await p.locator(".trace").waitFor();
    await p.reload();
    await p.locator(".trace").waitFor();
    await click("Replay entry");
    await click("Evidence");
    await p.locator(".histogram").waitFor();
    await shot("evidence");
    await p.locator(".histogram button").first().click();
    await click("Double cost");
    await click("Drawdown");
    await download("200 runs CSV", /replications.csv/);
    await click("Audit trail");
    await p.getByLabel("Filter date").fill("2025-12-04");
    assert.equal(await p.locator("tbody tr").count(), 1);
    assert.equal(await p.locator(".checkline .mint").count(), 6);
    await shot("audit");
    await download("Ledger CSV", /ledger.csv/);
    await p.locator("tbody button").first().click();
    await click("Next session");
    assert.equal(await p.getByLabel("Replay date").inputValue(), "2025-12-05");
    await click("Previous session");
    await click("Candlestick view");
    await click("Play replay");
    await p.waitForTimeout(1300);
    await click("Pause replay");
    assert.equal(await p.getByText("YouTube ↗", { exact: true }).getAttribute("href"), "https://youtu.be/edIv4YOz38I");
    assert.match(await p.getByText("Android APK").getAttribute("href"), /QUORUM-Android.apk$/);
    await click("Watch demo");
    await p.waitForFunction(
      () => document.querySelector("video")?.readyState >= 1,
      null,
      { timeout: 60000 },
    );
    const player = p.locator("video");
    assert(await player.evaluate((v) => Math.abs(v.duration - 240) < 0.2 && !v.muted));
    await player.evaluate((v) => {
      v.querySelector("track").track.mode = "showing";
    });
    await p.waitForFunction(() => {
      const v = document.querySelector("video");
      return v.currentTime > 0.2 && v.querySelector("track").track.cues?.length >= 48;
    }, null, { timeout: 30000 });
    await p.getByLabel("Jump to chapter").selectOption("10");
    await p.waitForFunction(() => {
      const v = document.querySelector("video");
      return v.currentTime >= 200 && !v.seeking && v.readyState >= 2;
    }, null, { timeout: 45000 });
    await shot("tour-desktop");
    await p.setViewportSize({ width: 375, height: 812 });
    await p.waitForTimeout(220);
    await shot("tour-phone");
    assert(await p.locator("dialog.movie").evaluate(el => el.scrollWidth <= el.clientWidth));
    await p.setViewportSize({ width: 1440, height: 960 });
    await click("Highlights · 1:21");
    await p.waitForFunction(() => {
      const v = document.querySelector("video");
      return v.duration > 80 && v.duration < 82 && !v.muted;
    });
    await click("Full tour · 4:00");
    await p.waitForFunction(() => document.querySelector("video").duration > 239);
    await click("Close guide");
    await click("Study guide");
    await click("Show a deciding vote");
    await p.getByLabel("Study period").selectOption("validation");
    await p.waitForURL(/p=validation/);
    for (const width of [320, 375, 768, 1024, 1280]) {
      await p.setViewportSize({ width, height: 820 });
      for (const name of [
        "Replay",
        "Factor lab",
        "Performance",
        "Audit trail",
        "Evidence",
      ]) {
        await click(name);
        if (name === "Evidence") await p.locator(".histogram").waitFor();
        if (width === 375 && name === "Evidence")
          await shot("evidence-phone", true);
        await validate();
      }
    }
    await click("Replay");
    await p.getByLabel("Study period").selectOption("development");
    await p.waitForURL(/p=development/);
    for (const f of ["design.pdf", "report.pdf"]) {
      const response = await p.request.get(base + f);
      assert.equal(response.status(), 200);
      assert.equal((await response.body()).subarray(0, 4).toString(), "%PDF");
    }
    assert(!(await p.locator("body").innerText()).match(/[ÂÃ]/));
    console.log("Browser tests passed:", await p.title());
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => server.close());
