# SVA Research — Somali Virtual Address

Research environment for the **Somali Virtual Address** geocoding algorithm: it turns any latitude/longitude into a short, human-readable address code for a cell about **2.04 m × 1.33 m**, and adds Somali region and district prefixes.

```
BN-HWA-JMBJ WPMF LJ
│  │   └─ address code (from latitude/longitude only)
│  └─ district: Hawl Wadaag
└─ region: Banadir
```

## Repository layout

| Path | What | Phase |
|---|---|---|
| `packages/sva-core` | The algorithm: encode, decode, neighbours, grid cells, precision, step-by-step explain. No runtime dependencies. | 5 ✅ |
| `docs/` | 19 documents: the algorithm spec, alphabet, precision analysis, decisions, plans | 3 ✅ |
| `docs/reference/sva_reference.py` | Independent Python reference used to cross-check the TypeScript | 2 ✅ |
| `apps/web` | Next.js map explorer and research dashboard (Leaflet, OpenLayers, MapLibre, Mapbox) | 6 ✅ |
| `data/build_data.py` | Builds boundary GeoJSON + abbreviations from OCHA data (output committed) | 6 ✅ |

## Quick start

```bash
npm install
npm run dev         # builds @sva/core, then starts the app at http://localhost:3000
npm test            # algorithm + admin lookup tests
npm run typecheck
npm run build       # production build of the core package and the app
```

**Exact location on a phone.** Laptops usually have no GPS, so "Use my location" falls back to a Wi-Fi or internet-based guess that can be hundreds of metres or kilometres off. For a real GPS fix:

1. Connect the phone to the same Wi-Fi as the computer.
2. Run `npm run dev:phone` (serves HTTPS on your network; browsers only share GPS with secure pages).
3. Find the computer's IP address (`ipconfig` on Windows, the "IPv4 Address" line), then open `https://<that-ip>:3000` on the phone.
4. The certificate is self-signed: accept the warning, allow location, and tap "Use my location" outdoors.

If Windows Firewall asks about Node.js, allow it on private networks.

Optional: Mapbox. Copy `apps/web/.env.example` to `apps/web/.env.local` and set `NEXT_PUBLIC_MAPBOX_TOKEN`.

Rebuilding the boundary data (only needed if the OCHA source changes): `pip install shapely`, then `python data/build_data.py <path to somali-administrative-map/public/data>`.

Deeper property testing (1 million random points per property):

```bash
npm run test:deep --workspace @sva/core
```

## Using `@sva/core`

```ts
import { encode, decode, formatCode, neighbours, explain } from '@sva/core';

encode(2.0469, 45.3182);          // 'JMBJWPMFLJ'
formatCode('JMBJWPMFLJ');         // 'JMBJ WPMF LJ'
decode('jmbj wpmf lj');           // { south, west, north, east, centerLat, centerLon, heightM: 2.04, widthM: 1.33, … }
encode(2.0469, 45.3182, 8);       // 'JMBJWPMF' (32.6 m × 65.2 m)
neighbours('JMBJWPMFLJ').N;       // 'JMBJWPMFLR'
explain(2.0469, 45.3182);         // every intermediate value, for the Algorithm Explorer
```

## Algorithm in one paragraph

A whole-world nested rectangular grid. Characters 1–8 are four latitude/longitude pairs, each splitting the cell 28 × 28; characters 9–11 each split it 4 rows × 7 columns, which makes cells nearly square. The alphabet is `23456789BCDFGHJKLMNPQRSTVWXY` (no vowels, no 0/1/Z). Coordinates are rounded to 1e-7° and all grid maths is done in exact integers, so every language produces identical codes. Full details: `docs/SVA_ALGORITHM_SPECIFICATION.md`.

## Attribution

Boundaries: OCHA COD-AB Somalia v3 via HDX, CC BY-IGO. Inspired by the structure of Google's Open Location Code; no code copied.
