// npm run dev             сайт на http://localhost:4174, сам обновляется после каждой правки
// npm run dev -- --phone  то же самое, но открывается и с телефона в той же сети
import { watch } from "node:fs";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import { networkInterfaces } from "node:os";
import { extname, join, sep } from "node:path";
import { listFiles, ROOT, syntaxErrors } from "./files.js";

const PORT = Number(process.env.PORT ?? 4174), phone = process.argv.includes("--phone");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json", ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
const DEV = '<script>window.ARC_DEV = true; new EventSource("/__events").onmessage = () => location.reload();</script>';
const clients = new Set();

const routes = {
  "/__events"(req, res) {
    res.writeHead(200, { "content-type": "text/event-stream", "cache-control": "no-store" }).write("\n");
    clients.add(res); req.on("close", () => clients.delete(res));
  },
  async "/__check"(req, res) { res.writeHead(200, { "content-type": "text/plain; charset=utf-8" }).end(await syntaxErrors()); },
  async "/__scenes"(req, res) {
    const names = (await listFiles()).map((f) => f.match(/^src\/scenes\/(.+)\.js$/)?.[1]).filter((n) => n && n !== "scene");
    res.writeHead(200, { "content-type": TYPES[".json"] }).end(JSON.stringify(names.sort()));
  },
};

async function serveFile(path, res) {
  const file = join(ROOT, path.endsWith("/") ? `${path}index.html` : path);
  if (!file.startsWith(ROOT) || file.slice(ROOT.length).split(sep).some((part) => part.startsWith("."))) throw new Error("вне проекта");
  let body = await readFile(file); const type = extname(file);
  if (type === ".html") body = body.toString().replace("</head>", `${DEV}\n</head>`);
  res.writeHead(200, { "content-type": TYPES[type] ?? "application/octet-stream", "cache-control": "no-store" }).end(body);
}

const server = createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    if (routes[path]) await routes[path](req, res); else await serveFile(path, res);
  } catch { if (!res.headersSent) res.writeHead(404); res.end(); }
});

let timer;
for (const target of ["content.js", "index.html", "src", "styles", "assets", "shots", "tools"]) {
  watch(join(ROOT, target), { recursive: !target.includes(".") }, () => {
    clearTimeout(timer);
    timer = setTimeout(async () => { const errors = await syntaxErrors(); if (errors) console.error(`\n${errors}`); for (const c of clients) c.write("data: 1\n\n"); }, 120);
  });
}

server.on("error", (e) => { console.error(e.code === "EADDRINUSE" ? `Порт ${PORT} занят. Попробуй PORT=5000 npm run dev` : e); process.exit(1); });
server.listen(PORT, phone ? "0.0.0.0" : "127.0.0.1", () => {
  console.log(`Сайт:        http://localhost:${PORT}\nС панелью:   http://localhost:${PORT}/?debug\nСтенд сцен:  http://localhost:${PORT}/tools/stand.html`);
  if (phone) for (const { address, family, internal } of Object.values(networkInterfaces()).flat()) if (family === "IPv4" && !internal) console.log(`С телефона:  http://${address}:${PORT}`);
});
