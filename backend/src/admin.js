// The private admin page (French). Served by the Worker behind the password.
export const ADMIN_HTML = `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Admin · Marrakech Odyssey</title>
<link rel="stylesheet" href="/admin/app.css">
</head>
<body>
<header class="top">
  <h1>Marrakech Odyssey · Admin</h1>
  <nav class="tabs" role="tablist">
    <button role="tab" aria-selected="true" data-tab="requests">Demandes <span class="badge" id="n-req"></span></button>
    <button role="tab" aria-selected="false" data-tab="reviews">Avis <span class="badge" id="n-rev"></span></button>
  </nav>
</header>
<main>
  <div class="bar">
    <select id="status" aria-label="Filtrer par état"></select>
    <input id="q" type="search" placeholder="Rechercher (nom, contact, activité…)" aria-label="Rechercher">
    <button id="reload" type="button">Actualiser</button>
  </div>
  <p id="msg" role="status"></p>
  <div id="list"></div>
</main>
<script src="/admin/app.js"></script>
</body>
</html>`;

export const ADMIN_CSS = `
:root{--bg:#f7f2ea;--card:#fff;--ink:#2b2118;--muted:#7a6b5d;--line:#e6dccd;--brand:#b5552d;--ok:#2f7d4f;--warn:#b7791f;--bad:#a23b3b}
@media (prefers-color-scheme:dark){:root{--bg:#1b1612;--card:#26201a;--ink:#f3ebe0;--muted:#b3a593;--line:#3a3128}}
*{box-sizing:border-box}body{margin:0;font:16px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif;background:var(--bg);color:var(--ink)}
.top{position:sticky;top:0;z-index:2;background:var(--card);border-bottom:1px solid var(--line);padding:12px 16px}
h1{font-size:18px;margin:0 0 8px}
.tabs{display:flex;gap:8px}.tabs button{flex:1;max-width:220px;padding:10px;border:1px solid var(--line);border-radius:10px;background:transparent;color:inherit;font:inherit;cursor:pointer}
.tabs button[aria-selected=true]{background:var(--brand);border-color:var(--brand);color:#fff}
.badge{display:inline-block;min-width:22px;padding:0 6px;border-radius:11px;background:#fff3;font-size:13px}
.badge:empty{display:none}
main{max-width:960px;margin:0 auto;padding:16px}
.bar{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px}
.bar select,.bar input,.bar button,.card select,.card textarea,.card button{font:inherit;padding:8px 10px;border:1px solid var(--line);border-radius:8px;background:var(--card);color:inherit}
.bar input{flex:1;min-width:180px}
button{cursor:pointer}
#msg{min-height:1.4em;color:var(--muted);margin:4px 0 8px}
.card{background:var(--card);border:1px solid var(--line);border-radius:12px;padding:14px;margin-bottom:12px}
.card h2{font-size:17px;margin:0 0 4px}
.meta{color:var(--muted);font-size:14px;margin:0 0 8px}
.pill{display:inline-block;font-size:13px;padding:1px 8px;border-radius:10px;border:1px solid currentColor;margin-inline-end:6px}
.s-new,.s-pending{color:var(--warn)}.s-confirmed,.s-approved{color:var(--ok)}.s-done{color:var(--muted)}.s-cancelled,.s-rejected{color:var(--bad)}
dl{display:grid;grid-template-columns:max-content 1fr;gap:2px 12px;margin:0 0 10px}dt{color:var(--muted)}dd{margin:0;overflow-wrap:anywhere}
pre{white-space:pre-wrap;font:inherit;background:var(--bg);border-radius:8px;padding:8px;margin:0 0 10px;max-height:260px;overflow:auto}
.row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.card textarea{width:100%;min-height:60px;margin:6px 0}
.go{background:var(--ok)!important;border-color:var(--ok)!important;color:#fff!important}
.del{color:var(--bad)!important}
a.btn{display:inline-block;padding:8px 10px;border-radius:8px;border:1px solid var(--line);color:inherit;text-decoration:none}
.stars{color:#e3a23b;letter-spacing:2px}
.empty{color:var(--muted);text-align:center;padding:32px}
`;

