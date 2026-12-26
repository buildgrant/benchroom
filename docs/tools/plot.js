import {
  layout,
  area,
  row,
  select,
  field,
  val,
  escape,
  graphics,
} from "../lib/ui.js";
import { readCSV } from "../lib/csv.js";
export function chart(raw, title, color, line) {
  const [header, ...rows] = readCSV(raw);
  if (header.length !== 2 || !rows.length || rows.length > 120)
    throw Error("Use two columns, one header row and 1–120 data rows.");
  const values = rows.map(([k, v], i) => {
    const x = Number(v);
    if (!k.trim() || !v.trim() || !isFinite(x) || Math.abs(x) > 1e15)
      throw Error("Check the label and number in data row " + (i + 1) + ".");
    return x;
  });
  if (!/^#[0-9a-f]{6}$/i.test(color)) throw Error("Use a six-digit hex color.");
  const lo = Math.min(0, ...values),
    hi = Math.max(0, ...values) || (lo === 0 ? 1 : 0);
  const step = 824 / values.length,
    x = (i) => 120 + step * (i + 0.5),
    y = (v) => 455 - 324 * ((v - lo) / (hi - lo));
  const fmt = new Intl.NumberFormat("en", {
    notation: "compact",
    maximumSignificantDigits: 3,
  });
  const short = (s, max) =>
    escape(s.length > max ? s.slice(0, max - 1) + "…" : s);
  const grid = Array.from({ length: 5 }, (_, i) => {
    const v = lo + ((hi - lo) * i) / 4;
    return `<path stroke="#dadbd6" d="M120 ${y(v)}H944"/><text x="107" y="${y(v) + 5}" text-anchor="end">${fmt.format(v)}</text>`;
  }).join("");
  const items = rows
    .map(([k, v], i) => {
      const cx = x(i),
        cy = y(values[i]),
        w = Math.min(104, step * 0.72);
      const shape = line
        ? `<circle cx="${cx}" cy="${cy}" r="${Math.min(step / 3, 6)}"/>`
        : `<rect x="${cx - w / 2}" y="${Math.min(cy, y(0))}" width="${w}" height="${Math.abs(cy - y(0))}" rx="2"/>`;
      return (
        `<g fill="${color}"><title>${escape(k)} · ${escape(v)}</title>${shape}</g>` +
        (i % Math.ceil(rows.length / 8) === 0
          ? `<text text-anchor="middle" x="${cx}" y="487">${short(k, 9)}</text>`
          : "")
      );
    })
    .join("");
  const points = values.map((v, i) => x(i) + "," + y(v)).join(" ");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="540" viewBox="0 0 1000 540" role="img" aria-label="${escape(title)}" font-family="Arial,sans-serif" font-size="16" fill="#181817"><title>${escape(title)}</title><desc>${escape(raw)}</desc><rect width="1000" height="540" fill="white"/><text x="45" y="60" font-size="34" font-weight="bold">${short(title, 37)}</text><text x="46" y="92">${short(header[1], 35)} by ${short(header[0], 35)}</text>${grid}<path stroke="#888" d="M120 ${y(0)}H944"/>${line ? `<polyline fill="none" stroke="${color}" stroke-linejoin="round" stroke-width="4" points="${points}"/>` : ""}${items}</svg>`;
}
export function mount() {
  layout(
    field("title", "Title", "Weekly signups") +
      area(
        "source",
        "Label and value, with headers",
        "Day,Signups\nMon,36\nTue,52\nWed,48\nThu,93\nFri,88\nSat,33\nSun,51",
        9,
      ) +
      row(
        select("type", "Chart", ["Bars", "Line"]),
        field("color", "Series", "#3153d1", "color"),
      ),
    () => {
      const html = chart(
        val("source"),
        val("title"),
        val("color"),
        val("type") === "Line",
      );
      return {
        html,
        hint: "SVG includes the full table in its description. Axis labels may be shortened. PNG is 2000 × 1080.",
        actions: graphics(html, "plot", 2000, 1080),
      };
    },
    { accept: ".csv,.txt", result: "Chart" },
  );
}
