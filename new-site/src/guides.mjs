// Travel guides: the list (guides/index.html) and one article per guide. Texts come from ../content/guides.js.
import { ACTIVITIES, GUIDES, GUIDE_UI, IMAGES, SITE, esc, icon, page, photo } from "./lib.mjs";

const DATE = "2026-11-22";   // last time the articles were revised

// How each guide's photo is framed on its own page, and the second photo inside the article.
const LOOK = {
  airport: { pos: "78% 60%", second: "photo-1614091199036", at: "50% 58%" },
  desert: { pos: "50% 48%", second: "photo-1697723831958", at: "50% 45%" },
  daytrips: { pos: "50% 42%", second: "photo-1624802746702", at: "50% 60%" },
  wear: { pos: "50% 92%", second: "photo-1662009867642", at: "50% 78%" },
  night: { pos: "48% 55%", second: "photo-1771148886150", at: "50% 42%" },
};
// the full name of a photo of this site, from the start of its number
const anyPhoto = (start) => [...Object.values(IMAGES), ...ACTIVITIES.map((a) => a.image)].find((id) => (id || "").startsWith(start));

// No line may start with a question mark, a colon or a dash.
const tie = (s) => esc(String(s).replace(/ ([:?!;–])/g, "\u00a0$1"));
const minutes = (c, g) => esc(GUIDE_UI[c.lang].minutes.replace("{n}", g.minutes));
const crumbs = (c, more) => ({ "@type": "BreadcrumbList", itemListElement: [[c.t("page.home"), "index.html"], [GUIDE_UI[c.lang].title, "guides/index.html"], ...more].map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: site(c, path) })) });
const site = (c, path) => c.absolute().slice(0, c.absolute().length - c.path.replace(/index\.html$/, "").length) + path.replace(/index\.html$/, "");

/* ---- all guides ---- */
function list(c) {
  const ui = GUIDE_UI[c.lang], [first, ...rest] = GUIDES;
  const text = (g, tag = "h2") => `<div class="gd-text"><${tag}>${tie(g[c.lang].t)}</${tag}><p>${esc(g[c.lang].d)}</p><span class="go"><span>${esc(ui.read)}</span>${icon("arrow", 22)}</span></div>`;
  const pos = (g) => (LOOK[g.id] ? ` style="--pos:${LOOK[g.id].pos}"` : "");
  const body = `
<section class="gd-open gd-open-list">
  <div class="gd-photo" style="--pos:50% 100%">${photo(c, anyPhoto("photo-1544494232") || first.image, { eager: true })}</div>
  <div class="wrap gd-open-in"><h1 class="opening">${esc(ui.title)}</h1><div class="gd-open-side"><p>${esc(ui.lead)}</p></div></div>
</section>
<section class="section gd-list">
  <a class="gd-first" href="${c.link(`guides/${first.slug}.html`)}"${pos(first)}><span class="gd-frame">${photo(c, first.image)}</span><div class="wrap">${text(first)}</div></a>
  <ul class="wrap gd-more">${rest.map((g) => `<li data-rise><a href="${c.link(`guides/${g.slug}.html`)}"${pos(g)}><span class="gd-frame">${photo(c, g.image, { sizes: "(min-width: 800px) 58vw, 92vw" })}</span>${text(g)}</a></li>`).join("")}</ul>
</section>`;
  const jsonld = { "@context": "https://schema.org", "@graph": [
    { "@type": "CollectionPage", name: ui.title, description: ui.lead, inLanguage: c.lang, url: c.absolute(), hasPart: GUIDES.map((g) => ({ "@type": "Article", headline: g[c.lang].t, url: site(c, `guides/${g.slug}.html`) })) },
    crumbs(c, [])] };
  return page(c, { title: `${ui.title} | ${SITE.agencyName}`, description: ui.lead, body, cls: "guides", onPhoto: "dark", jsonld });
}

