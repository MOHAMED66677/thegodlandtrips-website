/* Reviews: shows the ones approved in the back office, and sends new ones there (they wait for approval). */
(function () {
  "use strict";
  document.querySelectorAll(".says").forEach(function (box) {
    var d = box.dataset, api = d.api, form = box.querySelector("form"), list = box.querySelector(".says-list"), ul = list.querySelector("ul"), sample = form.querySelector(".rate svg");
    function el(tag, text, cls) { var n = document.createElement(tag); if (text) n.textContent = text; if (cls) n.className = cls; return n; }
    function stars(n) {
      var s = el("span", "", "stars"), i, v; s.setAttribute("role", "img"); s.setAttribute("aria-label", d.stars.replace("{n}", n));
      for (i = 1; i <= 5; i++) { v = sample.cloneNode(true); v.setAttribute("width", 20); v.setAttribute("height", 20); if (i <= Math.round(n)) v.setAttribute("class", "on"); s.append(v); }
      return s;
    }
    function load() {
      fetch(api + "/api/reviews?subject=" + encodeURIComponent(d.subject)).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(function (j) {
        if (!j.count || !j.reviews) return;
        var locale = d.lang === "ar" ? "ar-MA" : d.lang, avg = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(j.average);
        list.querySelector(".says-sum").textContent = (j.count === 1 ? d.one : d.sum).replace("{avg}", avg).replace("{n}", j.count);
        j.reviews.forEach(function (r) {
          var li = el("li"), p = el("p"), when = "";
          li.append(stars(r.stars));
          if (r.text) { var q = el("blockquote", r.text); q.dir = "auto"; if (r.lang) q.lang = r.lang; li.append(q); }
          try { when = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(new Date(String(r.created_at).replace(" ", "T"))); } catch (e) { /* no date */ }
          p.append(el("bdi", r.who || "—"), [when, d.subject === "all" && r.subject !== "agency" ? r.subject_name : ""].filter(Boolean).map(function (x) { return " · " + x; }).join("")); li.append(p); ul.append(li);
        });
        list.hidden = false;
      }).catch(function () { /* the page is complete without them */ });
    }
    // asked for only when the visitor comes near
    if (api) { if (window.IntersectionObserver) { var io = new IntersectionObserver(function (r) { if (r[0].isIntersecting) { io.disconnect(); load(); } }, { rootMargin: "600px" }); io.observe(box); } else load(); }

    var f = form.elements, err = form.querySelector(".says-err"), status = form.querySelector(".says-status");
    form.addEventListener("change", function (e) { if (e.target.name === "stars") err.textContent = ""; });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var n = Number((form.querySelector('[name="stars"]:checked') || {}).value || 0), text = f.text.value.trim(), who = f.who.value.trim();
      if (!n) { err.textContent = form.dataset.need; form.querySelector('[name="stars"]').focus(); return; }
      var wa = "https://wa.me/" + form.dataset.wa + "?text=" + encodeURIComponent(form.dataset.msg.replace(/\{(name|stars|text|who)\}/g, function (m, k) { return { name: form.dataset.name, stars: n, text: text, who: who || "—" }[k]; }));
      if (!api) { window.open(wa, "_blank", "noopener"); return; }
      var button = form.querySelector("button"); button.disabled = true; status.textContent = "";
      fetch(api + "/api/reviews", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ subject: form.dataset.subject, subject_name: form.dataset.name, stars: n, text: text, who: who, lang: d.lang, website: f.website.value }) })
        .then(function (r) { if (!r.ok) throw new Error(r.status); var ok = el("p", form.dataset.thanks, "says-thanks"); ok.setAttribute("role", "status"); ok.tabIndex = -1; form.replaceWith(ok); ok.focus(); })
        .catch(function () { button.disabled = false; var a = el("a", form.dataset.failedWa); a.href = wa; a.target = "_blank"; a.rel = "noopener"; status.textContent = form.dataset.failed + " "; status.append(a); });
    });
  });
})();
