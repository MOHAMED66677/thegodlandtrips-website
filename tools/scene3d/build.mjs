// Rebuilds js/scene3d.js (the 3D model of the home page) after a change to scene.js or models.js:
//   npm i --no-save three esbuild && node tools/scene3d/build.mjs
import { build } from "esbuild";
import { fileURLToPath } from "node:url";
const at = (p) => fileURLToPath(new URL(p, import.meta.url));
await build({ entryPoints: [at("scene.js")], outfile: at("../../js/scene3d.js"), bundle: true, minify: true, format: "iife", globalName: "Scene3D", target: "es2019", legalComments: "inline" });
console.log("js/scene3d.js written");
