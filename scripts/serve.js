import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
const root = resolve("docs");
export function serve(port = 0) {
  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url, "http://localhost");
      let path = decodeURIComponent(url.pathname);
      if (path.endsWith("/")) path += "index.html";
      const file = resolve(root, "." + path);
      const type = {
        ".html": "text/html",
        ".svg": "image/svg+xml",
        ".css": "text/css",
        ".js": "text/javascript",
      }[extname(file)];
      if (!type || !file.startsWith(root + sep)) throw Error();
      const data = await readFile(file);
      res
        .writeHead(200, { "Content-Type": type + "; charset=utf-8" })
        .end(data);
    } catch {
      res.writeHead(404).end("Not found");
    }
  }).listen(port, "127.0.0.1");
}
if (import.meta.main) {
  serve(4387);
  console.log("http://127.0.0.1:4387/");
}
