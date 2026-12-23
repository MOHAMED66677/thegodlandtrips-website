// Legal notice and privacy: the texts and facts come from ../content/legal.js, filled in like the first site did.
import { LEGAL_INFO, LEGAL_STORED, LEGAL_TEXT, SITE, esc, page } from "./lib.mjs";

const AND = { fr: " et ", ar: " و ", en: " and ", es: " y ", de: " und ", nl: " en ", it: " e " };
const P = SITE.promises || {}, starting = LEGAL_INFO.status !== "company";   // "starting": two people setting up the business
const clean = (v) => String(v || "").trim().replace(/\.\s*$/, "").replace(/\{wait\}/g, P.freeWaitingMinutes || "").replace(/\{cancel\}/g, P.freeCancellationHours || "");
const fonts = (s) => s.replace("Alexandria", s.includes("وAlexandria") ? "Instrument Serif وAmiri" : "Instrument Serif, Amiri");   // the fonts this design really uses

// This design has no built-in map, no drive-time estimate and stores no preferences: the texts must not say otherwise.
const MAP = [["la carte intégrée et les", "les"], ["الخريطة المدمجة وروابط", "روابط"], ["the embedded map and the", "the"], ["el mapa integrado y los", "los"], ["Die eingebettete Karte und die", "Die"], ["de ingesloten kaart en de", "de"], ["la mappa integrata e i", "i"]];
const honest = (s) => MAP.reduce((x, [a, b]) => x.replace(a, b), s.replace(/\.[^.]*: OSRM\.$/, ".").replace(/;[^;]*OSRM[^;]*$/, ".").replace(/[,،][^,،]*OSRM[^,،]*$/, "."));
const trim = (b) => (b.ul?.some((x) => /Photon/.test(x) && x.length > 150) ? { ul: b.ul.slice(0, -1) } : b);

function render(c) {
  const { lang, sep } = c, L = LEGAL_TEXT[lang], S = L.starting;
  const owners = [].concat(LEGAL_INFO.ownerName || []).map((x) => String(x).trim()).filter(Boolean);
  const owner = owners.length > 1 ? owners.slice(0, -1).join(", ") + AND[lang] + owners[owners.length - 1] : owners[0] || "";
  const values = {
    site: SITE.agencyName, owner, company: starting ? owner : LEGAL_INFO.companyName, legalForm: LEGAL_INFO.legalForm,
    address: LEGAL_INFO.address || (starting ? LEGAL_INFO.city : ""), rc: LEGAL_INFO.rc, ice: LEGAL_INFO.ice, taxId: LEGAL_INFO.taxId,
    director: LEGAL_INFO.director, license: LEGAL_INFO.tourismLicense, insurance: LEGAL_INFO.insurance, cndp: LEGAL_INFO.cndp || (starting ? S.inProgress : ""),
    contact: `WhatsApp ${SITE.whatsappDisplay}${SITE.email ? ` · ${SITE.email}` : ""}`,
    retention: LEGAL_INFO.retention[lang], payment: LEGAL_INFO.payment[lang], cancellation: LEGAL_INFO.cancellation[lang], waiting: LEGAL_INFO.waiting[lang],
  };
  const todo = (k) => `<mark>[${esc(L.todo)}${sep}${esc(L.labels[k] || k)}]</mark>`;
  const fill = (s) => esc(honest(fonts(s))).replace(/\{(\w+)\}/g, (m, k) => {
    if (!(k in values)) return m;
    const v = clean(values[k]);
    return v ? `<span${k === "contact" ? ' dir="ltr"' : ""}>${esc(v)}</span>` : todo(starting && k === "company" ? "owner" : k);
  });
  const table = (rows) => `<dl>${rows.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${fill(b)}</dd></div>`).join("")}</dl>`;
  const block = (b) => {
    if (typeof b === "string") return `<p>${fill(b)}</p>`;
    if (b.h3) return `<h3>${esc(b.h3)}</h3>`;
    if (b.ul) return `<ul>${b.ul.map((x) => `<li>${fill(x)}</li>`).join("")}</ul>`;
    if (b.dl && starting) return table([[owners.length > 1 ? S.owners || S.owner : S.owner, "{owner}"], [S.status, S.statusValue], [S.city, LEGAL_INFO.city], [b.dl.find((r) => r[1] === "{contact}")[0], "{contact}"]]) + `<p class="lg-note">${esc(S.note)}</p>`;
    return b.dl ? table(b.dl) : "";
  };
  // with a back office, the second line about collected data says what is really kept
  const blocks = (s) => {
    let done = s.id !== "privacy" || !SITE.apiUrl || !LEGAL_STORED[lang];
    return s.blocks.map((b) => (!done && b.ul && (done = true) && b.ul.length > 1 ? { ul: b.ul.map((x, i) => (i === 1 ? LEGAL_STORED[lang] : x)) } : b)).map(block).join("");
  };
  const updated = new Date(LEGAL_INFO.updated + "T12:00:00").toLocaleDateString(lang === "ar" ? "ar-MA" : lang, { year: "numeric", month: "long", day: "numeric" });
  const name = (s) => esc(s.title.replace(/^\d+\.\s*/, ""));
  const body = `
<header class="wrap lg-open"><h1 class="opening">${esc(L.pageTitle)}</h1><div><p class="lead">${fill(L.intro)}</p><p>${esc(L.updated)}${sep}${esc(updated)}</p></div></header>
<div class="wrap lg">
  <nav class="lg-toc" aria-label="${esc(L.toc)}"><p>${esc(L.toc)}</p><ol>${L.sections.map((s) => `<li><a href="#${s.id}">${name(s)}</a></li>`).join("")}</ol></nav>
  <div class="lg-text">${L.sections.map((s) => ({ ...s, blocks: s.blocks.map(trim) })).map((s) => `<section id="${s.id}" aria-labelledby="${s.id}-t"><h2 id="${s.id}-t">${name(s)}</h2>${blocks(s)}</section>`).join("\n")}</div>
</div>`;
  return page(c, { title: `${L.pageTitle} | ${SITE.agencyName}`, description: L.intro.replace("{site}", SITE.agencyName), body, cls: "legal", noindex: true });
}
export const pages = [{ path: "legal.html", render }];
