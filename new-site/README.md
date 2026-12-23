# Marrakech Odyssey Travel: the new website

## See it on your computer
- **Windows:** double-click `START-WINDOWS.bat`.
- **Mac:** double-click `START-MAC.command`. If the Mac refuses, right-click it and choose Open.
- **With a terminal:** `node start.mjs`

Your browser opens the site at http://localhost:3000. Keep the small window open while you look. Close it to stop.

You can test the forms: in this copy nothing is sent to your real back office. They only open WhatsApp with the message ready.

## Change something
With the whole project (not the zip), change these files, then start again:
- Prices, activities, phone number, promises, cars: `../content/site.js`
- Texts in 7 languages: `../content/translations.js`, and the short headlines in `src/copy.mjs`
- Travel guides: `../content/guides.js`. Legal page: `../content/legal.js`
- Photos: `../images/photos`
- Colours and fonts: the top of `css/base.css`

## For developers
`node build.mjs` builds the online version into `site/`. `node tests/check.mjs` checks every page. No packages to install.
