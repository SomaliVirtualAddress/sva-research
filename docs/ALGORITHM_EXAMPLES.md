# Algorithm Examples

All values produced by the reference implementation (Python and TypeScript agree exactly).

## 1. Mogadishu — full trace (2.0469, 45.3182)

| Step | Working | Result |
|---|---|---|
| Quantize | 2.0469·1e7, 45.3182·1e7 | latQ 20,469,000 · lonQ 453,182,000 |
| Normalize | +9e8, +1.8e9 | latS 920,469,000 · lonS 2,253,182,000 |
| Row | 920,469,000 × 76,832 = 70,721,474,208,000; ÷ 3,515,625 | row 20,116,330 |
| Col | 2,253,182,000 × 823,543 = 1,855,592,263,826,000; ÷ 14,062,500 | col 131,953,227 |
| Grid char 11 | row mod 4 = 2, col mod 7 = 0 → 14 | `J` |
| Grid char 10 | 2, 0 → 14 | `J` |
| Grid char 9 | 2, 2 → 16 | `L` |
| Remaining | row 314,317 · col 384,703 | |
| Lat digits | 314,317 = 14·28³ + 8·28² + 25·28 + 17 | `J B W M` |
| Lon digits | 384,703 = 17·28³ + 14·28² + 19·28 + 11 | `M J P F` |
| Interleave | J M B J W P M F | `JMBJWPMF` |
| Code (10) | | **`JMBJWPMFLJ`** → `JMBJ WPMF LJ` |

**Decoded:** S 2.0468888 · N 2.0469071 · W 45.3181989 · E 45.3182108 · center 2.0468980, 45.3182049 · 2.04 × 1.33 m.
**Admin lookup at center:** Hawl Wadaag (SO2207), Banadir (SO22) → **`BN-HWA-JMBJ WPMF LJ`**.

## 2. The same point at every length
| Length | Code | Center | Cell |
|---|---|---|---|
| 2 | `JM` | 3.2143, 45.0000 | 716 × 1,431 km |
| 4 | `JMBJ` | 1.9515, 45.2296 | 25.6 × 51.1 km |
| 6 | `JMBJWP` | 2.04583, 45.31979 | 913 × 1,826 m |
| 8 | `JMBJWPMF` | 2.046852, 45.318324 | 32.6 × 65.2 m |
| 9 | `JMBJWPMFL` | 2.0468888, 45.3182407 | 8.15 × 9.31 m |
| 10 | `JMBJWPMFLJ` | 2.0468980, 45.3182049 | 2.04 × 1.33 m |
| 11 | `JMBJWPMFLJJ` | 2.0469003, 45.3181997 | 0.51 × 0.19 m |
Each code is the start of the next — that is the hierarchy.

## 3. Other cities
| Place | Input | Code (10) | Address | Cell |
|---|---|---|---|---|
| Hargeisa | 9.5600, 44.0650 | `KMHF MXWY 6B` | `WG-HAR-KMHF MXWY 6B` | 2.04 × 1.31 m |
| Kismaayo | −0.3582, 42.5454 | `HMXB GNBC RD` | `JH-KIS-HMXB GNBC RD` | 2.04 × 1.33 m |
| Open sea | 2.0, 47.0 | `JMBN PCWX P4` | `JMBN PCWX P4` (no prefix) | 2.04 × 1.33 m |

## 4. Edge cases
| Input | Code | Why |
|---|---|---|
| 0, 0 | `JJ22222222` | On both lines → cell to the north-east |
| 0, 180 | `J222222222` | +180 wraps to −180 |
| 0, 540 | `J222222222` | Wraps twice |
| 90, 0 | `YJY2Y2Y2RR` | North pole clamped into top row |
| −90, 0 | `2J22222222` | South pole is the bottom row |
| 2.0469070, 45.3182 | `JMBJWPMFLJ` | 2 cm apart, across a cell line… |
| 2.0469072, 45.3182 | `JMBJWPMFLR` | …give neighbouring codes |

## 5. Invalid inputs
| Input | Result |
|---|---|
| `encode(NaN, 0)` | error: coordinates must be finite |
| `encode(0, 0, 7)` | error: invalid length |
| `decode("ABC")` | error: invalid code length |
| `decode("JMBJWPMFL0")` | error: invalid character 0 |
| `decode("jmbj wpmf lj")` | OK → `JMBJWPMFLJ` |
