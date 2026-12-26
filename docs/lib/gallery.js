import { tools } from "./catalog.js";
const input = document.querySelector("input"),
  buttons = document.querySelectorAll(".filters button"),
  cards = document.querySelectorAll(".card");
let group = "All";
function filter() {
  let hits = 0;
  const terms = input.value.toLowerCase().trim().split(/\s+/);
  cards.forEach((c, i) => {
    const t = tools[i],
      hay = [t.name, t.summary, t.format, t.keywords, t.group]
        .join(" ")
        .toLowerCase();
    c.hidden =
      !(group === "All" || group === t.group) ||
      !terms.every((term) => hay.includes(term));
    if (!c.hidden) hits++;
  });
  document.querySelector("#count").textContent =
    hits === tools.length
      ? ""
      : hits
        ? hits + (hits === 1 ? " tool" : " tools")
        : "No tools found. Try another term or select All.";
}
buttons.forEach(
  (b) =>
    (b.onclick = () => {
      group = b.textContent;
      buttons.forEach((a) => a.setAttribute("aria-pressed", String(a === b)));
      filter();
    }),
);
input.oninput = filter;
document.onkeydown = (e) => {
  if (
    e.key === "/" &&
    !e.metaKey &&
    !e.ctrlKey &&
    document.activeElement !== input
  ) {
    e.preventDefault();
    input.focus();
  }
};
document.querySelector('a[href="#about"]').onclick = () =>
  (document.querySelector("#about").open = true);
filter();
