import {
  $,
  layout,
  field,
  row,
  select,
  val,
  copy,
  save,
  escape,
} from "../lib/ui.js";
export function hex(s) {
  const h = s.trim().replace(/^#/, "");
  if (!/^([a-f0-9]{3}|[a-f0-9]{6})$/i.test(h))
    throw Error("Use three or six hex digits, such as #753 or #775533.");
  return (
    "#" + (h.length === 3 ? [...h].map((c) => c + c).join("") : h).toLowerCase()
  );
}
const rgb = (s) =>
  hex(s)
    .slice(1)
    .match(/../g)
    .map((b) => parseInt(b, 16));
function luminance(s) {
  return rgb(s).reduce((l, n, i) => {
    const v = n / 255;
    return (
      l +
      [0.2126, 0.7152, 0.0722][i] *
        (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
    );
  }, 0);
}
export function ratio(a, b) {
  const x = luminance(a),
    y = luminance(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}
export function suggest(fg, bg, min) {
  if (ratio(fg, bg) >= min) return hex(fg);
  const channels = rgb(fg);
  for (let i = 1; i <= 255; i++)
    for (const end of [0, 255]) {
      const candidate =
        "#" +
        channels
          .map((c) =>
            Math.round(c + ((end - c) * i) / 255)
              .toString(16)
              .padStart(2, "0"),
          )
          .join("");
      if (ratio(candidate, bg) >= min) return candidate;
    }
  return null;
}
export function mount() {
  const render = layout(
    row(field("fg", "Text", "#6544c6"), field("bg", "Background", "#fff5ed")) +
      row(
        field("f", "Text picker", "#6544c6", "color"),
        field("b", "Background picker", "#fff5ed", "color"),
      ) +
      select("target", "Target", [
        "4.5 · AA body",
        "3 · AA large",
        "7 · AAA body",
      ]) +
      field(
        "sample",
        "Preview",
        "The quick brown fox jumps over the lazy dog.",
      ),
    () => {
      const fg = hex(val("fg")),
        bg = hex(val("bg")),
        limit = parseFloat(val("target")),
        r = ratio(fg, bg);
      $("f").value = fg;
      $("b").value = bg;
      const fix = suggest(fg, bg, limit);
      const css = `:root {\n  --ink: ${fg};\n  --paper: ${bg};\n}\n`;
      const actions = {};
      if (fix && fix !== fg)
        actions["Use " + fix] = () => {
          $("fg").value = fix;
          render();
        };
      actions["Copy CSS"] = () => copy(css);
      actions["Save CSS"] = () => save("ink.css", css, "text/css");
      return {
        html: `<div class="swatch" style="color:${fg};background:${bg}"><div class="big">Aa 09</div>${escape(val("sample"))}</div><p style="margin-top:18px"><strong>${(Math.floor(r * 100) / 100).toFixed(2)}:1 · ${r >= limit ? "Pass" : "Fail"}</strong></p>`,
        hint: fix
          ? "Contrast for opaque sRGB colors. Suggested fixes mix the foreground toward black or white."
          : "Change the background to meet this target. Neither black nor white reaches it.",
        actions,
      };
    },
    { result: "Contrast check" },
  );
  $("f").oninput = () => ($("fg").value = val("f"));
  $("b").oninput = () => ($("bg").value = val("b"));
}
