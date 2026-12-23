/* Favourites (♥ on activities, list kept on this device, sent on WhatsApp)
   and the "send us your review" forms. Loaded on every page. */
(function () {
  "use strict";
  var html = document.documentElement;
  var KEY = "mo-favs";
  var data = null, dataLang = null;
  function lang() { return (html.getAttribute("lang") || "fr").slice(0, 2); }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function read() { try { var v = JSON.parse(localStorage.getItem(KEY) || "[]"); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  function write(list) { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) {} }
  var HEART = '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 20.5s-7.5-4.6-9.3-9.4C1.4 7.6 3.6 4 7.2 4c2 0 3.4 1.1 4.8 2.8C13.4 5.1 14.8 4 16.8 4c3.6 0 5.8 3.6 4.5 7.1-1.8 4.8-9.3 9.4-9.3 9.4z"/></svg>';
  var X = '<svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>';
  var WA = '<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/><path d="M9.5 8.5c0 3 2.5 6 6 6l1-1.5-2-1-1 1c-1 0-2.5-1.5-2.5-2.5l1-1-1-2z"/></svg>';
  var T = {};   // window labels, from /search/<lang>.json (fav)

  function load() {
    var l = lang();
    if (data && dataLang === l) return Promise.resolve(data);
    return fetch("/search/" + l + ".json").then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) {
        data = d; dataLang = l; T = d.fav || {};
        // forget saved activities that are no longer on the site, or the count would be wrong
        var list = read(), known = list.filter(function (id) { return d.items.some(function (it) { return it.id === id; }); });
        if (known.length < list.length) write(known);
        return d;
      });
  }

  /* ---------- hearts ---------- */
  function sync() {
    var list = read();
    document.querySelectorAll(".fav-btn").forEach(function (b) {
      var on = list.indexOf(b.getAttribute("data-fav")) >= 0;
      b.setAttribute("aria-pressed", String(on));
      if (b.getAttribute("data-add")) b.setAttribute("aria-label", on ? b.getAttribute("data-remove") : b.getAttribute("data-add"));
      var lbl = b.querySelector(".fav-label");
      if (lbl) lbl.textContent = on ? b.getAttribute("data-saved") : b.getAttribute("data-add");
    });
    pill.hidden = !list.length;
    pill.querySelector(".fav-n").textContent = list.length;
    if (T.title) pill.setAttribute("aria-label", T.title + " (" + list.length + ")");
    if (open) renderPanel();
    // labels missing, or in another language (the home page changes language without reloading)
    if (list.length && dataLang !== lang() && tried !== lang()) { tried = lang(); load().then(sync).catch(function () {}); }
  }
  function toggle(id) {
    var list = read(), i = list.indexOf(id);
    if (i >= 0) list.splice(i, 1); else list.push(id);
    write(list);
    sync();
  }

  /* ---------- floating button + panel ---------- */
  var tried = null;
  var pill = el("button", "fav-pill");
  pill.type = "button";
  pill.hidden = true;
  pill.innerHTML = HEART + '<span class="fav-n">0</span>';
  var box = el("div", "favp");
  box.hidden = true;
  box.tabIndex = -1;
  box.innerHTML = '<div class="favp-backdrop" data-favp-close></div><section class="favp-panel" role="dialog" aria-modal="true">' +
    '<header class="favp-head"><h2 class="favp-title"></h2><button type="button" class="favp-x" data-favp-close>' + X + "</button></header>" +
    '<div class="favp-list"></div><footer class="favp-foot"></footer></section>';
  var open = false;

  function renderPanel() {
    var list = read(), listBox = box.querySelector(".favp-list"), foot = box.querySelector(".favp-foot");
    box.querySelector(".favp-title").textContent = T.title || "♥";
    box.querySelector(".favp-x").setAttribute("aria-label", T.close || "×");
    box.querySelector(".favp-panel").setAttribute("aria-label", T.title || "");
    listBox.innerHTML = ""; foot.innerHTML = "";
    if (!list.length) { listBox.appendChild(el("p", "favp-empty", T.empty || "")); return; }
    var byId = {};
    data.items.forEach(function (it) { if (it.id) byId[it.id] = it; });
    var names = [];
    list.forEach(function (id, n) {
      var it = byId[id];
      if (!it) return;
      names.push(it.t);
      var row = el("div", "favp-item");
      var a = el("a", "favp-link"); a.href = it.u;
      if (it.i) { var img = el("img"); img.src = it.i; img.alt = ""; img.width = 112; img.height = 84; img.loading = "lazy"; a.appendChild(img); }
      a.appendChild(el("span", null, it.t));
      var rm = el("button", "favp-rm"); rm.type = "button"; rm.innerHTML = X; rm.setAttribute("aria-label", (T.remove || "−") + " " + it.t);
      rm.addEventListener("click", function () {
        toggle(id);
        // the row is gone: go to the next one, or to the close button when the list is empty
        var left = box.querySelectorAll(".favp-rm");
        (left[Math.min(n, left.length - 1)] || box.querySelector(".favp-x")).focus();
      });
      row.appendChild(a); row.appendChild(rm); listBox.appendChild(row);
    });
    var wa = el("a", "btn btn-action btn-lg btn-block favp-send");
    wa.innerHTML = WA; wa.appendChild(el("span", null, T.send || "WhatsApp"));
    var msg = (T.msg || "") + "\n" + names.map(function (n) { return "• " + n; }).join("\n") + "\n" + (T.msgEnd || "");
    wa.href = "https://wa.me/" + data.wa + "?text=" + encodeURIComponent(msg);
    wa.target = "_blank"; wa.rel = "noopener";
    foot.appendChild(el("p", "favp-hint", T.hint || ""));
    foot.appendChild(wa);
    var clear = el("button", "favp-clear", T.clear || "");
    clear.type = "button";
    clear.addEventListener("click", function () { write([]); sync(); box.querySelector(".favp-x").focus(); });
    foot.appendChild(clear);
    foot.appendChild(el("p", "favp-local", T.local || ""));
  }
  function openPanel() {
    load().then(function () {
      renderPanel();
      box.hidden = false; open = true;
      html.classList.add("favp-lock");
      box.querySelector(".favp-x").focus();
    }).catch(function () {});
  }
  function closePanel() {
    if (!open) return;
    open = false; box.hidden = true;
    html.classList.remove("favp-lock");
    // the button is hidden when the list has been emptied
    var back = pill.hidden ? document.querySelector(".search-btn") : pill;
    if (back) back.focus({ preventScroll: true });
  }
  pill.addEventListener("click", openPanel);
  box.addEventListener("click", function (ev) { if (ev.target.closest("[data-favp-close]") || ev.target.closest(".favp-link")) closePanel(); });
  box.addEventListener("keydown", function (ev) {
    if (ev.key === "Escape") { ev.preventDefault(); ev.stopPropagation(); closePanel(); }
    if (ev.key !== "Tab") return;
    // the focus stays in the panel while it is open
    var all = box.querySelectorAll("button, a[href]"), first = all[0], last = all[all.length - 1], at = document.activeElement;
    if (at === box || at === (ev.shiftKey ? first : last)) { ev.preventDefault(); (ev.shiftKey ? last : first).focus(); }
  });
  window.addEventListener("pagehide", function () { html.classList.remove("favp-lock"); });

  /* ---------- review forms ---------- */
  function setStars(form, v) {
    form.setAttribute("data-v", v);
    var err = form.querySelector(".rev-err"); if (err) err.hidden = true;
    form.querySelectorAll(".rev-star").forEach(function (s) {
      var n = Number(s.getAttribute("data-v"));
      s.classList.toggle("on", n <= v);
      s.setAttribute("aria-checked", String(n === v));
      s.tabIndex = n === v ? 0 : -1;
    });
  }
  // the picker works like a group of radio buttons: one Tab stop, arrows to choose
  function prepStars() {
    document.querySelectorAll(".rev-form:not([data-ready])").forEach(function (f) {
      f.setAttribute("data-ready", "1");
      f.querySelectorAll(".rev-star").forEach(function (s, i) { s.innerHTML = STAR(true); s.tabIndex = i ? -1 : 0; });
    });
  }
  document.addEventListener("keydown", function (ev) {
    var s = ev.target.closest && ev.target.closest(".rev-star");
    if (!s) return;
    var fwd = html.getAttribute("dir") === "rtl" ? "ArrowLeft" : "ArrowRight", back = fwd === "ArrowLeft" ? "ArrowRight" : "ArrowLeft";
    var step = ev.key === fwd || ev.key === "ArrowDown" ? 1 : ev.key === back || ev.key === "ArrowUp" ? -1 : 0;
    if (!step) return;
    ev.preventDefault();
    var f = s.closest(".rev-form"), v = Number(f.getAttribute("data-v") || 0);
    v = v ? (v + step + 4) % 5 + 1 : step > 0 ? 1 : 5;
    setStars(f, v);
    f.querySelector('.rev-star[data-v="' + v + '"]').focus();
  });

  document.addEventListener("click", function (ev) {
    var fb = ev.target.closest(".fav-btn");
    if (fb) { ev.preventDefault(); ev.stopPropagation(); toggle(fb.getAttribute("data-fav")); return; }
    var st = ev.target.closest(".rev-star");
    if (st) { ev.preventDefault(); setStars(st.closest(".rev-form"), Number(st.getAttribute("data-v"))); }
  }, true);
  document.addEventListener("submit", function (ev) {
    var f = ev.target;
    if (!f.classList || !f.classList.contains("rev-form")) return;
    ev.preventDefault();
    var v = Number(f.getAttribute("data-v") || 0), err = f.querySelector(".rev-err");
    if (!v) { err.textContent = f.getAttribute("data-need"); err.hidden = false; f.querySelector(".rev-star").focus(); return; }
    err.hidden = true;
    var msg = f.getAttribute("data-msg").replace(/\{(name|stars|text|who)\}/g, function (_, k) {
      return { name: f.getAttribute("data-name"), stars: v, text: f.elements.text.value.trim(), who: f.elements.who.value.trim() || "—" }[k];
    });
    var waUrl = "https://wa.me/" + f.getAttribute("data-wa") + "?text=" + encodeURIComponent(msg);
    var api = apiBase();
    if (!api || !f.hasAttribute("data-thanks")) { window.open(waUrl, "_blank", "noopener"); return; }
    var btn = f.querySelector('button[type="submit"]'), status = f.querySelector(".rev-status");
    btn.disabled = true; status.hidden = true;
    fetch(api + "/api/reviews", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ subject: f.getAttribute("data-subject"), subject_name: f.getAttribute("data-name"), stars: v,
        text: f.elements.text.value.trim(), who: f.elements.who.value.trim(), lang: lang(), website: f.elements.website ? f.elements.website.value : "" })
    }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      // done: replace the form by a thank-you note
      var ok = el("p", "rev-thanks", f.getAttribute("data-thanks"));
      ok.setAttribute("role", "status"); ok.tabIndex = -1;
      f.replaceWith(ok); ok.focus();
    }).catch(function () {
      btn.disabled = false;
      status.hidden = false; status.textContent = f.getAttribute("data-failed") + " ";
      var a = el("a", null, f.getAttribute("data-failed-wa")); a.href = waUrl; a.target = "_blank"; a.rel = "noopener";
      status.appendChild(a);
    });
  });

  /* ---------- approved reviews from the backend ---------- */
  function apiBase() { var m = document.querySelector('meta[name="mo-api"]'); return m ? m.content.replace(/\/$/, "") : ""; }
  function STAR(on) { return '<svg' + (on ? ' class="on"' : "") + ' aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="' + (on ? "currentColor" : "none") + '" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="m12 2.8 2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z"/></svg>'; }
  function starsEl(n, label) {
    var s = el("span", "stars"); s.setAttribute("role", "img"); s.setAttribute("aria-label", label.replace("{n}", n));
    var h = ""; for (var i = 1; i <= 5; i++) h += STAR(i <= Math.round(n));
    s.innerHTML = h;
    return s;
  }
  function showLive(box) {
    if (box.getAttribute("data-done")) return;
    box.setAttribute("data-done", "1");
    var api = apiBase(); if (!api) return;
    var loc = box.getAttribute("data-loc") || lang();
    fetch(api + "/api/reviews?subject=" + encodeURIComponent(box.getAttribute("data-subject")))
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) {
        if (!d.count) return;
        var avg = new Intl.NumberFormat(loc, { maximumFractionDigits: 1 }).format(d.average);
        var sum = el("div", "review-summary");
        sum.appendChild(starsEl(d.average, box.getAttribute("data-stars")));
        sum.appendChild(el("strong", null, box.getAttribute(d.count === 1 ? "data-sum1" : "data-sum").replace("{avg}", avg).replace("{n}", d.count)));
        var grid = el("div", "review-grid rev-live-grid");
        d.reviews.forEach(function (r) {
          var fig = el("figure", "review-card");
          var top = el("div", "review-top"); top.appendChild(starsEl(r.stars, box.getAttribute("data-stars"))); fig.appendChild(top);
          if (r.text) { var bq = el("blockquote"); if (r.lang) { bq.lang = r.lang; bq.dir = "auto"; } bq.appendChild(el("p", null, r.text)); fig.appendChild(bq); }
          var cap = el("figcaption");
          var info = el("span"), name = el("strong"), bdi = el("bdi", null, r.who || "—");
          name.appendChild(bdi); info.appendChild(name);
          var when = "";
          try { when = new Intl.DateTimeFormat(loc, { month: "long", year: "numeric" }).format(new Date(r.created_at)); } catch (e) {}
          var bits = [when, box.getAttribute("data-subject") === "all" && r.subject !== "agency" ? r.subject_name : ""].filter(Boolean).join(" · ");
          if (bits) info.appendChild(el("small", null, bits));
          cap.appendChild(info); fig.appendChild(cap);
          grid.appendChild(fig);
        });
        box.innerHTML = ""; box.appendChild(sum); box.appendChild(grid); box.hidden = false;
      }).catch(function () {});
  }
  function liveAll() { document.querySelectorAll(".rev-live").forEach(showLive); }

  /* ---------- start ---------- */
  function mount() {
    document.body.appendChild(pill);
    document.body.appendChild(box);
    sync();
    liveAll();
    prepStars();
    // the home page redraws itself when the language changes
    new MutationObserver(function () { sync(); liveAll(); prepStars(); }).observe(document.getElementById("app") || document.body, { childList: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();
})();
