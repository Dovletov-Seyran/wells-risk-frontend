import { createHash } from "node:crypto";
import { readFile, readdir, writeFile } from "node:fs/promises";
import { resolve } from "node:path";

const build = resolve("dist");
const files = (await readdir(build, { recursive: true, withFileTypes: true }))
  .filter((entry) => entry.isFile())
  .map((entry) => resolve(entry.parentPath, entry.name).slice(build.length + 1).replaceAll("\\", "/"))
  .sort();

const hash = createHash("sha256");
for (const file of files) {
  hash.update(file);
  hash.update(await readFile(resolve(build, file)));
}
const assets = ["./", ...files.map((file) => `./${file}`)];
const cacheName = `wells-pages-${hash.digest("hex").slice(0, 16)}`;
const serviceWorker = `
const cacheName = ${JSON.stringify(cacheName)};
const assets = ${JSON.stringify(assets)};

self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(cacheName).then((cache) => cache.addAll(assets)));
});

self.addEventListener("activate", (event) => {
  event.waitUntil(caches.keys().then((names) => Promise.all(
    names.filter((name) => name.startsWith("wells-pages-") && name !== cacheName)
      .map((name) => caches.delete(name)),
  )));
});

async function cachedResponse(request) {
  const cached = await caches.match(request);
  if (!cached) return fetch(request);
  const range = request.headers.get("range");
  if (!range) return cached;
  const match = /^bytes=(\\d+)-(\\d*)$/.exec(range);
  if (!match) return fetch(request);
  const data = await cached.arrayBuffer();
  const start = Number(match[1]);
  const end = match[2] ? Math.min(Number(match[2]), data.byteLength - 1) : data.byteLength - 1;
  if (start > end) {
    return new Response(null, { status: 416, headers: { "Content-Range": "bytes */" + data.byteLength } });
  }
  return new Response(data.slice(start, end + 1), {
    status: 206,
    headers: {
      "Content-Type": cached.headers.get("Content-Type") || "application/octet-stream",
      "Content-Range": "bytes " + start + "-" + end + "/" + data.byteLength,
      "Content-Length": String(end - start + 1),
    },
  });
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || !request.url.startsWith(self.registration.scope)) return;
  if (request.mode === "navigate") {
    event.respondWith(caches.open(cacheName).then((cache) => cache.match("./")).then(
      (cached) => cached || fetch(request),
    ));
  } else {
    event.respondWith(cachedResponse(request));
  }
});
`;

await writeFile(resolve(build, "sw.js"), serviceWorker.trimStart());