/* ---- one guide ---- */
const article = (g) => (c) => {
  const G = g[c.lang], ui = GUIDE_UI[c.lang], look = LOOK[g.id] || { pos: "50% 50%" }, second = look.second && anyPhoto(look.second);
  const related = g.related.map((id) => ACTIVITIES.find((a) => a.id === id)).filter(Boolean), others = GUIDES.filter((o) => o !== g);
  const when = new Intl.DateTimeFormat(c.lang === "ar" ? "ar-MA" : c.lang, { month: "long", year: "numeric" }).format(new Date(DATE));
  const part = ([h, ...ps]) => `<section class="gd-part"><h2>${tie(h)}</h2><div>${ps.map((p) => `<p>${tie(p)}</p>`).join("")}</div></section>`;
  const body = `
<article>
<header class="gd-open">
  <div class="gd-photo" style="--pos:${look.pos}">${photo(c, g.image, { eager: true })}</div>
  <div class="wrap gd-open-in"><div><a class="go gd-back" href="${c.link("guides/index.html")}">${icon("arrow", 20)}<span>${esc(ui.title)}</span></a><h1 class="opening">${tie(G.t)}</h1></div>
    <div class="gd-open-side"><p>${esc(G.d)}</p><p class="gd-meta"><span>${minutes(c, g)}</span><span>${esc(ui.updated)} <time datetime="${DATE}">${esc(when)}</time></span></p></div></div>
</header>
<div class="wrap gd-facts section"><h2>${esc(ui.facts)}</h2><ul>${G.facts.map((f) => `<li data-rise>${tie(f)}</li>`).join("")}</ul></div>
<div class="wrap gd-parts">${G.s.slice(0, 2).map(part).join("")}</div>
${second ? `<div class="gd-second" style="--pos:${look.at}">${photo(c, second)}</div>` : ""}
<div class="wrap gd-parts">${G.s.slice(2).map(part).join("")}</div>
</article>
<section class="silver gd-call"><div class="wrap"><h2>${tie(ui.cta)}</h2><div><p class="lead">${esc(ui.ctaText)}</p><a class="btn blue" href="${c.link("index.html#quote")}">${c.e("hero.ctaQuote")}</a></div></div></section>
${related.length ? `<section class="section wrap gd-related"><h2>${esc(ui.related)}</h2><ul class="gd-n${related.length}">${related.map((a) => { const v = c.activity(a);
    return `<li data-rise><a href="${v.href}"><span class="gd-frame">${photo(c, a.image, { sizes: "(min-width: 800px) 32vw, 92vw" })}</span><h3>${esc(v.name)}</h3><p>${esc(v.duration)}${v.price ? ` · ${c.e("acts.from")} ${esc(v.price)}` : ""}</p></a></li>`; }).join("")}</ul></section>` : ""}
<section class="wrap gd-others"><h2>${esc(ui.all)}</h2><ul>${others.map((o) => `<li><a href="${c.link(`guides/${o.slug}.html`)}"><span>${tie(o[c.lang].t)}</span>${icon("arrow", 28, "turn")}</a></li>`).join("")}</ul></section>`;
  const jsonld = { "@context": "https://schema.org", "@graph": [
    { "@type": "Article", headline: G.t, description: G.d, image: `${SITE.siteUrl}/images/photos/${g.image}-1200.jpg`, inLanguage: c.lang, datePublished: DATE, dateModified: DATE, mainEntityOfPage: c.absolute(),
      author: { "@type": "Organization", name: SITE.agencyName, url: site(c, "index.html") }, publisher: { "@type": "Organization", name: SITE.agencyName, logo: { "@type": "ImageObject", url: `${SITE.siteUrl}/images/logo.png` } } },
    crumbs(c, [[G.t, c.path]])] };
  return page(c, { title: `${G.t} | ${SITE.agencyName}`, description: G.d, body, cls: "guide", onPhoto: "light", image: g.image, jsonld });
};

export const pages = [{ path: "guides/index.html", render: list }, ...GUIDES.map((g) => ({ path: `guides/${g.slug}.html`, render: article(g) }))];
