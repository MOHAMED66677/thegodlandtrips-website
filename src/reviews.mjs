// Travellers' reviews. Real ones only: those written in content/site.js, and those approved in the back office (added by js/reviews.js).
// Nothing is shown about ratings until there is a first review; the form to leave one is always there.
import { API, REVIEWS, SITE, esc, icon } from "./lib.mjs";

export const STAR = '<path d="m12 2.800 2.800 5.800 6.300.9-4.600 4.400 1.100 6.300L12 17.200l-5.600 3 1.100-6.300L2.900 9.500l6.300-.9z"/>';
const stars = (c, n) => `<span class="stars" role="img" aria-label="${c.e("reviews.stars", { n })}">${[1, 2, 3, 4, 5].map((i) => `<svg${i <= n ? ' class="on"' : ""} width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg>`).join("")}</span>`;

export function reviews(c, a) {
  const { e } = c, mine = REVIEWS.filter((r) => !a || r.activity === a.id).sort((x, y) => String(y.date).localeCompare(String(x.date))).slice(0, 6), name = a ? c.t(`act.${a.id}.name`) : SITE.agencyName;
  const when = (d) => { try { return new Date(d + "-15").toLocaleDateString(c.lang === "ar" ? "ar-MA" : c.lang, { year: "numeric", month: "long" }); } catch { return ""; } };
  return `<section class="wrap section says" data-api="${esc(API)}" data-subject="${a ? a.id : "all"}" data-lang="${c.lang}" data-stars="${e("reviews.stars", { n: "{n}" })}" data-sum="${e("reviews.summary", { avg: "{avg}", n: "{n}" })}" data-one="${e("reviews.summaryOne", { avg: "{avg}" })}">
<div class="says-list"${mine.length ? "" : " hidden"}><h2>${e(a ? "reviews.actTitle" : "reviews.title")}</h2><p class="lead says-sum">${mine.length ? "" : ""}</p><ul>${mine.map((r) => `<li>${stars(c, r.rating)}<blockquote lang="${esc(r.lang)}" dir="auto">${esc(r.text)}</blockquote><p><bdi>${esc(r.name)}</bdi> · ${esc(when(r.date))}${r.source ? ` · ${esc(r.source)}` : ""}</p></li>`).join("")}</ul></div>
<details class="says-form"><summary><span><strong>${e(a ? "rev.title" : "rev.homeTitle")}</strong> <span>${e("reviews.leave")}</span></span>${icon("down", 22)}</summary>
<form novalidate data-subject="${a ? a.id : "agency"}" data-name="${esc(name)}" data-wa="${SITE.whatsapp}" data-msg="${e("rev.msg", { name: "{name}", stars: "{stars}", text: "{text}", who: "{who}" })}" data-thanks="${e("rev.thanks")}" data-need="${e("rev.need")}" data-failed="${e("rev.failed")}" data-failed-wa="${e("rev.failedWa")}">
<p>${e(API ? "rev.textSite" : "rev.text")}</p>
<fieldset><legend>${e("rev.stars")}</legend><div class="rate" dir="ltr">${[1, 2, 3, 4, 5].map((n) => `<label><input type="radio" name="stars" value="${n}"><span class="hush">${e("reviews.stars", { n })}</span><svg width="36" height="36" viewBox="0 0 24 24" aria-hidden="true">${STAR}</svg></label>`).join("")}</div><p class="says-err" role="alert"></p></fieldset>
<label>${e("rev.comment")}<textarea name="text" rows="4" maxlength="1500"></textarea></label>
<label>${e("rev.who")}<input type="text" name="who" maxlength="60" autocomplete="given-name"></label>
<div class="hush" aria-hidden="true"><label>Website<input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>
<p class="says-note">${e(API ? "rev.consentSite" : "rev.consent")}</p>
<button class="btn" type="submit">${e("rev.send")}</button><p class="says-status" role="status"></p>
</form></details>
</section>`;
}
