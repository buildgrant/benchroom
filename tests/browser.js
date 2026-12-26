import assert from "node:assert/strict";
import { once } from "node:events";
import { readFile } from "node:fs/promises";
import { chromium } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import { serve } from "../scripts/serve.js";
import { tools } from "../docs/lib/catalog.js";
const server = serve();
await once(server, "listening");
const url = "http://127.0.0.1:" + server.address().port + "/";
const errors = [];
let browser;
try {
  browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 1400, height: 950 },
    permissions: ["clipboard-read", "clipboard-write"],
  });
  const p = await context.newPage();
  p.setDefaultTimeout(4500);
  p.on("pageerror", (e) => errors.push(String(e)));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  p.on("request", (r) => {
    if (!r.url().startsWith(url) && /^https?:/.test(r.url()))
      errors.push("External request: " + r.url());
  });
  async function audit(name) {
    if (process.env.CAPTURE)
      await p.screenshot({
        path: process.env.CAPTURE + "/" + name + ".png",
        fullPage: true,
      });
    const results = await new AxeBuilder({ page: p })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
      .analyze();
    for (const v of results.violations)
      errors.push([
        name,
        v.id,
        v.nodes.map((n) => n.target.join(" ")).slice(0, 4),
      ]);
    for (const width of [320, 390, 768, 1400]) {
      await p.setViewportSize({ width, height: 900 });
      const spill = await p.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      if (spill > 1) errors.push([name, width, spill]);
    }
  }
  await p.goto(url);
  assert.equal(await p.locator(".card").count(), 10);
  await audit("index");
  await p.keyboard.press("/");
  await p.keyboard.type("subtitle");
  assert.equal(await p.locator(".card:visible h2").innerText(), "Relay");
  await p.locator("input").fill("");
  await p.getByText("Design", { exact: true }).click();
  assert.equal(await p.locator(".card:visible").count(), 4);
  const downloads = {
    sift: ["csv", "json"],
    patch: ["json"],
    relay: ["vtt"],
    plot: ["svg", "png"],
    ink: ["css"],
    loom: ["svg", "png"],
    bit: ["svg", "png"],
    overlap: ["csv"],
    tempo: ["ics"],
    settle: ["csv"],
  };
  for (const { id } of tools) {
    console.log("Checking", id);
    await p.goto(url + id + "/");
    await p.locator("#work button").first().waitFor();
    assert.equal(await p.locator(".warning").count(), 0, id);
    await audit(id);
    if (id === "bit") {
      await p.click("#clear");
      await p.focus("#canvas");
      await p.keyboard.press("Space");
      await p.click("#undo");
      await p.click("#redo");
    }
    if (id === "overlap") {
      await p.fill("#day", "2026-12-01");
      await p.getByText("Copy times").click();
      assert.match(
        await p.evaluate(() => navigator.clipboard.readText()),
        /2026-12-01.*30 minutes/,
      );
    }
    const btns = await p.getByRole("button", { name: /^Save / }).all();
    assert.equal(btns.length, downloads[id].length);
    for (const [i, b] of btns.entries()) {
      const [d] = await Promise.all([p.waitForEvent("download"), b.click()]);
      const data = await readFile(await d.path()),
        ext = downloads[id][i];
      assert.ok(d.suggestedFilename().endsWith("." + ext) && data.length > 10);
      if (ext === "png")
        assert.equal(data.toString("hex", 0, 8), "89504e470d0a1a0a");
      if (ext === "json") JSON.parse(data);
      if (ext === "ics") assert.match(String(data), /BEGIN:VEVENT/);
      if (ext === "svg") assert.match(String(data), /<svg.*<rect/s);
    }
    if (id === "sift") {
      await p.setInputFiles("#file", {
        name: "test.csv",
        mimeType: "text/csv",
        buffer: Buffer.from("x,y\nAlice,1\nAlice,1"),
      });
      await p.getByText("Alice", { exact: true }).waitFor();
      assert.equal(await p.locator("tbody tr").count(), 1);
    }
  }
  assert.deepEqual(errors, []);
  console.log("Gallery and ten tools passed.");
} finally {
  await browser?.close();
  server.close();
}
