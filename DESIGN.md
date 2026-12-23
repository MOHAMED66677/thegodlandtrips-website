# Design

Reference: a warm, quiet product site ("Keel", micro-loans): paper background, one accent colour, very large staggered headline, an illustrated scene rising under it, tinted cards with one object each, a sticky step list, one dark section of big statements. We keep that system and give it Morocco: real 3D models, terracotta, bougainvillea, photos.

## Rules
- **No green in the interface.** Green only exists as plants inside the 3D models and photos.
- One accent: terracotta. Colour otherwise comes from the 3D scenes, the photos and six pale category tints.
- Trust first: quote form on the first screen, real photo of the Koutoubia under the promises, free cancellation and "nothing to pay online" next to every Book button.
- Never invent testimonials, logos, figures or prices.

## Tokens (`css/base.css`)
| Role | Light | Dark |
|---|---|---|
| Background | `#FFFBF6` | `#1A0F0D` |
| Band | `#FBEEE3` | `#2A1814` |
| Text / muted | `#2A1712` / `#6E5A52` | `#FBEFE6` / `#CDB5A9` |
| Accent (links, buttons) | `#B23F22` | `#FFA985` / `#FF9C74` |
| Dark sections | `#35160F` | `#2A1511` |
| Accent on dark | `#F5B83D` | `#F5B83D` |

Category tints: `--cat-excursions, -heritage, -museums, -land, -air, -sea`, always with `--on-*` for text.

## Type
Hanken Grotesk (Latin) for everything, headings 600 with tight tracking. Arabic: Alexandria for headings, Cairo for text, no negative tracking. Radius 16px for pictures and cards, 10px for controls.

## 3D
- Models are code (`tools/scene3d/models.js`), low-poly, lit for day and night by the theme.
- `js/world.js` loads `js/scene3d.js` after the page; `images/3d/*.webp` are shown first and stay without WebGL or with data saving.
- Hero: headline, then the short quote form on the first screen, then the whole world rising behind it; it turns when dragged. Journey: the camera flies between five stops as the page scrolls. Vehicles sway while in view; category models turn under the pointer.
- Reduced motion: no scroll-driven section, no spinning; the stops are buttons.
- The 3D canvas is never mirrored in Arabic.
