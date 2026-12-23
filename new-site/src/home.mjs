// Home page. Each section fills the screen and says one thing.
import { ACTIVITIES, CATEGORIES, GUIDES, GUIDE_UI, IMAGES, REVIEWS, SITE, VEHICLES, HERE, esc, icon, page, photo } from "./lib.mjs";
import { existsSync } from "node:fs";
const { quoteForm } = existsSync(HERE + "src/forms.mjs") ? await import("./forms.mjs") : { quoteForm: () => '<div id="quote" style="background:#fff;height:140px"></div>' };

const HERO = "photo-1697723831958-63bbdbe09962", KOUTOUBIA = "photo-1597212618440-806262de4f6b", AIT = "photo-1737927427538-9f9b4ea4ab02";
const SHOWN = ["merzouga", "agafay", "medina", "essaouira", "ouzoud", "balloon", "aitbenhaddou", "bahia", "majorelle", "atlas"];   // the row of activities
const PROMISES = [["freeWaitingMinutes", "wait"], ["nameSign", "sign"], ["freeChildSeats", "seats"], ["freeCancellationHours", "cancel"]].filter(([k]) => SITE.promises[k]);
// fine line drawings, one per promise
const ART = {
  wait: '<circle cx="60" cy="60" r="46"/><circle cx="60" cy="60" r="38" stroke-dasharray="1 8.950"/><path d="M60 60V30M60 60l20 12"/><circle cx="60" cy="60" r="3"/>',
  sign: '<rect x="20" y="22" width="80" height="50" rx="3"/><path d="M34 40h52M34 53h34M52 72v34M68 72v34M52 106h16"/>',
  seats: '<path d="M38 18h30c8 0 13 5 14 13l4 38H34L28 31c0-8 3-13 10-13zM34 69l-8 24h66l-6-24M26 93v11h66V93"/><path d="m46 18 12 34 14-32M58 52v17"/><rect x="52" y="48" width="12" height="9" rx="2"/>',
  cancel: '<rect x="20" y="26" width="80" height="74" rx="3"/><path d="M20 46h80M40 16v18M80 16v18M46 74l11 11 20-24"/>',
};

