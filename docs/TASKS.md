# Tasks

## Phase 3 — Documentation
- [x] All 19 documents written
- [x] Owner review of algorithm spec, abbreviations table and open decisions (D11–D13)

## Phase 4 — Interface design
- [x] Design system tokens (dark/light, map palette: admin vs grid)
- [x] Map Explorer (popup, settings drawer, engine switcher)
- [x] Algorithm Explorer (step-by-step)
- [x] Encoder & Decoder
- [x] Precision Analysis
- [x] Library Comparison
- [x] Settings
- [x] Owner approval

## Phase 5 — sva-core
- [x] Package scaffold (TS, Vitest, fast-check)
- [x] encode / decode (A1–A4, A7, A9, A10)
- [x] precisionTable, explain, neighbours, cellsInBounds
- [x] Test suite (TESTING_STRATEGY §1)
- [x] Cross-language check vs Python reference

## Phase 6 — Map integration
- [x] Next.js scaffold, Base UI controls in shadcn style, light/dark themes, settings store (saved in the browser; URL sync deferred)
- [x] Data build: geometry repair, `SO22-UNSPEC`, `abbreviations.json`
- [x] Admin lookup (B1–B5) + tests
- [x] Scene layer
- [x] MapLibre engine
- [x] OpenLayers engine
- [x] Leaflet engine
- [x] Mapbox engine (token-gated)
- [x] Grid layer with viewport cap
- [x] Popup with copy buttons
- [x] Zoom fades and label collision
- [x] Research pages

## Phase 6 — follow-ups
- [ ] Verify the Mapbox engine with a real token (not testable without one)
- [ ] Dark map palette (UI theme is dark-aware; map layers use the light palette)

## Phase 7 — Evaluation
- [ ] Global + boundary test runs
- [ ] Library measurements (MAP_LIBRARY_COMPARISON §3)
- [ ] Final report
