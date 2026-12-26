import { $, field, check, val, graphics, say } from "../lib/ui.js";
const palette = [
  "#181917",
  "#ffffff",
  "#ff7248",
  "#fbc532",
  "#c4da63",
  "#569c83",
  "#519ce0",
  "#aa86fc",
  "#ef87bd",
];
export function picture(data) {
  const shapes = data
    .map((c, i) =>
      c && /^#[0-9a-f]{6}$/i.test(c)
        ? `<rect x="${i % 16}" y="${Math.floor(i / 16)}" width="1" height="1" fill="${c}"/>`
        : "",
    )
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16" width="512" height="512" shape-rendering="crispEdges">${shapes}</svg>`;
}
export function mount() {
  $("work").innerHTML =
    `<div class="panel"><h2>Brush</h2>${field("brush", "Color", palette[0], "color")}<div class="pixels">${palette.map((c) => `<button aria-label="Choose ${c}" style="background:${c}" data-color="${c}"></button>`).join("")}</div>
 ${check("erase", "Eraser", false)}${check("mirror", "Mirror horizontally", false)}
 <div class="actions"><button id="undo">Undo</button><button id="redo">Redo</button><button id="clear">Clear</button></div>
 <small>Drag to paint. Use the arrow keys and Space on the grid to draw with a keyboard. Blank cells export as transparent. Save before you leave.</small><div class="actions" id="exports"></div></div>
 <section class="panel out"><h2>16 × 16 pixels</h2><canvas tabindex="0" width="512" height="512" id="canvas" aria-label="Pixel editor. Arrows to move, Space to paint."></canvas></section>`;
  let pixels = Array(256).fill(""),
    cursor = 0,
    last = -1,
    active = false;
  const history = [],
    future = [],
    c = $("canvas"),
    ctx = c.getContext("2d");
  for (let y = 0; y < 16; y++)
    for (let x = 0; x < 16; x++) {
      const d = Math.hypot(x - 7.5, y - 7.5);
      if (d < 6.8) pixels[y * 16 + x] = palette[d > 5.8 ? 0 : 4];
    }
  for (const i of [
    84, 91, 100, 107, 116, 123, 148, 155, 165, 170, 182, 183, 184, 185,
  ])
    pixels[i] = palette[0];
  function draw() {
    pixels.forEach((v, i) => {
      const x = (i % 16) * 32,
        y = Math.floor(i / 16) * 32;
      ctx.fillStyle = v || ((x + y) % 64 ? "#fff" : "#ededed");
      ctx.fillRect(x, y, 32, 32);
      ctx.strokeStyle = "#77777744";
      ctx.strokeRect(x + 0.5, y + 0.5, 31, 31);
    });
    if (c.matches(":focus-visible")) {
      ctx.strokeStyle = "#1961ef";
      ctx.lineWidth = 3;
      ctx.strokeRect(
        (cursor % 16) * 32 + 2,
        Math.floor(cursor / 16) * 32 + 2,
        28,
        28,
      );
      ctx.lineWidth = 1;
    }
    $("undo").disabled = !history.length;
    $("redo").disabled = !future.length;
  }
  function snapshot() {
    history.push(pixels.slice());
    if (history.length > 100) history.shift();
    future.length = 0;
  }
  function dab(i) {
    const x = i % 16;
    pixels[i] = $("erase").checked ? "" : val("brush");
    if ($("mirror").checked) pixels[i + 15 - 2 * x] = pixels[i];
  }
  function paint(e) {
    const r = c.getBoundingClientRect();
    const x = Math.floor(((e.clientX - r.left) / r.width) * 16),
      y = Math.floor(((e.clientY - r.top) / r.height) * 16);
    if (x < 0 || y < 0 || x > 15 || y > 15) {
      last = -1;
      return;
    }
    cursor = y * 16 + x;
    if (last >= 0) {
      const dx = (last % 16) - x,
        dy = Math.floor(last / 16) - y,
        d = Math.max(Math.abs(dx), Math.abs(dy));
      for (let j = 1; j < d; j++)
        dab(Math.round(y + (j * dy) / d) * 16 + Math.round(x + (j * dx) / d));
    }
    dab(cursor);
    last = cursor;
    draw();
  }
  c.onpointerdown = (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    snapshot();
    c.setPointerCapture(e.pointerId);
    active = true;
    last = -1;
    paint(e);
  };
  c.onpointermove = (e) => {
    if (active && e.isPrimary) paint(e);
  };
  c.onlostpointercapture =
    c.onpointercancel =
    c.onpointerup =
      (e) => {
        if (e.isPrimary) active = false;
      };
  c.onkeydown = (e) => {
    const x = cursor % 16;
    if (e.key === " ") {
      snapshot();
      dab(cursor);
    } else if (e.key === "ArrowRight") {
      if (x < 15) cursor++;
    } else if (e.key === "ArrowLeft") {
      if (x > 0) cursor--;
    } else if (e.key === "ArrowDown") {
      if (cursor < 240) cursor += 16;
    } else if (e.key === "ArrowUp") {
      if (cursor >= 16) cursor -= 16;
    } else return;
    e.preventDefault();
    draw();
    say(
      "Column " +
        ((cursor % 16) + 1) +
        ", row " +
        (Math.floor(cursor / 16) + 1) +
        " · " +
        (pixels[cursor] || "blank"),
    );
  };
  c.onfocus = c.onblur = draw;
  document.querySelectorAll("[data-color]").forEach(
    (b) =>
      (b.onclick = () => {
        $("brush").value = b.dataset.color;
        $("erase").checked = false;
      }),
  );
  $("brush").oninput = () => ($("erase").checked = false);
  $("clear").onclick = () => {
    snapshot();
    pixels.fill("");
    draw();
  };
  $("undo").onclick = () => {
    if (history.length) {
      future.push(pixels);
      pixels = history.pop();
      draw();
    }
  };
  $("redo").onclick = () => {
    if (future.length) {
      history.push(pixels);
      pixels = future.pop();
      draw();
    }
  };
  for (const key of ["Save SVG", "Save PNG"]) {
    const b = document.createElement("button");
    b.textContent = key;
    b.className = "primary";
    b.onclick = async () => {
      try {
        await graphics(picture(pixels), "bit", 512, 512)[key]();
      } catch (e) {
        say(e.message, true);
      }
    };
    $("exports").append(b);
  }
  draw();
}
