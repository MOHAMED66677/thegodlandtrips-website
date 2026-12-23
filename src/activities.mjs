// The list of activities and one page per activity.
import { existsSync } from "node:fs";
import { reviews } from "./reviews.mjs";
import { HERE, SITE, ACTIVITIES, CATEGORIES, DESTINATIONS, ITINERARIES, I18N, LANGS, esc, photo, icon, page, waLink } from "./lib.mjs";
// The booking form is written in forms.mjs.
const { bookingForm } = existsSync(HERE + "src/forms.mjs") ? await import("./forms.mjs") : { bookingForm: () => "" };

// Short lines that only these pages need (every other text comes from content/translations.js).
const COPY = {
  none: { fr: "Aucune activité ne correspond à ces choix.", ar: "لا يوجد نشاط يطابق هذه الاختيارات.", en: "No activity matches these choices.", es: "Ninguna actividad coincide con estas opciones.", de: "Keine Aktivität passt zu dieser Auswahl.", nl: "Geen activiteit past bij deze keuze.", it: "Nessuna attività corrisponde a queste scelte." },
  all: { fr: "Voir toutes les activités", ar: "عرض كل الأنشطة", en: "Show all activities", es: "Ver todas las actividades", de: "Alle Aktivitäten anzeigen", nl: "Alle activiteiten tonen", it: "Mostra tutte le attività" },
  map: { fr: "Ouvrir dans Google Maps", ar: "فتح في خرائط Google", en: "Open in Google Maps", es: "Abrir en Google Maps", de: "In Google Maps öffnen", nl: "Openen in Google Maps", it: "Apri in Google Maps" },
};

/* How each photo is framed: the point that must stay visible when it is cut to a wide, tall or small shape.
   "dark": the top of the photo is pale, so the header on it is dark. "tall": the photo is upright. */
const LOOK = {
  medina: "50% 60% tall", ouzoud: "49% 40%", essaouira: "20% 50%", ourika: "50% 12% tall", agafay: "50% 38% tall", zagora: "50% 50% dark", aitbenhaddou: "24% 50%", merzouga: "60% 40% dark", fesdesert: "28% 60%", chegaga: "72% 50% dark", atlas: "52% 60% dark",
  bahia: "50% 50%", majorelle: "44% 50%", saadian: "50% 50%", benyoussef: "50% 60%", koubba: "54% 50%", badi: "30% 50%", cooking: "55% 50%", chezali: "46% 60% dark", hammam: "88% 50% dark", agafaydinner: "48% 50%",
  ysl: "50% 52% tall", darbacha: "50% 62% tall", photomuseum: "45% 50%", darsisaid: "50% 62% tall",
  quad: "50% 90% tall", buggy: "62% 40% dark", agafay4x4: "50% 46% tall", camel: "52% 50%", quadcamel: "50% 78% tall", motocross: "50% 82% tall dark", paintball: "56% 50%",
  balloon: "50% 16% tall", paragliding: "40% 40%", jetski: "34% 50%", aquajet: "63% 50% dark",
};
const look = (a) => { const l = LOOK[a.id] || "50% 50%"; return { at: l.match(/^\S+ \S+/)[0], tall: /tall/.test(l), dark: /dark/.test(l) }; };
const framed = (c, a, o) => photo(c, a.image, o).replace("<img", `<img style="object-position:${look(a).at}"`);

/** Which photos are wide: rows of two (one wide) and rows of three take turns, and the last row is always full.
    js/filter.js does the same again after each filter: keep the two alike. */
function rhythm(tall) {
  const n = tall.length, out = tall.map((_, i) => (i % 3 === 0 && i !== n - 2 ? "m2" : ""));   // phone: one full width, then two side by side
  for (let i = 0, two = true; i < n; two = !two) {
    const left = n - i, size = left === 1 ? 1 : left === 2 || left === 4 ? 2 : two && left !== 3 ? 2 : 3;
    if (size === 1) out[i] += " w3";
    if (size === 2) out[tall[i] && !tall[i + 1] ? i + 1 : i] += " w2";
    i += size;
  }
  return out;
}

