# System Architecture

## Overview

```
┌──────────────────────── Next.js app (App Router) ────────────────────────┐
│  /explorer   /algorithm   /codec   /precision   /compare   /settings      │
│        │                                                                  │
│  ┌─────▼──────────── MapEngine interface ──────────────┐                 │
│  │ LeafletEngine │ OpenLayersEngine │ MapLibreEngine │ MapboxEngine │     │
│  └─────▲───────────────────────────────────────────────┘                 │
│        │ scene (GeoJSON layers, styles, selection)                         │
│  ┌─────┴──────┐   ┌──────────────┐   ┌───────────────┐                    │
│  │ grid-layer │   │ admin-lookup │   │ settings store│ (zustand + URL)     │
│  └─────┬──────┘   └──────┬───────┘   └───────────────┘                    │
└────────┼─────────────────┼────────────────────────────────────────────────┘
         │                 │
   ┌─────▼─────┐     ┌─────▼──────────────┐
   │ sva-core  │     │ public/data/*.geojson│ (OCHA COD-AB v3, built by script)
   └───────────┘     └────────────────────┘
```

## Packages / modules
| Module | Responsibility | Depends on |
|---|---|---|
| `packages/sva-core` | encode, decode, precision table, explain steps, validation helpers | nothing |
| `lib/admin` | load district GeoJSON, bbox pre-filter + point-in-polygon, P-code → abbreviation table | `@turf/boolean-point-in-polygon` |
| `lib/grid` | list cells in a viewport at a length, with a cell cap; returns GeoJSON | `sva-core` |
| `lib/scene` | one engine-neutral description of layers, paint rules and zoom thresholds | — |
| `components/map/*Engine.tsx` | translate the scene to each library; events back to the app | each library |
| `lib/settings` | typed settings with defaults, URL sync | zustand |

## Key flows
**Select a point:** map click → `{lat, lon}` → `sva-core.encode(lat, lon, len)` → `decode(code)` → `admin.lookup(center)` → popup + highlights.
**Draw grid:** map `moveend` → viewport bbox + zoom → choose length whose cells are ≥ ~24 px on screen → `grid.cells(bbox, len, cap=2000)` → engine updates one GeoJSON source.
**Switch engine:** settings + selection live in the store, outside the engine; the new engine mounts with the same camera (center, zoom, bearing).

## Why this shape
- `sva-core` is isolated so it can be published, ported and tested without any map code — the main deliverable stays clean.
- The scene layer is where "consistent interface" lives; engines differ only in how they render it. This mirrors the existing `somali-administrative-map` repo (`scene.ts`, engine components), so we reuse its proven pattern.
- Static GeoJSON in the browser is enough: 91 districts, ~257 KB. PostGIS is only needed if lookups move server-side.

## Rendering zoom bands (defaults, configurable)
| Zoom | Regions | Districts | Grid |
|---|---|---|---|
| < 6 | lines + fill + labels | hidden | off |
| 6 – 8 | fading out fill, labels fade | fading in | off |
| 8 – 15 | lines only | full | length 6/8 |
| ≥ 15 | lines only | lines | length 9 → 10 → 11 as zoom rises |
