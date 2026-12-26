export function readCSV(text, separator = ",") {
  const rows = [];
  let row = [],
    quoted = false,
    cell = "",
    closed = false;
  text = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  function finish() {
    if (row.length >= 256) throw Error("Limit the file to 256 columns.");
    row.push(cell);
    cell = "";
    closed = false;
  }
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch !== '"') cell += ch;
      else if (text[i + 1] === '"') {
        cell += '"';
        i++;
      } else {
        quoted = false;
        closed = true;
      }
    } else if (ch === separator) finish();
    else if (ch === "\n") {
      if (cell || closed || row.length) {
        finish();
        rows.push(row);
        row = [];
      }
      if (rows.length > 25000) throw Error("Limit the file to 25,000 rows.");
    } else if (closed || (ch === '"' && cell))
      throw Error(
        "Unexpected text or quote in record " + (rows.length + 1) + ".",
      );
    else if (ch === '"') quoted = true;
    else cell += ch;
  }
  if (quoted) throw Error("Close the last quoted field.");
  if (row.length || cell || closed) {
    finish();
    rows.push(row);
  }
  if (!rows.length) throw Error("Add a header and some data.");
  const uneven = rows.findIndex((r) => r.length !== rows[0].length);
  if (uneven !== -1)
    throw Error(
      `Record ${uneven + 1} has ${rows[uneven].length} cells. Expected ${rows[0].length}.`,
    );
  return rows;
}
export function writeCSV(rows, safe = true) {
  return rows
    .map((row) =>
      row
        .map((value) => {
          let s = String(value);
          if (
            safe &&
            (/^[\s\uFEFF]*[=+\-@＝＋－＠]/u.test(s) || /^[\t\r\n]/.test(s)) &&
            !/^-?\d+(\.\d+)?$/.test(s)
          )
            s = "'" + s;
          return '"' + s.replaceAll('"', '""') + '"';
        })
        .join(","),
    )
    .join("\r\n");
}
