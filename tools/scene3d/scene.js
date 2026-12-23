// The 3D model of Morocco on the home page: a turning disc with Marrakech in the middle, the Atlas behind,
// the desert on the right, the ocean on the left, and the van driving round. Drag to turn it.
// Built into js/scene3d.js by: node tools/scene3d/build.mjs
import * as THREE from "three";
import * as MO from "./models.js";
const { C, Kit } = MO, TAU = Math.PI * 2, ROAD = 7.15, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }, lerp = (a, b, t) => a + (b - a) * t;
const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
const hash = (x, z) => { const n = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return n - Math.floor(n); };
const noise = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = smooth(0, 1, x - i), v = smooth(0, 1, z - j); return lerp(lerp(hash(i, j), hash(i + 1, j), u), lerp(hash(i, j + 1), hash(i + 1, j + 1), u), v); };

// how much of each region at a point: city in front (+z), Atlas behind, desert right (+x), ocean left
function region(x, z) {
  const r = Math.hypot(x, z) || 1e-6, c = x / r, s = z / r, mid = 1 - smooth(1.6, 3.2, r);
  const p = (v) => Math.max(0, v) ** 2;
  return { city: lerp(p(s), 1, mid), atlas: p(-s) * (1 - mid), desert: p(c) * (1 - mid), sea: p(-c) * (1 - mid), r };
}
const PEAKS = [[-1.9, -4.3, 3, 2.5], [.35, -4.7, 4, 2.7], [2.2, -4.6, 2.5, 2], [-3.4, -3.3, 1.7, 1.7], [-.9, -3, 1.6, 1.6], [-3.1, -8.5, 1.5, 1.5], [3.3, -8.3, 1.4, 1.5]];
function peaks(x, z) {
  let m = 0; for (const [px, pz, h, w] of PEAKS) { const d = Math.hypot(x - px, z - pz), t = Math.atan2(z - pz, x - px); m = Math.max(m, h * Math.pow(Math.max(0, 1 - d / (w * (1 + .13 * Math.sin(t * 5 + px * 3)))), 1.12)); }
  return m;
}
function height(x, z) {
  const g = region(x, z), off = smooth(.55, 1.7, Math.abs(g.r - ROAD)), edge = smooth(10, 8.8, g.r), a = smooth(.3, .85, g.atlas);
  
  let h = .12 + a * .62 * smooth(2.5, 6.2, g.r);
  h += off * (peaks(x, z) + a * noise(x * 1.7, z * 1.7) * .22);
  const d = smooth(.3, .8, g.desert), w = x * .5 + z * 1.05 + Math.sin(x * .7) * .55 + 1.1, saw = (w / 2.9 % 1 + 1) % 1;
  h += off * d * (saw < .64 ? smooth(0, .64, saw) : smooth(1, .64, saw)) * .8 * lerp(.55, 1, edge);
  h += off * (1 - a) * (1 - d) * noise(x * .9, z * .9) * .1;
  const sea = smooth(.3, .55, g.sea) * smooth(ROAD + .55, ROAD + 1.15, g.r + noise(z * 1.3, 4) * .3);
  return lerp(h, -.75, sea);
}
function terrain(mats) {
  const R = 68, S = 168, pos = [], col = [], tri = [], c = new THREE.Color(), P = (i, j) => { const r = i / R * 10, a = (j + (i % 2) * .5) / S * TAU; return [Math.cos(a) * r, Math.sin(a) * r]; };
  const pick = (x, y, z, slope) => {
    const g = region(x, z), n = noise(x * 2.3, z * 2.3), road = Math.abs(g.r - ROAD);
    if (road < .43) return Math.abs(road - .39) < .045 ? "#F3E3C6" : C.road;
    if (y < -.02) return n > .5 ? "#F6D79C" : "#EFC684";
    if (g.atlas > .42) return y > 2.35 + n * .5 ? C.snow : y > 1.55 + n * .4 ? (slope > .5 ? C.rock : "#B98468") : y > 1.1 ? C.rockDark : n > .5 ? "#C98F5C" : "#D9A56C";
    if (g.desert > .4 - n * .06) return slope > .17 ? C.sandDark : n > .5 ? C.sand : C.sandLight;
    if (g.sea > .5) return y < .2 && g.r > ROAD ? "#F6D79C" : n > .62 ? "#E0B27E" : "#EDC692";
    return g.r < ROAD - .4 && g.city > .5 ? (n > .5 ? "#EDBE94" : "#E8B284") : n > .5 ? "#E9BD88" : "#F0CB9A";
  };
  const v = (p) => [p[0], height(p[0], p[1]), p[1]];
  const push = (a, b, d) => { const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]], l = Math.hypot(...n) || 1;
    if (n[1] < 0) [b, d] = [d, b];
    c.set(pick((a[0] + b[0] + d[0]) / 3, (a[1] + b[1] + d[1]) / 3, (a[2] + b[2] + d[2]) / 3, 1 - Math.abs(n[1]) / l));
    for (const q of [a, b, d]) { pos.push(...q); col.push(c.r, c.g, c.b); } };
  for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) {
    const a = v(P(i, j)), b = v(P(i, j + 1)), d = v(P(i + 1, j)), e = v(P(i + 1, j + 1));
    if (i % 2) { push(a, d, e); push(a, e, b); if (!i) continue; } else { push(a, d, b); push(b, d, e); }
  }
  const wall = (a, b, y0, y1, r0, r1, color) => { c.set(color); const q = (p, y, r) => [p[0] * r, y, p[1] * r]; for (const t of [q(a, y0(a), r0), q(b, y0(b), r0), q(b, y1, r1), q(a, y0(a), r0), q(b, y1, r1), q(a, y1, r1)]) { pos.push(...t); col.push(c.r, c.g, c.b); } };
  for (let j = 0; j < S; j++) { const a = P(R, j), b = P(R, j + 1), h = (p) => height(p[0], p[1]);
    wall(a, b, h, -1, 1, 1, C.clay); wall(a, b, () => -1, -1.4, 1, .97, C.clayDark); wall(a, b, () => -1.4, -1.75, .97, .88, "#7A3F3C"); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3)); geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mats.ground); m.receiveShadow = m.castShadow = true; return m;
}
function water(mats) {
  const g = new THREE.Group(), s = new THREE.Shape(), a0 = 2.12, a1 = TAU - 2.12;
  s.moveTo(Math.cos(a0) * 7.2, Math.sin(a0) * 7.2); s.absarc(0, 0, 9.98, a0, a1, false); s.lineTo(Math.cos(a1) * 7.2, Math.sin(a1) * 7.2); s.absarc(0, 0, 7.2, a1, a0, true);
  const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .75, bevelEnabled: false, curveSegments: 60 }), mats.water); m.rotation.x = Math.PI / 2; m.position.y = -.03; m.receiveShadow = true; g.add(m); return g;
}
function world(mats) {
  const root = new THREE.Group(), k = new Kit(), on = (x, z, ry, s, fn, dy = 0) => k.at(x, height(x, z) + dy, z, ry, s, fn);
  root.add(terrain(mats), water(mats));
  on(0, .9, 0, .92, MO.koutoubia, -.05);
  // the medina: houses around the minaret, a gate and ramparts towards the road
  const spots = [[-1.5, .2], [1.5, .4], [-2.2, 1.5], [2.3, 1.5], [-1.25, -.9], [1.2, -.8], [-2.7, .3], [2.7, .1], [-3.2, 2.2], [3.2, 2.3], [-1.5, 2.6], [1.65, 2.75], [0, -1.6], [-2.4, 3.3], [2.6, 3.5]];
  const walls = [C.clay, C.clayLight, "#E38D63", C.clayDark, "#F0B08A"];
  spots.forEach(([x, z], i) => on(x, z, (rnd() - .5) * .3, 1, (f) => MO.house(f, .62 + rnd() * .34, .5 + rnd() * .75, .6 + rnd() * .25, walls[i % 5], { door: [C.blue, C.green, C.wood][i % 3] }), -.03));
  on(0, 5.35, 0, 1, MO.gate, -.03);
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const a = Math.PI / 2 + s * (.2 + i * .135), x = Math.cos(a) * 5.45, z = Math.sin(a) * 5.45; on(x, z, Math.PI / 2 - a, 1, (f) => { f.box(C.clay, 0, 0, 0, .78, .56, .2); for (let j = 0; j < 4; j++) f.box(C.clayLight, -.28 + j * .19, .56, 0, .1, .1, .18); if (i % 2) f.box(C.clayDark, .36, 0, 0, .3, .82, .32); }, -.03); }
  [[-.95, 3.7, C.red, C.white], [.1, 3.55, C.blue, C.white], [1.05, 3.95, C.gold, C.white], [-.5, 4.45, C.green, C.white], [.75, 2.35, C.pink, C.white]].forEach(([x, z, a, b], i) => on(x, z, (i % 2 ? .3 : -.2), 1.15, (f) => MO.stall(f, a, b)));
  // palms: city, roadside, oasis
  [[-1, 1.7], [1, 1.75], [-2, 4.3], [2.05, 4.55], [-3.4, 3.4], [3.6, 3.2], [-3.6, 1], [-1.3, 8.4], [1.5, 8.5], [3.1, 8], [-3.3, 7.9], [-.2, 8.9], [5.1, 6.9], [-5, 6.9], [-4.4, -.4], [-4.7, 1.9], [3.9, -.9], [4.2, -1.3], [3.6, -1.5], [-5.2, .4]].forEach(([x, z]) => on(x, z, rnd() * 6, .85 + rnd() * .4, (f) => MO.palm(f, 1.05 + rnd() * .5, rnd() * .35, rnd()), -.04));
  on(3.7, -2.9, 2.2, 1, MO.kasbah, -.1);
  // the desert: caravan and camp
  [[4.3, .75], [4.75, 1.45], [5.15, 2.15]].forEach(([x, z], i) => on(x, z, -1.05 + Math.PI, .8, (f) => MO.camel(f, i !== 1), -.03));
  [[8.9, .5], [8.75, -.75], [8.6, 1.75]].forEach(([x, z], i) => on(x, z, -Math.PI / 2 + i * .2 + Math.PI, .85, MO.tent, -.03));
  // Essaouira: white houses, blue doors
  [[-4.9, -1.2], [-5.6, -.9], [-5.5, -1.75], [-4.9, -2], [-5.75, 1.3], [-5.2, 1.05]].forEach(([x, z], i) => on(x, z, -Math.PI / 2 + rnd() * .2, 1, (f) => MO.house(f, .6, .5 + rnd() * .4, .55, C.white, { door: C.blue, rim: "#DCE8F4" }), -.03));
  on(-5.6, .25, 0, .9, (f) => { f.cyl(C.white, 0, 0, 0, .2, .3, 1.3, 10); f.cyl(C.red, 0, .45, 0, .243, .268, .28, 10); f.cyl(C.blue, 0, 1.3, 0, .26, .26, .06, 10); f.box(C.night, 0, 1.36, 0, .2, .2, .2, 0, true); f.add(new THREE.ConeGeometry(.2, .2, 10), C.red, 0, 1.66, 0); });
  for (let i = 0; i < 46; i++) { const a = -Math.PI / 2 + (rnd() - .5) * 2.1, r = rnd() > .4 ? 8 + rnd() * 1.5 : 5.6 + rnd() * .7, x = Math.cos(a) * r, z = Math.sin(a) * r; if (height(x, z) < 1.7) on(x, z, 0, .6 + rnd() * .5, (f) => { f.cyl(C.trunk, 0, 0, 0, .04, .05, .15, 5); f.add(new THREE.ConeGeometry(.2, .42, 6), C.leafDark, 0, .32, 0); f.add(new THREE.ConeGeometry(.15, .34, 6), C.leaf, 0, .52, 0); }, -.05); }
  for (let i = 0; i < 26; i++) { const a = rnd() * TAU, x = Math.cos(a) * (8 + rnd() * 1.6), z = Math.sin(a) * (8 + rnd() * 1.6), g = region(x, z); if (g.sea < .3) on(x, z, rnd() * 6, 1, (f) => f.ball(g.desert > .4 ? C.sandDark : g.city > .5 ? C.leaf : C.rock, 0, .05, 0, .09 + rnd() * .1, 0, 1.2, .8, 1)); }
  for (let i = 0; i < 56; i++) { const a = i / 56 * TAU, x = Math.cos(a) * ROAD, z = Math.sin(a) * ROAD; on(x, z, -a, 1, (f) => f.box(C.white, 0, 0, 0, .05, .025, .34), .01); }
  [1.1, 2.4, 3.9, 5.2, 6.1].forEach((a) => { const x = Math.cos(a) * 7.85, z = Math.sin(a) * 7.85; if (height(x, z) > 0) on(x, z, Math.PI / 2 - a, 1.3, MO.borne); });
  root.add(k.build(mats));
  const part = (fn, ...a) => { const q = new Kit(); fn(q, ...a); const g = q.build(mats); root.add(g); return g; };
  const cloud = (f) => { f.ball("#FFFFFF", 0, 0, 0, .42, 1, 1.3, .7, 1); f.ball("#FFFFFF", .5, -.06, .05, .3, 1, 1.2, .7, 1); f.ball("#FFFFFF", -.5, -.07, 0, .28, 1, 1.3, .7, 1); };
  const o = { root, van: part(MO.van), balloons: [part(MO.balloon, C.red, C.gold), part(MO.balloon, C.blue, C.pink)], boats: [part(MO.boat, C.blue), part(MO.boat, C.red)], clouds: [0, 1, 2, 3].map(() => { const g = part(cloud); g.traverse((m) => { m.castShadow = m.receiveShadow = false; }); return g; }) };
  o.van.scale.setScalar(.92); o.balloons[1].scale.setScalar(.7); return o;
}

