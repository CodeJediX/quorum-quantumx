// Master paths for the icon and six custom letters. All artwork is self-contained.
import { writeFileSync } from "node:fs";
export const mark = `<defs>
  <linearGradient id="loop" gradientUnits="userSpaceOnUse" x1="24" y1="10" x2="90" y2="110">
    <stop stop-color="#dfd4ff"/><stop offset=".46" stop-color="#b699ff"/><stop offset="1" stop-color="#7141ee"/>
  </linearGradient>
  <linearGradient id="fold" gradientUnits="userSpaceOnUse" x1="93" y1="19" x2="88" y2="87">
    <stop stop-color="#c2a9ff"/><stop offset="1" stop-color="#7041e1"/>
  </linearGradient>
  <linearGradient id="tail" gradientUnits="userSpaceOnUse" x1="54" y1="61" x2="120" y2="115">
    <stop stop-color="#bdffe7"/><stop offset=".48" stop-color="#55f1c4"/><stop offset="1" stop-color="#18bbab"/>
  </linearGradient>
</defs>
<g class="qx-loop">
  <path fill="url(#loop)" d="M105 90C111.6 81.3 115 70.9 115 59C115 28.6 90.4 4 60 4S5 28.6 5 59S29.6 114 60 114Q70.7 114 82 109.5L64.3 90.3Q62.1 90.6 60 90.6A31.6 31.6 0 1 1 89.6 70.2Z"/>
  <path fill="url(#fold)" d="M30 13C38 7.3 49.1 4 60 4C90.4 4 115 28.6 115 59C115 70.9 111.6 81.3 105 90L89.6 70.2C98 30 67 1 30 13Z"/>
</g>
<path class="qx-tail" fill="url(#tail)" d="M48 58H74L125 116H99Z"/>`;
export const type = `<g fill="currentColor" fill-rule="evenodd">
<path d="M31 0H41Q70 0 70 29V33Q70 43 65 49L52.6 35.5Q53 34 53 30Q53 15 40 15H30Q17 15 17 30V34Q17 49 31 49H34L48 63Q44 64 40 64H31Q0 64 0 34V30Q0 0 31 0ZM30 32H46L76 64H60Z"/>
<path transform="translate(87)" d="M0 1H17V36Q17 49 30 49H36Q49 49 49 36V1H66V37Q66 64 37 64H29Q0 64 0 37Z"/>
<path transform="translate(166)" d="M30 0H41Q71 0 71 30V34Q71 64 41 64H30Q0 64 0 34V30Q0 0 30 0ZM30 15Q17 15 17 30V34Q17 49 30 49H41Q54 49 54 34V30Q54 15 41 15Z"/>
<path transform="translate(251)" d="M0 1H41Q65 1 65 23Q65 38 52 43L69 63H48L25 34H40Q48 34 48 25Q48 16 40 16H17V63H0Z"/>
<path transform="translate(330)" d="M0 1H17V36Q17 49 30 49H36Q49 49 49 36V1H66V37Q66 64 37 64H29Q0 64 0 37Z"/>
<path transform="translate(411)" d="M0 63V1H19L40 34L61 1H80V63H63V26L44 55H36L17 26V63Z"/>
</g>`;
const svg = (box, content, color = "#f5f5ff") =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" color="${color}" role="img" aria-label="QUORUM">${content}</svg>`;
export const markSVG = svg("0 0 128 120", mark);
export const typeSVG = svg("0 0 491 64", type);
const lockup = `<g transform="translate(0 4)">${mark}</g><g transform="translate(149 32)">${type}</g>`;
export const logoSVG = svg("0 0 645 128", lockup);
export const darkInkSVG = svg("0 0 645 128", lockup, "#141326");
if (process.argv[1]?.endsWith("identity.mjs")) {
  for (const [name, art] of Object.entries({
    quorum: markSVG,
    "quorum-type": typeSVG,
    "quorum-logo": logoSVG,
    "quorum-ink": darkInkSVG,
  }))
    writeFileSync("public/" + name + ".svg", art + "\n");
}
