/* The quote form (home) and the booking form (activity pages): suggestions, checks, WhatsApp message, copy to the back office. */
(function () {
  "use strict";
  var EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/, FLIGHT = /^[A-Za-z0-9]{2}\s?\d{1,4}[A-Za-z]?$/;
  function isPhone(v) { return /^\+?[\d\s().-]{8,}$/.test(v) && v.replace(/\D/g, "").length >= 8; }
  function today() { var d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); }
  function fill(s, vars) { return s.replace(/\{(\w+)\}/g, function (m, k) { return k in vars ? vars[k] : m; }); }
  function plain(s) { return String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); }
  function el(tag, text, cls) { var n = document.createElement(tag); if (text) n.textContent = text; if (cls) n.className = cls; return n; }
  function setError(input, msg) { if (msg) input.setAttribute("aria-invalid", "true"); else input.removeAttribute("aria-invalid"); document.getElementById(input.id + "-err").textContent = msg || ""; }

  /* What both forms share */
  function setup(box) {
    var data = JSON.parse(box.querySelector(".q-data").textContent), form = box.querySelector("form"), status = box.querySelector(".q-status"), posted = "";
    form.addEventListener("input", function (e) { if (e.target.hasAttribute("aria-invalid")) setError(e.target, ""); });
    return {
      data: data, form: form, f: form.elements,
      day: function (iso) { try { return new Date(iso + "T12:00:00").toLocaleDateString(data.lang === "ar" ? "ar-MA" : data.lang, { weekday: "long", year: "numeric", month: "long", day: "numeric" }); } catch (e) { return iso; } },
      say: function (text, bad, link) { status.className = "q-status" + (bad ? " bad" : ""); status.textContent = text; if (link) { var a = el("a", data.openWa); a.href = link; a.target = "_blank"; a.rel = "noopener"; status.append(" ", a); } },
      post: function (body) { return fetch(data.api + "/api/requests", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), keepalive: true }).then(function (r) { if (!r.ok) throw new Error(r.status); }); },
      // Opens WhatsApp with the message; the team's list keeps a copy (once, even if the button is pressed again)
      whatsapp: function (message, body) {
        var url = "https://wa.me/" + data.wa + "?text=" + encodeURIComponent(message);
        window.open(url, "_blank", "noopener");
        this.say(data.text["form.okWa"], false, url);
        if (data.api && posted !== message) { posted = message; this.post(body).catch(function () { posted = ""; }); }
      }
    };
  }

  /* Suggestions while typing an address (ARIA combobox). local(q) answers at once; remote fields also ask OpenStreetMap. */
  function suggest(input, data, local, remote) {
    var box = input.parentNode.querySelector(".q-list"), ul = box.firstChild, note = box.lastChild, items = [], at = -1, timer, abort;
    function close() { clearTimeout(timer); if (abort) abort.abort(); box.hidden = true; items = []; at = -1; input.setAttribute("aria-expanded", "false"); input.removeAttribute("aria-activedescendant"); }
    function show(list, text) {
      items = list; at = -1; input.removeAttribute("aria-activedescendant");
      ul.replaceChildren.apply(ul, list.map(function (it, i) { var li = el("li", it.name); li.id = input.id + "-o" + i; li.setAttribute("role", "option"); li.setAttribute("aria-selected", "false"); if (it.sub) li.append(" ", el("span", it.sub)); return li; }));
      note.textContent = text || ""; box.hidden = !list.length && !text; input.setAttribute("aria-expanded", String(!!list.length));
      var r = input.parentNode.getBoundingClientRect(), v = window.visualViewport, bottom = v ? v.offsetTop + v.height : innerHeight, below = bottom - r.bottom, above = r.top - 84, up = below < 280 && above > below;
      box.classList.toggle("up", up); box.style.maxHeight = Math.max(150, Math.min(372, (up ? above : below) - 12)) + "px"; box.scrollTop = 0;
    }
    function pick(i) { var it = items[i]; input.value = it.name + (it.far && it.sub ? ", " + it.sub.split(", ").slice(0, 2).join(", ") : ""); setError(input, ""); close(); }
    function move(d) { if (!items.length) return; at = at < 0 ? (d > 0 ? 0 : items.length - 1) : (at + d + items.length) % items.length; [].forEach.call(ul.children, function (li, i) { li.setAttribute("aria-selected", String(i === at)); }); input.setAttribute("aria-activedescendant", ul.children[at].id); ul.children[at].scrollIntoView({ block: "nearest" }); }
    function search(q) {
      abort = new AbortController();
      var lang = ["fr", "en", "de", "it"].indexOf(data.lang) < 0 ? "default" : data.lang;
      return fetch(data.geo + "?q=" + encodeURIComponent(q) + "&limit=6&lang=" + lang + "&lat=31.63&lon=-8.0&bbox=-17.2,20.8,-0.9,36.0", { signal: abort.signal }).then(function (r) { return r.json(); }).then(function (j) {
        var seen = {};
        return (j.features || []).map(function (x) {
          var p = x.properties || {}, name = p.name || [p.housenumber, p.street].filter(Boolean).join(" ") || p.city;
          return { far: true, name: name, sub: [p.name && p.street, p.district, p.city || p.county, p.country].filter(function (v, i, a) { return v && v !== name && a.indexOf(v) === i; }).slice(0, 3).join(", ") };
        }).filter(function (it) { var k = plain(it.name + "|" + it.sub); return it.name && !seen[k] && (seen[k] = true); });
      });
    }
    function open() {
      var q = input.value.trim(), near = local(plain(q)), T = data.text;
      clearTimeout(timer); if (abort) abort.abort();
      if (q.length < 3 || !remote()) { show(near); return; }
      show(near, T["ac.searching"]);
      timer = setTimeout(function () {
        search(q).then(function (far) {
          if (document.activeElement !== input) return;
          far = far.filter(function (r) { return !near.some(function (l) { return plain(l.name) === plain(r.name); }); });
          var all = near.concat(far).slice(0, 7), keep = at;
          show(all, far.length ? T["ac.attrib"] : all.length ? "" : T["ac.none"]);
          if (keep >= 0 && keep < near.length) { at = keep - 1; move(1); }   // the option being read stays chosen
        }).catch(function (e) { if (e.name !== "AbortError" && document.activeElement === input) show(near); });
      }, 300);
    }
    input.addEventListener("input", open);
    input.addEventListener("click", function () { if (box.hidden && !input.value.trim()) open(); });
    input.addEventListener("blur", close);
    input.addEventListener("keydown", function (e) {
      if (e.isComposing) return;
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (box.hidden) open(); move(e.key === "ArrowDown" ? 1 : -1); }
      else if (e.key === "Enter" && at >= 0) { e.preventDefault(); pick(at); }
      else if (e.key === "Escape" && !box.hidden) { e.preventDefault(); e.stopPropagation(); close(); }
    });
    box.addEventListener("mousedown", function (e) { e.preventDefault(); });   // the field keeps the focus
    box.addEventListener("click", function (e) { var li = e.target.closest("li"); if (li) pick([].indexOf.call(ul.children, li)); });
  }

  /* ---------- Quote form ---------- */
  function quote(box) {
    var q = setup(box), data = q.data, T = data.text, f = q.f, form = q.form, more = box.querySelector(".q-more"), advice = box.querySelector(".q-advice"), opener = box.querySelector(".q-open"), calm = matchMedia("(prefers-reduced-motion: reduce)");
    box.classList.add("ready");
    f.date.min = f.rdate.min = today();
    function service() { return f.service.value; }
    function sync() {
      var s = service(), v = data.services[s], transfer = s === "transfer";
      box.dataset.service = s; box.classList.toggle("back", transfer && f.back.checked);
      box.querySelector('label[for="q-to"]').textContent = v.to; f.to.placeholder = v.ph; f.to.required = s !== "disposal";
      f.rdate.min = f.date.value > today() ? f.date.value : today();
    }
    function vehicle(id) { return data.vehicles.filter(function (v) { return v.id === id; })[0]; }
    // Says so when the chosen vehicle is too small, or the group too big for one vehicle
    function advise() {
      var pax = parseInt(f.pax.value, 10) || 0, bags = parseInt(f.bags.value, 10) || 0, v = vehicle(f.vehicle.value), max = Math.max.apply(null, data.vehicles.map(function (x) { return x.seats; })), text = "", best;
      if (pax > max) text = fill(T["veh.hintMax"], { n: max });
      else if (v && (pax > v.seats || bags > v.bags)) { best = data.vehicles.filter(function (x) { return x.seats >= pax && x.bags >= bags; })[0]; if (best) text = fill(T[bags ? "veh.hint" : "veh.hintPax"], { n: pax, b: bags, v: best.name }); }
      if (advice.dataset.text === text) return;
      advice.dataset.text = text; advice.textContent = text;
      if (best) { var b = el("button", fill(T["veh.hintBtn"], { v: best.name })); b.type = "button"; b.onclick = function () { f.vehicle.value = best.id; f.vehicle.focus(); advise(); }; advice.append(" ", b); }
    }
    // While the page grows, what is above the bar must not move: the photo section keeps the layout it had
    function hold() {
      var p = box.parentNode, w = innerWidth, photo = p.parentNode.querySelector(".hero-photo"), h = photo && photo.offsetHeight;
      if (getComputedStyle(p).alignContent !== "end") return;
      p.style.paddingTop = p.firstElementChild.getBoundingClientRect().top - p.getBoundingClientRect().top - parseFloat(getComputedStyle(p.firstElementChild).marginTop) + "px"; p.style.alignContent = "start";
      if (photo) { photo.style.height = h + "px"; photo.style.bottom = "auto"; }
      addEventListener("resize", function free() { if (innerWidth === w) return; removeEventListener("resize", free); p.style.paddingTop = p.style.alignContent = ""; if (photo) photo.style.height = photo.style.bottom = ""; });
    }
    function firstEmpty() { return [f.from, service() === "disposal" ? null : f.to, f.date, f.time, f.name].filter(function (x) { return x && !x.value; })[0] || f.from; }
    function open(toTop) {
      var grown = 0, inner = box.querySelector(".q-in");
      if (!box.classList.contains("open")) {
        hold(); grown = inner.scrollHeight;
        box.classList.add("open", "opening-up"); opener.setAttribute("aria-expanded", "true");
        setTimeout(function () { box.classList.remove("opening-up"); }, 700);
      }
      firstEmpty().focus({ preventScroll: true });
      var r = box.getBoundingClientRect(), pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 90, end = r.top + form.firstElementChild.offsetHeight + box.querySelector(".q-first").offsetHeight + (grown || inner.offsetHeight) + 24;
      var by = toTop || r.top < pad ? r.top - pad : Math.min(r.top - pad, Math.max(0, end - innerHeight));
      if (Math.abs(by) > 2) scrollBy({ top: by, behavior: calm.matches ? "auto" : "smooth" });
    }
    function choose(o) {
      var a = o.activity && data.activities.filter(function (x) { return x.id === o.activity; })[0], s = a ? "activity" : data.services[o.service] ? o.service : "", known = data.activities.some(function (x) { return x.name === f.to.value; });
      if (s && s !== service()) { form.querySelector('[value="' + s + '"]').checked = true; if (known && s !== "activity") f.to.value = ""; }
      if (a) f.to.value = a.name;
      if (vehicle(o.vehicle)) { f.vehicle.value = o.vehicle; more.open = true; }
      q.say(""); sync(); advise();
    }

    suggest(f.from, data, places, function () { return true; });
    suggest(f.to, data, function (s) { return service() === "activity" ? match(data.activities, s, 8) : places(s); }, function () { return service() !== "activity"; });
    function match(list, s, n) { return list.filter(function (x) { return plain(x.name).indexOf(s) >= 0; }).slice(0, s ? n : Math.max(6, n)); }
    function places(s) { return match(data.places.map(function (n) { return { name: n }; }), s, 4); }

    function validate(site) {
      var bad = null, d = f.date.value, need = T["form.errRequired"], c = f.contact.value.trim(), n = parseInt(f.pax.value, 10), transfer = service() === "transfer", back = transfer && f.back.checked, rd = f.rdate.value, fl = f.flight.value.trim();
      function check(input, msg) { setError(input, msg); if (msg && !bad) bad = input; }
      check(f.from, f.from.value.trim() ? "" : need);
      check(f.to, f.to.value.trim() || service() === "disposal" ? "" : need);
      check(f.date, !d ? need : d < today() ? T["form.errDate"] : "");
      check(f.flight, transfer && fl && !FLIGHT.test(fl) ? T["form.errFlight"] : "");
      check(f.rdate, !back ? "" : !rd ? need : d && (rd < d || rd === d && f.time.value && f.rtime.value && f.rtime.value <= f.time.value) ? T["form.errReturn"] : "");
      check(f.pax, n >= 1 && n <= 60 ? "" : need);
      check(f.name, f.name.value.trim() ? "" : need);
      check(f.contact, site && !c ? need : c && !EMAIL.test(c) && !isPhone(c) ? T["form.errContact"] : "");
      return bad;
    }
    function message() {
      var s = service(), transfer = s === "transfer", v = vehicle(f.vehicle.value), when = function (d, t) { return q.day(d) + (t ? " · " + t : ""); };
      return [T["msg.intro"], ""].concat([
        ["form.service", data.services[s].name], ["form.from", f.from.value.trim()], ["form.to", f.to.value.trim()], ["form.date", when(f.date.value, f.time.value)],
        ["form.flight", transfer && f.flight.value.trim().toUpperCase()], ["msg.return", transfer && f.back.checked && when(f.rdate.value, f.rtime.value)],
        ["form.passengers", f.pax.value], ["form.bags", f.bags.value], ["form.kids", f.kids.value.trim()], ["form.vehicle", v && v.name], ["form.name", f.name.value.trim()], ["form.contact", f.contact.value.trim()]
      ].filter(function (x) { return x[1]; }).map(function (x) { return "• " + T[x[0]] + data.sep + x[1]; })).join("\n");
    }

    form.addEventListener("change", function (e) { if (e.target.name === "service") { ["from", "to", "flight"].forEach(function (n) { setError(f[n], ""); }); var act = data.activities.some(function (x) { return x.name === f.to.value; }); if (act && service() !== "activity") f.to.value = ""; } sync(); advise(); });
    f.pax.addEventListener("input", advise); f.bags.addEventListener("input", advise);
    opener.addEventListener("click", function () { open(); });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!box.classList.contains("open")) { open(); return; }   // Enter in the short bar
      var send = e.submitter, site = !!(send && send.hasAttribute("data-site")), bad = validate(site); if (bad) { q.say(T["form.errSummary"], true); bad.focus(); return; }
      var text = message(), s = service();
      var body = { kind: "quote", channel: site ? "site" : "whatsapp", subject: s, subject_name: data.services[s].name, name: f.name.value.trim(), contact: f.contact.value.trim(), date: f.date.value, adults: f.pax.value, details: text, lang: data.lang };
      if (!site) { q.whatsapp(text, body); return; }
      send.disabled = true; q.say(T["form.sending"]);
      q.post(body).then(function () { q.say(T["form.okEmail"]); }, function () { q.say(T["form.errSend"], true); }).then(function () { send.disabled = false; });
    });

    // Any [data-quote] element, and plain links to #quote on this page, open the form
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest('[data-quote], a[href$="#quote"]'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (!a.dataset.quote && (a.pathname !== location.pathname || a.search && a.search !== location.search)) return;
      e.preventDefault(); choose({ service: a.dataset.quote, vehicle: a.dataset.vehicle, activity: a.dataset.activity }); setTimeout(open, 0, true);   // after the menu has closed
    });
    var url = new URLSearchParams(location.search), o = { service: url.get("service"), activity: url.get("activity"), vehicle: url.get("vehicle") };
    choose(o);
    if (o.service || o.activity || o.vehicle || location.hash === "#quote") { if (document.readyState === "complete") open(true); else addEventListener("load", function () { open(true); }); }
  }

  /* ---------- Booking form ---------- */
  function book(box) {
    var b = setup(box), data = b.data, T = data.text, f = b.f;
    f.date.min = today();
    b.form.addEventListener("submit", function (e) {
      e.preventDefault();
      var send = e.submitter, site = !!(send && send.hasAttribute("data-site")) || (!!f.contact && (document.activeElement === f.name || document.activeElement === f.contact)), d = f.date.value, bad = null;
      function check(input, msg) { setError(input, msg); if (msg && !bad) bad = input; }
      check(f.date, !d ? T["book.dateNeeded"] : d < today() ? T["form.errDate"] : "");
      var name = f.name ? f.name.value.trim() : "", contact = f.contact ? f.contact.value.trim() : "";
      if (f.contact) { check(f.name, site && !name ? T["form.errRequired"] : ""); check(f.contact, !site ? "" : !contact ? T["form.errRequired"] : EMAIL.test(contact) || isPhone(contact) ? "" : T["form.errContact"]); }
      if (bad) { b.say(site && !(name && contact) ? T["book.contactNeeded"] : "", true); bad.focus(); return; }
      var text = fill(T["book.msg"], { name: data.name, price: data.price, date: b.day(d), adults: f.adults.value, children: f.children.value, hotel: f.hotel.value.trim() || "—" });
      var body = { kind: "booking", channel: site ? "site" : "whatsapp", subject: data.id, subject_name: data.name, date: d, adults: f.adults.value, children: f.children.value, details: text, lang: data.lang, name: name, contact: contact, website: f.website ? f.website.value : "" };
      if (!site) { b.whatsapp(text, body); return; }
      var button = box.querySelector(".q-site"); button.disabled = true; b.say(T["book.sending"]);
      b.post(body).then(function () { b.say(T["book.sent"]); box.querySelector(".q-more").open = false; }, function () { b.say(T["book.failed"], true); }).then(function () { button.disabled = false; });
    });
  }

  var box = document.getElementById("quote"); if (box && box.querySelector(".q-data")) quote(box);
  document.querySelectorAll(".book").forEach(book);
})();
