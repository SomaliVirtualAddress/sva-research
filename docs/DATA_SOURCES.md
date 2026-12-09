# Data Sources

## 1. Somali administrative boundaries
| Item | Value |
|---|---|
| Origin | OCHA Common Operational Dataset – Administrative Boundaries (COD-AB) for Somalia, on HDX, version 3, valid from 8 Jan 2025 |
| Delivered via | `SomaliVirtualAddress/somali-administrative-map` → `public/data/` (built by `scripts/build-boundaries.mjs`) |
| Format | GeoJSON (RFC 7946) — `som_adm0`, `som_adm1`, `som_adm2`, `som_capitals` |
| CRS | No `crs` member → RFC 7946 default, WGS84 lon/lat (EPSG:4326) |
| Coordinate precision | Rounded to 5 decimals (~1.1 m); not simplified |
| Hierarchy | Country (SO) → 18 regions (`SO11`…`SO28`) → 91 districts (`SO1101`…) |
| Fields (adm2) | `pcode, name, regionPcode, regionName, areaKm2, hatched, labelLng, labelLat, bbox` |
| Licence | CC BY-IGO — attribution required: "Boundaries: OCHA / HDX, CC BY-IGO" |

## 2. Quality checks run (2026-12-09)
| Check | Result |
|---|---|
| Region and district counts | 18 regions, 91 districts; district counts per region match `districtCount` |
| Overlaps between districts | None (> 1e-9 deg²) |
| Districts vs regions coverage | Union of districts = union of regions exactly; no gaps or holes |
| Invalid geometries | **3** — Bandarbeyla, Doolow, Luuq. Must be repaired (`make_valid` / turf `unkinkPolygon`) at build time, or point-in-polygon may misbehave locally |
| Missing P-code | **Gubadley** (Banadir) has `pcode = "Unspecified"` (published by HDX as "Unspecified"). We use the key `SO22-UNSPEC` internally and flag it |
| Spelling | District names follow the dataset; four regions use Somali names instead (see ADMINISTRATIVE_BOUNDARIES.md) (e.g. "Hargeysa", "Baydhaba", "Wadajir (Medina)"); we do not respell |
| Extent | lon 40.995 – 51.413, lat −1.665 – 11.985 |
| Sample lookups | Mogadishu (2.0469, 45.3182) → Hawl Wadaag, Banadir · Hargeisa → Hargeysa, Woqooyi Galbeed · Kismaayo → Kismaayo, Lower Juba (SVA name: Jubbada Hoose) · open sea (2.0, 47.0) → none |

## 3. Fields we will not use
`hatched` (contested-area annotation — decision D9), capitals file (hand-curated, not from HDX) except optionally as map labels.

## 4. Basemaps
OpenStreetMap raster tiles (© OpenStreetMap contributors, ODbL) by default; optional CARTO Positron (needs a free CARTO key) and Mapbox styles (needs a Mapbox token). Attribution shown on every map.

## 5. Reference algorithms studied
Google Open Location Code (Apache-2.0) — studied for structure only; no code copied. Geohash and H3 reviewed as alternatives (see `DECISIONS.md`).
