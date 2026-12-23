/* Brings the 3D scenes of the home page to life. The page already shows pictures of them (images/3d);
   js/scene3d.js (built from tools/scene3d) is only downloaded once the page is ready, and the pictures stay
   if the browser has no WebGL or the visitor asked to save data. */
(function () {
  "use strict";
  var me = document.currentScript, src = me && me.getAttribute("data-scene"), root = document.documentElement;
  var calm = matchMedia("(prefers-reduced-motion: reduce)"), hover = matchMedia("(hover: hover)");
  var live = [], loading = null, offs = [], onScroll = null;
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); }, smooth = function (v) { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };
  if (src) src = new URL(src, document.baseURI).href;      // before a language switch changes the address

  function load() {
    return loading || (loading = new Promise(function (ok) {
      if (window.Scene3D) return ok(window.Scene3D);
      if (!src || (navigator.connection && navigator.connection.saveData)) return ok(null);
      var go = function () { var s = document.createElement("script"); s.src = src; s.onload = function () { ok(window.Scene3D || null); }; s.onerror = function () { ok(null); }; document.head.appendChild(s); };
      var idle = function () { window.requestIdleCallback ? requestIdleCallback(go, { timeout: 1200 }) : setTimeout(go, 200); };
      document.readyState === "complete" ? idle() : addEventListener("load", idle, { once: true });
    }));
  }
  function near(el, fn) {      // runs once, shortly before the element comes into view
    if (!window.IntersectionObserver) return;
    var io = new IntersectionObserver(function (r) { if (r.some(function (x) { return x.isIntersecting; })) { io.disconnect(); fn(); } }, { rootMargin: "500px" });
    io.observe(el); offs.push(function () { io.disconnect(); });
  }
  function mount(S, box, opt) {
    var c = box.querySelector("canvas"), w = S.mount(c, Object.assign({ onLost: function () { box.classList.remove("is-3d"); } }, opt));
    if (w) { live.push(w); box.classList.add("is-3d"); }
    return w;
  }

  /* ---------- the journey: the page scrolls, the camera flies from stop to stop ---------- */
  function road(sec) {
    var track = sec.querySelector(".road-track"), stops = [].slice.call(sec.querySelectorAll(".road-stop")), list = sec.querySelector(".road-stops"), n = stops.length - 1, now = -1, w = null, want = 0;
    sec.classList.add("is-live"); sec.classList.toggle("is-still", calm.matches);
    function hold(x) { var i = Math.min(Math.floor(x), n - 1); return x >= n ? n : i + smooth((x - i - .25) / .5); }      // each stop holds for a moment
    function mark(i) {
      if (i === now) return; now = i;
      stops.forEach(function (el, j) { var on = j === i, b = el.querySelector("button"); el.classList.toggle("is-on", on); on ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current"); });
    }
    function set(v) { want = v; mark(Math.round(v)); list.style.setProperty("--p", (v + .5) / (n + 1)); if (w) w.go(v); }
    function read() {
      var r = track.getBoundingClientRect();
      root.classList.toggle("on-road", !calm.matches && r.top < innerHeight * .4 && r.bottom > innerHeight * .7);
      if (!calm.matches) set(hold(clamp(-r.top / Math.max(r.height - innerHeight, 1), 0, 1) * n));
    }
    stops.forEach(function (el, i) {
      el.querySelector("button").addEventListener("click", function () {
        if (calm.matches) { set(i); return; }
        var r = track.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + (r.height - innerHeight) * i / n, behavior: "smooth" });
      });
    });
    onScroll = read; set(0); read();
    near(sec, function () { load().then(function (S) { if (S && sec.isConnected && (w = mount(S, sec.querySelector(".road-scene"), { tour: true }))) w.jump(want); }); });
  }

  /* ---------- single models: vehicles turn while in view, the families of activities under the pointer ---------- */
  function models() {
    var items = [].slice.call(document.querySelectorAll("[data-model]")), on = new Set(), raf = 0, last = 0;
    if (!items.length || calm.matches) return;
    function frame(ts) {
      raf = 0; var dt = Math.min(.05, (ts - last) / 1000 || 0); last = ts;
      on.forEach(function (o) { o.t += dt * o.speed; window.Scene3D.model(o.c, o.name, -.6 + (o.sway ? Math.sin(o.t) * .55 : o.t), o.opt); });
      if (on.size && !document.hidden) raf = requestAnimationFrame(frame);
    }
    var wake = function () { if (!raf && on.size) raf = requestAnimationFrame(frame); };
    items.forEach(function (el) {
      var o = { name: el.getAttribute("data-model"), t: 0, sway: el.hasAttribute("data-live"), speed: el.hasAttribute("data-live") ? .7 : 1.1, opt: {} };
      function start() {
        load().then(function (S) {
          if (!S || !el.isConnected || (!o.want && !o.sway)) return;
          if (!o.c) { var r = el.getBoundingClientRect(), d = Math.min(devicePixelRatio || 1, 2); o.c = document.createElement("canvas"); o.c.width = Math.round(r.width * d); o.c.height = Math.round(r.height * d); if (S.model(o.c, o.name, -.6, o.opt) === false) return; el.appendChild(o.c); el.classList.add("is-3d"); }
          on.add(o); wake();
        });
      }
      function stop() { o.want = false; on.delete(o); }
      if (o.sway) { var io = new IntersectionObserver(function (r) { r[r.length - 1].isIntersecting ? start() : on.delete(o); }); io.observe(el); offs.push(function () { io.disconnect(); }); }
      else if (hover.matches) { var b = el.closest("button") || el; b.addEventListener("pointerenter", function () { o.want = true; start(); }); b.addEventListener("pointerleave", stop); }
    });
    document.addEventListener("visibilitychange", wake); offs.push(function () { on.clear(); cancelAnimationFrame(raf); document.removeEventListener("visibilitychange", wake); });
  }

  function init() {
    live.forEach(function (w) { w.destroy(); }); offs.forEach(function (f) { f(); }); live = []; offs = []; onScroll = null; root.classList.remove("on-road");
    var hero = document.querySelector("[data-world]"), sec = document.getElementById("road"), br = document.querySelector(".hero-branches");
    if (hero) load().then(function (S) { if (S && hero.isConnected && !hero.classList.contains("is-3d")) mount(S, hero, { zoom: innerWidth < 700 ? .66 : .8, turn: .2 }); });
    if (sec && window.IntersectionObserver) road(sec);
    if (br && !calm.matches) { var r0 = onScroll; onScroll = function () { if (r0) r0(); if (scrollY < innerHeight * 1.2) br.style.setProperty("--sy", scrollY / innerHeight); }; }
    models();
  }
  addEventListener("scroll", function () { if (onScroll) onScroll(); }, { passive: true });
  addEventListener("resize", function () { if (onScroll) onScroll(); });
  document.addEventListener("mo:render", init);       // sent by app.js after each (re)render
  if (calm.addEventListener) calm.addEventListener("change", init);
})();
