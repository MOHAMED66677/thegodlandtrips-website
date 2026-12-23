/* Site search: the magnifier in the header (every page) and the search bar above
   the activities open one search panel. Results come from /search/<lang>.json
   (built by build.mjs), downloaded only when the panel is first opened.
   Keyboard: "/" opens, arrows move through the results, Enter opens the best one,
   typing on a result goes back to the search line, Escape closes. */
(function () {
  "use strict";
  var html = document.documentElement;
  var data = null, dataLang = null, cats = {}, open = false, lastFocus = null;

  function lang() { return (html.getAttribute("lang") || "fr").slice(0, 2); }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  // lower case, no accents, no Arabic vowel marks, single spaces
  function norm(s) {
    return (s || "").toLowerCase().normalize("NFD").replace(/[̀-ًͯ-ٰٟ]/g, "")
      .replace(/[إأآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/[^\p{L}\p{N}]+/gu, " ").trim();
  }
  var ICON = '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7.5"/><path d="m20.5 20.5-4.2-4.2"/></svg>';
  var X = '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>';

  /* ---------- window ---------- */
  var box = el("div", "srch");
  box.hidden = true;
  box.tabIndex = -1;   // a click on an empty area keeps the focus (and the keyboard) in the panel
  box.innerHTML =
    '<div class="srch-backdrop" data-srch-close></div>' +
    '<div class="srch-panel" role="dialog" aria-modal="true">' +
      '<div class="srch-bar"><div class="srch-line">' + ICON +
        '<input type="search" class="srch-input" autocomplete="off" enterkeyhint="search" spellcheck="false">' +
        '<button type="button" class="srch-close" data-srch-close>' + X + "</button></div></div>" +
      '<div class="srch-body"><p class="srch-status" aria-live="polite"></p><div class="srch-results"></div></div>' +
    "</div>";
  var input = box.querySelector(".srch-input"), results = box.querySelector(".srch-results"), status = box.querySelector(".srch-status");

  function load() {
    var l = lang();
    if (data && dataLang === l) return Promise.resolve(data);
    var file = fetch("/search/" + l + ".json").then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
    return file.then(function (d) {
      d.items.forEach(function (it) { it._t = norm(it.t); it._all = norm(it.t + " " + it.d + " " + it.c + " " + it.k); });
      cats = {}; // family name in this language -> family id, for the colours
      d.items.forEach(function (it) { if (it.f) cats[it.c] = it.f; });
      data = d; dataLang = l; return d;
    });
  }

  function applyUi() {
    var u = data.ui;
    box.querySelector(".srch-panel").setAttribute("aria-label", u.label);
    input.placeholder = u.placeholder;
    input.setAttribute("aria-label", u.label);
    box.querySelector(".srch-close").setAttribute("aria-label", u.close);
  }

  function score(it, words, q) {
    var s = 0;
    for (var i = 0; i < words.length; i++) {
      var w = words[i];
      if (it._all.indexOf(w) < 0) return 0;          // every word must match somewhere
      if (it._t.indexOf(w) === 0) s += 6;
      else if (it._t.indexOf(" " + w) >= 0) s += 4;
      else if (it._t.indexOf(w) >= 0) s += 3;
      else s += 1;
    }
    if (it._t === q) s += 10;
    return s;
  }

  function card(it) {
    var li = el("li"), a = el("a", "srch-item"), cat = it.g === "act" && it.f;
    a.href = it.u;
    if (it.i) { var img = el("img"); img.src = it.i; img.alt = ""; img.loading = "lazy"; img.width = 120; img.height = 90; a.appendChild(img); }
    else { var ph = el("span", "srch-ph"); ph.innerHTML = ICON; a.appendChild(ph); }
    var txt = el("span", "srch-txt");
    txt.appendChild(el("strong", null, it.t));
    txt.appendChild(el("small", null, it.d));
    if (cat) { var c = el("span", "srch-cat", it.c); c.setAttribute("data-cat", cat); txt.appendChild(c); }
    a.appendChild(txt);
    li.appendChild(a);
    return li;
  }

  function render() {
    if (!data || dataLang !== lang()) return;   // still loading: called again when the file is there
    box.querySelector(".srch-body").scrollTop = 0;
    var q = norm(input.value);
    results.innerHTML = "";
    if (!q) {
      status.textContent = "";
      var pop = el("section", "srch-group"), chips = el("div", "srch-chips");
      pop.appendChild(el("h2", "srch-head", data.ui.popular));
      data.popular.forEach(function (p) {
        var b = el("button", "srch-chip", p);
        b.type = "button";
        if (cats[p]) b.setAttribute("data-cat", cats[p]);
        b.addEventListener("click", function () { input.value = p; render(); input.focus(); });
        chips.appendChild(b);
      });
      pop.appendChild(chips);
      results.appendChild(pop);
      return;
    }
    var words = q.split(" ");
    var hits = data.items.map(function (it) { return { it: it, s: score(it, words, q) }; })
      .filter(function (h) { return h.s > 0; })
      .sort(function (a, b) { return b.s - a.s; });
    if (!hits.length) {
      status.textContent = data.ui.none.replace("{q}", function () { return input.value.trim(); });
      var wa = el("a", "btn btn-action btn-lg srch-wa", data.ui.ask);
      wa.href = "https://wa.me/" + data.wa + "?text=" + encodeURIComponent(data.waMsg + " " + input.value.trim());
      wa.target = "_blank"; wa.rel = "noopener";
      results.appendChild(wa);
      return;
    }
    status.textContent = hits.length > 1 ? data.ui.count.replace("{n}", hits.length) : "";
    // the group with the best match comes first, so the first result is always the best one (Enter opens it)
    var seen = [];
    hits.forEach(function (h) { if (seen.indexOf(h.it.g) < 0) seen.push(h.it.g); });
    seen.forEach(function (kind) {
      var sec = el("section", "srch-group"), list = el("ul", "srch-list");
      sec.appendChild(el("h2", "srch-head", data.ui[kind === "act" ? "acts" : kind === "guide" ? "guides" : "services"]));
      hits.forEach(function (h) { if (h.it.g === kind) list.appendChild(card(h.it)); });
      sec.appendChild(list);
      results.appendChild(sec);
    });
  }

  function openSearch(from) {
    if (open) return;
    open = true;
    lastFocus = from || document.activeElement;
    // open at once and focus the line inside the tap itself: phones only show their keyboard that way
    var btn = document.querySelector(".search-btn"), name = btn ? btn.getAttribute("aria-label") : "";
    box.querySelector(".srch-panel").setAttribute("aria-label", name);
    input.setAttribute("aria-label", name);
    if (dataLang !== lang()) { results.innerHTML = ""; status.textContent = ""; input.placeholder = ""; }
    input.value = "";
    box.hidden = false;
    html.classList.add("srch-lock");
    requestAnimationFrame(function () { box.classList.add("is-open"); });
    input.focus();
    load().then(function () { applyUi(); render(); }).catch(closeSearch);
  }
  function closeSearch() {
    if (!open) return;
    open = false;
    box.classList.remove("is-open");
    html.classList.remove("srch-lock");
    box.hidden = true;
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  input.addEventListener("input", render);
  input.addEventListener("keydown", function (ev) {
    if (ev.key === "Enter" && !ev.isComposing) { var first = results.querySelector(".srch-item"); if (first) { ev.preventDefault(); first.click(); } }
  });
  box.addEventListener("click", function (ev) {
    if (ev.target.closest("[data-srch-close]")) closeSearch();
    else if (ev.target.closest(".srch-item") && !ev.ctrlKey && !ev.metaKey && !ev.shiftKey) closeSearch();
  });
  box.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); closeSearch(); return; }
    var at = document.activeElement;
    if (ev.key === "Tab") {
      // the focus stays in the panel while it is open
      var all = [].slice.call(box.querySelectorAll("input, button, a[href]"));
      var end = ev.shiftKey ? all[0] : all[all.length - 1];
      if (at === end || at === box) { ev.preventDefault(); (ev.shiftKey ? all[all.length - 1] : all[0]).focus(); }
      return;
    }
    var picks = [].slice.call(results.querySelectorAll("a, button")), i = picks.indexOf(at);
    if ((ev.key === "ArrowDown" || ev.key === "ArrowUp") && picks.length && !ev.isComposing) {
      ev.preventDefault();
      i += ev.key === "ArrowDown" ? 1 : at === input ? 0 : -1;
      if (i < 0) input.focus(); else picks[Math.min(i, picks.length - 1)].focus();
    } else if (i >= 0 && (ev.key === "Backspace" || (ev.key.length === 1 && ev.key !== " ")) && !ev.ctrlKey && !ev.metaKey && !ev.altKey) input.focus();
  });
  document.addEventListener("click", function (ev) {
    var t = ev.target.closest(".search-btn, [data-search-open]");
    if (!t) return;
    ev.preventDefault();
    openSearch(t);
  });
  document.addEventListener("keydown", function (ev) {
    // "/" opens the search, as on most sites (not while typing in a field or in another window)
    if (ev.key === "/" && !ev.ctrlKey && !ev.metaKey && !ev.altKey && !open && !html.classList.contains("favp-lock") &&
      !/input|textarea|select/i.test((document.activeElement || {}).tagName || "")) { ev.preventDefault(); openSearch(); }
  });
  window.addEventListener("pagehide", function () { html.classList.remove("srch-lock"); });

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { document.body.appendChild(box); });
  else document.body.appendChild(box);
})();
