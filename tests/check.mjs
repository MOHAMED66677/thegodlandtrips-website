// node tests/check.mjs   Builds into a temporary folder and checks it. Nothing leaves this computer.
import { spawnSync } from "node:child_process";
import { createRequire } from "node:module";
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { serve } from "../start.mjs";
const HERE = fileURLToPath(new URL("..", import.meta.url)), out = mkdtempSync(join(tmpdir(), "site-")), bad = [];
const fail = (m) => bad.length < 40 && !bad.includes(m) && bad.push(m);
let server;
try {
  const b = spawnSync(process.execPath, [join(HERE, "build.mjs")], { env: { ...process.env, LOCAL: "0", OUT: out }, encoding: "utf8" });
  if (b.status) throw new Error(b.stderr);
  const files = readdirSync(out, { recursive: true }).map(String).filter((f) => f.endsWith(".html")), html = new Map(files.map((f) => [join(out, f), readFileSync(join(out, f), "utf8")]));
  const ids = new Map([...html].map(([f, h]) => [f, new Set([...h.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]))]));
  for (const [f, h] of html) {
    const name = relative(out, f), all = [...h.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    all.filter((x, i) => all.indexOf(x) !== i).forEach((x) => fail(`${name}: two elements have the id ${x}`));
    if (/>\s*(undefined|null|NaN)\s*<|\{(agency|count|wait|cancel|n)\}/.test(h.replace(/<script[\s\S]*?<\/script>| data-[\w-]+="[^"]*"/g, ""))) fail(`${name}: a text is missing or not filled in`);
    if ((h.match(/<h1/g) || []).length !== 1) fail(`${name}: needs exactly one h1`);
    const links = [...h.matchAll(/ (?:href|src)="([^"]*)"/g)].map((m) => m[1]).concat([...h.matchAll(/ srcset="([^"]*)"/g)].flatMap((m) => m[1].split(", ").map((x) => x.split(" ")[0])));
    for (const l of links) {
      if (/^(https?:|mailto:|tel:|data:)/.test(l)) continue;
      const [p, hash] = l.replace(/&amp;/g, "&").split("#"), path = p.split("?")[0];
      let t = path ? (path[0] === "/" ? join(out, path) : resolve(dirname(f), path)) : f;
      if (path.endsWith("/") || (existsSync(t) && !/\.\w+$/.test(t))) t = join(t, "index.html");
      if (!existsSync(t)) fail(`${name}: broken link ${l}`); else if (hash && ids.has(t) && !ids.get(t).has(hash)) fail(`${name}: no place called #${hash} in ${relative(out, t)}`);
    }
  }
  const langs = ["ar", "en", "es", "de", "nl", "it"], fr = files.filter((f) => f !== "404.html" && !langs.includes(f.split(/[\\/]/)[0])).sort().join();
  for (const l of langs) if (files.filter((f) => f.split(/[\\/]/)[0] === l).map((f) => f.slice(3)).sort().join() !== fr) fail(`${l}: not the same pages as French`);
  console.log(`${files.length} pages read`);

  // In a real browser, when Playwright is installed
  const require = createRequire(import.meta.url); let pw, axe;
  for (const p of ["playwright", "/opt/node-tools/node_modules/playwright"]) try { pw ??= require(p); } catch { /* not here */ }
  for (const p of [process.env.AXE, "axe-core"]) try { if (p) axe ??= require.resolve(p); } catch { /* not here */ }
  if (!pw) console.log("Playwright is not installed: sizes and accessibility not checked");
  else {
    const s = await serve(out, 4100); server = s.server; const browser = await pw.chromium.launch(), jobs = [];
    const P = ["", "activities.html", "activity/quad-marrakech.html", "activity/merzouga-desert-3-days.html", "activity/bahia-palace-marrakech.html", "guides/", "guides/marrakech-airport-to-medina.html", "legal.html"];
    for (const l of ["", "ar/", "en/", "es/", "de/", "nl/", "it/"]) for (const p of P) jobs.push(l + p); jobs.push("nothing/here");
    await Promise.all([0, 1, 2, 3].map(async () => {
      const ctx = await browser.newContext({ reducedMotion: "reduce", bypassCSP: true }), page = await ctx.newPage(); let now = "";
      await page.route((u) => u.hostname !== "localhost", (r) => { fail(`${now}: asks ${new URL(r.request().url()).hostname} on load`); r.abort(); });
      page.on("pageerror", (e) => fail(`${now}: ${e.message}`)); page.on("console", (m) => m.type() === "error" && !/404/.test(m.text()) && fail(`${now}: ${m.text()}`));
      for (let j; (j = jobs.shift()) !== undefined; ) {
        now = j || "home";
        for (const w of [320, 390, 768, 1024, 1440]) {
          await page.setViewportSize({ width: w, height: 850 }); if (w === 320) { await page.goto(`http://localhost:${s.port}/${j}`); await page.evaluate(() => document.fonts.ready); }
          const wide = await page.evaluate(() => { const W = innerWidth, out = []; if (document.documentElement.scrollWidth > W) out.push("sideways scroll"); for (const e of document.querySelectorAll("h1,h2,h3,p,a,button,label,summary,dd,dt,li")) { const r = e.getBoundingClientRect(); if (r.width && r.height && !e.closest(".row,.hush,.giant,.skip,.q-rest") && (r.right > W + 1 || r.left < -1)) { out.push("cut off: " + e.textContent.trim().slice(0, 40)); break; } } return out; });
          wide.forEach((x) => fail(`${now} at ${w}px: ${x}`));
        }
        if (axe && /^(en|ar|de)?\/?/.test(j) && !/^(es|nl|it)\//.test(j)) for (const w of [390, 1440]) {
          await page.setViewportSize({ width: w, height: 850 }); if (!(await page.evaluate(() => !!window.axe))) await page.addScriptTag({ path: axe });
          const v = await page.evaluate(() => window.axe.run().then((r) => r.violations.map((x) => `${x.id} (${x.nodes.length}) ${x.nodes[0].target}`)));
          v.forEach((x) => fail(`${now} at ${w}px, accessibility: ${x}`));
        }
      }
    }));
    await browser.close(); console.log(`Browser checks done${axe ? ", with accessibility" : " (axe-core not installed)"}`);
  }
} finally { server?.close(); rmSync(out, { recursive: true, force: true }); }
if (bad.length) { console.error("\n" + bad.join("\n")); process.exit(1); }
console.log("All good.");
