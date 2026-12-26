import { tools } from "./catalog.js";
const id = document.querySelector(".tool").dataset.tool;
if (tools.some((t) => t.id === id)) {
  const tool = await import("../tools/" + id + ".js");
  tool.mount();
}
