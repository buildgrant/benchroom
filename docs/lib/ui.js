export const $ = (id) => document.getElementById(id);
export function escape(s) {
  return String(s).replace(
    /[&<>"']/g,
    (x) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        x
      ],
  );
}
export const field = (id, label, v = "", type = "text", attrs = "") =>
  `<label>${label}<input id="${id}" type="${type}" value="${escape(v)}" ${attrs}></label>`;
export const area = (id, label, value, rows = 9) =>
  `<label>${label}<textarea id="${id}" spellcheck="false" rows="${rows}" maxlength="1500000">${escape(value)}</textarea></label>`;
export const select = (id, label, items) =>
  `<label>${label}<select id="${id}">${items.map((i) => `<option>${escape(i)}</option>`).join("")}</select></label>`;
export const check = (id, label, on = true) =>
  `<label class="check"><input type="checkbox" id="${id}" ${on ? "checked" : ""}>${label}</label>`;
export const row = (...parts) =>
  '<div class="row">' + parts.join("") + "</div>";
export const table = (head, rows) =>
  `<table><thead><tr>${head.map((h) => '<th scope="col">' + escape(h) + "</th>").join("")}</tr></thead><tbody>${rows.map((r) => "<tr>" + r.map((v) => "<td>" + escape(v) + "</td>").join("") + "</tr>").join("")}</tbody></table>`;
export const val = (id) => $(id).value;
export function num(id, min, max, integer = false) {
  const n = Number(val(id));
  if (
    !val(id).trim() ||
    !Number.isFinite(n) ||
    n < min ||
    n > max ||
    (integer && !Number.isInteger(n))
  )
    throw Error(
      `${$(id).closest("label").firstChild.textContent} needs ${integer ? "a whole number" : "a number"} from ${min} to ${max}.`,
    );
  return n;
}
export function say(text, error = false) {
  const el = document.querySelector(".message");
  el.classList.toggle("warning", error);
  el.textContent = text;
}
export function save(name, data, type = "text/plain;charset=utf-8") {
  const href = URL.createObjectURL(
      data instanceof Blob ? data : new Blob([data], { type }),
    ),
    a = document.createElement("a");
  a.href = href;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(href), 30000);
}
export async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    say("Copied.");
  } catch {
    say(
      "Clipboard unavailable. Select the result manually or download it.",
      true,
    );
  }
}
export function graphics(svg, id, width, height) {
  return {
    "Save SVG": () => save(id + ".svg", svg, "image/svg+xml"),
    "Save PNG": async () => {
      const img = new Image();
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
      await img.decode();
      const c = document.createElement("canvas");
      c.width = width;
      c.height = height;
      c.getContext("2d").drawImage(img, 0, 0, width, height);
      const b = await new Promise((done) => c.toBlob(done));
      if (!b) throw Error("PNG export failed.");
      save(id + ".png", b);
    },
  };
}
export function layout(
  inputs,
  compute,
  { accept, into = "source", result = "Result" } = {},
) {
  $("work").innerHTML =
    `<div class="panel" id="inputs"><h2>Input</h2>${accept ? field("file", "Open a local file", "", "file", `accept="${accept}"`) : ""}${inputs}<div class="actions"><button id="reset">Reset example</button></div></div><section class="panel out"><h2>${result}</h2><div id="out" class="preview"></div><div class="hint" id="hint" role="status"></div><div class="actions" id="actions"></div></section>`;
  $("reset").onclick = () => {
    for (const input of $("inputs").querySelectorAll("input,textarea,select")) {
      if (input.type === "checkbox") input.checked = input.defaultChecked;
      else if (input.tagName === "SELECT") input.selectedIndex = 0;
      else input.value = input.defaultValue;
    }
    render();
  };
  let timer;
  function render() {
    clearTimeout(timer);
    say("");
    $("actions").replaceChildren();
    $("out").replaceChildren();
    try {
      const { html, hint = "", actions = {} } = compute();
      $("out").innerHTML = html;
      $("hint").textContent = hint;
      for (const [name, action] of Object.entries(actions)) {
        const button = document.createElement("button");
        button.textContent = name;
        if (!$("actions").children.length) button.className = "primary";
        button.onclick = async () => {
          try {
            await action();
          } catch (e) {
            say(e.message, true);
          }
        };
        $("actions").append(button);
      }
    } catch (e) {
      $("hint").textContent = "";
      $("out").innerHTML =
        '<p class="warning" role="alert">' + escape(e.message) + "</p>";
    }
  }
  $("inputs").oninput = (e) => {
    if (e.target.type === "file") return;
    clearTimeout(timer);
    $("actions").replaceChildren();
    timer = setTimeout(render, 70);
  };
  if (accept)
    $("file").onchange = async () => {
      const file = $("file").files[0];
      if (!file) return;
      try {
        if (file.size > 1500000) throw Error("Choose a file under 1.5 MB.");
        const text = await file.text();
        if (file !== $("file").files[0]) return;
        $(into).value = text;
        render();
      } catch (e) {
        say(e.message, true);
      }
    };
  render();
  return render;
}
