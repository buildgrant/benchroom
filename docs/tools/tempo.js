import {
  layout,
  field,
  area,
  row,
  val,
  num,
  copy,
  save,
  table,
} from "../lib/ui.js";
export function agenda(start, raw, gap) {
  const t = new Date(start);
  if (!isFinite(+t) || t.getHours() !== Number(start.slice(11, 13)))
    throw Error("Choose an existing local start time.");
  let ms = +t;
  const lines = raw.trim().split("\n");
  if (lines.length > 200) throw Error("Use 200 tasks or fewer.");
  return lines.map((line, i) => {
    const m = /^(\d+)\s+(.+)$/.exec(line.trim());
    if (!m || +m[1] < 1 || +m[1] > 1440)
      throw Error("Line " + (i + 1) + " needs 1–1440 minutes, then a title.");
    const from = new Date(ms);
    ms += Number(m[1]) * 60000;
    const to = new Date(ms);
    ms += gap * 60000;
    return { from, to, title: m[2] };
  });
}
const iso = (d) => d.toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
function fold(s) {
  let n = 0,
    out = "";
  const enc = new TextEncoder();
  for (const c of s) {
    const size = enc.encode(c).length;
    if (n + size > 75) {
      out += "\r\n ";
      n = 1;
    }
    n += size;
    out += c;
  }
  return out;
}
export function calendar(tasks, id, now = new Date()) {
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//BuildGrant//Tempo//EN",
    ...tasks.flatMap(({ from, to, title }, i) => [
      "BEGIN:VEVENT",
      "UID:" + id + "-" + i + "@benchroom.local",
      "DTSTAMP:" + iso(now),
      "DTSTART:" + iso(from),
      "DTEND:" + iso(to),
      "SUMMARY:" + title.replace(/[\\,;]/g, "\\$&").replace(/\r?\n|\r/g, "\\n"),
      "END:VEVENT",
    ]),
    "END:VCALENDAR",
    "",
  ]
    .map(fold)
    .join("\r\n");
}
export function mount() {
  const today = new Date(),
    date = new Date(+today - today.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 10);
  layout(
    field(
      "start",
      "Start in " + Intl.DateTimeFormat().resolvedOptions().timeZone,
      date + "T09:00",
      "datetime-local",
    ) +
      area(
        "plan",
        "Minutes followed by a task",
        "15 Plan the day\n75 Build the prototype\n30 Review feedback\n20 Write release notes",
        7,
      ) +
      field("gap", "Break between tasks (minutes)", 5, "number"),
    () => {
      const tasks = agenda(
        val("start"),
        val("plan"),
        num("gap", 0, 1440, true),
      );
      const stamp = (t) =>
        t.toLocaleString(undefined, {
          month: "short",
          day: "numeric",
          hour: "2-digit",
          minute: "2-digit",
          timeZoneName: "short",
        });
      const rows = tasks.map((t) => [stamp(t.from), stamp(t.to), t.title]);
      const elapsed = (+tasks.at(-1).to - +tasks[0].from) / 60000;
      return {
        html: table(["From", "Until", "Task"], rows),
        hint:
          elapsed +
          " minutes with breaks. Exports timed events in UTC. Import once to avoid duplicates.",
        actions: {
          "Save calendar": () =>
            save(
              "tempo.ics",
              calendar(tasks, crypto.randomUUID()),
              "text/calendar;charset=utf-8",
            ),
          "Copy agenda": () => copy(rows.map((r) => r.join(" · ")).join("\n")),
        },
      };
    },
    { result: "Your day" },
  );
}
