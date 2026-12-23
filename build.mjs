// Builds the whole site into dist:  node build.mjs      (a copy for this computer: node start.mjs)
import { mkdirSync, writeFileSync, rmSync, cpSync, existsSync } from "node:fs";
import { dirname } from "node:path";
import { HERE, ROOT, LANGS, DEFAULT_LANG, context, cssText, JS } from "./src/lib.mjs";
const OUT = (process.env.OUT || HERE + "dist").replace(/\/$/, "") + "/";
rmSync(OUT, { recursive: true, force: true });
const write = (f, s) => { mkdirSync(dirname(OUT + f), { recursive: true }); writeFileSync(OUT + f, s); };
// Each module gives a list of { path, render(c) }: one page per language.
const pages = [];
for (const m of ["home", "activities", "guides", "legal"]) if (existsSync(`${HERE}src/${m}.mjs`)) pages.push(...(await import(`./src/${m}.mjs`)).pages);
for (const lang of LANGS) for (const p of pages) { const c = context(lang, p.path); write(c.file, p.render(c)); }
write("css/site.css", cssText());
for (const f of JS) cpSync(`${HERE}js/${f}.js`, `${OUT}js/${f}.js`);
cpSync(HERE + "fonts", OUT + "fonts", { recursive: true });
for (const f of ["photos", "logo-emblem.png", "wordmark.png", "wordmark-white.png", "logo.png", "favicon.svg", "apple-touch-icon.png", "icon-192.png", "icon-512.png", ...LANGS.map((l) => `og-${l}.jpg`)]) cpSync(`${ROOT}images/${f}`, `${OUT}images/${f}`, { recursive: true });
cpSync(ROOT + "favicon.ico", OUT + "favicon.ico");
if (existsSync(HERE + "src/extras.mjs")) (await import("./src/extras.mjs")).default({ write, pages, DEFAULT_LANG });   // 404, sitemap, robots, headers
console.log(`${pages.length * LANGS.length} pages in ${OUT}`);
