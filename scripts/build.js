import { mkdirSync, writeFileSync } from "node:fs";
import { tools } from "../docs/lib/catalog.js";
const save = (name, data) => writeFileSync("docs/" + name, data + "\n");
const n = (count, fn) =>
  Array.from({ length: count }, (_, i) => fn(i)).join("");
const svg = (body, view = "0 0 120 120") =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${view}" fill="#191916">${body}</svg>`;
const mark = `<path fill-rule="evenodd" d="M12 12H75A27 27 0 0 1 93 59A26 26 0 0 1 76 108H12L36 60ZM50 32L42 50H73A9 9 0 1 0 73 32ZM54 70L45 88H76A9 9 0 0 0 76 70Z"/>`;
save(
  "assets/benchroom.svg",
  svg('<rect width="120" height="120" rx="21" fill="#ff603c"/>' + mark),
);
const icons = {
  sift: n(
    4,
    (i) =>
      `<path transform="translate(${12 + i * 10} ${13 + i * 25})" d="M9 0 H${96 - i * 20}L${87 - i * 20} 18H0Z"/>`,
  ),
  patch: `<path d="M48 5L14 39H33V74H61V39H82Z M72 115L106 81H87V46H66V81H38Z" />`,
  relay: n(
    6,
    (i) =>
      `<rect x="${6 + 18 * i}" y="${60 - [16, 33, 53, 25, 43, 19][i]}" width="13" height="${2 * [16, 33, 53, 25, 43, 19][i]}" rx="6.5"/>`,
  ),
  plot: n(
    4,
    (i) => `<path d="M${8 + i * 27} 106v-${20 + i * 21}l22 -12V106z"/>`,
  ),
  ink: `<path fill-rule="evenodd" d="M60 6a54 54 0 1 0 .1 0M60 17v86a43 43 0 0 0 0-86M60 35a25 25 0 1 0 0 50z"/>`,
  loom: n(
    12,
    (i) =>
      `<path transform="rotate(${i * 30} 60 60)" d="M60 4Q85 11 73 43L60 40Z"/>`,
  ),
  bit: [
    "001000100",
    "000101000",
    "001111100",
    "011111110",
    "110111011",
    "111111111",
    "101111101",
    "101000101",
    "000101000",
  ]
    .map((s, y) =>
      n(9, (x) =>
        s[x] === "1"
          ? `<rect x="${6 + x * 12}" y="${6 + y * 12}" width="12" height="12"/>`
          : "",
      ),
    )
    .join(""),
  overlap: n(
    6,
    (i) =>
      `<ellipse transform="rotate(${30 * i} 60 60)" cx="60" cy="60" rx="23" ry="51" fill="none" stroke="#191916" stroke-width="4"/>`,
  ),
  tempo: n(
    12,
    (i) =>
      `<rect transform="rotate(${i * 30} 60 60)" x="55" y="5" width="10" height="${13 + i * 2.7}"/>`,
  ),
  settle: `<path d="M9 48L39 18H110L80 48ZM9 102L39 72H110L80 102Z"/><circle cx="24" cy="68" r="13"/><circle cx="96" cy="52" r="13"/>`,
};
const github = "https://github.com/buildgrant/benchroom";
const arrow =
  '<svg viewBox="0 0 20 20" aria-hidden="true" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M4 16 16 4M4 4H16V16"/></svg>';
function shell(body, t) {
  const base = t ? "../" : "./";
  const label = t
    ? t.name + " — " + t.summary + " | Benchroom"
    : "Benchroom — Ten tools for data, design and time";
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; connect-src 'none'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; object-src 'none'; base-uri 'none'; form-action 'none'">
<title>${label}</title><meta name="description" content="${t ? t.summary : "Ten open-source utilities."} Work in your browser without accounts, analytics or file uploads.">
<link rel="icon" href="${base}assets/${t?.id || "benchroom"}.svg"><link rel="stylesheet" href="${base}style.css"></head>
<body><header><a class="brand" href="${base}index.html"><img width="36" height="36" alt="" src="${base}assets/benchroom.svg">Benchroom</a>
<nav>${t ? '<a href="../index.html">All tools</a>' : '<a href="#about">About</a>'}<a href="${github}">GitHub ${arrow}</a></nav></header>
<main>${body}</main><footer><span>BuildGrant / Benchroom</span><span>Open source · MIT</span></footer>
<script type="module" src="${base}${t ? "lib/app.js" : "lib/gallery.js"}"></script></body></html>`;
}
for (const t of tools) {
  save("assets/" + t.id + ".svg", svg(icons[t.id]));
  mkdirSync("docs/" + t.id, { recursive: true });
  save(
    t.id + "/index.html",
    shell(
      `<div class="tool" data-tool="${t.id}" style="--tone:${t.color}">
<section class="heading"><div class="symbol"><img src="../assets/${t.id}.svg" alt=""></div><div><span class="mono">${t.group} / ${t.number}</span><h1>${t.name}</h1></div><p>${t.summary}</p></section>
<div id="work"></div><p class="message" role="status"></p><noscript>Enable JavaScript to use this tool.</noscript></div>`,
      t,
    ),
  );
}
save(
  "index.html",
  shell(`<section class="hero"><div><span class="mono"><b></b> Collection 01 / 10 tools</span><h1>Small tools<span>.</span><br>Good work<span>.</span></h1></div>
<p>A workbench for data, design and time. Everything runs in your browser. Your files stay with you.</p></section>
<section aria-label="Find tools" class="filters"><div>${["All", "Data", "Design", "Time"].map((g, i) => `<button aria-pressed="${!i}">${g}</button>`).join("")}</div><label class="search"><svg width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg><input type="search" placeholder="Find a tool" aria-label="Find a tool"><kbd>/</kbd></label></section>
<div class="catalog">${tools.map((t) => `<a class="card" style="--tone:${t.color}" href="./${t.id}/index.html"><div class="poster"><span class="mono">${t.number}</span><img src="./assets/${t.id}.svg" alt="">${arrow}</div><h2>${t.name}</h2><p>${t.summary}</p></a>`).join("")}</div><p id="count" role="status"></p>
<details id="about"><summary>About Benchroom</summary><p>Pick a tool, edit its example, then copy or download the result. Refreshing clears your edits. These tools run in memory without file uploads or analytics. Your browser and hosting provider may still keep standard page history and access logs.</p><a href="${github}">Read the source on GitHub ↗</a></details>`),
);
save(".nojekyll", "");
