/* The list of activities: category, search and duration. Without it, every activity is shown. */
(function () {
  "use strict";
  var list = document.getElementById("list"); if (!list) return;
  var items = [].slice.call(list.children), finder = document.getElementById("finder"), find = document.getElementById("find"), nothing = document.getElementById("nothing"), shown = finder.querySelector(".shown"), title = nothing.querySelector("h2");
  var cat = "all", time = "all", still = matchMedia("(prefers-reduced-motion: reduce)").matches, wait;
  // Without accents, capitals or Arabic vowel signs: "bahía" finds "Bahia", "احمد" finds "أحمد".
  function plain(s) { return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f\u0640\u064b-\u065f\u0670]/g, "").replace(/ß/g, "ss").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/[^\p{L}\p{N}]+/gu, " ").trim(); }
  items.forEach(function (el) { el.words = " " + plain(el.dataset.words); });
  function known(k) { return [].some.call(finder.querySelectorAll("[data-cat]"), function (b) { return b.dataset.cat === k; }); }

  // Which photos are wide: the same rule as rhythm() in src/activities.mjs.
  function rhythm(els) {
    var n = els.length, i, two = true, left, size, wide;
    items.forEach(function (el) { el.className = ""; });
    for (i = 0; i < n; i += 3) if (i !== n - 2) els[i].classList.add("m2");
    for (i = 0; i < n; i += size, two = !two) {
      left = n - i; size = left === 1 ? 1 : left === 2 || left === 4 ? 2 : two && left !== 3 ? 2 : 3;
      if (size === 1) els[i].classList.add("w3");
      if (size === 2) { wide = "tall" in els[i].dataset && !("tall" in els[i + 1].dataset) ? i + 1 : i; els[wide].classList.add("w2"); }
    }
  }
  function show(fade) {
    var q = plain(find.value), parts = q ? q.split(" ") : [];
    var seen = items.filter(function (el) {
      var ok = (cat === "all" || el.dataset.cat === cat) && (time === "all" || el.dataset.time === time) && parts.every(function (p) { return el.words.indexOf(" " + p) >= 0 || (p.length > 2 && el.words.indexOf(p) >= 0); });
      el.hidden = !ok; return ok;
    });
    rhythm(seen);
    finder.querySelectorAll("[data-cat]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.cat === cat)); });
    finder.querySelectorAll("[data-time]").forEach(function (b) { b.setAttribute("aria-pressed", String(b.dataset.time === time)); });
    nothing.hidden = seen.length > 0; title.textContent = find.value.trim() ? title.dataset.q.replace("{q}", function () { return find.value.trim(); }) : title.dataset.plain;
    clearTimeout(wait); wait = setTimeout(function () { shown.textContent = shown.dataset.text.replace("{n}", seen.length); }, find === document.activeElement ? 250 : 0);
    if (fade && !still && list.animate) list.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350, easing: "ease-out" });
  }
  // The address keeps the choice, so a filtered list can be shared and "back" returns to it.
  function keep() {
    var p = new URLSearchParams(location.search), q = find.value.trim();
    [["cat", cat === "all" ? "" : cat], ["time", time === "all" ? "" : time], ["q", q]].forEach(function (x) { if (x[1]) p.set(x[0], x[1]); else p.delete(x[0]); });
    p = p.toString(); try { history.replaceState(null, "", location.pathname + (p ? "?" + p : "")); } catch (e) { /* opened from disk */ }
  }
  function read() {
    var p = new URLSearchParams(location.search), h = location.hash.slice(1), k = known(h) ? h : p.get("cat"), d = p.get("time");
    cat = known(k) ? k : "all"; time = d === "day" || d === "multi" ? d : "all"; find.value = p.get("q") || "";
    show(false);
  }
  finder.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.dataset.cat) cat = b.dataset.cat; else time = b.dataset.time;
    show(true); keep();
  });
  find.addEventListener("input", function () { show(false); keep(); });
  find.addEventListener("keydown", function (e) { if (e.key === "Enter") find.blur(); if (e.key === "Escape" && find.value) { e.preventDefault(); find.value = ""; show(false); keep(); } });
  document.getElementById("reset").addEventListener("click", function () { cat = time = "all"; find.value = ""; show(true); keep(); finder.querySelector("button").focus(); });
  addEventListener("hashchange", function () { if (known(location.hash.slice(1))) read(); });
  read();
})();