function render(c) {
  const { e, t } = c, lines = (k, cls = "") => `<span class="lines${cls}">${e(k)}</span>`;
  const go = (href, key, attr = "") => `<a class="go" href="${href}"${attr}><span>${e(key)}</span>${icon("arrow", 22)}</a>`;
  const steps = ["transfer", "disposal", "activities"];
  const ui = GUIDE_UI[c.lang];
  const body = `
<section class="hero">
  <div class="hero-photo">${photo(c, HERO, { eager: true })}</div>
  <div class="hero-in wrap">
    <h1 class="opening"><span>${e("hero.a")}</span> <span>${e("hero.b")}</span></h1>
    <p class="hero-lead">${e("hero.lead")}</p>
    ${quoteForm(c)}
  </div>
</section>

<section class="arrive">
  <div class="wrap" data-rise><h2>${lines("arrive.title")}</h2><p class="lead">${e("services.transfer.desc")}</p></div>
  ${photo(c, KOUTOUBIA, { alt: "" })}
</section>

<section class="promises dark section" aria-label="${e("promise.label")}">
  <div class="wrap"><h2>${e("promise.label")}</h2>
  <ul>${PROMISES.map(([, k]) => `<li data-rise><svg viewBox="0 0 120 120" width="120" height="120" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ART[k]}</svg><h3>${e(`promise.${k}.title`)}</h3><p>${e(`promise.${k}.desc`)}</p></li>`).join("")}</ul></div>
</section>

<section class="services silver" id="services">
  <div class="services-text"><h2>${e("services.title")}</h2><p class="lead">${e("services.lead")}</p>
    <ul>${steps.map((k) => `<li data-rise><h3>${e(`services.${k}.title`)}</h3><p>${e(`services.${k}.desc`)}</p>${k === "activities" ? go(c.link("activities.html"), "services.seeActs") : go("#quote", "services.cta", ` data-quote="${k}"`)}</li>`).join("")}</ul></div>
  <div class="services-photo">${photo(c, IMAGES.contact, { sizes: "(min-width: 960px) 45vw, 100vw" })}</div>
</section>

<section class="acts section" id="activities" data-row>
  <div class="acts-head"><h2>${lines("acts.short")}</h2><p class="lead">${e("services.activities.desc")}</p>
    <div class="row-nav"><button type="button" aria-label="${e("acts.prev")}">${icon("arrow", 24)}</button><button type="button" aria-label="${e("acts.next")}">${icon("arrow", 24)}</button></div>
    <a class="btn blue" href="${c.link("activities.html")}">${e("acts.allLink")}</a></div>
  <ul class="row" tabindex="0" aria-label="${e("acts.title")}">${SHOWN.map((id) => { const a = ACTIVITIES.find((x) => x.id === id), v = c.activity(a);
    return `<li><a href="${v.href}">${photo(c, a.image, { sizes: "(min-width: 960px) 420px, 78vw" })}<span class="card-text"><strong>${esc(v.name)}</strong><span>${esc(v.duration)}${v.price ? ` · ${e("acts.from")} ${esc(v.price)}` : ""}</span></span></a></li>`; }).join("")}</ul>
</section>

<section class="cars" id="vehicles">
  <div class="cars-photo">${photo(c, "photo-1678976769979-e5ad2c17d305", { sizes: "(min-width: 960px) 50vw, 100vw" })}</div>
  <div class="cars-text"><h2>${lines("vehicles.short")}</h2><p class="lead">${e("vehicles.lead")}</p>
    <ul>${VEHICLES.map((v) => `<li data-rise><h3>${e(`veh.${v.id}.name`)}</h3><p>${e(`veh.${v.id}.desc`)}</p><p class="cars-facts"><span>${e("veh.seats", { n: v.seats })}</span><span>${e("veh.bags", { n: v.bags })}</span></p>${go("#quote", "veh.choose", ` data-quote="transfer" data-vehicle="${v.id}"`)}</li>`).join("")}</ul></div>
</section>

<section class="how">
  ${photo(c, AIT, { alt: "Aït Ben Haddou" })}
  <div class="wrap how-in"><h2>${e("how.title")}</h2><ol>${[1, 2, 3].map((n) => `<li data-rise><h3>${e(`how.s${n}.title`)}</h3><p>${e(`how.s${n}.desc`)}</p></li>`).join("")}</ol></div>
</section>
${REVIEWS.length ? `<section class="says section"><div class="wrap"><h2>${e("reviews.title")}</h2><ul>${REVIEWS.slice(0, 6).map((r) => `<li><blockquote lang="${esc(r.lang)}">${esc(r.text)}</blockquote><p>${esc(r.name)} · ${r.rating}/5${r.source ? ` · ${esc(r.source)}` : ""}</p></li>`).join("")}</ul></div></section>` : ""}
<section class="reads section wrap"><div class="reads-head"><h2>${esc(ui.home)}</h2>${`<a class="go" href="${c.link("guides/index.html")}"><span>${esc(ui.all)}</span>${icon("arrow", 22)}</a>`}</div>
  <ul>${GUIDES.slice(0, 3).map((g) => `<li data-rise><a href="${c.link(`guides/${g.slug}.html`)}">${photo(c, g.image, { sizes: "(min-width: 960px) 31vw, 92vw" })}<h3>${esc(g[c.lang].t)}</h3></a></li>`).join("")}</ul>
</section>

<section class="faq silver section" id="faq"><div class="wrap"><div><h2>${e("faq.title")}</h2><p class="lead">${e("faq.lead")}</p></div>
  <div>${[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `<details${n === 1 ? " open" : ""}><summary>${e(`faq.q${n}`)}</summary><p>${e(`faq.a${n}`)}</p></details>`).join("")}</div></div>
</section>`;
  const jsonld = { "@context": "https://schema.org", "@graph": [
    { "@type": "TravelAgency", "@id": SITE.siteUrl + "/#agency", name: SITE.agencyName, url: c.absolute(), logo: SITE.siteUrl + "/images/logo.png", image: `${SITE.siteUrl}/images/og-${c.lang}.jpg`, description: t("meta.description"), telephone: "+" + SITE.whatsapp, address: { "@type": "PostalAddress", addressLocality: "Marrakech", addressCountry: "MA" }, areaServed: SITE.serviceAreas, sameAs: [SITE.instagram && `https://www.instagram.com/${SITE.instagram}/`].filter(Boolean) },
    { "@type": "FAQPage", mainEntity: [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ({ "@type": "Question", name: t(`faq.q${n}`), acceptedAnswer: { "@type": "Answer", text: t(`faq.a${n}`) } })) }] };
  return page(c, { title: t("meta.title"), description: t("meta.description"), body, cls: "home", onPhoto: "dark", jsonld });
}
export const pages = [{ path: "index.html", render }];
