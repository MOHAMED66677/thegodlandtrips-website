/* =========================================================
   THE ROAD: a Moroccan travel poster, drawn live on a canvas.
   - Home page hero: the van arrives in Marrakech. Daylight in the
     light theme, night in the dark theme.
   - "Road" section: scrolling drives it from Essaouira to Merzouga.
   Everything is plain shapes: no picture to download.
   Visitors who ask for less motion get still scenes.
   ========================================================= */
(function () {
  "use strict";
  var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)");

  /* ---------- small helpers ---------- */
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function smooth(k) { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }
  function rnd(i, s) { var x = Math.sin(i * 127.1 + s * 311.7) * 43758.5453; return x - Math.floor(x); }
  function hex(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
  function mix(a, b, k) { return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)]; }
  function css(c, a) { return "rgba(" + Math.round(c[0]) + "," + Math.round(c[1]) + "," + Math.round(c[2]) + "," + (a == null ? 1 : a) + ")"; }
  // value of a list at a fractional position (numbers or colours)
  function at(list, u) {
    u = clamp(u, 0, list.length - 1);
    var i = Math.min(Math.floor(u), list.length - 2), k = smooth(u - i);
    return typeof list[0] === "number" ? lerp(list[i], list[i + 1], k) : mix(list[i], list[i + 1], k);
  }
  function hexes(a) { return a.map(hex); }

  /* ---------- time of day: 0 morning, 1 noon, 2 sunset, 3 night ---------- */
  var SKY = [
    hexes(["#2F3FD0", "#5667DF", "#8C93E9", "#C9B4E6", "#F6CFCF", "#FFE3B0"]),
    hexes(["#2430C6", "#2F45D3", "#3F63DF", "#5C8BEA", "#86B5F2", "#B9DBF7"]),
    hexes(["#3A1F7A", "#6A2A86", "#A63A7C", "#DE5560", "#F58443", "#FFBE3D"]),
    hexes(["#0B0D2E", "#10143F", "#161B55", "#1D246C", "#273085", "#3540A0"])
  ];
  var SUN = hexes(["#FFF3D0", "#FFE27A", "#FFF0B0", "#FFF6DC"]);
  var LIGHT = hexes(["#FFC9A8", "#FFFFFF", "#D63A3A", "#10134A"]);
  var LIGHT_K = [0.16, 0, 0.26, 0.7];

  /* ---------- the five stops: colours and relief of the land ---------- */
  //                 Essaouira  Marrakech  Tizi n'Tichka  Ait Ben Haddou  Merzouga
  var FAR_LIT = hexes(["#8FA5E8", "#A8A0EA", "#B7A6E4", "#D59AA8", "#F0A56A"]);
  var FAR_SH  = hexes(["#6F86D8", "#6A62CC", "#6C57B8", "#A8607F", "#D9774A"]);
  var FAR_H   = [0.05, 0.86, 1.4, 0.5, 0.16];
  var SNOW    = [0, 0.95, 1, 0.12, 0];
  var MID_LIT = hexes(["#E3A779", "#E58E72", "#C9788A", "#E2714A", "#F39A3D"]);
  var MID_SH  = hexes(["#C47F5C", "#BE6257", "#864C7C", "#A93F3A", "#D06A2C"]);
  var MID_H   = [0.06, 0.13, 1.3, 0.34, 0.08];
  var NEAR    = hexes(["#F4CD97", "#EFA283", "#B9635E", "#D0573A", "#F9AE43"]);
  var VERGE   = hexes(["#E0A96E", "#D9775F", "#8E4356", "#A83B33", "#E58A2E"]);

  /* =========================================================
     The painter: one call = one complete picture
     ========================================================= */
  function paint(ctx, W, H, o) {
    var p = o.p, tod = o.tod, time = o.time, S = o.scale, ground = o.ground, cx = o.cx;
    var L = Math.max(W * 1.15, 1150 * S);            // distance between two stops, on the road
    var tint = at(LIGHT, tod), tk = at(LIGHT_K, tod), night = smooth(tod - 2);
    function C(c, far) { return css(mix(typeof c === "string" ? hex(c) : c, tint, tk * (far || 1))); }
    function poly(pts) { ctx.beginPath(); for (var i = 0; i < pts.length; i += 2) i ? ctx.lineTo(pts[i], pts[i + 1]) : ctx.moveTo(pts[0], pts[1]); ctx.closePath(); ctx.fill(); }

    /* sky: flat rings of colour around the sun, like a screen print */
    var sky = [0, 1, 2, 3, 4, 5].map(function (n) { return at(SKY.map(function (s) { return s[n]; }), tod); });
    var sunX = W * o.sunX, sunY = lerp(ground - 190 * S, ground - 470 * S * o.sun, Math.sin(clamp((tod + 0.25) / 2.3, 0, 1) * Math.PI));
    var moonY = ground - 500 * S * o.sun;
    if (tod > 2) sunY = lerp(ground - 190 * S, ground + 120 * S, smooth((tod - 2) * 2.4));
    ctx.fillStyle = css(sky[0]); ctx.fillRect(0, 0, W, H);
    var ry = tod > 2 ? lerp(sunY, ground, smooth(tod - 2)) : sunY;
    for (var r = 1; r < 6; r++) {
      ctx.fillStyle = css(sky[r]);
      ctx.beginPath(); ctx.arc(sunX, ry, ((6 - r) * 122 + 40) * S * o.sun + Math.sin(time * 0.5 + r) * 3 * S, 0, 7); ctx.fill();
    }
    if (night > 0.02) {
      for (var st = 0; st < 110; st++) {
        var a = night * (0.45 + 0.55 * Math.abs(Math.sin(time * (0.3 + rnd(st, 4)) + st)));
        ctx.fillStyle = css([255, 246, 220], a);
        var sz = (rnd(st, 3) > 0.9 ? 3.2 : 1.7) * Math.max(S, 0.8);
        ctx.fillRect(rnd(st, 1) * W, rnd(st, 2) * ground * 0.86, sz, sz);
      }
    }
    if (tod < 2.45) { ctx.fillStyle = css(at(SUN, tod)); ctx.beginPath(); ctx.arc(sunX, sunY, 54 * S, 0, 7); ctx.fill(); }
    if (night > 0.3) {
      var ma = smooth((night - 0.3) * 1.6), mr = 40 * S;
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.moveTo(sunX + mr * 1.28, moonY - mr * 0.28); ctx.arc(sunX + mr * 0.42, moonY - mr * 0.28, mr * 0.86, 0, 7, true); ctx.clip("evenodd");
      ctx.fillStyle = css([255, 246, 220], ma); ctx.beginPath(); ctx.arc(sunX, moonY, mr, 0, 7); ctx.fill(); ctx.restore();
    }

    /* clouds: long flat strokes */
    ctx.fillStyle = css(mix([255, 255, 255], sky[2], 0.72 + night * 0.2));
    for (var c = 0; c < 5; c++) {
      var cw = (150 + rnd(c, 8) * 190) * S, span = W + cw * 2;
      var clx = ((rnd(c, 9) * span + time * 5 * S - p * L * 0.05) % span + span) % span - cw;
      if (o.clear) clx = W * (0.5 + 0.13 * c) + Math.sin(time * 0.05 + c) * 40 * S;      // keep the sky empty behind the title
      var cly = ground - (250 + rnd(c, 10) * 150) * S * (o.only != null ? 0.9 : 1);
      bar(clx, cly, cw, 13 * S); bar(clx + cw * 0.22, cly - 12 * S, cw * 0.5, 13 * S);
    }
    function bar(x, y, w, h) { ctx.beginPath(); ctx.moveTo(x + h / 2, y); ctx.lineTo(x + w - h / 2, y); ctx.arc(x + w - h / 2, y + h / 2, h / 2, -Math.PI / 2, Math.PI / 2); ctx.lineTo(x + h / 2, y + h); ctx.arc(x + h / 2, y + h / 2, h / 2, Math.PI / 2, -Math.PI / 2); ctx.fill(); }

    /* mountains: every peak has a lit side, a side in the shade, and snow when it is high enough */
    function ridge(f, d, base, size, amp, lit, shade, snow, seed) {
      var off = cx - p * L * f, i0 = Math.floor(-off / d) - 2, i1 = Math.ceil((W - off) / d) + 2, P = [], i;
      for (i = i0; i <= i1; i++) {
        var X = i * d + (rnd(i, seed) - 0.5) * d * 0.5, u = X / (L * f), h = at(amp, u) * size;
        P.push({ x: X + off, u: u, y: base - h * (i & 1 ? 0.6 + 0.4 * rnd(i, seed + 1) : 0.16 + 0.24 * rnd(i, seed + 2)), top: !!(i & 1) });
      }
      for (i = 1; i < P.length - 1; i++) {
        var b = P[i], l = P[i - 1], n = P[i + 1];
        ctx.fillStyle = C(at(lit, b.u), f < 0.2 ? 0.9 : 1);
        poly([l.x - 1, base + 2, l.x - 1, l.y, b.x, b.y, n.x + 1, n.y, n.x + 1, base + 2]);
      }
      for (i = 1; i < P.length - 1; i++) {
        b = P[i]; l = P[i - 1]; n = P[i + 1];
        if (!b.top) continue;
        var hh = base - b.y;
        ctx.fillStyle = C(at(shade, b.u), f < 0.2 ? 0.9 : 1);
        poly([b.x, b.y, n.x + 1, n.y, n.x + 1, base + 2, b.x - d * 0.1, base + 2, b.x + d * 0.12, base - hh * 0.34, b.x - d * 0.1, base - hh * 0.56, b.x + d * 0.04, base - hh * 0.78]);
        var sn = at(SNOW, b.u) * snow * clamp((hh / size - 0.42) * 2.6, 0, 1);
        if (sn > 0.03) {
          var k = 0.62 * sn, lx = lerp(b.x, l.x, k), ly = lerp(b.y, l.y, k), nx = lerp(b.x, n.x, k), ny = lerp(b.y, n.y, k), low = Math.max(ly, ny), dip = hh * 0.11 * sn;
          ctx.fillStyle = C("#FFFFFF", 0.7);
          poly([b.x, b.y, lx, ly, lerp(lx, b.x, 0.3), low - dip * 0.4, lerp(lx, b.x, 0.55), low + dip, lerp(lx, b.x, 0.8), low - dip * 0.2, b.x, low + dip * 0.8, b.x + d * 0.03, lerp(b.y, low, 0.5)]);
          ctx.fillStyle = C("#C9CCF6", 0.8);
          poly([b.x, b.y, nx, ny, lerp(nx, b.x, 0.35), low - dip * 0.5, lerp(nx, b.x, 0.62), low + dip * 0.7, b.x, low + dip * 0.8, b.x + d * 0.03, lerp(b.y, low, 0.5)]);
        }
      }
    }
    // draws something standing at a stop, on a layer; units are design pixels with y = 0 on the ground
    function place(stop, f, dx, y, zoom, fn) {
      if (o.only != null && stop !== o.only) return;
      f *= 1.75;                                     // landmarks leave the picture before the next stop
      var x = cx + (stop - p) * L * f + dx * S;
      if (x < -900 * S * zoom || x > W + 900 * S * zoom) return;
      ctx.save(); ctx.translate(x, y); ctx.scale(S * zoom, S * zoom); fn(); ctx.restore();
    }

    var farBase = ground - 26 * S, midBase = ground - 10 * S;
    ridge(0.1, 118 * S, farBase, 330 * S, FAR_H, FAR_LIT, FAR_SH, 1, 3);

    /* the Atlantic, at the start of the road */
    var seaEnd = cx + (0.46 - p) * L * 0.75;
    if (seaEnd > 0 && o.only == null) {
      var seaTop = ground - 104 * S;
      ctx.fillStyle = C("#1C7FC4"); poly([-5, seaTop, seaEnd, seaTop, seaEnd + 150 * S, ground, -5, ground]);
      ctx.fillStyle = C("#7CC6EA");
      for (var w = 0; w < 26; w++) {
        var wy = seaTop + (8 + rnd(w, 21) * 80) * S, wl = (26 + rnd(w, 22) * 90) * S;
        var wx = rnd(w, 23) * (seaEnd + 200 * S) + Math.sin(time * 0.7 + w) * 9 * S;
        if (wx + wl < seaEnd - 10) bar(wx, wy, wl, 3.4 * S);
      }
    }

    ctx.fillStyle = C(at(MID_SH, p)); if (seaEnd < W) ctx.fillRect(Math.max(0, seaEnd + 60 * S), ground - 40 * S, W, 60 * S);
    ridge(0.24, 170 * S, midBase, 320 * S, MID_H, MID_LIT, MID_SH, 0.8, 11);

    /* ---- landmarks ---- */
    var glow = clamp((tod - 1.9) * 1.6, 0, 1), lamp = css([255, 205, 92], glow);
    var ochre = C("#D96B4B"), ochreD = C("#A9433C"), cream = C("#FBEBD8"), creamD = C("#D9B8A8");
    function crenels(x, y, w, n, h) { var s = w / (n * 2 - 1); for (var i = 0; i < n; i++) ctx.fillRect(x + i * 2 * s, y - h, s, h + 0.5); }

    place(0, 0.42, 150, ground, 1, function () {                    // Essaouira: ramparts and the harbour bastion
      ctx.fillStyle = C("#E8B07C"); ctx.fillRect(-60, -92, 560, 100); crenels(-60, -92, 560, 15, 15);
      ctx.fillStyle = C("#C98658"); ctx.fillRect(-60, -30, 560, 40);
      ctx.fillStyle = cream; [90, 170, 235, 330].forEach(function (x, i) { var h = 66 + rnd(i, 31) * 54; ctx.fillStyle = i % 2 ? cream : C("#FFFFFF"); ctx.fillRect(x, -92 - h, 74, h); ctx.fillStyle = C("#2430C6"); ctx.fillRect(x + 14, -92 - h + 20, 13, 21); ctx.fillRect(x + 44, -92 - h + 20, 13, 21); });
      ctx.fillStyle = C("#D98F5C"); ctx.fillRect(-160, -190, 124, 200); crenels(-160, -190, 124, 5, 17);
      ctx.fillStyle = C("#B0653F"); poly([-74, -190, -36, -190, -36, 10, -74, 10]);
      [[-160, -190], [-54, -190]].forEach(function (q) { ctx.fillStyle = C("#D98F5C"); ctx.fillRect(q[0], q[1] - 46, 22, 46); poly([q[0] - 3, q[1] - 46, q[0] + 11, q[1] - 66, q[0] + 25, q[1] - 46]); });
      ctx.fillStyle = C("#7A3D35"); arch(-116, 10, 34, 62);
      ctx.fillStyle = lamp; ctx.fillRect(-140, -150, 9, 16); ctx.fillRect(-104, -150, 9, 16);
    });
    place(0, 0.42, -330, ground, 1, function () { boat(0, -12, "#2430C6"); boat(110, -2, "#1C5FC0"); });
    function boat(x, y, col) {
      var b = Math.sin(time * 1.1 + x) * 3; ctx.fillStyle = C(col); poly([x - 52, y - 24 + b, x + 60, y - 32 + b, x + 40, y + 6 + b, x - 36, y + 6 + b]);
      ctx.fillStyle = C("#FFC21A"); poly([x - 52, y - 24 + b, x + 60, y - 32 + b, x + 57, y - 26 + b, x - 49, y - 18 + b]);
      ctx.fillStyle = C("#5A2E3A"); ctx.fillRect(x - 2, y - 84 + b, 4, 56);
    }
    function arch(x, y, w, h) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - h + w / 2); ctx.arc(x + w / 2, y - h + w / 2, w / 2, Math.PI, 0); ctx.lineTo(x + w, y); ctx.fill(); }

    place(1, 0.5, o.mark, ground, o.zoom, function () {                   // Marrakech: Koutoubia above the medina
      var i;
      ctx.fillStyle = C("#C9593F");                                                    // rooftops
      for (i = 0; i < 12; i++) { var rx = -640 + i * 88, rh = 46 + rnd(i, 41) * 48; ctx.fillStyle = i % 3 ? C("#E07D5F") : C("#CF634A"); ctx.fillRect(rx, -rh, 90, rh + 6); ctx.fillStyle = i % 2 ? ochreD : lamp; if (i % 2 || glow > 0.05) { ctx.fillRect(rx + 22, -rh + 14, 9, 14); ctx.fillRect(rx + 52, -rh + 14, 9, 14); } }
      // the minaret: 5 times as high as it is wide, a lantern tower and three golden balls
      ctx.fillStyle = ochre; ctx.fillRect(-46, -388, 92, 394);
      ctx.fillStyle = ochreD; ctx.fillRect(14, -388, 32, 394);
      ctx.fillStyle = C("#1E9C93"); ctx.fillRect(-46, -384, 92, 13);
      ctx.fillStyle = ochre; crenels(-46, -388, 92, 6, 15);
      ctx.fillStyle = C("#8E3336");
      [[-31, -326], [3, -326]].forEach(function (q) { arch(q[0], q[1] + 24, 26, 40); });
      ctx.fillStyle = C("#8E3336"); arch(-13, -218, 26, 48); arch(-27, -128, 18, 38); arch(9, -128, 18, 38); ctx.fillRect(-6, -76, 12, 26);
      ctx.fillStyle = C("#F0A078"); for (i = 0; i < 6; i++) { ctx.fillRect(-42 + i * 15, -362, 8, 8); }
      ctx.fillStyle = lamp; arch(-9, -219, 18, 40); arch(-27, -303, 18, 34); arch(7, -303, 18, 34);
      ctx.fillStyle = ochre; ctx.fillRect(-22, -458, 44, 71); ctx.fillStyle = ochreD; ctx.fillRect(7, -458, 15, 71);
      ctx.fillStyle = ochre; crenels(-22, -458, 44, 4, 10);
      ctx.fillStyle = C("#8E3336"); arch(-8, -402, 16, 34); ctx.fillStyle = lamp; arch(-6, -403, 12, 28);
      ctx.fillStyle = C("#E58E72"); ctx.beginPath(); ctx.arc(0, -466, 17, Math.PI, 0); ctx.fill();
      ctx.fillStyle = C("#FFC21A", 0.5); [[-490, 7], [-505, 5.5], [-517, 4]].forEach(function (q) { ctx.beginPath(); ctx.arc(0, q[0], q[1], 0, 7); ctx.fill(); }); ctx.fillRect(-1.2, -530, 2.4, 40);
    });
    place(1, 0.62, 0, ground + 4 * S, 1, function () {                  // city wall in front, with its gate
      ctx.fillStyle = C("#E8866A"); ctx.fillRect(-1050, -56, 2100, 62); crenels(-1050, -56, 2100, 60, 11);
      ctx.fillStyle = C("#C55A48"); for (var i = 0; i < 9; i++) { ctx.fillRect(-1010 + i * 244, -82, 52, 88); crenels(-1010 + i * 244, -82, 52, 4, 10); }
    });

    place(3, 0.5, o.mark * 0.55, ground, 1.15, function () {                 // Ait Ben Haddou: the ksar climbing its hill
      ctx.fillStyle = C("#C4502F"); poly([-560, 6, -330, -96, -150, -205, 0, -296, 96, -286, 240, -170, 430, -70, 580, 6]);
      ctx.fillStyle = C("#9C3730"); poly([96, -286, 240, -170, 430, -70, 580, 6, 120, 6, 160, -110, 70, -200]);
      ctx.fillStyle = C("#D97A4E"); ctx.fillRect(4, -342, 58, 58); crenels(4, -342, 58, 4, 9);
      var T = [[-250, -96, 60, 74], [-170, -146, 56, 78], [-92, -190, 54, 74], [60, -186, 56, 74], [150, -130, 58, 72], [-330, -40, 66, 92], [-236, -34, 62, 108], [-150, -62, 60, 104], [-64, -92, 66, 112], [30, -80, 60, 112], [118, -48, 66, 104], [212, -30, 60, 92], [-420, 6, 74, 86], [-318, 6, 66, 104], [-226, 6, 72, 92], [-128, 6, 62, 118], [-40, 6, 78, 104], [66, 6, 66, 122], [160, 6, 74, 96], [262, 6, 62, 100], [350, 6, 78, 76]];
      T.forEach(function (t, i) {
        var x = t[0], y = t[1], w2 = t[2], h = t[3], tp = 5;
        ctx.fillStyle = C(i % 3 === 0 ? "#EE9A66" : i % 3 === 1 ? "#E28653" : "#D97546"); poly([x, y, x + tp, y - h, x + w2 - tp, y - h, x + w2, y]);
        ctx.fillStyle = C("#A8452F"); poly([x + w2 * 0.7, y, x + w2 * 0.7, y - h, x + w2 - tp, y - h, x + w2, y]);
        ctx.fillStyle = C(i % 3 === 0 ? "#EE9A66" : "#E28653"); crenels(x + tp, y - h, w2 - 2 * tp, 4, 8);
        ctx.fillStyle = glow > 0.3 && i % 2 ? lamp : C("#7A2A2C"); ctx.fillRect(x + 15, y - h + 22, 7, 13); ctx.fillRect(x + 29, y - h + 22, 7, 13); if (h > 95) ctx.fillRect(x + 21, y - h + 52, 9, 16);
      });
    });

    /* Merzouga: great dunes, one side in the sun, one in the shade */
    function dune(stop, f, dx, w2, h, lit, sh) {
      place(stop, f, dx, ground + 6 * S, 1, function () {
        ctx.fillStyle = C(lit); ctx.beginPath(); ctx.moveTo(-w2, 0); ctx.bezierCurveTo(-w2 * 0.5, -h * 0.1, -w2 * 0.28, -h * 0.82, 0, -h); ctx.bezierCurveTo(w2 * 0.2, -h * 0.72, w2 * 0.45, -h * 0.2, w2 * 1.1, 0); ctx.fill();
        ctx.fillStyle = C(sh); ctx.beginPath(); ctx.moveTo(0, -h); ctx.bezierCurveTo(w2 * 0.2, -h * 0.72, w2 * 0.45, -h * 0.2, w2 * 1.1, 0); ctx.lineTo(-w2 * 0.12, 0); ctx.bezierCurveTo(w2 * 0.2, -h * 0.24, -w2 * 0.16, -h * 0.5, 0, -h); ctx.fill();
      });
    }
    dune(4, 0.5, 330, 620, 330, "#FBA444", "#CB5B2B"); dune(4, 0.5, -420, 560, 250, "#F9B257", "#D66B30");
    dune(4, 0.56, 720, 560, 230, "#FFB94F", "#DB7030"); dune(4, 0.56, -40, 520, 190, "#FFC265", "#E07B35"); dune(4, 0.56, -900, 560, 210, "#FFB94F", "#DB7030");

    /* the plain between the landmarks and the road */
    var off = cx - p * L;
    function roadY(x) {                                                 // height of the road under a screen position
      var X = x - off, u = X / L, hill = 1 + 2.1 * Math.exp(-Math.pow((u - 2) * 2.4, 2));
      return ground + (34 + Math.sin(X / (300 * S)) * 5 * hill + Math.sin(X / (131 * S) + 2) * 2.4 * hill) * S;
    }
    function strip(col, up, step) {
      ctx.fillStyle = "x"; ctx.beginPath(); ctx.moveTo(-5, H + 5);
      for (var x = -5; x <= W + step; x += step) ctx.lineTo(x, roadY(x) + up * S);
      ctx.lineTo(W + step, H + 5); ctx.closePath(); ctx.fillStyle = col; ctx.fill();
    }
    ctx.fillStyle = C(at(NEAR, p)); ctx.beginPath(); ctx.moveTo(-5, H);
    for (var gx = -5; gx <= W + 24; gx += 24) ctx.lineTo(gx, ground - (4 + 7 * Math.sin((gx - off * 0.8) / (210 * S))) * S);
    ctx.lineTo(W + 24, H); ctx.fill();

    /* palms, trees and bushes along the way */
    var every = 190 * S, fPl = 0.86, poff = cx - p * L * fPl, j0 = Math.floor(-poff / every) - 1, j1 = Math.ceil((W - poff) / every) + 1;
    for (var j = j0; j <= j1; j++) {
      var jX = (j + rnd(j, 51) * 0.7) * every, ju = jX / (L * fPl), kind = rnd(j, 52), jx = jX + poff, jy = ground + (2 + rnd(j, 53) * 12) * S, z = (0.7 + rnd(j, 54) * 0.55) * S;
      if (Math.abs(ju - 1) < 0.16 && Math.abs(jx - cx - o.mark * S) < 90 * S) continue;
      ctx.save(); ctx.translate(jx, jy); ctx.scale(z, z);
      if (o.clear && jx < W * 0.4) bush("#3E8F63");
      else if (ju < 0.6) kind > 0.45 ? tree("#4E8A4A", "#2F6B45") : bush("#6C9A52");
      else if (ju < 1.5) kind > 0.32 ? palm(j) : bush("#3E8F63");
      else if (ju < 2.55) kind > 0.35 ? pine() : bush("#5A7A5A");
      else if (ju < 3.5) kind > 0.55 ? palm(j) : bush("#8A7A3E");
      else if (kind > 0.8) bush("#A8783A");
      ctx.restore();
    }
    function palm(n) {
      var sway = Math.sin(time * 0.9 + n) * 3, h = 128 + rnd(n, 55) * 60;
      ctx.fillStyle = C("#7A3D3A"); poly([-6, 0, -3 + sway * 0.6, -h, 4 + sway * 0.6, -h, 7, 0]);
      for (var i = 0; i < 9; i++) {
        var a = Math.PI + (i / 8) * Math.PI + Math.sin(time * 1.2 + i + n) * 0.03, l = 62 + (i % 2) * 12, ex = Math.cos(a) * l, ey = Math.sin(a) * l * 0.62;
        ctx.fillStyle = C(i % 2 ? "#0F7A5C" : "#0A5F50"); ctx.beginPath(); ctx.moveTo(sway, -h);
        ctx.quadraticCurveTo(sway + ex * 0.55, -h + ey - 22, sway + ex, -h + ey + 24); ctx.quadraticCurveTo(sway + ex * 0.45, -h + ey + 2, sway, -h + 7); ctx.fill();
      }
      ctx.fillStyle = C("#E8842F"); ctx.beginPath(); ctx.arc(sway - 7, -h + 10, 6, 0, 7); ctx.arc(sway + 8, -h + 11, 6, 0, 7); ctx.fill();
    }
    function pine() { ctx.fillStyle = C("#5A2E3A"); ctx.fillRect(-4, -20, 8, 22); [0, 1, 2].forEach(function (i) { ctx.fillStyle = C("#1C6B5A"); poly([-36 + i * 8, -16 - i * 30, 0, -72 - i * 30, 36 - i * 8, -16 - i * 30]); ctx.fillStyle = C("#0F4A48"); poly([0, -72 - i * 30, 36 - i * 8, -16 - i * 30, 6, -16 - i * 30]); }); }
    function tree(a, b) { ctx.fillStyle = C("#6A3A34"); poly([-5, 0, -8, -44, 6, -44, 6, 0]); ctx.fillStyle = C(a); ctx.beginPath(); ctx.ellipse(0, -62, 56, 26, 0, 0, 7); ctx.fill(); ctx.fillStyle = C(b); ctx.beginPath(); ctx.ellipse(14, -54, 40, 17, 0, 0, 7); ctx.fill(); }
    function bush(a) { ctx.fillStyle = C(a); ctx.beginPath(); ctx.arc(-13, 0, 13, Math.PI, 0); ctx.arc(8, 0, 19, Math.PI, 0); ctx.arc(28, 0, 11, Math.PI, 0); ctx.fill(); }

    place(4, 0.8, 250, ground + 8 * S, 1, function () {                  // camels
      for (var i = 0; i < 4; i++) camel(i * 118, i * 1.7, i);
    });
    function camel(x, ph, n) {
      var s = Math.sin(time * 1.6 + ph) * (o.moving ? 1 : 0.25); ctx.fillStyle = C("#5B2A3C");
      [[-30, s], [-21, -s], [19, -s], [28, s]].forEach(function (l) { poly([x + l[0] - 4, -42, x + l[0] + 4, -42, x + l[0] + 2 + l[1] * 7, 0, x + l[0] - 3 + l[1] * 7, 0]); });
      ctx.beginPath(); ctx.moveTo(x - 42, -44); ctx.bezierCurveTo(x - 46, -66, x - 24, -70, x - 14, -78); ctx.bezierCurveTo(x - 4, -98, x + 8, -96, x + 14, -76); ctx.bezierCurveTo(x + 30, -70, x + 38, -64, x + 44, -56); ctx.bezierCurveTo(x + 58, -60, x + 58, -82, x + 60, -98); ctx.lineTo(x + 84, -96); ctx.lineTo(x + 84, -88); ctx.lineTo(x + 70, -85); ctx.bezierCurveTo(x + 70, -60, x + 58, -38, x + 36, -38); ctx.lineTo(x - 38, -38); ctx.fill();
      ctx.fillStyle = C(["#FFC21A", "#2430C6", "#F6A9BC", "#0A6F60"][n % 4], 0.8); poly([x - 20, -70, x - 4, -90, x + 10, -90, x + 24, -70, x + 20, -50, x - 16, -50]);
    }
    place(4, 0.8, -330, ground + 8 * S, 1, function () {                 // desert camp
      [[0, 1], [150, 0.8]].forEach(function (q, i) {
        ctx.save(); ctx.translate(q[0], 0); ctx.scale(q[1], q[1]);
        ctx.fillStyle = C(i ? "#FBEBD8" : "#FFFFFF"); poly([-80, 0, -66, -46, 0, -92, 66, -46, 80, 0]); ctx.fillStyle = C("#E2553B"); poly([-66, -46, 0, -92, 66, -46, 70, -34, -70, -34]);
        ctx.fillStyle = glow > 0.2 ? css([255, 205, 92]) : C("#8E3336"); poly([-18, 0, 0, -34, 18, 0]); ctx.restore();
      });
    });

    /* the road */
    var asphalt = C("#3A3560"), step = 14;
    strip(C(at(VERGE, p)), -7, step); strip(asphalt, 0, step); strip(C(at(NEAR, p)), 54, step);
    ctx.strokeStyle = C("#FFF3D6", 0.7); ctx.lineWidth = 3.4 * S; var dash = 74 * S, m0 = Math.floor(-off / dash) - 1;
    ctx.beginPath(); for (var m = m0; m * dash + off < W + dash; m++) { var dx0 = m * dash + off; ctx.moveTo(dx0, roadY(dx0) + 27 * S); ctx.lineTo(dx0 + dash * 0.52, roadY(dx0 + dash * 0.52) + 27 * S); } ctx.stroke();

    /* kilometre stones */
    var sp = L / 4, q0 = Math.floor(-off / sp) - 1;
    for (var q = q0; q * sp + off < W + sp; q++) {
      var bx = q * sp + off + sp * 0.36, by = roadY(bx) - 3 * S; ctx.save(); ctx.translate(bx, by); ctx.scale(S, S);
      ctx.fillStyle = C("#FFFFFF"); arch(-13, 0, 26, 42); ctx.fillStyle = C("#FFC21A"); ctx.beginPath(); ctx.arc(0, -29, 13, Math.PI, 0); ctx.lineTo(13, -23); ctx.lineTo(-13, -23); ctx.fill(); ctx.fillStyle = C("#14153A"); ctx.fillRect(-7, -16, 14, 2.6); ctx.fillRect(-5, -11, 10, 2.6); ctx.restore();
    }

    /* the van */
    var vx = W * o.carX, y1 = roadY(vx - 46 * S), y2 = roadY(vx + 46 * S), bob = o.moving ? Math.sin(time * 17) * 0.9 : 0;
    ctx.save(); ctx.translate(vx, (y1 + y2) / 2 + 24 * S); ctx.rotate(Math.atan2(y2 - y1, 92 * S)); ctx.scale(S * o.car, S * o.car);
    ctx.fillStyle = css([10, 11, 46], 0.28); ctx.beginPath(); ctx.ellipse(0, 1, 92, 6, 0, 0, 7); ctx.fill();
    if (glow > 0.05) { var beam = ctx.createLinearGradient(84, 0, 440, 0); beam.addColorStop(0, css([255, 226, 140], 0.75 * glow)); beam.addColorStop(1, css([255, 226, 140], 0)); ctx.fillStyle = beam; poly([88, -31, 440, -74, 440, 22, 88, -24]); }
    ctx.translate(0, bob); tk *= 0.62;
    ctx.fillStyle = C("#7A3D3A"); ctx.fillRect(-58, -91, 34, 14); ctx.fillStyle = C("#2430C6"); ctx.fillRect(-20, -96, 28, 19); ctx.fillStyle = C("#E2553B"); ctx.fillRect(12, -88, 24, 11);
    ctx.fillStyle = C("#14153A"); ctx.fillRect(-68, -79, 116, 3.4);
    ctx.fillStyle = C("#FFC21A", 0.75); ctx.beginPath(); ctx.moveTo(-86, -14); ctx.lineTo(-88, -62); ctx.quadraticCurveTo(-87, -75, -74, -75); ctx.lineTo(40, -75); ctx.quadraticCurveTo(50, -75, 57, -65); ctx.lineTo(70, -45); ctx.lineTo(85, -39); ctx.quadraticCurveTo(91, -36, 91, -28); ctx.lineTo(91, -14); ctx.closePath(); ctx.fill();
    ctx.fillStyle = C("#FFFFFF", 0.75); poly([-87, -40, 74, -40, 88, -36, 91, -31, -86.5, -31]);
    ctx.fillStyle = glow > 0.3 ? css([255, 226, 140]) : C("#21276F"); poly([-78, -67, -46, -67, -46, -46, -78, -46]); poly([-41, -67, -9, -67, -9, -46, -41, -46]); poly([-4, -67, 24, -67, 24, -46, -4, -46]); poly([29, -67, 42, -67, 50, -62, 61, -46, 29, -46]);
    ctx.fillStyle = C("#B9801A"); ctx.fillRect(-8, -28, 1.8, 14); ctx.fillRect(26, -44, 1.8, 30); ctx.fillRect(9, -27, 9, 2.6);
    ctx.fillStyle = C("#14153A"); ctx.fillRect(-90, -17, 183, 6); ctx.fillStyle = glow > 0.1 ? "#FFF6DC" : C("#FFF6DC"); ctx.fillRect(85, -33, 6, 9); ctx.fillStyle = C("#E2553B", 0.4); ctx.fillRect(-88.5, -42, 5, 12);
    ctx.translate(0, -bob);
    [-54, 56].forEach(function (wx) {
      ctx.fillStyle = C("#14153A"); ctx.beginPath(); ctx.arc(wx, -13, 16, 0, 7); ctx.fill(); ctx.fillStyle = C("#D9DAF0"); ctx.beginPath(); ctx.arc(wx, -13, 8.5, 0, 7); ctx.fill();
      ctx.save(); ctx.translate(wx, -13); ctx.rotate(p * L / (16 * S)); ctx.fillStyle = C("#14153A"); ctx.fillRect(-7.5, -1.4, 15, 2.8); ctx.fillRect(-1.4, -7.5, 2.8, 15); ctx.restore();
    });
    ctx.restore();

    /* gulls near the ocean, storks over the medina */
    if (p < 1.6 && night < 0.5) {
      ctx.strokeStyle = C("#FFFFFF", 0.6); ctx.lineWidth = 3 * S; ctx.lineCap = "round";
      for (var g = 0; g < 6; g++) {
        var gx2 = W * o.gulls + ((rnd(g, 71) * W + time * (13 + g * 2) * S - p * L * 0.2) % (W + 80) + W + 80) % (W + 80), gy = ground - (265 + rnd(g, 72) * 150) * S + Math.sin(time + g) * 8 * S, fl = Math.sin(time * 5 + g * 2) * 6 * S;
        ctx.beginPath(); ctx.moveTo(gx2 - 13 * S, gy - fl); ctx.quadraticCurveTo(gx2 - 4 * S, gy - 4 * S, gx2, gy); ctx.quadraticCurveTo(gx2 + 4 * S, gy - 4 * S, gx2 + 13 * S, gy - fl); ctx.stroke();
      }
    }
  }

  /* =========================================================
     A canvas that keeps itself sharp and only works when visible
     ========================================================= */
  function Stage(canvas, frame) {
    var ctx = canvas.getContext("2d", { alpha: false }), W = 0, H = 0, on = false, raf = 0, last = 0, self = this;
    function size() {
      W = canvas.clientWidth; H = canvas.clientHeight;
      // never more than ~3 million dots: big screens stay smooth
      var d = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3e6 / Math.max(W * H, 1)));
      d = Math.max(d, 0.75);
      canvas.width = Math.round(W * d); canvas.height = Math.round(H * d); ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    }
    function draw(ts) { if (W && H) frame(ctx, W, H, (ts || 0) / 1000, Math.min(0.05, (ts - last) / 1000 || 0)); last = ts; }
    function loop(ts) { raf = 0; if (!on) return; if (ts - last > 15) draw(ts); raf = requestAnimationFrame(loop); }
    this.draw = function () { if (!raf) requestAnimationFrame(function (ts) { draw(calm.matches ? 4000 : ts); }); };
    this.size = function () { size(); self.draw(); };
    var ro = new ResizeObserver(self.size); ro.observe(canvas);
    var io = new IntersectionObserver(function (e) {
      on = e[e.length - 1].isIntersecting && !calm.matches && !document.hidden;
      if (on && !raf) raf = requestAnimationFrame(loop);
    }); io.observe(canvas);
    var vis = function () { if (!document.hidden) { io.unobserve(canvas); io.observe(canvas); } else on = false; };
    document.addEventListener("visibilitychange", vis);
    this.stop = function () { on = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener("visibilitychange", vis); };
    size();
  }

  function isNight() { return document.documentElement.getAttribute("data-theme") === "dark"; }
  var stages = [], arrived = false, onScroll = null;

  /* ---------- hero: the van arrives in Marrakech ---------- */
  function hero(canvas) {
    var box = canvas.closest(".hero"), form = box.querySelector(".quote-card"), t0 = 0, tod = isNight() ? 3 : 1, still = calm.matches || arrived, mx = 0, sm = 0;
    arrived = true;
    var s = new Stage(canvas, function (ctx, W, H, time, dt) {
      if (!t0) t0 = time;
      var k = still ? 1 : clamp((time - t0) / 3.4, 0, 1), e = 1 - Math.pow(1 - k, 3);
      var goal = isNight() ? 3 : 1; tod = calm.matches ? goal : tod + clamp(goal - tod, -dt * 1.25, dt * 1.25);
      sm += (mx - sm) * Math.min(1, dt * 4);
      var small = W < 760, scale = small ? clamp(H / 1100, 0.52, 0.66) : clamp(Math.min(W / 1440, H / 860), 0.62, 1.3);
      var away = clamp(window.scrollY / Math.max(H, 1), 0, 1);
      var low = canvas.getBoundingClientRect().bottom - (form && form.offsetHeight ? form.getBoundingClientRect().top : canvas.getBoundingClientRect().bottom);   // how much the form covers
      paint(ctx, W, H, {
        p: lerp(0.62, 1, e) + sm * 0.012 + away * 0.22, tod: tod, time: time, scale: scale, ground: H - (form ? clamp(low, 0, H * 0.6) : 0) - 92 * scale, only: 1, sun: small ? 0.66 : 1, zoom: small ? 0.78 : 1, gulls: small ? 0.3 : 0.56, clear: !small,
        cx: W * 0.5, mark: small ? 40 : 372, sunX: small ? 0.84 : 0.9, carX: lerp(small ? 0.1 : 0.2, small ? 0.3 : 0.42, e) + away * 0.1, car: small ? 0.85 : 1, moving: k < 0.98 || away > 0.01
      });
    });
    if (!calm.matches && matchMedia("(hover: hover)").matches) box.addEventListener("pointermove", function (ev) { mx = ev.clientX / innerWidth - 0.5; }, { passive: true });
    if (form) { var fr = new ResizeObserver(s.draw); fr.observe(form); }
    return s;
  }

  /* ---------- road section: scrolling is driving ---------- */
  var DAY = [0.1, 0.75, 1.25, 1.95, 2.42];      // hour of the day at each stop
  function road(sec) {
    var canvas = sec.querySelector("canvas"), track = sec.querySelector(".road-track"), stops = [].slice.call(sec.querySelectorAll(".road-stop")), btns = [].slice.call(sec.querySelectorAll(".road-nav button")), dot = sec.querySelector(".road-dot"), line = sec.querySelector(".road-line");
    var n = stops.length - 1, p = 0, want = 0, now = -1, speed = 0, len = line ? line.getTotalLength() : 0;
    sec.classList.add("is-live"); sec.classList.toggle("is-still", calm.matches);   // still: no scrolling scene, the buttons change the stop
    // each stop holds for a moment, then the drive to the next one
    function hold(x) { var i = Math.min(Math.floor(x), n - 1), k = x - i; return x >= n ? n : i + smooth((k - 0.22) / 0.56); }
    function read() {
      here();
      if (calm.matches) return;
      var r = track.getBoundingClientRect(), span = r.height - innerHeight;
      want = hold(clamp(-r.top / Math.max(span, 1), 0, 1) * n);
    }
    function here() { var r = track.getBoundingClientRect(); document.documentElement.classList.toggle("on-road", !calm.matches && r.top < innerHeight * 0.4 && r.bottom > innerHeight * 0.7); }
    function mark(i) {
      if (i === now) return; now = i;
      stops.forEach(function (el, j) { el.classList.toggle("is-on", j === i); });
      btns.forEach(function (b, j) { j === i ? b.setAttribute("aria-current", "step") : b.removeAttribute("aria-current"); });
    }
    // height of the profile at each point, read once from the drawn line
    var prof = []; if (line) for (var z = 0; z <= 240; z++) { var q = line.getPointAtLength(len * z / 240); prof.push([q.x, q.y]); }
    function pin() {
      if (!prof.length) return;
      var x = 100 + 800 * clamp(p / n, 0, 1), i = 1; while (i < prof.length - 1 && prof[i][0] < x) i++;
      var a = prof[i - 1], b = prof[i], y = lerp(a[1], b[1], clamp((x - a[0]) / Math.max(b[0] - a[0], 0.01), 0, 1));
      dot.style.setProperty("--x", x / 10 + "%"); dot.style.setProperty("--y", y / 84);
    }
    var s = new Stage(canvas, function (ctx, W, H, time, dt) {
      var old = p; p += (want - p) * (calm.matches ? 1 : Math.min(1, dt * 7)); speed = Math.abs(p - old);
      var small = W < 760, scale = small ? clamp(H / 1050, 0.5, 0.72) : clamp(Math.min(W / 1440, H / 800), 0.62, 1.35);
      mark(Math.round(p)); pin();
      paint(ctx, W, H, { p: p, sun: small ? 0.8 : 1, zoom: small ? 0.8 : 1.12, gulls: 0, tod: at(DAY, p), time: time, scale: scale, ground: small ? H - 78 * scale : H - 104 * scale, cx: W * (small ? 0.5 : 0.56), mark: small ? 40 : 200, sunX: small ? 0.76 : 0.86, carX: small ? 0.34 : 0.4, car: small ? 0.9 : 1.05, moving: speed > 0.0004 });
    });
    btns.forEach(function (b, i) {
      b.addEventListener("click", function () {
        if (calm.matches) { want = i; s.draw(); return; }
        var r = track.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + (r.height - innerHeight) * i / n, behavior: "smooth" });
      });
    });
    onScroll = read; read(); p = want; mark(Math.round(p)); pin();
    return s;
  }

  function init() {
    stages.forEach(function (s) { s.stop(); }); stages = []; onScroll = null;
    if (!window.ResizeObserver || !window.IntersectionObserver) return;
    var h = document.querySelector(".hero-scene"), r = document.getElementById("road");
    if (h) stages.push(hero(h));
    if (r) stages.push(road(r));
  }
  window.addEventListener("scroll", function () { if (onScroll) onScroll(); }, { passive: true });
  window.addEventListener("resize", function () { if (onScroll) onScroll(); });
  document.addEventListener("mo:render", init);       // sent by app.js after each (re)render
  new MutationObserver(function () { if (calm.matches) stages.forEach(function (s) { s.draw(); }); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  if (calm.addEventListener) calm.addEventListener("change", init);
})();
