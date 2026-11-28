/* Marrakech Odyssey backend (Cloudflare Worker + D1 database).

   Public API, called by the website:
     POST /api/requests        a booking or quote request
     POST /api/reviews         a traveller's review (waits for approval)
     GET  /api/reviews         approved reviews (?subject=<activity id>|agency|all)
   Private, for the team (password asked by the browser):
     GET  /admin               the admin page
     /admin/api/...            what the admin page uses
   Requests older than RETENTION_DAYS are deleted each time a new one arrives (privacy law 09-08). */
import { EmailMessage } from "cloudflare:email";
import { ADMIN_HTML, ADMIN_JS, ADMIN_CSS } from "./admin.js";

const LIMITS = { name: 80, contact: 120, subject: 60, subject_name: 120, details: 3000, text: 1200, who: 80, note: 1000, lang: 5, trip_date: 40 };
const MAX_PER_10_MIN = 6;          // per visitor, per table: stops scripts filling the database

/* ---------- small helpers ---------- */
const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", ...headers } });
const clean = (v, max) => {
  if (v == null) return null;
  const s = String(v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
  return s ? s.slice(0, max) : null;
};
const int = (v, min, max) => { const n = parseInt(v, 10); return Number.isFinite(n) && n >= min && n <= max ? n : null; };
async function sha256(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
// we never store the visitor's IP address, only a salted fingerprint used for the rate limit
const ipHash = (req, env) => sha256((req.headers.get("CF-Connecting-IP") || "local") + "|" + (env.IP_SALT || env.ADMIN_PASSWORD || "mo"));

function allowedOrigin(req, env) {
  const origin = req.headers.get("Origin");
  const list = (env.ALLOWED_ORIGINS || "").split(",").map((s) => s.trim()).filter(Boolean);
  return origin && list.includes(origin) ? origin : null;
}
const cors = (origin) => origin ? {
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
  "Access-Control-Max-Age": "86400",
  Vary: "Origin",
} : {};

async function tooMany(env, table, hash) {
  const row = await env.DB.prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE ip_hash = ? AND created_at > strftime('%Y-%m-%dT%H:%M:%SZ', 'now', '-10 minutes')`).bind(hash).first();
  return row.n >= MAX_PER_10_MIN;
}

/* ---------- e-mail to the team (optional: needs Cloudflare Email Routing) ---------- */
function b64(s) { const bytes = new TextEncoder().encode(s); let bin = ""; bytes.forEach((b) => { bin += String.fromCharCode(b); }); return btoa(bin); }
async function notify(env, subject, lines) {
  if (!env.NOTIFY || !env.NOTIFY_FROM || !env.NOTIFY_TO) return;
  const body = lines.filter(Boolean).join("\n") + "\n\n" + (env.ADMIN_URL ? "Admin : " + env.ADMIN_URL + "\n" : "");
  const raw = [
    `From: Marrakech Odyssey <${env.NOTIFY_FROM}>`,
    `To: <${env.NOTIFY_TO}>`,
    `Subject: =?UTF-8?B?${b64(subject)}?=`,
    `Message-ID: <${crypto.randomUUID()}@${env.NOTIFY_FROM.split("@")[1]}>`,
    `Date: ${new Date().toUTCString()}`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    b64(body).replace(/.{76}/g, "$&\r\n"),
  ].join("\r\n");
  try { await env.NOTIFY.send(new EmailMessage(env.NOTIFY_FROM, env.NOTIFY_TO, raw)); }
  catch (e) { console.log("email not sent:", e && e.message); }
}

// privacy: old requests are removed automatically
function purgeOld(env) {
  const days = int(env.RETENTION_DAYS, 30, 3650) || 730;
  return env.DB.prepare("DELETE FROM requests WHERE created_at < strftime('%Y-%m-%dT%H:%M:%SZ', 'now', ?)").bind(`-${days} days`).run().catch(() => {});
}

/* ---------- public API ---------- */
async function readBody(req) {
  if ((req.headers.get("Content-Length") | 0) > 20000) return null;
  try { const b = await req.json(); return b && typeof b === "object" ? b : null; } catch { return null; }
}

async function postRequest(req, env, ctx, origin) {
  const b = await readBody(req);
  if (!b) return json({ ok: false, error: "bad-json" }, 400, cors(origin));
  if (b.website) return json({ ok: true }, 200, cors(origin));     // hidden field filled = robot; pretend it worked
  const r = {
    kind: b.kind === "quote" ? "quote" : "booking",
    channel: b.channel === "site" ? "site" : "whatsapp",
    subject: clean(b.subject, LIMITS.subject), subject_name: clean(b.subject_name, LIMITS.subject_name),
    name: clean(b.name, LIMITS.name), contact: clean(b.contact, LIMITS.contact),
    trip_date: clean(b.date, LIMITS.trip_date), adults: int(b.adults, 0, 99), children: int(b.children, 0, 99),
    details: clean(b.details, LIMITS.details), lang: clean(b.lang, LIMITS.lang),
  };
  // a request sent only through the site must say who to answer
  if (r.channel === "site" && (!r.name || !r.contact)) return json({ ok: false, error: "missing-contact" }, 400, cors(origin));
  if (!r.subject_name && !r.details) return json({ ok: false, error: "empty" }, 400, cors(origin));
  const hash = await ipHash(req, env);
  if (await tooMany(env, "requests", hash)) return json({ ok: false, error: "too-many" }, 429, cors(origin));
  const res = await env.DB.prepare(
    "INSERT INTO requests (kind, channel, subject, subject_name, name, contact, trip_date, adults, children, details, lang, ip_hash) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)"
  ).bind(r.kind, r.channel, r.subject, r.subject_name, r.name, r.contact, r.trip_date, r.adults, r.children, r.details, r.lang, hash).run();
  const id = res.meta.last_row_id;
  ctx.waitUntil(purgeOld(env));
  ctx.waitUntil(notify(env, `Nouvelle demande #${id} · ${r.subject_name || r.kind}${r.trip_date ? " · " + r.trip_date : ""}`, [
    r.channel === "whatsapp" ? "Le client a aussi ouvert WhatsApp : vérifiez vos messages." : "Envoyée par le site uniquement : répondez au contact ci-dessous.",
    "",
    r.subject_name && "Activité / service : " + r.subject_name,
    r.trip_date && "Date : " + r.trip_date,
    r.adults != null && `Personnes : ${r.adults} adulte(s), ${r.children || 0} enfant(s)`,
    r.name && "Nom : " + r.name,
    r.contact && "Contact : " + r.contact,
    r.lang && "Langue : " + r.lang,
    r.details && "\n" + r.details,
  ]));
  return json({ ok: true, id }, 201, cors(origin));
}

