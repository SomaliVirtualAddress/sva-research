# Implementation Plan

## Phase 4 — Interface design (next)
Design in Claude Design: Map Explorer, Algorithm Explorer, Encoder & Decoder, Precision Analysis, Library Comparison, Settings. Dark + light. **Gate:** you approve the screens.

## Phase 5 — Algorithm (`packages/sva-core`)
1. Port `encode`/`decode` from the docs (already tested against the Python sketch).
2. Add `precisionTable()`, `explain(lat, lon, len)` (returns the same steps as ALGORITHM_EXAMPLES §1), `neighbours(code)`, `cellsInBounds(bbox, len, cap)`.
3. Unit + property tests (see TESTING_STRATEGY). **Gate:** all §9 spec vectors pass; 1M random round-trips pass.

## Phase 6 — Map integration
1. Next.js scaffold, shadcn/ui, theme, settings store.
2. Data: reuse build script, add geometry repair + `SO22-UNSPEC`, emit `abbreviations.json`.
3. `lib/admin` lookup + tests.
4. Engines in order: **MapLibre** (reference) → **OpenLayers** → **Leaflet** → **Mapbox** (token-gated).
5. Grid layer, popup, selection, fades.
6. Research pages: encoder/decoder, explainer, precision, validation.
**Gate:** same click gives the same popup on all four engines.

## Phase 7 — Testing and evaluation
Global tests, boundary tests, library measurements, final comparison write-up.

## Folder layout
```
apps/web/            Next.js app
packages/sva-core/   algorithm (no deps)
data/                build script + generated GeoJSON + abbreviations.json
docs/                this documentation
```
