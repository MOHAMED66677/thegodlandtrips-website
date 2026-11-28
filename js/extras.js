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
    window.open("https://wa.me/" + f.getAttribute("data-wa") + "?text=" + encodeURIComponent(msg), "_blank", "noopener");
  });

  /* ---------- start ---------- */
  function mount() {
    document.body.appendChild(pill);
    document.body.appendChild(box);
    sync();
    if (read().length) load().then(function (d) { T = d.fav || T; sync(); }).catch(function () {});
    // the home page redraws itself when the language changes
    new MutationObserver(function () { sync(); }).observe(document.getElementById("app") || document.body, { childList: true });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();
})();
