# Map Library Comparison

**Status:** first pass from documentation and experience. Columns marked *measure* are filled in during Phase 7 using the method in §3.

## 1. Overview
| | Leaflet | OpenLayers | MapLibre GL JS | Mapbox GL JS |
|---|---|---|---|---|
| Rendering | DOM/SVG/Canvas, raster-first | Canvas/WebGL | WebGL, vector-first | WebGL, vector-first |
| Licence | BSD-2-Clause | BSD-2-Clause | BSD-3-Clause (open fork of Mapbox GL JS 1.x) | Proprietary Mapbox ToS (v2+); needs a Mapbox token |
| Cost | Free; pay only for tiles you use | Free; tiles only | Free; tiles only | Billed per **map load** (each time a `Map` initializes) after a free monthly allowance; check current pricing page |
| Bundle size | Smallest | Largest (tree-shakeable) | Medium-large | Large |
| Style spec | None (code styling) | Own style objects (can read Mapbox styles via `ol-mapbox-style`) | MapLibre Style Spec | Mapbox Style Spec |
| Smooth opacity by zoom | Manual (listen to `zoom`, set style) | Style function per resolution | Native `interpolate` expressions | Native `interpolate` expressions |
| Label collision | Plugin / manual | Built-in `declutter` | Built-in symbol placement | Built-in symbol placement |
| Large GeoJSON | Slower (SVG); OK with Canvas renderer | Good (WebGL vector layer) | Very good (tiles data in a worker) | Very good |
| Next.js | Must be client-only (`window`) | Client-only | Client-only | Client-only + token |
| Rotation / 3D | No (plugin) | Rotation | Rotation, pitch, globe | Rotation, pitch, globe, 3D |

## 2. Expected fit for SVA
| Task | Best | Notes |
|---|---|---|
| Fading boundaries by zoom | MapLibre / Mapbox | One expression per paint property; OpenLayers close behind |
| Non-overlapping labels | MapLibre / Mapbox / OpenLayers | Leaflet needs manual work |
| Thousands of grid cells | MapLibre / Mapbox / OpenLayers | Leaflet needs Canvas renderer + low cap |
| Simplicity for students | Leaflet | Easiest API |
| Zero-cost production | Leaflet / OpenLayers / MapLibre | Mapbox costs scale with traffic |
| Precise projection control | OpenLayers | Real CRS support (EPSG:4326 view possible) |

## 3. Measurement method (Phase 7)
Same page, same data (adm1 + adm2 GeoJSON), same basemap where possible, production build, Chrome, throttling off then 4× CPU.
| Metric | How |
|---|---|
| Initial load | `performance.now()` from mount to first `idle`/`rendercomplete` |
| Bundle | `next build` analyzer, gzip size of engine chunk |
| Pan/zoom FPS | Scripted flyTo over Banadir, `requestAnimationFrame` counter |
| Grid render | Time to draw 2,000 cells after `moveend` |
| Memory | `performance.memory` / DevTools heap after 60 s scripted session |
| Integration effort | Lines of engine code + notes |

| Metric | Leaflet | OpenLayers | MapLibre | Mapbox |
|---|---|---|---|---|
| Initial load | *measure* | *measure* | *measure* | *measure* |
| Bundle (gzip) | *measure* | *measure* | *measure* | *measure* |
| FPS | *measure* | *measure* | *measure* | *measure* |
| 2,000-cell grid | *measure* | *measure* | *measure* | *measure* |
| Heap | *measure* | *measure* | *measure* | *measure* |

## 4. Mapbox vs MapLibre — not the same
MapLibre started as a fork of Mapbox GL JS 1.x when Mapbox changed licence. Today: different licences, different hosting (MapLibre works with any tile server; Mapbox GL JS requires a Mapbox token and counts map loads), and APIs that have drifted apart (Mapbox v3 Standard style, MapLibre's own globe/terrain). We implement them as two separate engines.

## 5. Mapbox configuration
```
NEXT_PUBLIC_MAPBOX_TOKEN=pk.your_public_token
```
Use a **public** token restricted to your domains (URL restrictions in the Mapbox account). When the variable is empty, the Mapbox option appears disabled with a tooltip explaining how to enable it.
