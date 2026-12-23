# Design rules
Full-width real photos of Morocco, very large type, lots of space, hairlines instead of boxes.
- Colours (top of `css/base.css`): one strong blue #1B22D6 for links, buttons and the end of the page; dark brown #2E1A10 for dark sections; silver #E6E9F0 and white.
- Type: Hanken Grotesk 500, tight, for everything. Instrument Serif italic (`.opening`) only for a page's opening line and the giant name at the end. Arabic: Cairo and Amiri.
- Never: cartoons, 3D, pastel boxes, green layouts, icons in coloured squares, shadowed card grids, uppercase tracked labels, emoji.
- Text never below 15px, targets at least 44px, lines at most about 70 characters.

## How the pieces fit
- `src/lib.mjs` `context(lang,path)` gives c: `c.t(key,vars)`, `c.e(key)` (escaped), `c.link("activities.html")`, `c.activity(a)` ({name,desc,href,duration,price}), `c.up`, `c.rtl`. Also `photo(c,id,{sizes,alt,eager})`, `icon(name,size,cls)`, `page(c,{title,description,body,cls,onPhoto,image,jsonld,noindex})`, `waLink(text)`, `esc`.
- A page module exports `pages = [{ path, render: (c) => page(c, {...}) }]`; build.mjs renders it in all 7 languages.
- Texts come from content/translations.js. A new short text goes in ALL 7 languages in the module's own `COPY`-like object, formal address like the existing texts. Never invent facts, prices, numbers, reviews.
- css/base.css has the tokens and shared classes (.wrap .section .dark .silver .lead .btn .go .lines .opening .hush, `data-rise`). Use logical properties (Arabic is RTL). No inline scripts or on* handlers (CSP). Works at 320px with no sideways scroll; hover effects under real hover; respects reduced motion.

- No packages to install. `node tests/check.mjs` must pass.
