// Makes the still pictures of the 3D models (images/3d/*.webp), shown before or instead of the live scenes.
// After a change to the models: node tools/scene3d/build.mjs && node tools/scene3d/pictures.cjs   (needs Playwright)
const { chromium } = require("playwright"), fs = require("fs"), path = require("path");
const root = path.join(__dirname, "../.."), out = path.join(root, "images/3d");
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), p = await b.newPage({ viewport: { width: 1600, height: 1000 }, reducedMotion: "reduce" });
  await p.setContent("<!doctype html><body style='margin:0'>"); await p.addScriptTag({ path: path.join(root, "js/scene3d.js") });
  const save = (name, url) => { fs.writeFileSync(path.join(out, name + ".webp"), Buffer.from(url.split(",")[1], "base64")); console.log(name); };
  const flat = { up: 0, fit: .98 };
  for (const [name, file, w, h, turn, opt] of [...["excursions", "heritage", "museums", "land", "air", "sea"].map((n) => [n, n, 640, 640, -.6, {}]), ...["sedan", "suv", "van"].map((n) => [n, n, 640, 480, -.6, {}]), ["flowers", "flowers", 900, 900, 0, flat]])
    save(file, await p.evaluate(([n, w, h, t, o]) => { const c = document.createElement("canvas"); c.width = w; c.height = h; Scene3D.model(c, n, t, o); return c.toDataURL("image/webp", .86); }, [name, w, h, turn, opt]));
  for (const [theme, file] of [["light", "world"], ["dark", "world-night"]])
    save(file, await p.evaluate((theme) => { document.documentElement.dataset.theme = theme; const c = document.createElement("canvas"); c.style.cssText = "width:1600px;height:1000px;display:block"; document.body.replaceChildren(c); const w = Scene3D.mount(c, { zoom: .8, turn: .2 }); w.turnTo(.2); const u = c.toDataURL("image/webp", .84); w.destroy(); return u; }, theme));
  await b.close();
})();
