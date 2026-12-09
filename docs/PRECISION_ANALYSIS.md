# Precision Analysis

All numbers below are calculated, not assumed. Height = Δlat × 111,320 m; width = Δlon × 111,320 × cos(lat) (spherical approximation; WGS84 differs by ≤ ~0.5% in height).

## 1. By code length (equator and 12°N)
| Length | Δlat | Δlon | Height | Width 0° | Width 12°N | Area 0° |
|---|---|---|---|---|---|---|
| 2 | 6.428571° | 12.857143° | 715.6 km | 1,431 km | 1,400 km | 1.02 M km² |
| 4 | 0.229592° | 0.459184° | 25.56 km | 51.12 km | 50.00 km | 1,307 km² |
| 6 | 0.0082° | 0.0164° | 912.8 m | 1,826 m | 1,786 m | 1.67 km² |
| 8 | 2.928e-4° | 5.857e-4° | 32.60 m | 65.20 m | 63.77 m | 2,126 m² |
| 9 | 7.321e-5° | 8.367e-5° | 8.15 m | 9.31 m | 9.11 m | 75.9 m² |
| **10** | **1.830e-5°** | **1.195e-5°** | **2.04 m** | **1.33 m** | **1.30 m** | **2.71 m²** |
| 11 | 4.576e-6° | 1.708e-6° | 0.51 m | 0.19 m | 0.19 m | 0.097 m² |

A 3 × 3 m square is 9 m². The default 10-character cell is **2.71 m² — about 30% of the target area**.

## 2. Effect of latitude (length 10)
| Latitude | Height | Width | Area | Note |
|---|---|---|---|---|
| 0° | 2.04 m | 1.33 m | 2.71 m² | Equator |
| 2° | 2.04 m | 1.33 m | 2.71 m² | Mogadishu |
| 5° | 2.04 m | 1.33 m | 2.70 m² | |
| 10° | 2.04 m | 1.31 m | 2.67 m² | Hargeisa ~9.6° |
| 12° | 2.04 m | 1.30 m | 2.65 m² | Northern tip of Somalia |
| 30° | 2.04 m | 1.15 m | 2.35 m² | Cairo |
| 45° | 2.04 m | 0.94 m | 1.92 m² | |
| 60° | 2.04 m | 0.67 m | 1.36 m² | Oslo |
| 80° | 2.04 m | 0.23 m | 0.47 m² | |

**Conclusion:** cells only shrink away from the equator, so the "≤ 3 m" promise holds globally. Within Somalia (−1.7° to 12°) width varies by **2.2%** — effectively constant.

## 3. Why the grid characters are 4 × 7
After 4 pairs, a cell is 32.6 × 65.2 m (1 : 2). Splitting 28 ways:
| Split (rows × cols) | After 1 char | After 2 chars | Longest side @10 |
|---|---|---|---|
| 28 × 28 per pair (no grid chars) | — | 1.16 × 2.33 m | 2.33 m |
| 7 × 4 | 4.66 × 16.3 m | — | — |
| **4 × 7** | **8.15 × 9.31 m** | **2.04 × 1.33 m** | **2.04 m** |
| 2 × 14 | 16.3 × 4.66 m | 8.15 × 0.33 m | 8.15 m |

4 × 7 gives the squarest cell at 9 characters (ratio 0.88) and the smallest longest side at 10.

## 4. Information efficiency
| System | Chars for ≤3 m longest side | Bits used |
|---|---|---|
| SVA (28) | 10 | 48.1 |
| Plus Codes (20) | 12 (11 chars = 2.8 × 3.5 m, just over) | 51.9 |
| Geohash (32) | 10 (0.6 × 1.2 m) — 9 gives 4.8 m | 50 / 45 |
Minimum information needed for 3 m worldwide: ≈ 46.4 bits. SVA uses 48.1 — about 4% overhead.

## 5. Input resolution and numerical stability
- Inputs are quantized to 1e-7° (≈ 1.1 cm). The smallest cell side (11 chars, 0.19 m) is still 17× larger, so quantization never merges or skips cells.
- Integer arithmetic keeps all intermediate values < 2⁵³: max 2.96 × 10¹⁵ vs 9.007 × 10¹⁵.
- Boundary demo: lat 2.0469070 → `JMBJWPMFLJ`, lat 2.0469072 (2 cm north) → `JMBJWPMFLR`. The line falls exactly where the decoder says it does (2.04690713…).

## 6. Admin data vs cell size
OCHA coordinates are rounded to 1e-5° (~1.1 m), about half a cell. Within ~1 m of a district line, the prefix reflects the data's rounding, not ground truth. This is a data limit, not an algorithm limit (see `ALGORITHM_LIMITATIONS.md`).
