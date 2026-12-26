import { layout, area, val, escape, copy, save } from "../lib/ui.js";
const record = (v) => v !== null && !Array.isArray(v) && typeof v === "object";
const pointer = (k) => k.replaceAll("~", "~0").replaceAll("/", "~1");
export function diff(before, after, path = "", ops = []) {
  if (before === after) return ops;
  if (record(before) && record(after)) {
    for (const k of Object.keys(before))
      if (!Object.hasOwn(after, k))
        ops.push({ op: "remove", path: path + "/" + pointer(k) });
    for (const [k, v] of Object.entries(after)) {
      const next = path + "/" + pointer(k);
      if (!Object.hasOwn(before, k))
        ops.push({ op: "add", path: next, value: v });
      else diff(before[k], v, next, ops);
    }
  } else if (Array.isArray(before) && Array.isArray(after)) {
    const shared = Math.min(before.length, after.length);
    for (let i = 0; i < shared; i++)
      diff(before[i], after[i], path + "/" + i, ops);
    for (let i = before.length - 1; i >= shared; i--)
      ops.push({ op: "remove", path: path + "/" + i });
    for (let i = shared; i < after.length; i++)
      ops.push({ op: "add", path: path + "/-", value: after[i] });
  } else ops.push({ op: "replace", path, value: after });
  return ops;
}
export function parse(s, label) {
  try {
    return JSON.parse(s, (_, v) => {
      if (
        typeof v === "number" &&
        (!Number.isFinite(v) ||
          (Number.isInteger(v) && !Number.isSafeInteger(v)))
      )
        throw Error("Quote large numbers to preserve precision.");
      return v;
    });
  } catch (e) {
    throw Error(label + " · " + e.message);
  }
}
export function mount() {
  layout(
    area(
      "before",
      "Before",
      '{\n  "plan": "free",\n  "tags": ["web"],\n  "legacy": true\n}',
      7,
    ) +
      area(
        "after",
        "After",
        '{\n  "plan": "pro",\n  "tags": ["web", "ios"]\n}',
        7,
      ),
    () => {
      const ops = diff(
        parse(val("before"), "Before"),
        parse(val("after"), "After"),
      );
      const json = JSON.stringify(ops, null, 2);
      return {
        html: "<pre>" + escape(json) + "</pre>",
        hint:
          ops.length +
          " operations. Arrays compare by position. Object key order is ignored. Use unique keys.",
        actions: {
          "Save patch": () =>
            save("patch.json", json, "application/json-patch+json"),
          "Copy JSON": () => copy(json),
        },
      };
    },
    { result: "JSON Patch" },
  );
}
