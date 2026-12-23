// Makes the link-preview images (images/og-<lang>.jpg) from the opening photo of the site.
// 1. node build.mjs   2. serve "dist" (python3 -m http.server 8123 -d dist)   3. node tools/og.cjs [address]
// Needs Playwright.
const { chromium } = require("playwright");
const base = process.argv[2] || "http://localhost:8123/";
(async () => {
  const browser = await chromium.launch();
  await Promise.all(["fr", "ar", "en", "es", "de", "nl", "it"].map(async (lang) => {
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: "reduce" });
    await page.route((u) => u.hostname !== "localhost", (r) => r.abort());
    await page.goto(base + (lang === "fr" ? "" : lang + "/"));
    await page.addStyleTag({ content: `.links, .langs, .bar .btn, #quote, .hero-lead { display: none !important; }
      .hero-in { min-height: 630px !important; padding-block: 0 46px !important; grid-template-columns: 1fr !important; } .hero h1 { font-size: 118px !important; } [lang="ar"] .hero h1 { font-size: 98px !important; } .hero-photo img { object-position: 60% 48% !important; } .word { display: none !important; } .word-white { display: block !important; } .logo img { height: 84px !important; } .logo .word { height: 62px !important; }` });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(500);
    await page.screenshot({ path: `images/og-${lang}.jpg`, type: "jpeg", quality: 88 });
  }));
  await browser.close();
})();
