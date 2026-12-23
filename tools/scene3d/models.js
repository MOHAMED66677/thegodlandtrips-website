// Low-poly models of the scene, built in code (no downloaded assets). One unit is roughly 10 m.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export const C = {
  clay: "#D9774F", clayDark: "#B9573A", clayLight: "#EC9C74", sand: "#F2B765", sandLight: "#FAD08A", sandDark: "#DB9148",
  grass: "#8DB255", grassDark: "#5E8F46", rock: "#A9705A", rockDark: "#7E5450", snow: "#FFFFFF", sea: "#2AA7C9", white: "#FFF6EA",
  blue: "#2456C8", green: "#1F8A62", leaf: "#2F9150", leafDark: "#1F7345", trunk: "#8A5A3A", gold: "#FFC63D", road: "#4A4660",
  yellow: "#FFC21A", ink: "#2A2440", red: "#D8433B", pink: "#F0869A", camel: "#C98B4E", camelDark: "#9A6233", tyre: "#26222F",
  glass: "#9ED8EE", wood: "#8B5A35", night: "#FFD98A",
};
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), EU = new THREE.Euler(), V1 = new THREE.Vector3(), V2 = new THREE.Vector3();

// Collects coloured shapes and merges them: each model costs one or two draw calls.
export class Kit {
  constructor() { this.solid = []; this.glow = []; this.stack = [new THREE.Matrix4()]; }
  at(x, y, z, ry, s, fn) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry || 0, 0)), new THREE.Vector3(s || 1, s || 1, s || 1));
    this.stack.push(this.stack[this.stack.length - 1].clone().multiply(m)); fn(this); this.stack.pop(); return this;
  }
  add(geo, color, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, glow = false) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal") g.deleteAttribute(k);
    M4.compose(V1.set(x, y, z), Q.setFromEuler(EU.set(rx, ry, rz)), V2.set(sx, sy, sz));
    g.applyMatrix4(M4).applyMatrix4(this.stack[this.stack.length - 1]);
    const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
    g.setAttribute("color", new THREE.BufferAttribute(a, 3));
    (glow ? this.glow : this.solid).push(g); return this;
  }
  box(color, x, y, z, w, h, d, ry = 0, glow = false) { return this.add(BOX, color, x, y + h / 2, z, 0, ry, 0, w, h, d, glow); }   // y is the base
  cyl(color, x, y, z, r1, r2, h, seg = 8, rx = 0, rz = 0) { return this.add(new THREE.CylinderGeometry(r1, r2, h, seg), color, x, y + h / 2, z, rx, 0, rz); }
  ball(color, x, y, z, r, d = 1, sx = 1, sy = 1, sz = 1) { return this.add(new THREE.IcosahedronGeometry(r, d), color, x, y, z, 0, 0, 0, sx, sy, sz); }
  // flat shape with a horseshoe arch, facing +z
  arch(color, x, y, z, w, h, d = .02, glow = false) {
    const s = new THREE.Shape(), r = w / 2, top = h - r;
    s.moveTo(-r * .8, 0); s.lineTo(r * .8, 0); s.lineTo(r * .8, top * .9); s.quadraticCurveTo(r * 1.15, top + r * .3, r * .7, top + r * .65);
    s.quadraticCurveTo(r * .3, h, 0, h * 1.04); s.quadraticCurveTo(-r * .3, h, -r * .7, top + r * .65); s.quadraticCurveTo(-r * 1.15, top + r * .3, -r * .8, top * .9);
    return this.add(new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 5 }), color, x, y, z, 0, 0, 0, 1, 1, 1, glow);
  }
  four(fn) { for (let i = 0; i < 4; i++) this.at(0, 0, 0, i * Math.PI / 2, 1, fn); return this; }
  merlons(color, w, y, size) { const n = Math.max(2, Math.round(w / (size * 1.9))); return this.four((k) => { for (let i = 0; i < n; i++) k.box(color, -w / 2 + (i + .5) * w / n, y, w / 2 - size * .4, size, size * 1.1, size * .7); }); }
  build(mats, shadow = true) {
    const g = new THREE.Group();
    if (this.solid.length) { const m = new THREE.Mesh(mergeGeometries(this.solid), mats.solid); m.castShadow = m.receiveShadow = shadow; g.add(m); }
    if (this.glow.length) g.add(new THREE.Mesh(mergeGeometries(this.glow), mats.glow));
    return g;
  }
}
const BOX = new THREE.BoxGeometry(1, 1, 1);

