# apps/web: SVA research app

Next.js 16 (App Router, Cache Components), Tailwind CSS 4, Base UI controls styled with the SVA design system.

| Route | Screen |
|---|---|
| `/` | Map Explorer: four engines, boundaries with zoom fades, SVA grid, address card |
| `/algorithm` | Step-by-step encoding of the selected point (from `explain()` in `@sva/core`) |
| `/codec` | Encoder and decoder |
| `/precision` | Cell sizes by length and latitude |
| `/compare` | Map library comparison |
| `/settings` | Map, algorithm and visualization settings (saved in the browser) |

## Code map

| Path | What |
|---|---|
| `src/lib/scene.ts` | Engine-neutral scene: grid cells in view, selection, neighbours |
| `src/lib/admin.ts` | Region/district lookup (point-in-polygon at the cell center) |
| `src/lib/settings.ts` | Settings store (zustand, persisted) |
| `src/components/map/*-engine.tsx` | One file per map library |
| `src/components/map/gl-layers.ts` | Style-spec layers shared by MapLibre and Mapbox |
| `public/data/` | Processed OCHA boundaries + `abbreviations.json` (built by `data/build_data.py`) |
| `scripts/copy-vendor.mjs` | Serves MapLibre 6's worker file from `public/vendor` |

Mapbox is optional: copy `.env.example` to `.env.local` and add a token.
