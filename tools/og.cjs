// Makes the link-preview images (images/og-<lang>.jpg) from the live hero of the site.
// 1. node build.mjs   2. serve "dist" (python3 -m http.server 8123 -d dist)   3. node tools/og.cjs [address]
// Needs Playwright.
const { chromium } = require("playwright");
const base = process.argv[2] || "http://localhost:8123/";
(async () => {
  const browser = await chromium.launch();
  for (const lang of ["fr", "ar", "en", "es", "de", "nl", "it"]) {
    const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: "reduce" });
    await page.route(/api\.|google/, (r) => r.abort());   // the pictures need nothing from other servers
    await page.goto(base + (lang === "fr" ? "" : lang + "/"));
    await page.addStyleTag({ content: `.quote-card, .main-nav, .search-btn, .lang-menu, .header-inner > .theme-toggle, .ma-launcher, .hero .lead, .fav-open, .favp-btn { display: none !important; }
      .hero, .hero-grid { height: 630px; } .hero h1 { font-size: 104px !important; } :root[lang="ar"] .hero h1 { font-size: 78px !important; }` });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(700);
    await page.screenshot({ path: `images/og-${lang}.jpg`, type: "jpeg", quality: 88 });
    await page.close();
  }
  await browser.close();
})();
