import { readFileSync } from "node:fs";
import { defineConfig } from "vite";
import { mark, type } from "./scripts/identity.mjs";

// Inline the small intro so first paint doesn't depend on React, fonts or a request.
function intro() {
  const file = (id) =>
    readFileSync(new URL("./src/intro." + id, import.meta.url), "utf8");
  const rays = Array.from(
    { length: 60 },
    (_, i) =>
      `<path d="M0 -134v${i % 12 === 0 ? 10 : i % 3 === 0 ? 6 : 3}" transform="rotate(${i * 6})"/>`,
  ).join("");
  const lights = Array.from(
    { length: 5 },
    (_, i) =>
      `<g transform="rotate(${i * 72})"><circle class="qx-star" style="--order:${i}" cy="-108" r="3.1"/></g>`,
  ).join("");
  const waves = Array.from({ length: 22 }, (_, i) => {
    const wiggle = i * 4.5;
    return `<path d="M-50 ${180 + wiggle} C250 ${-45 + wiggle * 2.9} 310 ${525 - wiggle * 2.3} 675 ${200 + wiggle * 0.3} C930 ${60 + wiggle * 1.9} 1060 ${-16 + wiggle * 3.3} 1490 ${240 - wiggle * 0.8}" />`;
  }).join("");
  return file("html")
    .replace("<!--symbol-->", mark)
    .replace("<!--name-->", type)
    .replace("<!--rays-->", rays)
    .replace("<!--lights-->", lights)
    .replace("<!--waves-->", waves);
}
export default defineConfig({
  plugins: [
    {
      name: "quorum-intro",
      transformIndexHtml(html) {
        const css = readFileSync(
          new URL("./src/intro.css", import.meta.url),
          "utf8",
        );
        return html
          .replace("</head>", `<style>${css}</style></head>`)
          .replace("<!--intro-->", intro());
      },
    },
  ],
});
