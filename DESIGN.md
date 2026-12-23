# Design: the travel poster and the road

Marrakech Odyssey Travel drives people around Morocco. The site looks like the travel posters
Jacques Majorelle painted there in the 1920s: flat areas of strong colour, one huge line of
lettering, a landscape reduced to shapes. The thread through the page is the road itself.

## Colour (all in `css/base.css`)

| Token | Light | Dark | Role |
|---|---|---|---|
| `--color-primary` | `#2430C6` cobalt | `#AEB6FF` | titles, links, icons, selected state |
| `--color-primary-dark` | `#141A6B` | same | solid deep panels with white text |
| `--color-action` | `#FFC21A` saffron | same | the one main action of a block, always with ink text |
| `--color-band` | `#FCE4D9` pink plaster | `#14174C` | alternate sections |
| `--color-bg` / `--color-surface` | white | `#0B0D2E` / `#161A52` | page / cards |
| `--color-field` | `#F4F4FB` | `#0F1240` | inputs |
| `--color-text`, `--color-text-muted` | `#14153A`, `#4E5070` | `#F3F2FF`, `#B7B9DE` | text |
| `--cat-*` with `--on-*` | six flats | same | one colour per activity family, never decorative |

Colour is used in large flat areas. No gradients as decoration, no tinted glows, no glass blur.
A dark veil is allowed only where text sits on a photo.

## Type

- Display: **Sofia Sans Extra Condensed**, 800, line-height .95, sentence case, very large.
- Text: **Sofia Sans**, 400 to 700, 17px.
- Arabic: **Lalezar** (a film-poster face) for display, **Cairo** for text. Arabic never gets letter-spacing.
- No all-caps labels, no eyebrow line above headings, no number markers unless it is a real sequence.

## Shape

- Corners 8px, controls 6px. No pills, except round icon buttons.
- `--borne` is the silhouette of a roadside kilometre stone: use it for distances and day/step markers only.
- Cards are separated by a 1px border or by flat colour. Shadows only for things that float (menus, dialogs).

## Motion

The road scene (`js/road.js`) is the one big moment. Elsewhere: short colour and position changes that answer
a hover, a press or an open. Everything has a still version under `prefers-reduced-motion`.

## Rules that do not change

- Seven languages, Arabic right to left: use logical properties only (`margin-inline-start`, `inset-inline-end`).
- Text contrast 4.5:1 at least, touch targets 44px, visible focus.
- Never invent reviews, prices, licences or numbers. Facts live in `content/`.
- Strict Content Security Policy: no external scripts, styles, fonts or images.
