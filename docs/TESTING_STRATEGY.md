# Testing Strategy

## 1. Algorithm (Vitest + fast-check) — highest priority
| Test | Kind | Pass condition |
|---|---|---|
| Spec vectors | Fixed | All rows of spec §9 match exactly |
| Round-trip containment | Property, 1M points × 7 lengths | Input inside decoded cell (± 5e-8° quantization) |
| Center stability | Property | `encode(decode(c).center, len) === c` |
| Prefix property | Property | `encode(p, L) === encode(p, 11).slice(0, L)` |
| Determinism | Property | Same input twice → same output |
| Uniqueness | 300 × 300 points at ~1 m spacing near Mogadishu (41,164 cells) | Distinct codes ↔ distinct cells |
| Grid lines | Fixed | Points 1e-7° either side of a decoded edge get neighbouring codes |
| Global coverage | Fixed grid of lat −90…90 step 1°, lon −180…180 step 1° | Encodes, decodes, contains |
| Poles, ±180, lon wrap (540, −540) | Fixed | As spec |
| Invalid input | Fixed | NaN, ±∞, bad length, bad char → RangeError |
| Cross-language | CI job | TS output = Python reference for 10k random points |
| Integer safety | Static | Max product < `Number.MAX_SAFE_INTEGER` asserted |

## 2. Admin lookup
| Test | Pass condition |
|---|---|
| Known places | Mogadishu → SO2207, Hargeisa → SO1201, Kismaayo → SO2801 |
| Sea / Kenya / Ethiopia | No prefix |
| Every district label point | Resolves to its own district |
| Repaired geometries (Bandarbeyla, Doolow, Luuq) | Label point resolves correctly |
| Shared-edge point | Lowest P-code wins, deterministic |
| Abbreviations | Region codes unique; district codes unique within region; table regenerates identically |

## 3. UI / maps (Playwright)
Click → popup content equal across all four engines; engine switch keeps selection; grid cell count ≤ cap; Mapbox disabled without token.

## 4. Performance
Benchmarks (`vitest bench`): encode, decode, cellsInBounds(2,000), admin lookup.