const tied = (name) => esc(name.replace(/(\d+) (?=\S+$)/, "$1\u00a0"));   // "3 days" stays on one line
const price = (c, v) => (v.price ? `${c.e("acts.from")} <bdi>${esc(v.price)}</bdi>` : "");
const card = (c, a, cls = "", attrs = "", sizes = "(min-width: 900px) 45vw, 94vw") => {
  const v = c.activity(a);
  return `<li${cls.trim() ? ` class="${cls.trim()}"` : ""}${attrs}><a href="${v.href}"><span class="pic">${framed(c, a, { sizes })}</span><strong>${tied(v.name)}</strong><span class="facts"><span>${esc(v.duration)}</span>${v.price ? `<span>${price(c, v)}</span>` : ""}</span></a></li>`;
};

/* ---------- The list ---------- */
function list(c) {
  const { e, t } = c, size = (k) => ACTIVITIES.filter((a) => a.category === k).length, shape = rhythm(ACTIVITIES.map((a) => look(a).tall));
  const tab = (k, name, n) => `<button type="button" data-cat="${k}" aria-pressed="${k === "all"}"><span>${name}</span> <small>${n}</small></button>`;
  const time = (k, key) => `<button type="button" data-time="${k}" aria-pressed="${k === "all"}">${e(key)}</button>`;
  const body = `<div class="wrap list-top"><h1 class="opening">${e("acts.title")}</h1><p class="lead">${e("acts.lead")}</p></div>
<div class="wrap finder" id="finder">
<div class="cats" role="group" aria-label="${e("acts.filterLabel")}">${tab("all", e("acts.all"), ACTIVITIES.length)}${CATEGORIES.map((k) => tab(k, e(`cat.${k}`), size(k))).join("")}</div>
<div class="finder-row"><label class="find">${icon("search", 22)}<span class="hush">${e("search.open")}</span><input type="search" id="find" placeholder="${e("search.placeholder")}" autocomplete="off" enterkeyhint="search" spellcheck="false"></label>
<div class="times" role="group" aria-label="${e("acts.durLabel")}">${time("all", "acts.durAll")}${time("day", "acts.durDay")}${time("multi", "acts.durMulti")}</div>
<p class="shown" role="status" data-text="${e("acts.showing")}">${e("acts.showing", { n: ACTIVITIES.length })}</p></div>
</div>
<div class="wrap shelf"><h2 class="hush">${e("search.acts")}</h2><ul class="grid" id="list">${ACTIVITIES.map((a, i) => card(c, a, shape[i], ` data-cat="${a.category}" data-time="${/^days/.test(a.duration) ? "multi" : "day"}"${look(a).tall ? " data-tall" : ""} data-words="${esc([t(`act.${a.id}.name`), t(`act.${a.id}.desc`), t(`cat.${a.category}`), t(`dur.${a.duration}`), a.slug.replace(/-/g, " ")].join(" "))}"`)).join("\n")}</ul>
<div class="nothing" id="nothing" hidden><h2 data-q="${e("search.none")}" data-plain="${esc(COPY.none[c.lang])}">${esc(COPY.none[c.lang])}</h2><p><button class="btn" type="button" id="reset">${esc(COPY.all[c.lang])}</button><a class="go" href="${waLink()}" target="_blank" rel="noopener">${e("search.ask")}${icon("arrow", 22)}</a></p></div>
</div>`;
  const jsonld = { "@context": "https://schema.org", "@graph": [
    { "@type": "ItemList", name: t("acts.title"), numberOfItems: ACTIVITIES.length, itemListElement: ACTIVITIES.map((a, i) => ({ "@type": "ListItem", position: i + 1, name: t(`act.${a.id}.name`), url: url(c, `activity/${a.slug}.html`) })) }, crumbs(c, [[t("acts.title"), "activities.html"]])] };
  return page(c, { title: `${t("acts.title")} | ${SITE.agencyName}`, description: `${t("acts.lead")} ${t("page.metaTail")}`, body, cls: "act-list", jsonld });
}
const url = (c, path) => c.absolute().slice(0, c.absolute().length - c.path.replace(/index\.html$/, "").length) + path;
const crumbs = (c, steps) => ({ "@type": "BreadcrumbList", itemListElement: [[c.t("page.home"), ""], ...steps].map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: url(c, path) })) });

