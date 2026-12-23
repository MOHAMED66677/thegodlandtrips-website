// Shared by every page: texts, links, photos, icons, and the page shell (head, header, footer).
import { createRequire } from "node:module";
import { existsSync, readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { COPY } from "./copy.mjs";
const require = createRequire(import.meta.url);
export const HERE = fileURLToPath(new URL("../", import.meta.url)), ROOT = HERE;
// All words, prices, activities and contact details stay in the shared content folder.
export const { SITE, IMAGES, ACTIVITIES, CATEGORIES, DESTINATIONS, PLACES, VEHICLES, REVIEWS, GEOCODER_URL } = require("../content/site.js");
export const { I18N, LANGS, DEFAULT_LANG, LANG_NAMES, RTL_LANGS } = require("../content/translations.js");
export const { GUIDES, GUIDE_UI } = require("../content/guides.js");
export const { ITINERARIES } = require("../content/itineraries.js");
export const { LEGAL_INFO, LEGAL_TEXT, LEGAL_STORED } = require("../content/legal.js");
// Local copy (node start.mjs): requests are never sent to the live back office, links work from disk too.
export const LOCAL = process.env.LOCAL === "1";
export const API = LOCAL ? "" : SITE.apiUrl.replace(/\/$/, "");

export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const VARS = { agency: SITE.agencyName, count: ACTIVITIES.length, wait: SITE.promises.freeWaitingMinutes, cancel: SITE.promises.freeCancellationHours };
export const waLink = (text) => `https://wa.me/${SITE.whatsapp}${text ? "?text=" + encodeURIComponent(text) : ""}`;

/** Everything a page needs. path = file inside its language folder, e.g. "activity/quad-marrakech.html". */
export function context(lang, path) {
  const folder = (l) => (l === DEFAULT_LANG ? "" : l + "/"), file = folder(lang) + path, up = "../".repeat(file.split("/").length - 1);
  const t = (key, vars) => { const s = COPY[key]?.[lang] ?? I18N[lang][key] ?? I18N[DEFAULT_LANG][key]; if (s == null) throw new Error("missing text: " + key); return s.replace(/\{(\w+)\}/g, (m, k) => (vars && k in vars ? vars[k] : k in VARS ? VARS[k] : m)); };
  const tidy = (p) => (LOCAL ? p : p.replace(/(^|\/)index\.html(?=$|[#?])/, "$1").replace(/^(?=$|[#?])/, "./"));
  return {
    lang, path, file, up, t, rtl: RTL_LANGS.includes(lang), sep: lang === "fr" ? " : " : ": ",
    e: (key, vars) => esc(t(key, vars)),
    link: (to, l = lang) => tidy(up + folder(l) + to),                       // link("activities.html"), link("index.html#quote")
    absolute: (l = lang) => `${SITE.siteUrl}/${folder(l)}${path}`.replace(/index\.html$/, ""),
    activity: (a) => ({ name: t(`act.${a.id}.name`), desc: t(`act.${a.id}.desc`), href: tidy(up + folder(lang) + `activity/${a.slug}.html`), duration: t(`dur.${a.duration}`), price: SITE.showPrices && a.price ? `${a.price} ${SITE.currency}` : "" }),
  };
}

/** A photo in the right size for the screen. The frame around it decides its shape (object-fit: cover). */
export function photo(c, id, { sizes = "100vw", alt = "", eager = false, cls = "" } = {}) {
  const at = (w) => `images/photos/${id}-${w}.webp`, ws = [480, 800, 1200, 1600, 2000].filter((w) => existsSync(ROOT + at(w)));
  return `<img${cls ? ` class="${cls}"` : ""} src="${c.up}${at(1200)}" srcset="${ws.map((w) => `${c.up}${at(w)} ${w}w`).join(", ")}" sizes="${sizes}" width="1600" height="1067" alt="${esc(alt)}"${eager ? ' fetchpriority="high"' : ' loading="lazy"'} decoding="async">`;
}

// Thin line icons, drawn on a 24 grid.
const I = {
  arrow: '<path d="M4 12h15M13 6l6 6-6 6"/>', menu: '<path d="M3 8h18M3 16h18"/>', close: '<path d="m5 5 14 14M19 5 5 19"/>', globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>', down: '<path d="m6 9 6 6 6-6"/>', check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>', search: '<circle cx="11" cy="11" r="7"/><path d="m16.5 16.5 4 4"/>', pin: '<path d="M12 21c5-5.5 7-8.700 7-12A7 7 0 0 0 5 9c0 3.300 2 6.500 7 12z"/><circle cx="12" cy="9" r="2.500"/>',
  whatsapp: '<path d="M3.500 20.500l1.300-4.300A8.500 8.500 0 1 1 8 19.300z"/><path d="M8.800 8.200c-.4 3.400 3.600 7.300 7 7l.6-1.900-2.200-1.100-1 1c-1.300-.6-2.200-1.500-2.700-2.700l1-1-1-2.100z"/>',
};
export const icon = (name, size = 20, cls = "") => `<svg class="ic${cls ? " " + cls : ""}" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[name]}</svg>`;

// Visitor statistics, only when a code is filled in in content/site.js
const STATS = LOCAL ? null : SITE.goatcounterCode ? { tag: `<script src="https://gc.zgo.at/count.js" data-goatcounter="https://${SITE.goatcounterCode}.goatcounter.com/count" async></script>`, from: "https://gc.zgo.at", to: `https://${SITE.goatcounterCode}.goatcounter.com` }
  : SITE.cloudflareAnalyticsToken ? { tag: `<script src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon="${esc(JSON.stringify({ token: SITE.cloudflareAnalyticsToken }))}" defer></script>`, from: "https://static.cloudflareinsights.com", to: "https://cloudflareinsights.com" } : null;
const version = (f) => createHash("md5").update(readFileSync(HERE + f)).digest("hex").slice(0, 8);
export const CSS = ["base", "home", "forms", "pages", "articles", "reviews"].filter((f) => existsSync(`${HERE}css/${f}.css`));
export const JS = ["site", "forms", "filter", "reviews"].filter((f) => existsSync(`${HERE}js/${f}.js`));
export const cssText = () => CSS.map((f) => readFileSync(`${HERE}css/${f}.css`, "utf8")).join("\n");
const cssVersion = createHash("md5").update(cssText()).digest("hex").slice(0, 8);

const langMenu = (c) => `<details class="langs"><summary aria-label="${c.e("lang.label")}: ${c.lang.toUpperCase()}">${icon("globe", 18)}<span>${c.lang.toUpperCase()}</span></summary><ul>${LANGS.map((l) => `<li><a href="${c.link(c.path, l)}" lang="${l}" hreflang="${l}"${l === c.lang ? ' aria-current="true"' : ""}>${LANG_NAMES[l]}</a></li>`).join("")}</ul></details>`;
const mainLinks = (c) => [["index.html#services", "nav.services"], ["activities.html", "nav.activities"], ["guides/index.html", "nav.guides"], ["index.html#faq", "nav.faq"]].map(([h, k]) => `<a href="${c.link(h)}"${h === c.path ? ' aria-current="page"' : ""}>${c.e(k)}</a>`).join("");

/** The full page. onPhoto: the page opens on a full-screen photo, so the header lies on it (onPhoto: "light" = white header text, "dark" = dark text). */
export function page(c, { title, description, body, cls = "", onPhoto = "", image = "", jsonld = null, noindex = false }) {
  const og = `${SITE.siteUrl}/images/${image ? `photos/${image}-1200.jpg` : `og-${c.lang}.jpg`}`, head = c.lang === "ar" ? ["amiri-arabic-400-normal", "cairo-arabic-0"] : ["hanken-latin", "instrument-serif-latin-400-italic"];
  return `<!doctype html>
<html lang="${c.lang}" dir="${c.rtl ? "rtl" : "ltr"}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${LOCAL ? "" : `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self'${STATS ? " " + STATS.from : ""}; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self' ${API} https://photon.komoot.io${STATS ? " " + STATS.to : ""}; manifest-src 'self'; base-uri 'none'; form-action 'none'">\n`}<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
${noindex || SITE.hideFromSearch ? '<meta name="robots" content="noindex, follow">\n' : ""}<link rel="canonical" href="${c.absolute()}">
${LANGS.map((l) => `<link rel="alternate" hreflang="${l}" href="${c.absolute(l)}">`).join("\n")}
<link rel="alternate" hreflang="x-default" href="${c.absolute("en")}">
<meta property="og:type" content="website"><meta property="og:site_name" content="${esc(SITE.agencyName)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${c.absolute()}"><meta property="og:image" content="${og}"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="${c.up}favicon.ico" sizes="any"><link rel="icon" href="${c.up}images/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="${c.up}images/apple-touch-icon.png">${LOCAL ? "" : `<link rel="manifest" href="${c.up}site.webmanifest">`}
${head.map((f) => `<link rel="preload" href="${c.up}fonts/${f}.woff2" as="font" type="font/woff2" crossorigin>`).join("\n")}
<link rel="stylesheet" href="${c.up}css/site.css?v=${cssVersion}">
${JS.map((f) => `<script src="${c.up}js/${f}.js?v=${version(`js/${f}.js`)}" defer></script>`).join("\n")}${STATS ? "\n" + STATS.tag : ""}
${jsonld ? `<script type="application/ld+json">${JSON.stringify(jsonld).replace(/</g, "\\u003c")}</script>\n` : ""}</head>
<body class="${cls}${onPhoto ? ` on-photo on-${onPhoto}` : ""}">
<a class="skip" href="#main">${c.e("skip")}</a>
<header class="top"><div class="bar">
<a class="logo" href="${c.link("index.html")}" aria-label="${esc(SITE.agencyName)}"><img src="${c.up}images/logo-emblem.png" alt="" width="60" height="78"><img class="word" src="${c.up}images/wordmark.png" alt="" width="155" height="64"><img class="word word-white" src="${c.up}images/wordmark-white.png" alt="" width="155" height="64"></a>
<nav class="links" aria-label="${c.e("nav.label")}">${mainLinks(c)}</nav>
${langMenu(c)}
<a class="btn small" href="${c.link("index.html#quote")}">${c.e("hero.ctaQuote")}</a>
<button class="burger" type="button" aria-expanded="false" aria-controls="menu" aria-label="${c.e("nav.menu")}">${icon("menu", 24, "open")}${icon("close", 24, "shut")}</button>
</div></header>
<div class="menu" id="menu" hidden><nav aria-label="${c.e("nav.label")}">${mainLinks(c)}</nav><ul>${LANGS.map((l) => `<li><a href="${c.link(c.path, l)}" lang="${l}"${l === c.lang ? ' aria-current="true"' : ""}>${LANG_NAMES[l]}</a></li>`).join("")}</ul><a class="btn" href="${waLink()}" target="_blank" rel="noopener">${icon("whatsapp")}WhatsApp</a></div>
<main id="main">
${body}
</main>
${footer(c)}
</body>
</html>
`;
}

function footer(c) {
  return `<footer class="end">
<section class="wrap end-call"><h2>${c.e("contact.cta")}</h2><p><span>${c.e("contact.lead")}</span><a class="btn white" href="${waLink()}" target="_blank" rel="noopener">${icon("whatsapp")}WhatsApp</a></p></section>
<div class="wrap end-links">
<div><h3>${c.e("footer.explore")}</h3>${mainLinks(c)}</div>
<div><h3>${c.e("nav.contact")}</h3><a href="${waLink()}" target="_blank" rel="noopener" dir="ltr">${esc(SITE.whatsappDisplay)}</a>${SITE.email ? `<a href="mailto:${esc(SITE.email)}">${esc(SITE.email)}</a>` : ""}${SITE.instagram ? `<a href="https://www.instagram.com/${esc(SITE.instagram)}/" target="_blank" rel="noopener" dir="ltr">Instagram</a>` : ""}</div>
<div><h3>${c.e("footer.lang")}</h3><ul>${LANGS.map((l) => `<li><a href="${c.link(c.path, l)}" lang="${l}">${LANG_NAMES[l]}</a></li>`).join("")}</ul></div>
<p>${c.e("footer.tagline")}<br>© ${new Date().getFullYear()} ${esc(SITE.agencyName)}<br><a href="${c.link("legal.html")}">${c.e("footer.legal")}</a></p>
</div>
<p class="giant" aria-hidden="true" dir="ltr"><span>Marrakech</span></p>
</footer>`;
}
