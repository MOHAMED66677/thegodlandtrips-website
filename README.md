# Marrakech Odyssey Travel website

Airport transfers, private drivers and tours around Marrakech. A fast static site in seven languages (French, Arabic, English, Spanish, German, Dutch, Italian): home, 36 activity pages, travel guides, quote and booking forms, reviews.

## See it on your computer
- **Windows:** double-click `START-WINDOWS.bat`.
- **Mac:** double-click `START-MAC.command`. If the Mac refuses, right-click it and choose Open.
- **With a terminal:** `node start.mjs`

The browser opens the site at http://localhost:3000. Keep the small window open while you look, and close it to stop. This copy never contacts the real back office: the forms only open WhatsApp.

## Change it
See [GUIDE.md](GUIDE.md). Agency details, prices and activities are in `content/site.js`, all texts in `content/translations.js`, the short headlines in `src/copy.mjs`, colours and fonts at the top of `css/base.css`. Design rules: [DESIGN.md](DESIGN.md).

## Publish
Push to `main` on GitHub: a workflow runs `node build.mjs` and publishes `dist` on GitHub Pages (see `.github/workflows/pages.yml`). `netlify.toml` is kept in case you move to Netlify. Before pushing, `node tests/check.mjs` checks every page.

## Folders
- `src/`: the pages. `css/`, `js/`, `fonts/`: their style and behaviour
- `content/`, `images/`: texts, prices, photos (`content/assistant.js`, the old chat helper's texts, is not used at the moment)
- `backend/`: the back office on Cloudflare (requests and reviews)
- `brand/`: logo files. `video/`: the promo reel
