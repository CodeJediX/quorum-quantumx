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
    p.setDefaultTimeout(10000);
    await p.goto(base, { timeout: 45000 });
    await p.locator(".decision").waitFor();
    await p.evaluate(() => document.fonts.ready);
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
    await click("Audit trail");
    await p.getByLabel("Filter date").fill("2025-12-04");
    assert.equal(await p.locator("tbody tr").count(), 1);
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
      ]) {
        await click(name);
        await validate();
      }
    }
    await p.getByLabel("Study period").selectOption("development");
    await p.waitForURL(/p=development/);
    for (const f of ["design.pdf", "report.pdf"]) {
      const response = await p.request.get(base + f);
      assert.equal(response.status(), 200);
      assert.equal((await response.body()).subarray(0, 4).toString(), "%PDF");
    }
    console.log(await p.title());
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
