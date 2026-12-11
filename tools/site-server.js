/*
 * Local preview server for the static site.
 *
 * Run: bun run site
 * Then open: http://127.0.0.1:4317/
 *
 * This is only a development helper. GitHub Pages serves site/ directly.
 */

import { extname, join, normalize, sep } from "node:path";

const root = normalize(join(import.meta.dir, "..", "site"));
const requestedPort = Number(process.env.PORT ?? 4317);
const port = Number.isInteger(requestedPort) && requestedPort > 0 && requestedPort < 65536
  ? requestedPort
  : 4317;

const types = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
};

function notFound() {
  return new Response("Not found", {
    status: 404,
    headers: { "content-type": "text/plain; charset=utf-8" },
  });
}

function resolvePath(requestUrl) {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(requestUrl).pathname);
  } catch {
    return null;
  }

  let relative = pathname.replace(/^\/+/, "");
  if (relative === "" || relative.endsWith("/")) {
    relative += "index.html";
  }

  const full = normalize(join(root, relative));
  if (full !== root && !full.startsWith(root + sep)) {
    return null;
  }
  return full;
}

const server = Bun.serve({
  hostname: "127.0.0.1",
  port,
  async fetch(request) {
    const filePath = resolvePath(request.url);
    if (!filePath) return notFound();

    let file = Bun.file(filePath);
    let finalPath = filePath;

    if (!(await file.exists()) && !extname(filePath)) {
      const htmlPath = `${filePath}.html`;
      const html = Bun.file(htmlPath);
      if (await html.exists()) {
        file = html;
        finalPath = htmlPath;
      }
    }

    if (!(await file.exists())) return notFound();

    const headers = {
      "content-type": types[extname(finalPath)] ?? "application/octet-stream",
      "cache-control": "no-store",
    };

    if (request.method === "HEAD") {
      return new Response(null, { headers });
    }

    return new Response(file, { headers });
  },
});

console.log(`Endless 1v1 ZB site: http://${server.hostname}:${server.port}/`);
console.log("Press Ctrl+C to stop.");
