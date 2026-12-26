import test from "node:test";
import assert from "node:assert/strict";
import { readCSV, writeCSV } from "../docs/lib/csv.js";
import { clean } from "../docs/tools/sift.js";
import { parse, diff } from "../docs/tools/patch.js";
import { retime } from "../docs/tools/relay.js";
import { chart } from "../docs/tools/plot.js";
import { ratio, suggest } from "../docs/tools/ink.js";
import { tile } from "../docs/tools/loom.js";
import { picture } from "../docs/tools/bit.js";
import { times } from "../docs/tools/overlap.js";
import { calendar, agenda } from "../docs/tools/tempo.js";
import { split } from "../docs/tools/settle.js";

test("CSV retains commas, embedded quotes, newlines, empty fields and UTF-8", () => {
  const a = [
    ["name", "value"],
    ["レオ", 'a,\n"b"'],
    ["", ""],
  ];
  assert.deepEqual(readCSV("\uFEFF" + writeCSV(a)), a);
  assert.throws(() => readCSV("x,y\nz"));
  assert.throws(() => readCSV('x\n"hello'));
});
test("Spreadsheet formula guard preserves negative numbers", () => {
  assert.deepEqual(readCSV(writeCSV([["=2+2", " \t@cmd", "-40.23"]]))[0], [
    "'=2+2",
    "' \t@cmd",
    "-40.23",
  ]);
});
test("Sift cleans before matching and sorts negative decimals", () => {
  const data = clean("who;n\nann ;-3\nann;-3\nAnna;-3.5\nBo;1", {
    sep: ";",
    find: "ann",
    sort: 2,
  });
  assert.deepEqual(data.rows, [
    ["Anna", "-3.5"],
    ["ann", "-3"],
  ]);
  assert.throws(() => clean("one, one\n1,2"));
});
test("Patch escapes JSON pointers and removes array indexes in reverse", () => {
  assert.deepEqual(diff({ "a~/": [1, 2, 3] }, { "a~/": [1] }), [
    { op: "remove", path: "/a~0~1/2" },
    { op: "remove", path: "/a~0~1/1" },
  ]);
  assert.deepEqual(diff(null, 1), [{ op: "replace", path: "", value: 1 }]);
  assert.deepEqual(diff([1], [1, false]), [
    { op: "add", path: "/-", value: false },
  ]);
  assert.throws(() => parse("9007199254740993", "Before"));
});
test("Patch treats prototype names as data", () => {
  assert.equal(diff({}, parse('{"__proto__":"text"}'))[0].path, "/__proto__");
});
test("Relay shifts after stretching, clips and renumbers", () => {
  const s =
    "WEBVTT\n\n00:00.000 --> 00:00.250\nskip\n\n00:00.300 --> 00:01.500\nkeep";
  const r = retime(s, -1000, 2, false);
  assert.equal(r.output, "1\n00:00:00,000 --> 00:00:02,000\nkeep\n");
  assert.equal(r.clipped, 2);
  assert.throws(() => retime(s, -4000, 2, true));
});
test("Plot escapes user content and draws negative, mixed and zero data", () => {
  for (const n of ["-1", "0", "3"]) {
    const svg = chart(
      "Day,N\nA," + n + "\nB,0",
      "</title><script>",
      "#fff000",
      true,
    );
    assert.doesNotMatch(svg, /NaN|Infinity|<script>/);
  }
  assert.throws(() => chart("Day,N\nA,", "title", "#fff000", false));
});
test("Ink uses the unrounded ratio", () => {
  assert.equal(ratio("#fff", "#000"), 21);
  assert.ok(ratio("#777", "#fff") < 4.5);
  assert.ok(ratio(suggest("#ccc", "#fff", 4.5), "#fff") >= 4.5);
  assert.equal(suggest("#333", "#777", 7), null);
});
test("Loom produces bounded vector tiles and rejects unknown styles", () => {
  for (const kind of ["Arcs", "Dots", "Checks", "Stripes"])
    assert.match(tile(kind, "#123456", "#654321", 32, 12), /width="32"/);
  assert.throws(() => tile("__proto__", "#123456", "#654321", 32, 12));
});
test("Bit addresses the last cell without painting empty pixels", () => {
  const grid = Array(256).fill("");
  grid[255] = "#123456";
  assert.match(picture(grid), /x="15" y="15"/);
  assert.equal(picture(grid).match(/<rect/g).length, 1);
});
test("Overlap respects daylight saving, full meeting duration and overnight hours", () => {
  const zone = "America/New_York 09:00 10:00";
  assert.equal(times("2026-01-01", zone, 60).rows[0][0], "14:00");
  assert.equal(times("2026-07-01", zone, 60).rows[0][0], "13:00");
  assert.equal(times("2026-02-03", "UTC 23:00 01:00", 120).rows.length, 1);
  assert.equal(times("2026-02-03", zone, 61).rows.length, 0);
  assert.throws(() => times("2026-02-03", "Oops/Nowhere 00:00 10:00", 30));
});
test("Tempo folds UTF-8 calendar lines, escapes punctuation and handles midnight", () => {
  const tasks = agenda(
    "2026-01-01T23:55",
    "10 hello, world;\n10 " + "海".repeat(100),
    5,
  );
  assert.equal(tasks[1].from.getDate(), 2);
  assert.equal(+tasks[1].from - +tasks[0].to, 300000);
  const result = calendar(tasks, "a");
  assert.match(result, /hello\\, world\\;/);
  assert.ok(result.split("\r\n").every((s) => Buffer.byteLength(s) <= 75));
  assert.throws(() => agenda("2026-01-01T23:55", "0 Empty", 5));
});
test("Settle conserves every cent across uneven groups", () => {
  for (let i = 1; i < 120; i++) {
    const { payments, balances } = split(
      "A," + i + ".01,A|B|C\nC,10.05,B|A\nB,0.02,A|B|C",
    );
    for (const [a, b, n] of payments) {
      assert.ok(n > 0);
      balances.set(a, balances.get(a) + n);
      balances.set(b, balances.get(b) - n);
    }
    assert.ok([...balances.values()].every((n) => n === 0));
  }
  assert.throws(() => split("A,1,A|A"));
});
