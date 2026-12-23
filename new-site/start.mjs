// Shows the website on this computer:  node start.mjs            (does not open the browser: node start.mjs --no-open)
// It builds a local copy from ../content, then serves it here only. Nothing is sent to the real back office.
import { createServer } from "node:http";
import { connect } from "node:net";
import { createReadStream, existsSync, realpathSync, statSync } from "node:fs";
import { spawn, spawnSync } from "node:child_process";
import { extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = fileURLToPath(new URL(".", import.meta.url));
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".mjs": "text/javascript; charset=utf-8", ".json": "application/json; charset=utf-8", ".txt": "text/plain; charset=utf-8", ".xml": "application/xml; charset=utf-8", ".svg": "image/svg+xml", ".webp": "image/webp", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".gif": "image/gif", ".ico": "image/x-icon", ".woff2": "font/woff2", ".mp4": "video/mp4", ".webmanifest": "application/manifest+json", ".pdf": "application/pdf" };

const isFile = (f) => { try { return statSync(f).isFile(); } catch { return false; } };
const isFolder = (f) => { try { return statSync(f).isDirectory(); } catch { return false; } };

/** The file for an address, or null. Never anything outside the site folder. */
function find(root, pathname) {
  let p; try { p = decodeURIComponent(pathname); } catch { return null; }
  if (p.includes("\0")) return null;
  const file = resolve(join(root, p));
  if (file !== root && !file.startsWith(root + sep)) return null;
  if (isFolder(file)) return isFile(join(file, "index.html")) ? { file: join(file, "index.html"), folder: true } : null;
  return isFile(file) ? { file } : null;
}

// Another program may already answer on this port, on either form of "localhost".
const busy = (port) => Promise.all(["127.0.0.1", "::1"].map((host) => new Promise((done) => {
  const s = connect({ host, port }); s.setTimeout(500);
  s.on("connect", () => { s.destroy(); done(true); }).on("error", () => done(false)).on("timeout", () => { s.destroy(); done(false); });
}))).then((r) => r.includes(true));

/** Serves a folder on this computer only. Gives { server, port }. */
export async function serve(folder, port = 3000) {
  const root = realpathSync(folder);
  const server = createServer((req, res) => {
    if (req.method !== "GET" && req.method !== "HEAD") { res.writeHead(405, { Allow: "GET, HEAD" }); return res.end(); }
    const [path, query] = req.url.split("?");
    let hit = find(root, path), status = 200;
    if (hit && hit.folder && !path.endsWith("/")) { res.writeHead(302, { Location: "/" + path.replace(/^[\/\\]+/, "") + "/" + (query ? "?" + query : "") }); return res.end(); }
    if (!hit) { status = 404; hit = find(root, "/404.html"); }
    if (!hit) { res.writeHead(404, { "Content-Type": "text/plain" }); return res.end("Not found"); }
    res.writeHead(status, { "Content-Type": TYPES[extname(hit.file).toLowerCase()] || "application/octet-stream", "Content-Length": statSync(hit.file).size, "Cache-Control": "no-cache", "X-Content-Type-Options": "nosniff" });
    if (req.method === "HEAD") return res.end();
    createReadStream(hit.file).on("error", () => res.destroy()).pipe(res);
  });
  for (let last = port + 50; ; port++) {
    if (!(await busy(port))) {
      const ok = await new Promise((done, fail) => {
        server.once("error", (e) => (e.code === "EADDRINUSE" || e.code === "EACCES" ? done(false) : fail(e)));
        server.listen(port, "127.0.0.1", () => { server.removeAllListeners("error"); done(true); });
      });
      if (ok) return { server, port };
      server.removeAllListeners("error");
    }
    if (port >= last) throw new Error("No free port found.");
  }
}

function open(url) {
  const [cmd, args] = process.platform === "darwin" ? ["open", [url]] : process.platform === "win32" ? ["cmd", ["/c", "start", "", url]] : ["xdg-open", [url]];
  spawn(cmd, args, { stdio: "ignore", detached: true }).on("error", () => {}).unref();
}

async function main() {
  const site = join(HERE, "site");
  if (existsSync(join(HERE, "../content/site.js")) && existsSync(join(HERE, "build.mjs"))) {
    console.log("Preparing the website...");
    const r = spawnSync(process.execPath, [join(HERE, "build.mjs")], { cwd: HERE, stdio: "inherit", env: { ...process.env, LOCAL: "1", OUT: site } });
    if (r.status !== 0) { console.error("\nThe website could not be prepared. The message above says which text or file has a problem."); process.exit(2); }
  } else if (!existsSync(join(site, "index.html"))) { console.error('The folder "site" is missing next to this file. Please unzip the whole folder again.'); process.exit(2); }
  const { port } = await serve(site), url = `http://localhost:${port}`;
  console.log(`\n  The website is open at:  ${url}\n\n  Keep this window open while you look at it.\n  To stop: close this window, or press Ctrl and C.\n`);
  if (!process.argv.includes("--no-open")) open(url);
  for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => process.exit(0));
}
if (process.argv[1] && realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))) await main();