let proto;
function copy(mats) {   // the second scene reuses the same geometry
  if (!proto) return proto = world(mats);
  const root = proto.root.clone(true), at = (o) => root.children[proto.root.children.indexOf(o)];
  return { root, van: at(proto.van), balloons: proto.balloons.map(at), boats: proto.boats.map(at), clouds: proto.clouds.map(at) };
}
let shared;
function materials() {
  return shared || (shared = {
    solid: new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .82 }),
    ground: new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .95, side: THREE.DoubleSide }),
    glow: new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .4, emissive: "#FFB84A", emissiveIntensity: 0 }),
    water: new THREE.MeshStandardMaterial({ color: C.sea, roughness: .12, metalness: .05, transparent: true, opacity: .86 }),
  });
}
const dark = () => document.documentElement.dataset.theme === "dark" || (!document.documentElement.dataset.theme && matchMedia("(prefers-color-scheme: dark)").matches);

export function mount(canvas, opt = {}) {
  let gl; try { gl = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" }); } catch (e) { return null; }
  const still = matchMedia("(prefers-reduced-motion: reduce)"), mats = materials();
  gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(27, 1, 1, 120), w = copy(mats); scene.add(w.root);
  const sun = new THREE.DirectionalLight("#FFF0D2", 3.2), sky = new THREE.HemisphereLight("#CFE6FF", "#E8A070", 1.5), lamp = new THREE.SpotLight("#FFE3A0", 0, 5, .5, .7, 1);
  sun.position.set(-9, 13, 9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
  Object.assign(sun.shadow.camera, { left: -11.5, right: 11.5, top: 11.5, bottom: -11.5, near: 2, far: 40 });
  lamp.position.set(.7, .3, 0); lamp.target.position.set(3, 0, -.7); w.van.add(lamp, lamp.target); scene.add(sun, sky);
  let night = dark() ? 1 : 0, turn = opt.turn ?? .35, spin = 0, drag = null, time = 6, last = 0, raf = 0, seen = true, dead = false;
  const dayS = new THREE.Color("#FFF0D2"), nightS = new THREE.Color("#8FA6FF"), a = new THREE.Color("#CFE6FF"), b = new THREE.Color("#3A4699");
  // the places the camera visits: [direction on the disc, distance from the centre, height, how close, where the van is]
  const STOPS = [[Math.PI, 6.4, .5, 13.5, Math.PI - .02], [Math.PI / 2, 2.3, 1.7, 17.5, Math.PI / 2 - .22], [-Math.PI / 2, 5.6, 1.7, 17, -Math.PI / 2 - .12], [-.66, 4.9, .75, 12.5, -.88], [.1, 6.2, .5, 13.5, .02]];
  const eye = new THREE.Vector3(), look = new THREE.Vector3(); let tour = opt.tour ? 0 : null, want = 0, vq = null;
  function view() {
    const i = Math.min(Math.floor(tour), STOPS.length - 2), k = smooth(0, 1, tour - i), A = STOPS[i], B = STOPS[i + 1], v = A.map((a, j) => lerp(a, B[j], k)), far = Math.sin(k * Math.PI) * 9, d = (v[3] + far) * Math.max(1, .95 / cam.aspect);
    turn = v[0] - Math.PI / 2 + (still.matches ? 0 : Math.sin(time * .25) * .05); vq = v[4]; look.set(0, v[2], v[1] * (1 - far / 16)); eye.set(0, look.y + d * .4, look.z + d * .9); cam.position.copy(eye); cam.lookAt(look);
  }
  let q = 1, slow = 0;      // drawing resolution: goes down on devices that cannot keep up
  function size() {
    const W = canvas.clientWidth, H = canvas.clientHeight; if (!W || !H) return;
    gl.setPixelRatio(Math.min(devicePixelRatio || 1, W < 700 ? 2 : 1.75) * q); gl.setSize(W, H, false); cam.aspect = W / H;
    const fit = Math.max(1, 1.42 / cam.aspect), dist = 43 * fit * (opt.zoom || 1); cam.position.set(0, dist * .47, dist * .88); cam.lookAt(0, opt.lift ?? .9, 0); cam.updateProjectionMatrix();
  }
  function place(t) {
    const q = vq ?? -t * .16 + 1.9, x = Math.cos(q) * ROAD, z = Math.sin(q) * ROAD, d = .05, h0 = height(Math.cos(q + d) * ROAD, Math.sin(q + d) * ROAD), h1 = height(Math.cos(q - d) * ROAD, Math.sin(q - d) * ROAD);
    w.van.position.set(Math.cos(q) * ROAD, height(x, z) + .03 + Math.abs(Math.sin(t * 9)) * .008, Math.sin(q) * ROAD); w.van.rotation.set(0, -q + Math.PI / 2, Math.atan2(h1 - h0, 2 * d * ROAD), "YXZ");
    w.balloons[0].position.set(3.9 + Math.sin(t * .13) * .7, 4.7 + Math.sin(t * .5) * .22, 1.4 + Math.cos(t * .11) * .6); w.balloons[1].position.set(-3.6 + Math.sin(t * .1 + 2) * .6, 5.5 + Math.sin(t * .42 + 1) * .2, -1.5);
    w.boats.forEach((m, i) => { m.position.set(i ? -8.6 : -9.1, -.02 + Math.sin(t * 1.3 + i) * .025, i ? 1.9 : -.9); m.rotation.set(Math.sin(t + i) * .05, 1 + i, Math.sin(t * 1.1 + i) * .06); });
    w.clouds.forEach((m, i) => { const c = i * 1.7 + t * .025; m.position.set(Math.cos(c) * (5.5 + i), 5.1 + i * .35, Math.sin(c) * (5 + i * .6) - 1); m.scale.setScalar(.8 + i * .12); });
  }
  function draw() {
    if (tour != null) view(); w.root.rotation.y = turn; place(time);
    sun.color.copy(dayS).lerp(nightS, night); sun.intensity = lerp(3.2, 1.05, night); sky.color.copy(a).lerp(b, night); sky.intensity = lerp(1.5, 1.15, night);
    mats.glow.emissiveIntensity = night * 1.5; lamp.intensity = night * 26; gl.toneMappingExposure = lerp(1.06, .95, night); gl.render(scene, cam);
  }
  function tick(now) {
    raf = 0; if (dead) return; const gap = now - last, dt = clamp(gap / 1000 || 0, 0, .05); last = now;
    slow = gap > 38 && gap < 1000 ? slow + 1 : Math.max(0, slow - 2); if (slow > 14 && q > .5) { q -= .25; slow = 0; size(); } const goal = dark() ? 1 : 0;
    night += clamp(goal - night, -dt * 1.4, dt * 1.4); if (still.matches) night = goal; else time += dt;
    if (tour != null) tour += (want - tour) * (still.matches ? 1 : 1 - Math.exp(-dt * 6)); else if (!drag) { spin *= Math.pow(.05, dt); turn += spin * dt + (still.matches ? 0 : dt * .05); }
    draw(); if (seen && !document.hidden && (!still.matches || drag || Math.abs(spin) > .01)) raf = requestAnimationFrame(tick);
  }
  const wake = () => { if (!raf && !dead) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const down = (e) => { drag = { x: e.clientX, t: e.timeStamp }; spin = 0; canvas.setPointerCapture?.(e.pointerId); canvas.classList.add("is-dragging"); wake(); };
  const move = (e) => { if (!drag) return; const dx = (e.clientX - drag.x) * .006, dt = Math.max(1, e.timeStamp - drag.t) / 1000; turn += dx; spin = clamp(dx / dt, -4, 4); drag = { x: e.clientX, t: e.timeStamp }; };
  const up = () => { drag = null; canvas.classList.remove("is-dragging"); };
  if (!opt.tour) { canvas.addEventListener("pointerdown", down); canvas.addEventListener("pointermove", move); canvas.addEventListener("pointerup", up); canvas.addEventListener("pointercancel", up); }
  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); dead = true; opt.onLost && opt.onLost(); });
  const ro = new ResizeObserver(() => { size(); draw(); wake(); }); ro.observe(canvas);
  const io = new IntersectionObserver((r) => { seen = r[r.length - 1].isIntersecting; if (seen) wake(); }); io.observe(canvas);
  const mo = new MutationObserver(wake); mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  document.addEventListener("visibilitychange", wake); size(); draw(); wake();
  return { go(v) { want = v; if (Math.abs(v - tour) > 0) wake(); }, jump(v) { want = tour = v; draw(); }, turnTo(v) { turn = v; draw(); wake(); }, at: () => tour, info: () => gl.info.render, destroy() { dead = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); mo.disconnect(); document.removeEventListener("visibilitychange", wake); gl.dispose(); } };
}

