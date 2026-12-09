# SVA Algorithm Specification

**Somali Virtual Address — Geographical Location Code**
Version: 0.1 · Status: approved design, documented in Phase 3 · Date: 2026-12-09

This document defines the SVA geographical code completely. A developer should be able to build a compatible encoder and decoder from this document alone. Section 9 lists test values that any implementation must reproduce exactly.

---

## 1. Decisions this spec is built on

| # | Decision | Chosen option |
|---|---|---|
| D1 | Coverage | Whole world. Somalia is not treated as a special case |
| D2 | Grid structure | Nested rectangular grid in degrees |
| D3 | Precision target | About 3 × 3 m, as small as is practical |
| D4 | Alphabet | 28 symbols, no vowels (option C) |
| D5 | Spoken form | Somali letter names (X is said "xa") |
| D6 | Admin prefixes | People see letter codes; the P-code is stored behind them |
| D7 | Prefix lookup point | The cell's **center** |
| D8 | Outside Somalia | Show the geographical code only |
| D9 | Contested areas | No special handling; follow HDX boundaries as published |
| D10 | Display | Stored with no separators; shown as `XXXX XXXX XX` |
| D11 | Check character | None in v0.1 |
| D12 | Full address form | `RR-DDD-XXXX XXXX XX` |
| D17 | Region names | Somali names for the four regions HDX publishes in English |

---

## 2. Alphabet

```
Value:   0 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20 21 22 23 24 25 26 27
Symbol:  2 3 4 5 6 7 8 9 B C D  F  G  H  J  K  L  M  N  P  Q  R  S  T  V  W  X  Y
```