export function koutoubia(k) {
  k.box(C.clayDark, 0, 0, 0, 1.36, .16, 1.36); k.box(C.clay, 0, .1, 0, 1.12, 3.5, 1.12);
  k.four((f) => {
    for (const [y, n] of [[.95, 1], [1.75, 2], [2.5, 2]]) for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * .42; f.arch(C.clayLight, x, y - .05, .555, .36, .56); f.arch(C.night, x, y, .575, .2, .42, .012, true);
    }
    f.box(C.green, 0, 3.2, .565, 1.12, .2, .03); for (let i = 0; i < 7; i++) f.box(C.white, -.48 + i * .16, 3.25, .585, .07, .1, .01, 0);
    f.box(C.clayLight, .5, .1, .56, .1, 3.1, .02); f.box(C.clayLight, -.5, .1, .56, .1, 3.1, .02);
  });
  k.box(C.clayLight, 0, 3.55, 0, 1.24, .1, 1.24); k.merlons(C.clayLight, 1.2, 3.65, .14);
  k.box(C.clay, 0, 3.6, 0, .6, .95, .6); k.four((f) => f.arch(C.night, 0, 3.78, .3, .24, .5, .014, true));
  k.merlons(C.clayLight, .66, 4.55, .09);
  k.add(new THREE.SphereGeometry(.27, 12, 8, 0, 6.3, 0, 1.6), C.clayLight, 0, 4.53, 0, 0, 0, 0, 1, 1.15, 1);
  k.ball(C.gold, 0, 4.95, 0, .12, 2); k.ball(C.gold, 0, 5.13, 0, .09, 2); k.ball(C.gold, 0, 5.27, 0, .06, 2); k.cyl(C.gold, 0, 5.3, 0, .005, .02, .22, 5);
}
export function palm(k, h = 1.2, lean = .1, turn = 0) {
  const n = 5; let x = 0, y = 0;
  for (let i = 0; i < n; i++) { const s = h / n; k.cyl(i % 2 ? C.trunk : C.wood, x, y, 0, .045, .06, s * 1.04, 6, 0, -lean * i * .22); x += lean * i * .1 * s * 2; y += s; }
  for (let i = 0; i < 9; i++) {
    const a = turn + i / 9 * Math.PI * 2, c = i % 2 ? C.leaf : C.leafDark, dx = Math.cos(a), dz = Math.sin(a);
    k.add(BOX, c, x + dx * .16, y + .07, dz * .16, 0, -a, .28, .36, .025, .13);
    k.add(BOX, c, x + dx * .43, y + .03, dz * .43, 0, -a, -.5, .3, .022, .1);
    k.add(BOX, c, x + dx * .59, y - .13, dz * .59, 0, -a, -1.05, .17, .02, .055);
  }
  k.ball(C.sandDark, x + .06, y - .04, .05, .055, 0); k.ball(C.sandDark, x - .06, y - .05, -.03, .05, 0);
}
export function house(k, w, h, d, color, o = {}) {
  k.box(color, 0, 0, 0, w, h, d); k.box(o.rim || C.clayLight, 0, h, 0, w * 1.04, .05, d * 1.04); k.box(color, 0, h + .02, 0, w * .9, .035, d * .9);
  k.arch(o.door || C.blue, -w * .18, 0, d / 2, Math.min(.2, w * .28), Math.min(.36, h * .55), .015);
  k.arch(C.night, w * .24, h * .5, d / 2, .1, .19, .012, true); if (h > .8) k.arch(C.night, -w * .22, h * .64, d / 2, .1, .19, .012, true);
  k.at(0, 0, 0, Math.PI / 2, 1, (f) => { f.arch(C.night, 0, h * .5, w / 2, .1, .19, .012, true); });
  k.at(0, 0, 0, -Math.PI / 2, 1, (f) => { f.arch(C.night, d * .15, h * .5, w / 2, .1, .19, .012, true); });
}
export function stall(k, a, b) {
  for (const x of [-.22, .22]) for (const z of [-.13, .15]) k.cyl(C.wood, x, 0, z, .012, .012, z > 0 ? .3 : .38, 5);
  for (let i = 0; i < 6; i++) k.add(BOX, i % 2 ? a : b, -.23 + i * .092, .36, .02, .24, 0, 0, .092, .015, .44);
  k.box(C.wood, 0, 0, .05, .46, .13, .2); [C.red, C.gold, C.sandDark, C.pink, C.green].forEach((c, i) => k.add(new THREE.ConeGeometry(.045, .09, 7), c, -.17 + i * .085, .17, .07));
}
export function gate(k) {
  k.box(C.clay, 0, 0, 0, 1.3, 1.05, .34); k.arch(C.clayLight, 0, 0, .165, .82, .94, .02); k.arch(C.blue, 0, 0, .185, .64, .8, .015); k.arch(C.ink, 0, 0, .2, .46, .64, .01);
  for (let i = 0; i < 7; i++) k.box(C.clayLight, -.56 + i * .187, 1.05, 0, .1, .13, .3); k.box(C.clayLight, 0, 1, 0, 1.36, .05, .4);
}
export function kasbah(k) {
  const c = [C.clayDark, C.clay, C.rock];
  [[0, 0, .8, 1.15], [-.75, .15, .55, .75], [.72, .1, .6, .85], [-.35, .62, .6, .5], [.38, .6, .5, .6], [1.15, .5, .4, .45], [-1.15, .55, .42, .42]].forEach(([x, z, w, h], i) => {
    k.box(c[i % 3], x, 0, z, w, h, w * .8);
    for (const sx of [-1, 1]) { k.add(new THREE.CylinderGeometry(.09, .13, h * 1.28, 4), c[(i + 1) % 3], x + sx * w * .46, h * .64, z + w * .36, 0, Math.PI / 4); k.box(C.sandLight, x + sx * w * .46, h * 1.2, z + w * .36, .13, .05, .13); }
    for (let j = 0; j < 3; j++) k.box(C.night, x + (j - 1) * w * .2, h * .62, z + w * .4, .05, .1, .015, 0, true);
  });
}
export function camel(k, rider) {
  k.ball(C.camel, 0, .5, 0, .2, 1, 1.5, .85, .8); k.ball(C.camel, 0, .69, 0, .13, 1, 1, 1.05, .8);
  for (const x of [-.2, .2]) for (const z of [-.09, .09]) { k.cyl(C.camel, x, .2, z, .045, .03, .27, 6); k.cyl(C.camelDark, x, 0, z, .026, .032, .21, 6); }
  k.add(new THREE.CylinderGeometry(.045, .075, .34, 7), C.camel, .36, .6, 0, 0, 0, -.85); k.add(new THREE.CylinderGeometry(.04, .05, .26, 7), C.camel, .5, .8, 0, 0, 0, -.1);
  k.ball(C.camel, .56, .94, 0, .075, 1, 1.45, .85, .8); k.ball(C.camelDark, .65, .92, 0, .04, 1); k.box(C.camelDark, .5, .98, .045, .03, .06, .02); k.box(C.camelDark, .5, .98, -.045, .03, .06, .02);
  k.add(new THREE.CylinderGeometry(.01, .015, .24, 5), C.camelDark, -.31, .44, 0, 0, 0, -.25);
  k.box(rider ? C.red : C.blue, 0, .66, 0, .26, .05, .34); k.box(C.gold, 0, .655, 0, .3, .02, .36); k.box(rider ? C.red : C.blue, 0, .46, .165, .2, .2, .02); k.box(rider ? C.red : C.blue, 0, .46, -.165, .2, .2, .02);
  if (rider) { k.add(new THREE.ConeGeometry(.13, .36, 8), C.blue, 0, .94, 0); k.ball(C.camelDark, 0, 1.13, 0, .06, 1); k.ball(C.white, 0, 1.18, 0, .075, 1, 1.1, .7, 1.1); }
}
export function tent(k) {
  k.add(new THREE.ConeGeometry(.52, .32, 8), C.white, 0, .5, 0); k.add(new THREE.CylinderGeometry(.5, .5, .34, 8), C.sandLight, 0, .17, 0);
  for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * Math.PI * 2; if (i % 2) k.add(BOX, C.red, Math.sin(a) * .465, .17, Math.cos(a) * .465, 0, a, 0, .1, .34, .02); }
  k.at(0, 0, 0, Math.PI / 8 * 0, 1, (f) => f.arch(C.night, 0, 0, .47, .22, .29, .015, true)); k.ball(C.gold, 0, .68, 0, .035, 1);
}
export function van(k) {   // drives towards +x
  k.box(C.yellow, -.06, .14, 0, 1.24, .27, .56); k.box(C.white, -.06, .2, 0, 1.25, .06, .57);
  k.box(C.yellow, .62, .14, 0, .22, .2, .54); k.add(BOX, C.yellow, .6, .36, 0, 0, 0, -.35, .2, .08, .53);
  k.box(C.glass, -.1, .41, 0, 1.02, .2, .53); k.add(BOX, C.glass, .44, .5, 0, 0, 0, .42, .05, .24, .5);
  for (const x of [-.61, -.28, .05, .36]) k.box(C.yellow, x, .41, 0, .06, .2, .55);
  k.box(C.white, -.12, .6, 0, 1.1, .06, .56); k.box(C.ink, .735, .14, 0, .04, .07, .54); k.box(C.ink, -.69, .14, 0, .04, .07, .54);
  for (const x of [-.42, .42]) for (const s of [-1, 1]) { k.add(new THREE.CylinderGeometry(.13, .13, .1, 16), C.tyre, x, .13, s * .26, Math.PI / 2); k.add(new THREE.CylinderGeometry(.065, .065, .11, 10), C.white, x, .13, s * .262, Math.PI / 2); }
  for (const s of [-1, 1]) { k.box("#FFF1B8", .735, .24, s * .19, .02, .08, .1, 0, true); k.box(C.red, -.685, .26, s * .2, .02, .08, .07); }
  for (const x of [-.5, 0, .28]) k.box(C.ink, x, .66, 0, .02, .03, .5);
  k.box(C.wood, -.42, .69, .06, .34, .17, .3); k.box(C.blue, -.08, .69, -.05, .28, .13, .36); k.box(C.red, .18, .69, .04, .2, .1, .3); k.box(C.gold, -.42, .75, .06, .345, .02, .305);
}
export function balloon(k, a = C.red, b = C.gold) {
  const pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push(new THREE.Vector2(Math.max(.001, Math.sin(Math.PI * Math.pow(t, .8)) * .72 * (t < .5 ? 1 : 1) + (1 - t) * .14), t * 1.7)); }
  const seg = 12; for (let i = 0; i < seg; i++) k.add(new THREE.LatheGeometry(pts, 2, i / seg * Math.PI * 2, Math.PI * 2 / seg), [a, b, C.white][i % 3], 0, .55, 0);
  k.box(C.wood, 0, 0, 0, .26, .2, .26); k.box(C.camelDark, 0, .19, 0, .29, .035, .29);
  for (const x of [-.11, .11]) for (const z of [-.11, .11]) k.cyl(C.ink, x, .2, z, .006, .006, .4, 4);
}
export function boat(k, c = C.blue) {
  k.add(new THREE.CylinderGeometry(.16, .07, .16, 6), c, 0, .06, 0, 0, Math.PI / 6, 0, 2.1, 1, 1); k.add(new THREE.CylinderGeometry(.165, .16, .03, 6), C.white, 0, .15, 0, 0, Math.PI / 6, 0, 2.1, 1, 1);
  k.cyl(C.wood, 0, .1, 0, .012, .015, .6, 5); k.add(new THREE.ConeGeometry(.22, .46, 3), C.white, .02, .46, 0, 0, .5, 0, 1, 1, .12);
}
export function borne(k) { k.box(C.white, 0, 0, 0, .2, .2, .1); k.add(new THREE.CylinderGeometry(.1, .1, .1, 12), C.yellow, 0, .2, 0, Math.PI / 2); }