async function postReview(req, env, ctx, origin) {
  const b = await readBody(req);
  if (!b) return json({ ok: false, error: "bad-json" }, 400, cors(origin));
  if (b.website) return json({ ok: true }, 200, cors(origin));
  const stars = int(b.stars, 1, 5);
  const subject = clean(b.subject, LIMITS.subject);
  if (!stars || !subject || !/^[a-z0-9-]+$/i.test(subject)) return json({ ok: false, error: "invalid" }, 400, cors(origin));
  const hash = await ipHash(req, env);
  if (await tooMany(env, "reviews", hash)) return json({ ok: false, error: "too-many" }, 429, cors(origin));
  const rv = { subject_name: clean(b.subject_name, LIMITS.subject_name), text: clean(b.text, LIMITS.text), who: clean(b.who, LIMITS.who), lang: clean(b.lang, LIMITS.lang) };
  const res = await env.DB.prepare("INSERT INTO reviews (subject, subject_name, stars, text, who, lang, ip_hash) VALUES (?,?,?,?,?,?,?)")
    .bind(subject, rv.subject_name, stars, rv.text, rv.who, rv.lang, hash).run();
  ctx.waitUntil(notify(env, `Nouvel avis ${"★".repeat(stars)} · ${rv.subject_name || subject}`, [
    "Un avis attend votre validation avant d'apparaître sur le site.", "",
    `${stars}/5 · ${rv.subject_name || subject}`, rv.text, rv.who && "— " + rv.who,
  ]));
  return json({ ok: true, id: res.meta.last_row_id }, 201, cors(origin));
}

