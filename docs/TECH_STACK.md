# Tech Stack

| Layer | Choice | Why |
|---|---|---|
| Framework | Next.js (App Router) + TypeScript | Requested; static pages for docs, client components for maps |
| UI | Tailwind CSS + shadcn/ui (Base UI) | Requested; consistent controls for a dense settings panel |
| Maps | Leaflet, OpenLayers, MapLibre GL JS, Mapbox GL JS | Requested for comparison |
| Algorithm | `sva-core` — plain TypeScript, no dependencies | Portable, testable |
| Spatial | `@turf/boolean-point-in-polygon`, `@turf/bbox` | Small, well-tested point-in-polygon |
| State | zustand + URL query sync | Survives engine switches; shareable links |
| Tests | Vitest (unit), fast-check (property tests), Playwright (map smoke tests) | Property tests suit an encoder/decoder |
| Data build | Node script (reuse `scripts/build-boundaries.mjs`) | Same processed files as the existing repo |
| Package manager | pnpm | Matches the existing repo |

## Environment variables
```
NEXT_PUBLIC_MAPBOX_TOKEN=pk.xxxxx      # optional; Mapbox engine is disabled when missing
NEXT_PUBLIC_CARTO_KEY=xxxxx            # optional; CARTO Positron style (free key, carto.com/basemaps/apikey)
```
Without keys, Leaflet, OpenLayers and MapLibre use OpenStreetMap raster tiles. CARTO basemaps now show an "API key required" watermark without a key, so they are off by default (respecting the OSM tile usage policy — fine for research, not for production traffic).

## Map libraries loaded client-side only
Each engine is a `dynamic(() => import(...), { ssr: false })` component, so a page only downloads the library in use.