- **Removed:** `0 1` (look like O, I, L), all vowels `A E I O U` (so codes can't spell words), and `Z` (looks like 2).
- **Known risks:** `S`/`5` and `B`/`8` can look alike in handwriting. If `S` and `H` (also `D`+`H`, `K`+`H`) sit next to each other, a Somali reader may say them as one sound. Showing codes in groups reduces this. See ALGORITHM_LIMITATIONS.
- **Case:** encoders output uppercase. Decoders must accept lowercase, and must ignore spaces and the characters `-` and `.` inside the geographical code.

---

## 3. Grid structure

### 3.1 Pair section (characters 1–8)

Characters are read in pairs. In each pair, the **first character is the latitude digit** and the **second is the longitude digit**. Each pair splits the current cell into 28 rows × 28 columns.

The first pair works on the whole world: latitude from −90 to +90 and longitude from −180 to +180.

### 3.2 Grid section (characters 9–11)

Each grid character splits the current cell into **4 rows × 7 columns** (28 sub-cells). The symbol's value comes from:

```
value = rowDigit × 7 + colDigit        rowDigit ∈ 0..3 (from south), colDigit ∈ 0..6 (from west)
```

The pair section produces cells that are about twice as wide as they are tall. Splitting into 4 rows × 7 columns makes them close to square.

### 3.3 Valid lengths

**2, 4, 6, 8, 9, 10, 11.** The default length is **10**.

Every code is a prefix of the longer codes for the same point: `encode(p, L) = encode(p, 11)[0:L]`.

### 3.4 Cell sizes

| Length | Rows (world) | Columns (world) | Δlat (°) | Δlon (°) | Height | Width at 0° | Width at 12°N |
|---|---|---|---|---|---|---|---|
| 2 | 28 | 28 | 6.428571 | 12.857143 | 715.6 km | 1,431.3 km | 1,400.0 km |
| 4 | 784 | 784 | 0.229592 | 0.459184 | 25.56 km | 51.12 km | 50.00 km |
| 6 | 21,952 | 21,952 | 0.0082 | 0.0164 | 912.8 m | 1,825.6 m | 1,785.7 m |
| 8 | 614,656 | 614,656 | 2.928e-4 | 5.857e-4 | 32.60 m | 65.20 m | 63.77 m |
| 9 | 2,458,624 | 4,302,592 | 7.321e-5 | 8.367e-5 | 8.15 m | 9.31 m | 9.11 m |
| **10** | **9,834,496** | **30,118,144** | **1.830e-5** | **1.195e-5** | **2.04 m** | **1.33 m** | **1.30 m** |
| 11 | 39,337,984 | 210,827,008 | 4.576e-6 | 1.708e-6 | 0.51 m | 0.19 m | 0.19 m |

Sizes in metres are calculated as:

- height = Δlat × 111,320
- width = Δlon × 111,320 × cos(latitude)

This is a spherical approximation. On the WGS84 ellipsoid, height varies by about ±0.5% between the equator and the poles.

**Latitude effect:**

- Cell height is the same everywhere.
- Cell width shrinks by cos(latitude). Across Somalia (about −1.7° to 12°) the width changes by at most 2.2%.
- At 60° latitude, a 10-character cell is 2.04 × 0.67 m.
- Cells never get bigger than at the equator, so the ~3 m target is met **everywhere on Earth**.

---

## 4. Numbers and rounding (normative)

All grid calculations use **whole numbers only**. Every intermediate value stays below 2⁵³, so JavaScript's ordinary `Number` type is exact. There is no need for `BigInt`.

### 4.1 Rounding the input

```
latQ = floor(lat × 10^7 + 0.5)      // units of 1e-7 degree (~1.1 cm)
lonQ = floor(lon × 10^7 + 0.5)
```

`floor(x + 0.5)` is used on purpose so every language rounds the same way. Python's `round()` and some other built-in rounding functions differ on halves, so don't use them.

### 4.2 Normalizing

```
latQ = clamp(latQ, −900,000,000, +900,000,000)
latS = latQ + 900,000,000                       // 0 … 1,800,000,000
lonS = mod(lonQ + 1,800,000,000, 3,600,000,000) // 0 … 3,599,999,999, always ≥ 0
```

`mod` must return a non-negative result. In JavaScript, use `((a % m) + m) % m`.

### 4.3 Finding the finest row and column (11-character grid)

```
R11 = 28^4 × 4^3 = 39,337,984          C11 = 28^4 × 7^3 = 210,827,008
row = floor(latS × 76,832 / 3,515,625)     // = latS × R11 / 1.8e9, reduced
col = floor(lonS × 823,543 / 14,062,500)   // = lonS × C11 / 3.6e9, reduced
row = min(row, R11 − 1)                    // the north pole goes into the top row
```

The constants are the exact reduced fractions:

- 76,832 / 3,515,625 = R11 / 1,800,000,000
- 823,543 / 14,062,500 = C11 / 3,600,000,000

The largest products are:

- 1.8e9 × 76,832 = 1.383 × 10¹⁴
- 3.6e9 × 823,543 = 2.965 × 10¹⁵

Both are below 2⁵³ ≈ 9.007 × 10¹⁵.

### 4.4 Which cell owns a boundary

Cells include their south and west edges and exclude their north and east edges. A point lying exactly on a line belongs to the cell to its **north and east**.

The two exceptions:

- latitude +90° belongs to the top row;
- longitude +180° wraps to −180°.

---

## 5. Encoding

```
function encode(lat, lon, length = 10):
  1. Reject the input if lat or lon is NaN or infinite, or if length ∉ {2,4,6,8,9,10,11}.
  2. Find row and col as in §4.
  3. Grid section, worked from the smallest unit up:
       for i in 1..3:
         g[3−i] = (row mod 4) × 7 + (col mod 7)
         row = row div 4 ; col = col div 7
  4. Pair section:
       for i in 1..4:
         latDigit[4−i] = row mod 28 ; lonDigit[4−i] = col mod 28
         row = row div 28 ; col = col div 28
  5. code = A[latDigit0] A[lonDigit0] A[latDigit1] A[lonDigit1] … A[lonDigit3] A[g0] A[g1] A[g2]
  6. return the first `length` characters of code
```

Notes:

- When step 4 finishes, row and col are both 0, because R11 and C11 are exactly 28⁴ × 4³ and 28⁴ × 7³.
- Latitude outside ±90 is clamped. A spec-compliant UI should warn when this happens.

---

## 6. Decoding

```
function decode(code):
  1. s = uppercase(code) with spaces, '-' and '.' removed
  2. Reject s if len(s) ∉ {2,4,6,8,9,10,11} or it contains a character not in A
  3. row = col = 0 ; nRows = nCols = 1
     for each pair (a, b) in s[0 : min(len, 8)]:
        row = row × 28 + val(a) ; col = col × 28 + val(b) ; nRows ×= 28 ; nCols ×= 28
     for each character g in s[8 :]:
        v = val(g) ; row = row × 4 + (v div 7) ; col = col × 7 + (v mod 7)
        nRows ×= 4 ; nCols ×= 7
  4. south = −90 + row × 180 / nRows        north = south + 180 / nRows
     west  = −180 + col × 360 / nCols       east  = west + 360 / nCols
     center = ((south + north)/2, (west + east)/2)
  5. heightM = (north − south) × 111,320
     widthM  = (east − west) × 111,320 × cos(centerLat)
  6. return {south, west, north, east, centerLat, centerLon, heightM, widthM, length}
```

Every combination of alphabet symbols at a valid length is a real cell somewhere on Earth. The only invalid codes are those with a wrong length or a symbol outside the alphabet. Unlike Plus Codes, there are no reserved values to check.

---

## 7. The full address

```
FULL  = REGIONCODE "-" DISTRICTCODE "-" GEOCODE            e.g.  BN-HWA-JMBJ WPMF LJ  (Mogadishu test point → Hawl Wadaag, Banadir)
```

1. Decode GEOCODE to get its cell center (C).
2. Find the district polygon in `som_adm2` that contains C (point-in-polygon). That district gives both the district and region P-codes.
3. Turn the P-codes into the region and district letter codes using the abbreviation table. The table and its naming rules are defined in ADMINISTRATIVE_BOUNDARIES.md and generated from the real data. The P-code is the permanent identifier.
4. If no district contains C, the address is **GEOCODE only** (decision D8).
5. The prefixes never feed into the geographical calculation. A change to the boundaries can change a prefix, but never the GEOCODE.

When parsing a full address, the decoder uses only GEOCODE. It may also check that the prefix matches its own lookup and warn the user if they disagree.

---

## 8. Worked example: Mogadishu (2.0469°, 45.3182°)

| Step | Calculation | Result |
|---|---|---|
| Round input | 2.0469 × 10⁷, 45.3182 × 10⁷ | latQ = 20,469,000 · lonQ = 453,182,000 |
| Normalize | +9e8 · +1.8e9 | latS = 920,469,000 · lonS = 2,253,182,000 |
| Row | 920,469,000 × 76,832 = 70,721,474,208,000 ÷ 3,515,625 | **row = 20,116,330** |
| Column | 2,253,182,000 × 823,543 = 1,855,592,263,826,000 ÷ 14,062,500 | **col = 131,953,227** |
| Grid character 11 | row mod 4 = 2, col mod 7 = 0 → 2×7+0 = 14 | `J` |
| Grid character 10 | 2, 0 → 14 | `J` |
| Grid character 9 | 2, 2 → 16 | `L` |
| After grid section | row = 314,317 · col = 384,703 | |
| Latitude digits | 314,317 = 14·28³ + 8·28² + 25·28 + 17 | 14, 8, 25, 17 → `J B W M` |
| Longitude digits | 384,703 in base 28 | 17, 14, 19, 11 → `M J P F` |
| Interleave the pairs | J M · B J · W P · M F | `JMBJWPMF` |
| 11-character code | | `JMBJWPMFLJJ` |
| **10-character code** | | **`JMBJWPMFLJ`**, shown as `JMBJ WPMF LJ` |

**Decoding `JMBJWPMFLJ`:**

| Value | Result |
|---|---|
| South / north | 2.0468888° / 2.0469071° |
| West / east | 45.3181989° / 45.3182108° |
| Center | 2.0468980°, 45.3182049° |
| Cell size | 2.04 m × 1.33 m (height × width) |
| Center vs. input | The input is 0.22 m north and 0.54 m west of the center, less than half a cell in each direction, as it should be |

---

## 9. Test values (implementations must match exactly)

| Input (lat, lon) | Length 10 | Length 11 | Notes |
|---|---|---|---|
| 2.0469, 45.3182 | `JMBJWPMFLJ` | `JMBJWPMFLJJ` | Mogadishu |
| 9.5600, 44.0650 | `KMHFMXWY6B` | `KMHFMXWY6B5` | Hargeisa |
| −0.3582, 42.5454 | `HMXBGNBCRD` | `HMXBGNBCRDD` | Kismaayo (south of the equator) |
| 0, 0 | `JJ22222222` | `JJ222222222` | Point exactly on a line → cell to the north and east |
| 0, 180 | `J222222222` | | +180 wraps to −180 |
| 0, 540 | `J222222222` | | Longitude wraps |
| 90, 0 | `YJY2Y2Y2RR` | | North pole is clamped into the top row |
| −90, 0 | `2J22222222` | | |

**Codes that must be rejected:** `ABC` (wrong length), `JMBJWPM` (length 7), `JMBJWPMFL0` (`0` is not in the alphabet), and the empty string.

---

## 10. Checks run on this design

The checks used the reference sketch (`sva_reference.py`, exact integer arithmetic):

| Check | Result |
|---|---|
| 200,000 random points × 7 lengths | Each decoded cell contains its input point, allowing 5×10⁻⁸° for input rounding |
| Same set: encode(decode(c).center) = c | Passes |
| Prefix property for lengths 2–11 | Passes |
| 300 × 300 points at ~1 m spacing near Mogadishu (they fall in 41,164 cells) | Every one of the 41,164 cells has a different code |
| Poles, ±180°, longitude wrap, invalid codes | As in §9 |

---

## 11. Not covered in v0.1

These are deferred, each with a reason:

- **Short codes using a reference point** (Plus Codes style): deferred to a later version. The admin prefix could serve as the reference point.
- **Check character:** not included in v0.1 (decision D11). A later version could add an optional check character, written apart from the code (e.g. after a slash) so it never clashes with 11-character codes.
- **Ellipsoid-exact sizes:** we use a sphere for display. Positions themselves don't depend on this choice.
- **Banning letter pairs like `SH`:** not banned. Display grouping is used instead (see the limitations document).
