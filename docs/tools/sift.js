import {
  $,
  layout,
  row,
  area,
  field,
  check,
  select,
  val,
  table,
  copy,
  save,
} from "../lib/ui.js";
import { readCSV, writeCSV } from "../lib/csv.js";
export function clean(
  raw,
  {
    sep = ",",
    trim = true,
    unique = true,
    find = "",
    sort = 0,
    desc = false,
  } = {},
) {
  let [head, ...rows] = readCSV(raw, sep);
  const total = rows.length;
  if (trim) {
    head = head.map((v) => v.trim());
    rows = rows.map((r) => r.map((v) => v.trim()));
  }
  if (head.some((h) => !h) || new Set(head).size !== head.length)
    throw Error("Give each column a unique, nonempty header.");
  const seen = new Set(),
    q = find.toLowerCase();
  rows = rows.filter((r) => {
    if (!r.some(Boolean) || !r.some((v) => v.toLowerCase().includes(q)))
      return false;
    if (!unique) return true;
    const key = JSON.stringify(r);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  if (sort !== 0) {
    if (!Number.isInteger(sort) || sort < 1 || sort > head.length)
      throw Error("Choose a sort column between 1 and " + head.length + ".");
    const collator = new Intl.Collator("en", { numeric: true });
    const values = rows.map((r) => r[sort - 1]).filter(Boolean);
    const numeric = values.every((x) => isFinite(Number(x)));
    rows.sort((a, b) => {
      const x = a[sort - 1],
        y = b[sort - 1];
      if (!x || !y) return Number(!x) - Number(!y);
      return (
        (desc ? -1 : 1) *
        (numeric ? Number(x) - Number(y) : collator.compare(x, y))
      );
    });
  }
  return { head, rows, total };
}
export function mount() {
  layout(
    area(
      "source",
      "Table with headers",
      'Name,City,Units\n Sam ,London,12\nMira,"Portland, OR",7\nSam,London,12\nKai,Paris,19\n',
      7,
    ) +
      row(
        select("sep", "Separator", ["Comma", "Tab", "Semicolon"]),
        field("filter", "Contains"),
      ) +
      row(
        field(
          "sort",
          "Sort column · 0 for original order",
          0,
          "number",
          'min="0"',
        ),
        select("order", "Order", ["Ascending", "Descending"]),
      ) +
      check("trim", "Trim whitespace") +
      check("unique", "Remove duplicate rows") +
      check("safe", "Prefix potential spreadsheet formulas with an apostrophe"),
    () => {
      const { head, rows, total } = clean(val("source"), {
        sep: [",", "\t", ";"][$("sep").selectedIndex],
        trim: $("trim").checked,
        unique: $("unique").checked,
        find: val("filter"),
        sort: Number(val("sort")),
        desc: !!$("order").selectedIndex,
      });
      const csv = () => writeCSV([head, ...rows], $("safe").checked);
      return {
        html: table(
          head,
          rows.slice(0, Math.min(75, Math.floor(2000 / head.length))),
        ),
        hint: `${rows.length} of ${total} records retained. Preview capped at 75 rows or 2,000 cells. JSON keeps all values as text.`,
        actions: {
          "Save CSV": () => save("sift.csv", csv(), "text/csv"),
          "Save JSON": () =>
            save(
              "sift.json",
              JSON.stringify(
                rows.map((r) =>
                  Object.fromEntries(head.map((h, i) => [h, r[i]])),
                ),
                null,
                2,
              ),
              "application/json",
            ),
          "Copy CSV": () => copy(csv()),
        },
      };
    },
    { accept: ".csv,.tsv,.txt", result: "Clean table" },
  );
}
