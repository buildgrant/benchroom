import { area, layout, val, save, copy, table, select } from "../lib/ui.js";
import { readCSV, writeCSV } from "../lib/csv.js";
export function split(text) {
  const rows = readCSV(text);
  if (rows[0].length !== 3 || rows.length > 2000)
    throw Error("Use up to 2,000 rows with payer, amount and group.");
  const balances = new Map();
  const add = (k, v) => balances.set(k, (balances.get(k) || 0) + v);
  let total = 0;
  for (const [i, row] of rows.entries()) {
    const [payer, amount, group] = row.map((v) => v.trim()),
      names = group.split("|").map((v) => v.trim());
    if (
      !payer ||
      names.some((x) => !x) ||
      new Set(names).size !== names.length ||
      !/^\d{1,9}(\.\d{1,2})?$/.test(amount)
    )
      throw Error(
        "Check row " +
          (i + 1) +
          ". Use a payer, a positive amount with up to two decimals and unique names separated by |.",
      );
    const value = Math.round(Number(amount) * 100);
    if (!value) throw Error("Row " + (i + 1) + " must be greater than zero.");
    total += value;
    add(payer, value);
    names.forEach((name, j) =>
      add(
        name,
        -Math.floor(value / names.length) - (j < value % names.length ? 1 : 0),
      ),
    );
  }
  const side = (sign) =>
    [...balances]
      .filter(([, v]) => v * sign > 0)
      .map(([k, v]) => ({ k, v: Math.abs(v) }))
      .sort((a, b) => b.v - a.v);
  const debt = side(-1),
    credit = side(1),
    payments = [];
  let a = 0,
    b = 0;
  while (a < debt.length) {
    const left = debt[a],
      right = credit[b],
      amount = Math.min(left.v, right.v);
    payments.push([left.k, right.k, amount]);
    left.v -= amount;
    right.v -= amount;
    if (!left.v) a++;
    if (!right.v) b++;
  }
  return { payments, total, balances };
}
export function mount() {
  layout(
    area(
      "source",
      "Payer, amount, people sharing the cost",
      "Jo,52.50,Jo|Eli|Sam\nSam,12.10,Jo|Sam\nEli,6,Jo|Eli|Sam",
      7,
    ) +
      select("currency", "Currency", [
        "USD",
        "EUR",
        "GBP",
        "CAD",
        "AUD",
        "INR",
        "BRL",
        "NZD",
        "CHF",
        "MXN",
      ]) +
      "<small>Names are case sensitive. Include the payer in the list if they share the cost. Extra cents go to the first names in order. Use one currency for all rows.</small>",
    () => {
      const { payments, total, balances } = split(val("source"));
      const currency = val("currency"),
        money = (n) => (n / 100).toFixed(2);
      const head = ["From", "To", currency],
        rows = payments.map(([a, b, n]) => [a, b, money(n)]);
      return {
        html:
          (rows.length ? table(head, rows) : "<p>All settled.</p>") +
          "<h3>Net balances</h3>" +
          table(
            ["Person", "Receives (+) or owes (−)"],
            [...balances].map(([k, v]) => [k, money(v)]),
          ),
        hint: `${currency} ${money(total)} spent · ${rows.length} suggested transfers. No payments are made.`,
        actions: rows.length
          ? {
              "Save CSV": () =>
                save("settle.csv", writeCSV([head, ...rows]), "text/csv"),
              "Copy plan": () =>
                copy(
                  rows
                    .map(
                      ([a, b, v]) => a + " → " + b + " · " + currency + " " + v,
                    )
                    .join("\n"),
                ),
            }
          : {},
      };
    },
    { result: "Who pays whom" },
  );
}
