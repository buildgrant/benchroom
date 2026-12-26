import { writeCSV } from "../lib/csv.js";
import { layout, field, area, val, num, copy, table, save } from "../lib/ui.js";
export function times(date, input, duration) {
  const base = Date.parse(date + "T00:00:00Z");
  if (!isFinite(base) || new Date(base).toISOString().slice(0, 10) !== date)
    throw Error("Choose a date.");
  const lines = input.trim().split("\n");
  if (lines.length > 12) throw Error("Use at most 12 locations.");
  const zones = lines.map((line) => {
    const m =
      /^(\S+)\s+([01]\d|2[0-3]):([0-5]\d)\s+([01]\d|2[0-3]):([0-5]\d)$/.exec(
        line.trim(),
      );
    if (!m)
      throw Error(
        "Enter one location per line, such as Europe/Paris 09:00 18:00.",
      );
    const [, zone, h, a, k, b] = m;
    const start = h * 60 + Number(a),
      end = k * 60 + Number(b);
    try {
      const clock = new Intl.DateTimeFormat("en-GB", {
        timeZone: zone,
        hourCycle: "h23",
        hour: "2-digit",
        minute: "2-digit",
      });
      const full = new Intl.DateTimeFormat("en-GB", {
        timeZone: zone,
        hourCycle: "h23",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
      return { zone, start, end, clock, full };
    } catch {
      throw Error("Unknown time zone " + zone + ". Use an IANA name.");
    }
  });
  const moment = (i) => new Date(base + i * 60000);
  const slots = Array.from({ length: 1440 + duration }, (_, i) => {
    const t = moment(i);
    return zones.every(({ clock, start, end }) => {
      const [h, m] = clock.format(t).split(":").map(Number),
        local = h * 60 + m;
      return start < end
        ? local >= start && local < end
        : local >= start || local < end;
    });
  });
  const found = [];
  for (let i = 0; i < 1440; i += 15) {
    if (!slots.slice(i, i + duration).every(Boolean)) continue;
    found.push([
      moment(i).toISOString().slice(11, 16),
      ...zones.map((z) => z.full.format(moment(i))),
    ]);
  }
  return { head: ["UTC", ...zones.map((z) => z.zone)], rows: found };
}
export function mount() {
  layout(
    field(
      "day",
      "Start date in UTC",
      new Date().toISOString().slice(0, 10),
      "date",
    ) +
      area(
        "zones",
        "Time zone, local start, local end",
        "America/Los_Angeles 08:00 17:00\nAmerica/New_York 09:00 17:00\nEurope/London 09:00 18:00",
        6,
      ) +
      field("length", "Meeting length in minutes", 30, "number") +
      "<small>Daily windows include weekends. Equal times allow all day. Later starts than ends span midnight. Dates in each column are local.</small>",
    () => {
      const date = val("day"),
        duration = num("length", 1, 720, true);
      const { head, rows } = times(date, val("zones"), duration);
      return {
        html: rows.length
          ? table(head, rows)
          : "<p>No shared slots. Widen the hours or try a shorter meeting.</p>",
        hint:
          rows.length +
          " starts on a 15-minute grid. Times follow your browser’s time zone data.",
        actions: rows.length
          ? {
              "Save CSV": () =>
                save(
                  "overlap-" + date + ".csv",
                  writeCSV([
                    ["Date (UTC)", "Minutes", ...head],
                    ...rows.map((r) => [date, duration, ...r]),
                  ]),
                  "text/csv",
                ),
              "Copy times": () =>
                copy(
                  `${date} · ${duration} minutes\n` +
                    [head, ...rows].map((r) => r.join(" | ")).join("\n"),
                ),
            }
          : {},
      };
    },
    { result: "Shared starts" },
  );
}