/* Single models (activity families, vehicles, branches). One small WebGL renderer draws them all and copies the result to each 2D canvas. */
const MODELS = { excursions: [MO.camels], heritage: [MO.monument], museums: [MO.fountain], land: [MO.quad], air: [MO.balloons], sea: [MO.jetski], sedan: [MO.sedan], suv: [MO.suv], van: [MO.van], frond: [MO.frond, 3], frondDark: [MO.frond, 3.2, true], flowers: [MO.flowers, 34] };
let studio;
function makeStudio() {
  const c = document.createElement("canvas"), gl = new THREE.WebGLRenderer({ canvas: c, alpha: true, antialias: true, preserveDrawingBuffer: true }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, 1, .1, 60), sun = new THREE.DirectionalLight("#FFF0D2", 3.1), made = {};
  gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap; gl.toneMapping = THREE.ACESFilmicToneMapping; gl.toneMappingExposure = 1.08;
  sun.position.set(-3, 6, 5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.normalBias = .02; sun.shadow.bias = -.0005; Object.assign(sun.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: .5, far: 20 }); scene.add(sun, new THREE.HemisphereLight("#DCEBFF", "#F0B890", 1.7));
  // own materials: the windows of the big scene light up at night, these do not
  const m = materials(), mats = { solid: m.solid.clone(), glow: m.glow.clone() };
  const get = (n) => { if (made[n]) return made[n]; const k = new Kit(), [fn, ...a] = MODELS[n]; fn(k, ...a); const g = k.build(mats), b = new THREE.Box3().setFromObject(g), s = b.getBoundingSphere(new THREE.Sphere()), o = new THREE.Group(); g.position.copy(s.center).multiplyScalar(-1); o.add(g); o.userData.r = s.radius; scene.add(o); return made[n] = o; };
  return (canvas, name, turn, o = {}) => {
    const g = get(name), W = canvas.width, H = canvas.height; for (const k in made) made[k].visible = made[k] === g;
    g.rotation.set(o.rx || 0, turn, o.rz || 0); gl.setSize(W, H, false); cam.aspect = W / H; const d = g.userData.r / Math.sin(12 * Math.PI / 180) / Math.min(1, cam.aspect) * (o.fit || .9), up = o.up ?? .34; cam.position.set(0, d * Math.sin(up), d * Math.cos(up)); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix();
    gl.render(scene, cam); const x = canvas.getContext("2d"); x.clearRect(0, 0, W, H); x.drawImage(c, 0, 0);
  };
}
export function model(canvas, name, turn, o) { if (studio === undefined) { try { studio = makeStudio(); } catch (e) { studio = null; } } if (!studio) return false; studio(canvas, name, turn, o); return true; }
