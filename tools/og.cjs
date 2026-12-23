// Makes the link-preview images (images/og-<lang>.jpg) from the live hero of the site.
// 1. node build.mjs   2. serve "dist" (python3 -m http.server 8123 -d dist)   3. node tools/og.cjs [address]
// Needs Playwright.
const { chromium } = require("playwright");
const base = process.argv[2] || "http://localhost:8123/";
(async () => {
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
  await Promise.all(["fr", "ar", "en", "es", "de", "nl", "it"].map(async (lang) => {
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: "reduce" });
    await page.route(/api\.|google/, (r) => r.abort());   // the pictures need nothing from other servers
    await page.goto(base + (lang === "fr" ? "" : lang + "/"));
    await page.addStyleTag({ content: `.main-nav, .search-btn, .lang-menu, .header-inner > .theme-toggle, .ma-launcher, .fav-pill, .hero-row, .hero-rating, .hero-form, .promises { display: none !important; }
      .hero { padding: 0 !important; } .hero, .hero-world { height: 630px !important; } .hero-world { position: absolute !important; inset: 170px 0 auto !important; margin: 0 !important; } .hero-copy { padding-top: 116px !important; }
      .hero h1 { font-size: 68px !important; } :root:is([lang="de"], [lang="it"], [lang="es"], [lang="nl"]) .hero h1 { font-size: 58px !important; } :root[lang="ar"] .hero h1 { font-size: 58px !important; }` });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1800);
    await page.screenshot({ path: `images/og-${lang}.jpg`, type: "jpeg", quality: 88 });
    await page.close();
  }));
  await browser.close();
})();
