/* Header, menu, language list, soft entrances and the horizontal rows. */
(function () {
  "use strict";
  var top = document.querySelector(".top"), burger = document.querySelector(".burger"), menu = document.getElementById("menu"), root = document.documentElement;
  function scroll() { top.classList.toggle("stuck", scrollY > 60); }
  addEventListener("scroll", scroll, { passive: true }); scroll();

  function toggle(open) { menu.hidden = !open; burger.setAttribute("aria-expanded", String(open)); document.body.classList.toggle("menu-open", open); if (open) menu.querySelector("a").focus(); }
  burger.addEventListener("click", function () { toggle(menu.hidden); });
  menu.addEventListener("click", function (e) { if (e.target.closest("a")) toggle(false); });
  matchMedia("(min-width: 1021px)").addEventListener("change", function () { toggle(false); });
  var langs = document.querySelector(".langs");
  document.addEventListener("click", function (e) { if (langs.open && !langs.contains(e.target)) langs.open = false; });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { if (!menu.hidden) { toggle(false); burger.focus(); } if (langs.open) { langs.open = false; langs.firstElementChild.focus(); } }
    if (e.key === "Tab" && !menu.hidden) { var f = [burger].concat([].slice.call(menu.querySelectorAll("a"))), i = f.indexOf(document.activeElement); if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); } if (e.shiftKey && i === 0) { e.preventDefault(); f[f.length - 1].focus(); } }
  });

  if (window.IntersectionObserver && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var io = new IntersectionObserver(function (r) { r.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add("in"); io.unobserve(x.target); } }); }, { rootMargin: "0px 0px -8% 0px" });
    document.querySelectorAll("[data-rise]").forEach(function (el) { if (el.getBoundingClientRect().top > innerHeight) { el.classList.add("rise"); io.observe(el); } });
  }
  // rows of cards: arrows scroll by one card
  document.querySelectorAll("[data-row]").forEach(function (box) {
    var row = box.querySelector(".row"), b = box.querySelectorAll(".row-nav button"), dir = root.dir === "rtl" ? -1 : 1; if (!b.length) return;
    function state() { var x = Math.abs(row.scrollLeft); b[0].disabled = x < 8; b[1].disabled = x > row.scrollWidth - row.clientWidth - 8; }
    b.forEach(function (el, i) { el.addEventListener("click", function () { row.scrollBy({ left: (i ? 1 : -1) * dir * (row.firstElementChild.offsetWidth + 16), behavior: "smooth" }); }); });
    row.addEventListener("scroll", state, { passive: true }); addEventListener("resize", state); state();
  });
})();