/* ---------- One activity ---------- */
// First sentence large, the rest beside it. "19. Jh." is not the end of a sentence.
const split = (s) => { const [first, ...rest] = s.trim().split(/(?<=[^\d\s][.!?؟])\s+/); return [first, rest.join(" ")]; };
const drive = (c, m) => { const h = Math.floor(m / 60), r = m % 60; return h ? `${h} ${c.t("unit.h")}${r ? ` ${r}` : ""}` : `${r} ${c.t("unit.min")}`; };
// A building is searched by its name; a region opens on its coordinates.
const mapUrl = (a, d) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(["heritage", "museums"].includes(a.category) ? `${I18N.fr[`act.${a.id}.name`]}, Marrakech` : `${d.lat},${d.lng}`)}`;

function detail(c, a) {
  const { e, t } = c, v = c.activity(a), l = look(a), d = DESTINATIONS.find((x) => x.id === a.place), [first, rest] = split(t(`act.${a.id}.long`));
  const cost = v.price ? `<span>${e("acts.from")}</span> <strong><bdi>${esc(v.price)}</bdi></strong>${SITE.pricesPerPerson ? ` <span>${e("acts.perPerson")}</span>` : ""}` : `<span>${e("info.priceQuote")}</span>`;
  const plan = ITINERARIES[a.id] && (ITINERARIES[a.id][c.lang] || ITINERARIES[a.id].fr), era = I18N[c.lang][`era.${a.id}.a`];
  const fact = (k, x) => `<div><dt>${e(k)}</dt><dd>${x}</dd></div>`;
  const facts = [fact("info.duration", esc(v.duration)), fact("info.departure", e("info.departureValue")),
    d?.km ? fact("info.distance", `<bdi>≈ ${d.km} ${e("unit.km")}</bdi> · <bdi>${esc(drive(c, d.minutes))}</bdi>`) : "", fact("info.cancel", e("info.cancelValue")),
    d ? fact("page.map", `<a href="${mapUrl(a, d)}" target="_blank" rel="noopener">${esc(COPY.map[c.lang])}</a>`) : ""].join("");
  const included = ["pickup", "vehicle", ...(a.safety ? ["safety", "instructor"] : [])], ask = [2, 3, 5, 6, ...(a.safety ? [8] : [])];
  const others = [...ACTIVITIES.filter((x) => x.category === a.category), ...ACTIVITIES.filter((x) => x.category !== a.category)].filter((x) => x.id !== a.id && x.image !== a.image);
  // Start just after this one, so that not every page shows the same three.
  const same = others.filter((x) => x.category === a.category), from = same.findIndex((x) => ACTIVITIES.indexOf(x) > ACTIVITIES.indexOf(a)), turn = from > 0 ? [...same.slice(from), ...same.slice(0, from)] : same;
  const next = [...turn, ...others.filter((x) => x.category !== a.category)].filter((x, i, all) => all.findIndex((y) => y.image === x.image) === i).slice(0, 3);
  const len = Math.max(v.name.length, ...v.name.split(/\s/).map((w) => w.length * 2.2));

  const body = `<section class="show${l.dark ? " pale" : ""}">
<div class="show-photo">${framed(c, a, { eager: true, sizes: "(max-aspect-ratio: 3/2) 150vh, 100vw" })}</div>
<div class="wrap show-in"><h1 class="opening${len > 30 ? " long" : len > 19 ? " mid" : ""}">${tied(v.name)}</h1><p class="show-lead">${e(`act.${a.id}.desc`)}</p>
<div class="show-row"><p class="cost${v.price ? "" : " ask"}">${cost}</p><p>${esc(v.duration)}</p><p class="promise">${e("risk.cancel")}</p><p class="promise">${e("risk.pay")}</p><a class="btn white" href="#book">${e("page.ctaTitle")}</a></div></div>
</section>