const wheel = (k, x, z, r, w = .1) => { k.add(new THREE.CylinderGeometry(r, r, w, 18), C.tyre, x, r, z, Math.PI / 2); k.add(new THREE.CylinderGeometry(r * .52, r * .52, w * 1.08, 12), C.white, x, r, z, Math.PI / 2); };
// side outline extruded across the width: car bodies
function slab(k, color, pts, w, glow = false) { const s = new THREE.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); k.add(new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: true, bevelSize: .015, bevelThickness: .015, bevelSegments: 1 }), color, 0, 0, -w / 2, 0, 0, 0, 1, 1, 1, glow); }
export function sedan(k) {
  slab(k, C.white, [[-.8, .13], [.8, .13], [.82, .26], [.74, .33], [.4, .37], [-.5, .38], [-.78, .36], [-.82, .24]], .58);
  slab(k, C.ink, [[-.56, .37], [.42, .36], [.14, .58], [-.32, .59]], .5); slab(k, C.white, [[-.36, .575], [.15, .565], [.1, .61], [-.3, .62]], .5);
  k.box(C.white, -.08, .36, 0, .035, .23, .54); for (const x of [-.5, .5]) for (const s of [-1, 1]) wheel(k, x, s * .28, .14);
  for (const s of [-1, 1]) { k.box("#FFF1B8", .815, .24, s * .21, .03, .06, .12, 0, true); k.box(C.red, -.815, .26, s * .21, .03, .06, .13); } k.box(C.ink, .82, .15, 0, .03, .06, .34);
}
export function suv(k) {
  slab(k, C.blue, [[-.76, .2], [.78, .2], [.8, .4], [.74, .46], [.34, .5], [-.76, .5]], .62); slab(k, C.glass, [[-.7, .5], [.36, .49], [.18, .76], [-.66, .77]], .55); slab(k, C.blue, [[-.7, .755], [.2, .745], [.16, .81], [-.66, .82]], .56);
  for (const x of [-.7, -.24, .14]) k.box(C.blue, x, .49, 0, .05, .28, .59); for (const x of [-.48, .48]) for (const s of [-1, 1]) wheel(k, x, s * .3, .19, .13);
  k.add(new THREE.CylinderGeometry(.17, .17, .1, 18), C.tyre, -.85, .48, 0, 0, 0, Math.PI / 2); for (const x of [-.5, -.2, .1]) k.box(C.ink, x, .82, 0, .025, .04, .56); k.box(C.wood, -.42, .86, 0, .32, .14, .36); k.box(C.gold, -.08, .86, .04, .24, .1, .32);
  for (const s of [-1, 1]) { k.box("#FFF1B8", .8, .36, s * .22, .03, .08, .1, 0, true); k.box(C.red, -.78, .36, s * .26, .03, .1, .06); } k.box(C.ink, .81, .21, 0, .05, .09, .6);
}
export function quad(k) {
  for (const x of [-.36, .38]) for (const s of [-1, 1]) { wheel(k, x, s * .28, .19, .17); k.box(C.red, x, .41, s * .27, .36, .035, .2); }
  k.box(C.ink, 0, .2, 0, .62, .14, .22); slab(k, C.red, [[-.42, .36], [.5, .32], [.5, .44], [.26, .54], [.06, .44], [-.4, .46]], .2); k.box(C.ink, -.18, .47, 0, .44, .07, .22);
  k.add(new THREE.CylinderGeometry(.018, .018, .24, 6), C.ink, .24, .6, 0, 0, 0, .4); k.add(new THREE.CylinderGeometry(.018, .018, .5, 6), C.ink, .19, .71, 0, Math.PI / 2); k.box("#FFF1B8", .5, .38, 0, .03, .08, .14, 0, true);
  for (const z of [-.08, 0, .08]) k.box(C.ink, -.42, .5, z, .24, .02, .02);
}
export function jetski(k) {
  slab(k, C.white, [[-.7, .1], [.55, .06], [.86, .3], [.5, .34], [-.7, .3]], .36); slab(k, C.yellow, [[-.68, .29], [.84, .29], [.46, .42], [.26, .56], [.12, .42], [-.64, .4]], .3); k.box(C.ink, -.24, .4, 0, .62, .1, .2);
  k.add(new THREE.CylinderGeometry(.018, .018, .46, 6), C.ink, .16, .62, 0, Math.PI / 2); slab(k, C.glass, [[.22, .53], [.4, .44], [.26, .68]], .2);
  k.add(new THREE.CylinderGeometry(1.15, 1.15, .1, 40), C.sea, 0, .02, 0); for (const s of [-1, 1]) for (let i = 0; i < 5; i++) k.ball(C.white, .45 - i * .26, .1, s * (.24 + i * .07), .09 - i * .009, 0, 1.4, .7, 1);
}
export function fountain(k) {
  k.add(new THREE.CylinderGeometry(1.02, 1.06, .1, 8), C.clay, 0, .05, 0, 0, Math.PI / 8); k.add(new THREE.CylinderGeometry(.8, .84, .3, 8), C.blue, 0, .25, 0, 0, Math.PI / 8); k.add(new THREE.CylinderGeometry(.86, .86, .05, 8), C.white, 0, .42, 0, 0, Math.PI / 8); k.add(new THREE.CylinderGeometry(.74, .74, .02, 8), C.glass, 0, .448, 0, 0, Math.PI / 8);
  for (let i = 0; i < 8; i++) k.at(0, 0, 0, i * Math.PI / 4, 1, (f) => { for (let j = -1; j <= 1; j++) f.add(BOX, j ? C.green : C.gold, j * .2, .26, .775, 0, 0, Math.PI / 4, .1, .1, .02); });
  k.cyl(C.white, 0, .42, 0, .1, .16, .34, 8); k.add(new THREE.CylinderGeometry(.42, .16, .14, 12), C.white, 0, .8, 0); k.add(new THREE.CylinderGeometry(.37, .37, .02, 12), C.glass, 0, .87, 0); k.cyl(C.white, 0, .86, 0, .05, .07, .24, 8); k.add(new THREE.CylinderGeometry(.19, .07, .09, 10), C.white, 0, 1.12, 0); k.ball(C.gold, 0, 1.22, 0, .07, 1);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; k.ball(i % 2 ? C.pink : C.red, Math.cos(a) * .5, .475, Math.sin(a) * .5, .055, 0, 1, .6, 1); }
}
export function camels(k) { k.add(new THREE.CylinderGeometry(1.05, 1.1, .1, 30), C.sand, 0, 0, 0); k.ball(C.sandDark, -.55, 0, -.42, .5, 2, 1.2, .5, .8); k.at(.05, .05, .1, -.3, 1.25, (f) => camel(f, true)); k.at(-.62, .03, -.5, 0, .75, (f) => palm(f, 1.6, .2)); }
export function monument(k) { k.add(new THREE.CylinderGeometry(1.75, 1.82, .16, 30), C.sandLight, 0, 0, 0); k.at(0, .06, -.1, .25, .82, koutoubia); k.at(-1.1, .06, .45, 0, .95, (f) => palm(f, 1.4, .15)); k.at(1.05, .06, .6, 0, .8, (f) => palm(f, 1.2, .2, 1)); }
export function balloons(k) { k.at(-.25, 0, .1, .2, 1, balloon); k.at(.95, .55, -.8, 0, .55, (f) => balloon(f, C.blue, C.pink)); }
// branches that frame the page: date palm and bougainvillea
export function frond(k, len = 3, dark = false) {
  let x = 0, y = 0, a = .55; const n = 30, s = len / n;
  for (let i = 0; i < n; i++) {
    const t = i / n, w = Math.sin(Math.PI * Math.min(1, t * .92 + .1)) * .95 + .08; k.add(BOX, C.trunk, x, y, 0, 0, 0, a, s * 1.15, .035 * (1 - t) + .01, .035 * (1 - t) + .01);
    if (i > 2) for (const q of [-1, 1]) { const c = (i + (q > 0 ? 1 : 0)) % 3; k.at(x, y, 0, 0, 1, (f) => { const b = a + q * (.95 - t * .45), g = new THREE.ConeGeometry(.052, w, 4); g.translate(0, w / 2, 0); f.add(g, dark ? [C.leafDark, "#175C38", C.leafDark][c] : [C.leaf, C.leafDark, "#4BA862"][c], 0, 0, 0, q * .22, 0, b - Math.PI / 2, 1, 1, .3); }); }
    x += Math.cos(a) * s; y += Math.sin(a) * s; a -= .052;
  }
}
export function flowers(k, n = 26, seed = 3) {
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647; k.add(new THREE.TorusGeometry(1.5, .02, 5, 20, 1.6), C.trunk, 0, -1.5, 0, 0, 0, .8);
  for (let i = 0; i < n; i++) { const a = .85 + r() * 1.5, d = 1.5 + (r() - .5) * .5, x = Math.cos(a) * d, y = Math.sin(a) * d - 1.5, z = (r() - .5) * .5, g = new THREE.OctahedronGeometry(.12, 0);
    if (i % 3 === 2) k.add(new THREE.OctahedronGeometry(.16, 0), i % 2 ? C.leaf : C.leafDark, x, y, z, r() * 3, r() * 3, r() * 3, 1.3, .6, .2); else { for (let j = 0; j < 3; j++) k.add(g, ["#E0407E", "#F0639B", "#C92C6C"][(i + j) % 3], x + Math.cos(j * 2.1 + i) * .08, y + Math.sin(j * 2.1 + i) * .08, z, .4, .5, j * 2.1 + i, 1, .72, .3); k.ball(C.gold, x, y, z + .05, .025, 0); } }
}
