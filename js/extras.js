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
  var T = {};   // window labels, from /search/<lang>.json (fav)

  function load() {
    var l = lang();
    if (data && dataLang === l) return Promise.resolve(data);
    return fetch("/search/" + l + ".json").then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (d) { data = d; dataLang = l; return d; });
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
  }
  function toggle(id) {
    var list = read(), i = list.indexOf(id);
    if (i >= 0) list.splice(i, 1); else list.push(id);
    write(list);
    sync();
    if (!data) load().then(function (d) { T = d.fav || T; sync(); }).catch(function () {});
  }

  /* ---------- floating button + panel ---------- */
  var pill = el("button", "fav-pill");
  pill.type = "button";
  pill.hidden = true;
  pill.innerHTML = HEART + '<span class="fav-n">0</span>';
  var box = el("div", "favp");
  box.hidden = true;
  box.innerHTML = '<div class="favp-backdrop" data-favp-close></div><section class="favp-panel" role="dialog" aria-modal="true">' +
    '<header class="favp-head"><h2 class="favp-title"></h2><button type="button" class="favp-x" data-favp-close>' + X + "</button></header>" +
    '<div class="favp-list"></div><footer class="favp-foot"></footer></section>';
  var open = false, lastFocus = null;

  function renderPanel() {
    var list = read(), listBox = box.querySelector(".favp-list"), foot = box.querySelector(".favp-foot");
    T = (data && data.fav) || T;
    box.querySelector(".favp-title").textContent = T.title || "♥";
    box.querySelector(".favp-x").setAttribute("aria-label", T.close || "×");
    box.querySelector(".favp-panel").setAttribute("aria-label", T.title || "");
    box.querySelector(".favp-panel").setAttribute("dir", html.getAttribute("dir") || "ltr");
    listBox.innerHTML = ""; foot.innerHTML = "";
    if (!list.length) { listBox.appendChild(el("p", "favp-empty", T.empty || "")); return; }
    var byId = {};
    (data ? data.items : []).forEach(function (it) { if (it.id) byId[it.id] = it; });
    var names = [];
    list.forEach(function (id) {
      var it = byId[id];
      if (!it) return;
      names.push(it.t);
      var row = el("div", "favp-item");
      var a = el("a", "favp-link"); a.href = it.u;
      if (it.i) { var img = el("img"); img.src = it.i; img.alt = ""; img.width = 64; img.height = 48; img.loading = "lazy"; a.appendChild(img); }
      a.appendChild(el("span", null, it.t));
      var rm = el("button", "favp-rm"); rm.type = "button"; rm.innerHTML = X; rm.setAttribute("aria-label", (T.remove || "−") + " " + it.t);
      rm.addEventListener("click", function () { toggle(id); });
      row.appendChild(a); row.appendChild(rm); listBox.appendChild(row);
    });
    var wa = el("a", "btn btn-action btn-block favp-send", T.send || "WhatsApp");
    var msg = (T.msg || "") + "\n" + names.map(function (n) { return "• " + n; }).join("\n") + "\n" + (T.msgEnd || "");
    wa.href = "https://wa.me/" + (data ? data.wa : "") + "?text=" + encodeURIComponent(msg);
    wa.target = "_blank"; wa.rel = "noopener";
    foot.appendChild(el("p", "favp-hint", T.hint || ""));
    foot.appendChild(wa);
    var clear = el("button", "favp-clear", T.clear || "");
    clear.type = "button";
    clear.addEventListener("click", function () { write([]); sync(); });
    foot.appendChild(clear);
    foot.appendChild(el("p", "favp-local", T.local || ""));
  }
  function openPanel() {
    lastFocus = document.activeElement;
    load().catch(function () {}).then(function () {
      renderPanel();
      box.hidden = false; open = true;
      html.classList.add("favp-lock");
      var x = box.querySelector(".favp-x"); if (x) x.focus();
    });
  }
  function closePanel() {
    if (!open) return;
    open = false; box.hidden = true;
    html.classList.remove("favp-lock");
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }
  pill.addEventListener("click", openPanel);
  box.addEventListener("click", function (ev) { if (ev.target.closest("[data-favp-close]") || ev.target.closest(".favp-link")) closePanel(); });
  document.addEventListener("keydown", function (ev) { if (ev.key === "Escape" && open) closePanel(); });
  window.addEventListener("pagehide", function () { html.classList.remove("favp-lock"); });

  /* ---------- review forms ---------- */
  function setStars(form, v) {
    form.setAttribute("data-v", v);
    var err = form.querySelector(".rev-err"); if (err) err.hidden = true;
    form.querySelectorAll(".rev-star").forEach(function (s) {
      var n = Number(s.getAttribute("data-v"));
      s.classList.toggle("on", n <= v);
      s.setAttribute("aria-checked", String(n === v));
    });
  }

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
    var msg = f.getAttribute("data-msg").replace("{name}", f.getAttribute("data-name")).replace("{stars}", v)
      .replace("{text}", f.elements.text.value.trim()).replace("{who}", f.elements.who.value.trim() || "—");
    var waUrl = "https://wa.me/" + f.getAttribute("data-wa") + "?text=" + encodeURIComponent(msg);
    var api = apiBase();
    if (!api || !f.hasAttribute("data-thanks")) { window.open(waUrl, "_blank", "noopener"); return; }
    var btn = f.querySelector('button[type="submit"]'), status = f.querySelector(".rev-status");
    btn.disabled = true;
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
  function STAR(on) { return '<svg' + (on ? ' class="on"' : "") + ' aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="m12 2.8 2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z"/></svg>'; }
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
        var grid = el("div", "reviews-grid rev-live-grid");
        d.reviews.forEach(function (r) {
          var fig = el("figure", "review-card");
          var top = el("div", "review-top"); top.appendChild(starsEl(r.stars, box.getAttribute("data-stars"))); fig.appendChild(top);
          if (r.text) { var bq = el("blockquote"); if (r.lang) { bq.lang = r.lang; bq.dir = "auto"; } bq.appendChild(el("p", null, r.text)); fig.appendChild(bq); }
          var cap = el("figcaption");
          var who = r.who || "";
          cap.appendChild(el("span", "review-avatar", (who.trim().charAt(0) || "★").toUpperCase())).setAttribute("aria-hidden", "true");
          var info = el("span"), name = el("strong"), bdi = el("bdi", null, who || "—");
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
    if (read().length) load().then(function (d) { T = d.fav || T; sync(); }).catch(function () {});
    // the home page redraws itself when the language changes
    new MutationObserver(function () { sync(); liveAll(); }).observe(document.getElementById("app") || document.body, { childList: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();
})();
