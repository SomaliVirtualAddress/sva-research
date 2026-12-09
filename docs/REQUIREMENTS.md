# Requirements

IDs are used by `TASKS.md` and `TESTING_STRATEGY.md`. Priority: **M** must, **S** should, **C** could.

## A. Algorithm (core)
| ID | Requirement | Pri |
|---|---|---|
| A1 | Encode (lat, lon) → geographical code using only the SVA algorithm | M |
| A2 | Same input always gives the same code, on every platform | M |
| A3 | Decode code → cell bounds, center, size in metres, length | M |
| A4 | Lengths 2, 4, 6, 8, 9, 10, 11; default 10 | M |
| A5 | Default cell ≤ 3 m on its longest side everywhere on Earth (achieved: 2.04 × ≤1.33 m) | M |
| A6 | Whole-world coverage incl. poles and ±180° | M |
| A7 | Reject invalid coordinates (NaN, ∞) and invalid codes (length, characters) | M |
| A8 | Admin prefixes never influence the geographical code | M |
| A9 | Integer-only grid arithmetic (no float rounding errors) | M |
| A10 | Case-insensitive decoding; ignore spaces, `-`, `.` inside the code | S |

## B. Administrative prefixes
| ID | Requirement | Pri |
|---|---|---|
| B1 | Region and district found by point-in-polygon on the **cell center** | M |
| B2 | Prefix codes are generated from the OCHA dataset; P-code stored as permanent key | M |
| B3 | Outside all districts → code only, with a note | M |
| B4 | No contested-area markings | M |
| B5 | Never invent boundaries or identifiers | M |

## C. Map explorer
| ID | Requirement | Pri |
|---|---|---|
| C1 | Four engines (Leaflet, OpenLayers, MapLibre, Mapbox) behind one interface | M |
| C2 | Switching engine keeps selection, view and settings | M |
| C3 | Select by click, device location, manual lat/lon, dragging the marker | M |
| C4 | Popup: full address, breakdown, names, lat/lon, cell size, cell center, two copy buttons; updates live | M |
| C5 | Regions visible zoomed out, districts fade in; smooth opacity by zoom; configurable thresholds | M |
| C6 | No overlapping labels; selected region/district highlighted | M |
| C7 | SVA grid overlay from the real algorithm; selected cell + neighbours; labels where practical | M |
| C8 | Viewport-limited grid rendering (cap on cells drawn) | M |
| C9 | Mapbox optional; token via environment variable | M |

## D. Research dashboard
| ID | Requirement | Pri |
|---|---|---|
| D1 | Encoder and decoder panels | M |
| D2 | Step-by-step explanation generated from the real implementation | M |
| D3 | Precision table by length and by latitude | M |
| D4 | Validation panel running the test suite in the browser | S |
| D5 | Library comparison page with measured numbers | M |

## E. Settings
All toggles in the brief §9 (map, algorithm, visualization), applied immediately and persisted in the URL/localStorage. **M**

## F. Non-functional
| ID | Requirement | Pri |
|---|---|---|
| F1 | `sva-core` has zero runtime dependencies | M |
| F2 | Dark and light themes; responsive; shadcn/ui | M |
| F3 | Credit OCHA/HDX (CC BY-IGO) and map tile providers on every map | M |
| F4 | Encode < 5 µs per call in the browser | S |
