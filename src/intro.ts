// The HTML splash is visible before the app bundle runs. Only the first load
// owns it. Later period changes keep the small inline progress indicator.
const startTime = performance.now();
const splash = document.getElementById("qx-intro")!;
const content = document.getElementById("root")!;
const statusLine = splash.querySelector(".qx-progress span")!;
const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
let dismissed = false;
let canExit = false;
let timer: number | undefined;
let hide: number | undefined;

function dismiss() {
  if (!canExit) return;
  canExit = false;
  dismissed = true;
  clearTimeout(timer);
  splash.classList.add("qx-out");
  content.inert = false;
  window.removeEventListener("keydown", skip);
  splash.removeEventListener("click", dismiss);
  hide = window.setTimeout(
    () => {
      splash.hidden = true;
    },
    reduced.matches ? 0 : 330,
  );
}
function skip(e: KeyboardEvent) {
  if (["Escape", "Enter", " ", "Tab"].includes(e.key)) dismiss();
}
function finish(wait: number) {
  canExit = true;
  splash.addEventListener("click", dismiss);
  window.addEventListener("keydown", skip);
  if (wait <= 0) dismiss();
  else timer = window.setTimeout(dismiss, wait);
}
export function ready(failed = false) {
  if (dismissed || canExit) return;
  statusLine.textContent = failed ? "Could not load study" : "Study ready";
  splash.classList.add("qx-ready");
  const elapsed = performance.now() - startTime;
  const instant = failed || reduced.matches || location.hash.includes("trade=");
  finish(
    instant
      ? 0
      : Math.max(
          0,
          1550 -
            Math.max(
              elapsed,
              performance.now() -
                (performance.getEntriesByName("first-paint")[0]?.startTime ??
                  startTime),
            ),
        ),
  );
}
export function replayIntro() {
  if (!dismissed || canExit) return;
  clearTimeout(hide);
  splash.hidden = false;
  content.inert = true;
  splash.classList.remove("qx-out", "qx-ready");
  splash.setAttribute("aria-label", "QUORUM by QuantumX");
  statusLine.textContent = "Five votes. One decision.";
  splash.getAnimations({ subtree: true }).forEach((a) => (a.currentTime = 0));
  finish(reduced.matches ? 1800 : 3600);
}
statusLine.textContent = "Loading study…";