async function getReviews(url, env, origin) {
  const subject = (url.searchParams.get("subject") || "all").slice(0, LIMITS.subject);
  const all = subject === "all";
  const stmt = all
    ? env.DB.prepare("SELECT id, created_at, subject, subject_name, stars, text, who, lang FROM reviews WHERE status = 'approved' ORDER BY created_at DESC LIMIT 30")
    : env.DB.prepare("SELECT id, created_at, subject, subject_name, stars, text, who, lang FROM reviews WHERE status = 'approved' AND subject = ? ORDER BY created_at DESC LIMIT 30").bind(subject);
  const { results } = await stmt.all();
  const agg = all
    ? await env.DB.prepare("SELECT COUNT(*) AS n, AVG(stars) AS avg FROM reviews WHERE status = 'approved'").first()
    : await env.DB.prepare("SELECT COUNT(*) AS n, AVG(stars) AS avg FROM reviews WHERE status = 'approved' AND subject = ?").bind(subject).first();
  return json({ count: agg.n, average: agg.avg ? Math.round(agg.avg * 10) / 10 : null, reviews: results }, 200,
    { ...cors(origin), "Cache-Control": "public, max-age=120" });
}

/* ---------- admin ---------- */
async function sameSecret(a, b) {
  // compare fingerprints so the time taken doesn't reveal the password
  const [x, y] = await Promise.all([sha256("a|" + a), sha256("a|" + b)]);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x.charCodeAt(i) ^ y.charCodeAt(i);
  return diff === 0;
}
async function isAdmin(req, env) {
  if (!env.ADMIN_PASSWORD) return false;
  const h = req.headers.get("Authorization") || "";
  if (!h.startsWith("Basic ")) return false;
  let decoded = "";
  try { decoded = new TextDecoder().decode(Uint8Array.from(atob(h.slice(6)), (c) => c.charCodeAt(0))); } catch { return false; }
  const pass = decoded.slice(decoded.indexOf(":") + 1);
  return sameSecret(pass, env.ADMIN_PASSWORD);
}
const ADMIN_HEADERS = {
  "Cache-Control": "no-store",
  "X-Frame-Options": "DENY",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "X-Robots-Tag": "noindex, nofollow",
  "Content-Security-Policy": "default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:; form-action 'none'; frame-ancestors 'none'; base-uri 'none'",
};
const STATUS = { requests: ["new", "confirmed", "done", "cancelled"], reviews: ["pending", "approved", "rejected"] };

