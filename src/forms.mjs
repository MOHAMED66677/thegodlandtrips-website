// The two forms: the quote bar on the home photo (opens into the full form) and the booking form of an activity page.
// Behaviour is in js/forms.js; the texts and lists it needs travel in a JSON block inside each form.
import { ACTIVITIES, API, DESTINATIONS, GEOCODER_URL, I18N, PLACES, SITE, VEHICLES, esc, icon, waLink } from "./lib.mjs";

const COPY = {
  optional: { fr: "facultatif", ar: "اختياري", en: "optional", es: "opcional", de: "optional", nl: "optioneel", it: "facoltativo" },
  activityPh: { fr: "Choisissez ou écrivez", ar: "اختر أو اكتب", en: "Choose or type", es: "Elija o escriba", de: "Auswählen oder eingeben", nl: "Kies of typ", it: "Scelga o scriva" },
  openWa: { fr: "Ouvrir WhatsApp", ar: "فتح واتساب", en: "Open WhatsApp", es: "Abrir WhatsApp", de: "WhatsApp öffnen", nl: "WhatsApp openen", it: "Aprire WhatsApp" },
};
const json = (data) => `<script type="application/json" class="q-data">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>`;
const texts = (c, keys) => Object.fromEntries(keys.map((k) => [k, c.t(k)]));
const shared = (c) => ({ lang: c.lang, wa: SITE.whatsapp, api: API, openWa: COPY.openWa[c.lang] });

// One cell: label above, field below, its error under it. The field fills the whole cell, so all of it can be pressed.
const cell = (id, label, control, { cls = "", extra = "", hint = "" } = {}) => `<div class="q-cell${cls ? " " + cls : ""}"><label for="${id}">${label}</label>${control}${hint ? `<small id="${id}-hint">${hint}</small>` : ""}<span class="q-err" id="${id}-err"></span>${extra}</div>`;
const input = (id, name, attrs, hint) => `<input id="${id}" name="${name}" aria-describedby="${hint ? `${id}-hint ` : ""}${id}-err" ${attrs}>`;
const options = (from, to, on) => Array.from({ length: to - from + 1 }, (_, i) => `<option${from + i === on ? " selected" : ""}>${from + i}</option>`).join("");
const place = (c, id, name) => cell(id, c.e(`form.${name}`), input(id, name, `type="text" required maxlength="120" autocomplete="off" autocapitalize="words" spellcheck="false" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="${id}-list" placeholder="${c.e(`form.${name}Ph`)}"`),
  { cls: "q-place", extra: `<div class="q-list" hidden><ul role="listbox" id="${id}-list" aria-label="${c.e(`form.${name}`)}"></ul><p></p></div>` });
const trap = '<div class="hush" aria-hidden="true"><label>Website<input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>';