<section class="wrap section story"><p class="story-first">${esc(first)}</p>${rest ? `<p class="lead">${esc(rest)}</p>` : ""}</section>
${era ? `
<section class="dark era"><div class="wrap" data-rise><h2>${e("page.era")}</h2><p class="era-a" style="--n:${Math.max(6, era.length)}"><bdi>${esc(era)}</bdi></p><p class="era-b">${e(`era.${a.id}.b`)}</p></div></section>` : ""}${plan ? `
<section class="dark section plan"><div class="wrap"><div class="plan-head"><h2>${e("itin.title")}</h2><p class="lead">${e("itin.note")}</p></div>
<ol>${plan.map(([where, what], i) => `<li data-rise><span class="hush">${e("itin.day", { n: i + 1 })}</span><b aria-hidden="true">${i + 1}</b><div><h3>${esc(where).replace(/→/g, c.rtl ? "←" : "→")}</h3><p>${esc(what)}</p></div></li>`).join("")}</ol></div></section>` : ""}

<section class="wrap section know"><div><h2>${e("page.info")}</h2><dl>${facts}</dl></div><div><h2>${e("page.included")}</h2><ul>${included.map((k) => `<li>${icon("check", 22)}${e(`inc.${k}`)}</li>`).join("")}</ul></div></section>

<section class="silver section booking" id="book"><div class="wrap"><div class="book-head"><h2>${e("page.ctaTitle")}</h2><p class="lead">${e("page.ctaText")}</p></div><div class="book-form">${bookingForm(c, a)}</div></div></section>

<section class="wrap section asks"><h2>${e("faq.title")}</h2><div>${ask.map((n) => `<details><summary>${e(`faq.q${n}`)}</summary><p>${e(`faq.a${n}`)}</p></details>`).join("")}</div></section>

${reviews(c, a)}
<section class="wrap more"><div class="more-head"><h2>${e("page.others")}</h2><a class="go" href="${c.link("activities.html")}"><span>${e("acts.allLink")}</span>${icon("arrow", 22)}</a></div>
<ul class="grid">${next.map((x) => card(c, x, "", "", "(min-width: 900px) 31vw, 94vw")).join("")}</ul></section>`;

  const image = a.image.startsWith("photo-") ? a.image : "", desc = t(`act.${a.id}.desc`);
  const provider = { "@type": "TravelAgency", "@id": SITE.siteUrl + "/#agency", name: SITE.agencyName, url: SITE.siteUrl + "/", telephone: "+" + SITE.whatsapp };
  const jsonld = { "@context": "https://schema.org", "@graph": [
    { "@type": "TouristTrip", "@id": c.absolute() + "#trip", name: v.name, description: t(`act.${a.id}.long`).trim(), url: c.absolute(), ...(image && { image: `${SITE.siteUrl}/images/photos/${image}-1200.jpg` }), provider,
      ...(plan && { itinerary: { "@type": "ItemList", numberOfItems: plan.length, itemListElement: plan.map(([name, description], i) => ({ "@type": "ListItem", position: i + 1, item: { "@type": "TouristAttraction", name, description } })) } }),
      ...(v.price && { offers: { "@type": "Offer", price: a.price, priceCurrency: SITE.currencyCode, url: c.absolute(), availability: "https://schema.org/InStock" } }) },
    crumbs(c, [[t("acts.title"), "activities.html"], [v.name, c.path]])] };
  return page(c, { title: `${v.name} | ${SITE.agencyName}`, description: `${desc} ${t("page.metaTail")}`, body, cls: "act", onPhoto: l.dark ? "dark" : "light", image, jsonld, cta: "#book" });
}

for (const k in COPY) for (const l of LANGS) if (!COPY[k][l]) throw new Error(`missing text: ${k} ${l}`);
export const pages = [{ path: "activities.html", render: list }, ...ACTIVITIES.map((a) => ({ path: `activity/${a.slug}.html`, render: (c) => detail(c, a) }))];
