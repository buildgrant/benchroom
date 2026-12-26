import {
  layout,
  area,
  field,
  select,
  row,
  num,
  val,
  escape,
  save,
  copy,
} from "../lib/ui.js";
function ms(stamp) {
  const m = /^(?:(\d+):)?([0-5]\d):([0-5]\d)[,.](\d{3})$/.exec(stamp);
  if (!m) throw Error("Invalid time " + stamp + ". Use hh:mm:ss,mmm.");
  return (
    ((Number(m[1] || 0) * 60 + Number(m[2])) * 60 + Number(m[3])) * 1000 +
    Number(m[4])
  );
}
function stamp(t, vtt) {
  const pad = (x) => String(Math.floor(x)).padStart(2, "0");
  return (
    pad(t / 3600000) +
    ":" +
    pad((t / 60000) % 60) +
    ":" +
    pad((t / 1000) % 60) +
    (vtt ? "." : ",") +
    String(t % 1000).padStart(3, "0")
  );
}
export function retime(text, offset, scale, vtt) {
  const blocks = text
    .trim()
    .replace(/\r\n?/g, "\n")
    .split(/\n[ \t]*\n+/);
  if (/^WEBVTT(?:\s|$)/.test(blocks[0])) {
    if (blocks[0].includes("-->"))
      throw Error("Leave a blank line after WEBVTT.");
    blocks.shift();
  }
  if (!blocks.length) throw Error("Add at least one cue.");
  let clipped = 0;
  const cues = blocks
    .map((b, i) => {
      const lines = b.split("\n");
      if (!lines[0].includes("-->")) lines.shift();
      const m = /^(\S+)\s+-->\s+(\S+)\s*$/.exec(lines.shift() || "");
      if (!m || !lines.length || lines.some((l) => l.includes("-->")))
        throw Error(
          "Check cue " +
            (i + 1) +
            ". Use blank lines between plain cues, without layout settings or notes.",
        );
      const [a, z] = m.slice(1).map((s) => Math.round(ms(s) * scale + offset));
      if (!Number.isSafeInteger(z) || z <= a)
        throw Error("Check the duration of cue " + (i + 1) + ".");
      if (a < 0) clipped++;
      if (z <= 0) return null;
      return (
        stamp(Math.max(a, 0), vtt) +
        " --> " +
        stamp(z, vtt) +
        "\n" +
        lines.join("\n")
      );
    })
    .filter(Boolean);
  if (!cues.length)
    throw Error("All cues would finish before the start. Reduce the shift.");
  return {
    output:
      (vtt ? "WEBVTT\n\n" : "") +
      cues.map((c, i) => (vtt ? c : i + 1 + "\n" + c)).join("\n\n") +
      "\n",
    count: cues.length,
    clipped,
  };
}
export function mount() {
  layout(
    area(
      "source",
      "Plain SRT or WebVTT",
      "1\n00:00:01,000 --> 00:00:03,500\nA tiny workshop.\n\n2\n00:00:04,000 --> 00:00:06,000\nOpen all day.",
    ) +
      row(
        field("delay", "Shift (ms)", 500, "number"),
        field("scale", "Duration (%)", 100, "number", 'step="0.001"'),
      ) +
      select("format", "Export", ["VTT", "SRT"]) +
      "<small>Stretch from zero, then shift. Negative times are clipped. Cues ending before zero are removed. IDs are regenerated.</small>",
    () => {
      const ext = val("format").toLowerCase();
      const { output, count, clipped } = retime(
        val("source"),
        num("delay", -86400000, 86400000, true),
        num("scale", 0.01, 10000) / 100,
        ext === "vtt",
      );
      return {
        html: "<pre>" + escape(output) + "</pre>",
        hint: `${count} cues · ${clipped} clipped or dropped`,
        actions: {
          "Save subtitles": () => save("relay." + ext, output),
          "Copy text": () => copy(output),
        },
      };
    },
    { accept: ".srt,.vtt,.txt", result: "Retimed subtitles" },
  );
}