export function quoteForm(c) {
  const { e, t } = c;
  const data = { ...shared(c), sep: c.sep, geo: GEOCODER_URL,
    text: { ...texts(c, ["msg.intro", "msg.return", "form.service", "form.from", "form.to", "form.date", "form.flight", "form.passengers", "form.bags", "form.kids", "form.vehicle", "form.name", "form.contact", "form.errRequired", "form.errDate", "form.errFlight", "form.errReturn", "form.errContact", "form.errSummary", "form.okWa", "form.okEmail", "form.sending", "form.errSend", "ac.searching", "ac.none", "ac.attrib", "veh.hint", "veh.hintPax", "veh.hintMax", "veh.hintBtn"]) },
    services: { transfer: { name: t("svc.transfer"), to: t("form.to"), ph: t("form.toPh") }, disposal: { name: t("svc.disposal"), to: `${t("form.to")} (${COPY.optional[c.lang]})`, ph: "" }, activity: { name: t("svc.activity"), to: t("svc.activity"), ph: COPY.activityPh[c.lang] } },
    vehicles: VEHICLES.map((v) => ({ id: v.id, seats: v.seats, bags: v.bags, name: t(`veh.${v.id}.name`) })),
    places: [...DESTINATIONS.map((d) => t(I18N.en[`dest.${d.id}`] ? `dest.${d.id}` : `act.${d.id}.name`)), ...PLACES.map((p) => p.name)],
    activities: ACTIVITIES.map((a) => ({ id: a.id, name: t(`act.${a.id}.name`), sub: t(`cat.${a.category}`) })) };
  return `<div class="quote" id="quote" data-service="transfer"><form novalidate aria-label="${e("form.title")}">
<fieldset class="q-tabs"><legend class="hush">${e("form.service")}</legend>${["transfer", "disposal", "activity"].map((s, i) => `<label><input type="radio" name="service" value="${s}"${i ? "" : " checked"}><span>${e(`svc.${s}`)}</span></label>`).join("")}</fieldset>
<div class="q-grid q-first">
${place(c, "q-from", "from")}
${place(c, "q-to", "to")}
${cell("q-date", e("form.date"), input("q-date", "date", 'type="date" required'), { cls: "q-date" })}
${cell("q-time", e("form.time"), input("q-time", "time", 'type="time" step="300"'), { cls: "q-time" })}
<button class="q-open" type="button" aria-expanded="false" aria-controls="q-rest">${e("hero.ctaQuote")}</button>
</div>
<div class="q-rest" id="q-rest"><div class="q-in">
<div class="q-grid">
${cell("q-flight", e("form.flight"), input("q-flight", "flight", `type="text" dir="ltr" maxlength="10" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="${e("form.flightPh")}"`, true), { cls: "q-flight", hint: e("form.flightHint") })}
<div class="q-cell q-return"><label><input type="checkbox" name="back" aria-controls="q-rdate q-rtime"><span>${e("form.return")}</span></label></div>
${cell("q-rdate", e("form.returnDate"), input("q-rdate", "rdate", 'type="date"'), { cls: "q-rdate" })}
${cell("q-rtime", e("form.returnTime"), input("q-rtime", "rtime", 'type="time" step="300"'), { cls: "q-rtime" })}
${cell("q-pax", e("form.passengers"), input("q-pax", "pax", 'type="number" dir="ltr" inputmode="numeric" min="1" max="60" value="2" required'), { cls: "q-pax" })}
${cell("q-name", e("form.name"), input("q-name", "name", `type="text" required maxlength="80" autocomplete="name" placeholder="${e("form.namePh")}"`), { cls: "q-name" })}
${cell("q-contact", `${e("form.contact")} (${COPY.optional[c.lang]})`, input("q-contact", "contact", `type="text" dir="ltr" maxlength="120" autocomplete="email" autocapitalize="none" spellcheck="false" placeholder="${e("form.contactPh")}"`), { cls: "q-contact" })}
</div>
<details class="q-more"><summary>${e("form.more")}${icon("down", 22)}</summary><div class="q-grid">
${cell("q-bags", e("form.bags"), input("q-bags", "bags", 'type="number" dir="ltr" inputmode="numeric" min="0" max="60"'), { cls: "q-bags" })}
${cell("q-kids", e("form.kids"), input("q-kids", "kids", `type="text" maxlength="60" autocomplete="off" placeholder="${e("form.kidsPh")}"`), { cls: "q-kids" })}
${cell("q-vehicle", e("form.vehicle"), `<select id="q-vehicle" name="vehicle"><option value="">${e("form.vehicleAny")}</option>${VEHICLES.map((v) => `<option value="${v.id}">${e(`veh.${v.id}.name`)} (${e("veh.seats", { n: v.seats })})</option>`).join("")}</select>`, { cls: "q-vehicle" })}
</div></details>
<p class="q-advice" role="status"></p>
<div class="q-foot"><div><p class="q-status" role="status"></p><p class="q-privacy">${e("form.privacy")} <a href="${c.link("legal.html#privacy")}">${e("form.privacyMore")}</a></p></div>
<div class="q-ways"><button class="q-send" type="submit">${icon("whatsapp", 24)}<span>${e("form.sendWa")}</span></button>${API ? `<button class="q-send q-site" type="submit" data-site>${e("book.noWa")}</button>` : ""}</div><noscript><a class="q-send" href="${esc(waLink())}">${icon("whatsapp", 24)}<span>WhatsApp</span></a></noscript></div>
</div></div>
</form>${json(data)}</div>`;
}

export function bookingForm(c, a) {
  const { e, t } = c, name = t(`act.${a.id}.name`), price = c.activity(a).price;
  const priceText = price ? ` (${t("acts.from")} ${price}${SITE.pricesPerPerson ? " " + t("acts.perPerson") : ""})` : "";
  const data = { ...shared(c), id: a.id, name, price: priceText, text: texts(c, ["book.msg", "book.dateNeeded", "book.contactNeeded", "book.sending", "book.sent", "book.failed", "form.errDate", "form.errRequired", "form.errContact", "form.okWa"]) };
  return `<div class="book"><form novalidate aria-label="${e("page.ctaTitle")}">
<div class="q-grid">
${cell("b-date", e("book.date"), input("b-date", "date", 'type="date" required'), { cls: "b-date" })}
${cell("b-adults", e("book.adults"), `<select id="b-adults" name="adults">${options(1, 15, 2)}</select>`, { cls: "b-adults" })}
${cell("b-children", e("book.children"), `<select id="b-children" name="children">${options(0, 8, 0)}</select>`, { cls: "b-children" })}
${cell("b-hotel", e("book.hotel"), input("b-hotel", "hotel", 'type="text" maxlength="80" autocomplete="off"'), { cls: "b-hotel" })}
<button class="q-send" type="submit">${icon("whatsapp", 24)}<span>${e("book.send")}</span></button><noscript><a class="q-send" href="${esc(waLink())}">${icon("whatsapp", 24)}<span>WhatsApp</span></a></noscript>
</div>
${API ? `<details class="q-more"><summary>${e("book.noWa")}${icon("down", 22)}</summary><div class="q-grid">${trap}
${cell("b-name", e("book.name"), input("b-name", "name", 'type="text" maxlength="80" autocomplete="name"'), { cls: "b-name" })}
${cell("b-contact", e("book.contact"), input("b-contact", "contact", 'type="text" dir="ltr" maxlength="120" autocomplete="email" autocapitalize="none" spellcheck="false"'), { cls: "b-contact" })}
<button class="q-send q-site" type="submit" data-site>${e("book.sendSite")}</button>
</div></details>` : ""}
<p class="q-status" role="status"></p>
</form>${json(data)}</div>`;
}