async function admin(req, env, url) {
  if (!(await isAdmin(req, env))) {
    return new Response(env.ADMIN_PASSWORD ? "Mot de passe requis." : "ADMIN_PASSWORD n'est pas encore défini.", {
      status: 401, headers: { ...ADMIN_HEADERS, "WWW-Authenticate": 'Basic realm="Marrakech Odyssey admin", charset="UTF-8"', "Content-Type": "text/plain; charset=utf-8" },
    });
  }
  const p = url.pathname;
  const page = (body, type) => new Response(body, { headers: { ...ADMIN_HEADERS, "Content-Type": type } });
  if (p === "/admin" || p === "/admin/") return page(ADMIN_HTML, "text/html; charset=utf-8");
  if (p === "/admin/app.js") return page(ADMIN_JS, "text/javascript; charset=utf-8");
  if (p === "/admin/app.css") return page(ADMIN_CSS, "text/css; charset=utf-8");

  // changes must come from the admin page itself
  if (req.method !== "GET") {
    const o = req.headers.get("Origin");
    if (o && o !== url.origin) return json({ error: "origin" }, 403, ADMIN_HEADERS);
  }
  const m = p.match(/^\/admin\/api\/(requests|reviews)(?:\/(\d+))?$/);
  if (p === "/admin/api/summary" && req.method === "GET") {
    const a = await env.DB.prepare("SELECT (SELECT COUNT(*) FROM requests WHERE status='new') AS newRequests, (SELECT COUNT(*) FROM reviews WHERE status='pending') AS pendingReviews").first();
    return json(a, 200, ADMIN_HEADERS);
  }
  if (!m) return json({ error: "not-found" }, 404, ADMIN_HEADERS);
  const [, table, id] = m;
  if (req.method === "GET" && !id) {
    const status = url.searchParams.get("status");
    const q = url.searchParams.get("q");
    const where = [], args = [];
    if (status && STATUS[table].includes(status)) { where.push("status = ?"); args.push(status); }
    if (q) {
      const like = "%" + q.slice(0, 60) + "%";
      if (table === "requests") { where.push("(name LIKE ? OR contact LIKE ? OR subject_name LIKE ? OR details LIKE ?)"); args.push(like, like, like, like); }
      else { where.push("(text LIKE ? OR who LIKE ? OR subject_name LIKE ?)"); args.push(like, like, like); }
    }
    const cols = table === "requests"
      ? "id, created_at, kind, channel, subject, subject_name, name, contact, trip_date, adults, children, details, lang, status, note"
      : "id, created_at, subject, subject_name, stars, text, who, lang, status";
    const { results } = await env.DB.prepare(`SELECT ${cols} FROM ${table}${where.length ? " WHERE " + where.join(" AND ") : ""} ORDER BY created_at DESC, id DESC LIMIT 200`).bind(...args).all();
    return json(results, 200, ADMIN_HEADERS);
  }
  if (id && req.method === "POST") {
    const b = await readBody(req);
    if (!b) return json({ error: "bad-json" }, 400, ADMIN_HEADERS);
    const sets = [], args = [];
    if (b.status != null) { if (!STATUS[table].includes(b.status)) return json({ error: "status" }, 400, ADMIN_HEADERS); sets.push("status = ?"); args.push(b.status); }
    if (table === "requests" && b.note !== undefined) { sets.push("note = ?"); args.push(clean(b.note, LIMITS.note)); }
    if (table === "reviews" && b.text !== undefined) { sets.push("text = ?"); args.push(clean(b.text, LIMITS.text)); }   // fix a typo, with the author's OK
    if (!sets.length) return json({ error: "nothing" }, 400, ADMIN_HEADERS);
    const r = await env.DB.prepare(`UPDATE ${table} SET ${sets.join(", ")} WHERE id = ?`).bind(...args, Number(id)).run();
    return json({ ok: r.meta.changes === 1 }, r.meta.changes === 1 ? 200 : 404, ADMIN_HEADERS);
  }
  if (id && req.method === "DELETE") {
    const r = await env.DB.prepare(`DELETE FROM ${table} WHERE id = ?`).bind(Number(id)).run();
    return json({ ok: r.meta.changes === 1 }, r.meta.changes === 1 ? 200 : 404, ADMIN_HEADERS);
  }
  return json({ error: "method" }, 405, ADMIN_HEADERS);
}

/* ---------- entry points ---------- */
export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    try {
      if (url.pathname.startsWith("/admin")) return await admin(req, env, url);
      if (url.pathname.startsWith("/api/")) {
        const origin = allowedOrigin(req, env);
        if (req.method === "OPTIONS") return new Response(null, { status: origin ? 204 : 403, headers: cors(origin) });
        if (req.method === "POST" && !origin) return json({ ok: false, error: "origin" }, 403);
        if (url.pathname === "/api/requests" && req.method === "POST") return await postRequest(req, env, ctx, origin);
        if (url.pathname === "/api/reviews" && req.method === "POST") return await postReview(req, env, ctx, origin);
        if (url.pathname === "/api/reviews" && req.method === "GET") return await getReviews(url, env, origin);
        return json({ error: "not-found" }, 404, cors(origin));
      }
      if (url.pathname === "/") return new Response("Marrakech Odyssey API", { headers: { "Content-Type": "text/plain" } });
      return new Response("Not found", { status: 404 });
    } catch (e) {
      console.log("error:", e && e.stack);
      return json({ ok: false, error: "server" }, 500);
    }
  },
};
