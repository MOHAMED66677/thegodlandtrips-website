// Files beside the pages: "page not found", sitemap, robots, security and cache headers, search-engine key.
import { ACTIVITIES, DESTINATIONS, GUIDES, I18N, IMAGES, LANGS, LANG_NAMES, RTL_LANGS, ROOT, SITE, VEHICLES, cssText, esc } from "./lib.mjs";
import { existsSync } from "node:fs";
import { createHash } from "node:crypto";

const hidden = SITE.hideFromSearch || SITE.demoMode, SUNSET = ACTIVITIES.map((a) => a.image).find((id) => id.startsWith("photo-1662009867642")) || IMAGES.hero;

export default function ({ write, pages, DEFAULT_LANG }) {
  const url = (l, path) => `${SITE.siteUrl}/${l === DEFAULT_LANG ? "" : l + "/"}${path}`.replace(/index\.html$/, "");
  const en = (k) => I18N.en[k], act = (a) => `activity/${a.slug}.html`;
  const listed = pages.filter((p) => p.path !== "legal.html").map((p) => p.path);

  // Shown for any missing address, at any depth: every link starts at the root of the site.
  const base = new URL(SITE.siteUrl + "/").pathname, css = createHash("md5").update(cssText()).digest("hex").slice(0, 8);
  const img = (w) => `${base}images/photos/${SUNSET}-${w}.webp`;
  write("404.html", `<!doctype html>
<html lang="${DEFAULT_LANG}" class="nf-root">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'self'; img-src 'self'; font-src 'self'; base-uri 'none'; form-action 'none'">
<title>404 | ${esc(SITE.agencyName)}</title><meta name="robots" content="noindex"><meta name="theme-color" content="#B56508">
<link rel="icon" href="${base}favicon.ico" sizes="any"><link rel="icon" href="${base}images/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${base}css/site.css?v=${css}">
</head>
<body class="nf">
<img class="nf-photo" src="${img(1200)}" srcset="${[480, 800, 1200, 1600].filter((w) => existsSync(`${ROOT}images/photos/${SUNSET}-${w}.webp`)).map((w) => `${img(w)} ${w}w`).join(", ")}" sizes="100vw" width="1600" height="1067" alt="" fetchpriority="high">
<main class="wrap"><a class="nf-logo" href="${base}"><img src="${base}images/wordmark-white.png" alt="${esc(SITE.agencyName)}" width="155" height="64"></a>
<h1 class="opening">404</h1>
<ul>${LANGS.map((l) => { const [missing, home] = I18N[l]["nav.home"].split(" · "); return `<li><a href="${base}${l === DEFAULT_LANG ? "" : l + "/"}" lang="${l}"${RTL_LANGS.includes(l) ? ' dir="rtl"' : ""}><strong>${esc(missing)}</strong><span>${esc(home)}</span></a></li>`; }).join("")}</ul></main>
</body>
</html>
`);

  const today = new Date().toISOString().slice(0, 10);
  write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${listed.flatMap((p) => LANGS.map((l) => `<url><loc>${url(l, p)}</loc><lastmod>${today}</lastmod>${LANGS.map((x) => `<xhtml:link rel="alternate" hreflang="${x}" href="${url(x, p)}"/>`).join("")}<xhtml:link rel="alternate" hreflang="x-default" href="${url("en", p)}"/></url>`)).join("\n")}
</urlset>
`);
  write("robots.txt", hidden ? "# Hidden from search engines until the official launch (hideFromSearch)\nUser-agent: *\nDisallow: /\n" : `User-agent: *\nAllow: /\nSitemap: ${SITE.siteUrl}/sitemap.xml\n`);
  if (SITE.indexNowKey && !hidden) write(`${SITE.indexNowKey}.txt`, SITE.indexNowKey);   // see tools/indexnow.mjs

  write("site.webmanifest", JSON.stringify({ name: SITE.agencyName, short_name: "Marrakech Odyssey", start_url: base, display: "browser", background_color: "#FFFFFF", theme_color: "#FFFFFF", icons: [192, 512].map((n) => ({ src: `${base}images/icon-${n}.png`, sizes: `${n}x${n}`, type: "image/png" })) }, null, 2));

  // Read by Netlify; GitHub Pages ignores it.
  write("_headers", `/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  X-Frame-Options: SAMEORIGIN
  Permissions-Policy: camera=(), microphone=(), geolocation=()
/images/*
  Cache-Control: public, max-age=604800
/fonts/*
  Cache-Control: public, max-age=604800
/css/*
  Cache-Control: public, max-age=3600
/js/*
  Cache-Control: public, max-age=3600
`);

  write(".well-known/security.txt", `Contact: ${SITE.email ? "mailto:" + SITE.email : "https://wa.me/" + SITE.whatsapp}
Expires: ${new Date(Date.now() + 365 * 864e5).toISOString().replace(/\.\d+Z$/, "Z")}
Preferred-Languages: fr, en, ar, es
Canonical: ${SITE.siteUrl}/.well-known/security.txt
`);

  // A plain summary of the business for AI assistants
  const Q = SITE.promises || {};
  write("llms.txt", [
    `# ${SITE.agencyName}\n`,
    `> Private transport and tours in Marrakech, Morocco: airport transfers (Marrakech-Menara, RAK), a car with driver by the hour or the day, and day trips and activities around Marrakech. Quotes on WhatsApp (${SITE.whatsappDisplay}). Website in ${LANGS.map((l) => new Intl.DisplayNames("en", { type: "language" }).of(l)).join(", ")}.\n`,
    "## Key facts", `- Areas served: ${(SITE.serviceAreas || ["Marrakech"]).join(", ")} (Morocco)`,
    SITE.open24h && "- Available 24 hours a day, 7 days a week (airport pick-ups at any time)",
    Q.freeWaitingMinutes && `- Airport pick-up: driver waits in arrivals with a name sign, flight tracked, ${Q.freeWaitingMinutes} minutes of free waiting after landing`,
    Q.freeChildSeats && "- Child seats free on request", Q.freeCancellationHours && `- Free cancellation up to ${Q.freeCancellationHours} hours before pick-up`,
    `- Vehicles: ${VEHICLES.map((v) => `${en(`veh.${v.id}.name`)} (up to ${v.seats} passengers)`).join(", ")}, air-conditioned`,
    `- Contact: WhatsApp ${SITE.whatsappDisplay}${SITE.email ? `, email ${SITE.email}` : ""}`,
    "\n## Distances from Marrakech (approximate, by road)", ...DESTINATIONS.filter((d) => d.km).map((d) => `- ${en(`act.${d.id}.name`) ?? en(`dest.${d.id}`)}: ${d.km} km, about ${Math.round(d.minutes / 5) * 5} minutes`),
    "\n## Pages", ...LANGS.map((l) => `- [Home (${LANG_NAMES[l]})](${url(l, "index.html")})`),
    "\n## Activities", ...ACTIVITIES.filter((a) => a.slug).map((a) => `- [${en(`act.${a.id}.name`)}](${url("en", act(a))}): ${en(`act.${a.id}.desc`)}`),
    "\n## Travel guides", ...GUIDES.map((g) => `- [${g.en.t}](${url("en", `guides/${g.slug}.html`)}): ${g.en.d}`), "",
  ].filter((x) => x === "" || x).join("\n"));
}
