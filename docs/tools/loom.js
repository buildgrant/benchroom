import {
  layout,
  field,
  row,
  select,
  val,
  num,
  graphics,
  copy,
} from "../lib/ui.js";
export function tile(kind, a, b, s, w) {
  const ring = `<path d="M0 ${s / 2}A${s / 2} ${s / 2} 0 0 0 ${s / 2} 0 M${s / 2} ${s}A${s / 2} ${s / 2} 0 0 1 ${s} ${s / 2}" fill="none" stroke="${a}" stroke-width="${w}"/>`;
  const designs = {
    Arcs: ring,
    Checks: `<path fill="${a}" d="M0 0H${s / 2}V${s / 2}H0ZM${s / 2} ${s / 2}H${s}V${s}H${s / 2}Z"/>`,
    Dots: `<circle cx="${s / 2}" cy="${s / 2}" r="${w / 2}" fill="${a}"/>`,
    Stripes: `<path d="M${-s} ${s}L${s} ${-s} M0 ${s}L${s} 0 M0 ${2 * s}L${2 * s} 0" stroke="${a}" stroke-width="${w}"/>`,
  };
  if (
    !Object.hasOwn(designs, kind) ||
    ![a, b].every((c) => /^#[a-f0-9]{6}$/i.test(c))
  )
    throw Error("Choose a pattern and two colors.");
  return `<rect width="${s}" height="${s}" fill="${b}"/>${designs[kind]}`;
}
export function mount() {
  layout(
    select("kind", "Pattern", ["Arcs", "Checks", "Dots", "Stripes"]) +
      row(
        field("fg", "Ink", "#143b35", "color"),
        field("bg", "Paper", "#9ee7b7", "color"),
      ) +
      field(
        "size",
        "Tile size (px)",
        64,
        "range",
        'min="12" max="160" step="2"',
      ) +
      field("weight", "Stroke (%)", 18, "range", 'min="2" max="60"'),
    () => {
      const s = num("size", 12, 160),
        kind = val("kind");
      document.getElementById("weight").disabled = kind === "Checks";
      const art = tile(
        kind,
        val("fg"),
        val("bg"),
        s,
        (s * num("weight", 2, 60)) / 100,
      );
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${s}" height="${s}" viewBox="0 0 ${s} ${s}">${art}</svg>`;
      const css = `background: url("data:image/svg+xml,${encodeURIComponent(svg)}") repeat;`;
      return {
        html: `<div role="img" aria-label="${kind} preview" style="height:350px;${css}"></div>`,
        hint: `One repeating tile · ${s} × ${s} px`,
        actions: {
          ...graphics(svg, "tile", s, s),
          "Copy CSS": () => copy(css),
        },
      };
    },
    { result: "Repeat preview" },
  );
}