export const ADMIN_JS = `(function () {
  "use strict";
  var LABELS = {
    requests: { all: "Toutes", "new": "Nouvelles", confirmed: "Confirmées", done: "Terminées", cancelled: "Annulées" },
    reviews: { all: "Tous", pending: "À valider", approved: "Publiés", rejected: "Refusés" }
  };
  var tab = "requests", list = document.getElementById("list"), msg = document.getElementById("msg");
  var statusSel = document.getElementById("status"), q = document.getElementById("q");

  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; }
  function when(iso) { try { return new Date(iso).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" }); } catch (e) { return iso; } }
  function say(t) { msg.textContent = t || ""; }
  function api(path, opts) {
    return fetch(location.origin + "/admin/api/" + path, Object.assign({ headers: { "Content-Type": "application/json" }, credentials: "same-origin" }, opts || {}))
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); });
  }
  function save(id, body, done) {
    api(tab + "/" + id, { method: "POST", body: JSON.stringify(body) })
      .then(function () { say("Enregistré."); summary(); if (done) done(); })
      .catch(function (e) { say("Erreur : " + e.message); });
  }
  function remove(id) {
    if (!confirm("Supprimer définitivement cet élément ? Cette action est irréversible.")) return;
    api(tab + "/" + id, { method: "DELETE" }).then(function () { say("Supprimé."); load(); summary(); }).catch(function (e) { say("Erreur : " + e.message); });
  }
  function contactLinks(c) {
    var box = el("span", "row");
    if (!c) return box;
    if (/@/.test(c)) { var m = el("a", "btn", "E-mail"); m.href = "mailto:" + c; box.appendChild(m); }
    var digits = c.replace(/[^0-9]/g, "");
    if (digits.length >= 8 && !/@/.test(c)) { var w = el("a", "btn", "WhatsApp"); w.href = "https://wa.me/" + digits; w.target = "_blank"; w.rel = "noopener"; box.appendChild(w); }
    return box;
  }
  function statusSelect(item) {
    var s = el("select"); s.setAttribute("aria-label", "État");
    Object.keys(LABELS[tab]).forEach(function (k) { if (k === "all") return; var o = el("option", null, LABELS[tab][k]); o.value = k; if (item.status === k) o.selected = true; s.appendChild(o); });
    s.addEventListener("change", function () { save(item.id, { status: s.value }, load); });
    return s;
  }
  function requestCard(r) {
    var c = el("article", "card");
    c.appendChild(el("h2", null, "#" + r.id + " · " + (r.subject_name || (r.kind === "quote" ? "Demande de devis" : "Réservation"))));
    var meta = el("p", "meta");
    meta.appendChild(el("span", "pill s-" + r.status, LABELS.requests[r.status] || r.status));
    meta.appendChild(document.createTextNode(when(r.created_at) + " · " + (r.channel === "whatsapp" ? "a aussi ouvert WhatsApp" : "envoyée par le site uniquement") + (r.lang ? " · " + r.lang : "")));
    c.appendChild(meta);
    var dl = el("dl");
    [["Date", r.trip_date], ["Personnes", r.adults != null ? r.adults + " adulte(s), " + (r.children || 0) + " enfant(s)" : null], ["Nom", r.name], ["Contact", r.contact]]
      .forEach(function (p) { if (p[1]) { dl.appendChild(el("dt", null, p[0])); dl.appendChild(el("dd", null, p[1])); } });
    c.appendChild(dl);
    if (r.details) c.appendChild(el("pre", null, r.details));
    var note = el("textarea"); note.placeholder = "Note privée pour l'équipe (prix proposé, chauffeur…)"; note.value = r.note || ""; note.setAttribute("aria-label", "Note privée");
    c.appendChild(note);
    var row = el("div", "row");
    row.appendChild(statusSelect(r));
    var sv = el("button", null, "Enregistrer la note"); sv.type = "button"; sv.addEventListener("click", function () { save(r.id, { note: note.value }); });
    row.appendChild(sv);
    row.appendChild(contactLinks(r.contact));
    var d = el("button", "del", "Supprimer"); d.type = "button"; d.addEventListener("click", function () { remove(r.id); });
    row.appendChild(d);
    c.appendChild(row);
    return c;
  }
  function reviewCard(r) {
    var c = el("article", "card");
    var h = el("h2"); h.appendChild(el("span", "stars", "★★★★★".slice(0, r.stars) + "☆☆☆☆☆".slice(0, 5 - r.stars))); h.appendChild(document.createTextNode(" " + (r.subject_name || r.subject)));
    c.appendChild(h);
    var meta = el("p", "meta");
    meta.appendChild(el("span", "pill s-" + r.status, LABELS.reviews[r.status] || r.status));
    meta.appendChild(document.createTextNode(when(r.created_at) + (r.who ? " · " + r.who : "") + (r.lang ? " · " + r.lang : "")));
    c.appendChild(meta);
    var txt = el("textarea"); txt.value = r.text || ""; txt.setAttribute("aria-label", "Texte de l'avis");
    c.appendChild(txt);
    var row = el("div", "row");
    if (r.status !== "approved") { var ok = el("button", "go", "Publier"); ok.type = "button"; ok.addEventListener("click", function () { save(r.id, { status: "approved" }, load); }); row.appendChild(ok); }
    if (r.status !== "rejected") { var no = el("button", null, r.status === "approved" ? "Retirer du site" : "Refuser"); no.type = "button"; no.addEventListener("click", function () { save(r.id, { status: "rejected" }, load); }); row.appendChild(no); }
    var fix = el("button", null, "Enregistrer le texte"); fix.type = "button"; fix.title = "Uniquement pour corriger une faute, avec l'accord de l'auteur";
    fix.addEventListener("click", function () { save(r.id, { text: txt.value }); });
    row.appendChild(fix);
    var d = el("button", "del", "Supprimer"); d.type = "button"; d.addEventListener("click", function () { remove(r.id); });
    row.appendChild(d);
    c.appendChild(row);
    return c;
  }
  function fillStatus() {
    statusSel.innerHTML = "";
    Object.keys(LABELS[tab]).forEach(function (k) { var o = el("option", null, LABELS[tab][k]); o.value = k === "all" ? "" : k; statusSel.appendChild(o); });
    statusSel.value = tab === "reviews" ? "pending" : "";
  }
  function load() {
    var p = [];
    if (statusSel.value) p.push("status=" + encodeURIComponent(statusSel.value));
    if (q.value.trim()) p.push("q=" + encodeURIComponent(q.value.trim()));
    say("Chargement…");
    api(tab + (p.length ? "?" + p.join("&") : "")).then(function (rows) {
      list.innerHTML = "";
      if (!rows.length) list.appendChild(el("p", "empty", "Rien pour le moment."));
      rows.forEach(function (r) { list.appendChild(tab === "requests" ? requestCard(r) : reviewCard(r)); });
      say(rows.length + " élément(s)");
    }).catch(function (e) { say("Erreur : " + e.message); });
  }
  function summary() {
    api("summary").then(function (s) {
      document.getElementById("n-req").textContent = s.newRequests || "";
      document.getElementById("n-rev").textContent = s.pendingReviews || "";
    }).catch(function () {});
  }
  document.querySelectorAll(".tabs button").forEach(function (b) {
    b.addEventListener("click", function () {
      tab = b.getAttribute("data-tab");
      document.querySelectorAll(".tabs button").forEach(function (x) { x.setAttribute("aria-selected", String(x === b)); });
      q.value = ""; fillStatus(); load();
    });
  });
  statusSel.addEventListener("change", load);
  document.getElementById("reload").addEventListener("click", function () { load(); summary(); });
  var t; q.addEventListener("input", function () { clearTimeout(t); t = setTimeout(load, 300); });
  fillStatus(); load(); summary();
})();`;
