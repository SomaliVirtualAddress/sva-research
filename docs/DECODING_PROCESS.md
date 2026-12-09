# Decoding Process

## Steps
1. **Clean** — uppercase; remove spaces, `-`, `.`.
2. **Validate** — length ∈ {2,4,6,8,9,10,11}; every character in the alphabet.
3. **Rebuild row/col** — pairs: `row = row·28 + lat`, `col = col·28 + lon`. Grid chars: `row = row·4 + ⌊v/7⌋`, `col = col·7 + (v mod 7)`. Track `nRows`, `nCols`.
4. **Bounds** — `south = −90 + row·180/nRows`, `west = −180 + col·360/nCols`, plus one cell height/width.
5. **Center and size** — midpoint; `heightM = Δlat·111320`, `widthM = Δlon·111320·cos(centerLat)`.

## Reference implementation (TypeScript)
```ts
export interface SvaCell { code: string; length: number; south: number; west: number; north: number; east: number;
  centerLat: number; centerLon: number; heightM: number; widthM: number; }

export function decode(input: string): SvaCell {
  const s = input.toUpperCase().replace(/[\s.\-]/g, '');
  if (!LENGTHS.includes(s.length as any)) throw new RangeError('invalid code length');
  let row = 0, col = 0, nR = 1, nC = 1;
  const val = (ch: string) => { const v = ALPHABET.indexOf(ch); if (v < 0) throw new RangeError(`invalid character ${ch}`); return v; };
  for (let i = 0; i < Math.min(s.length, 8); i += 2) { row = row * 28 + val(s[i]); col = col * 28 + val(s[i + 1]); nR *= 28; nC *= 28; }
  for (let i = 8; i < s.length; i++) { const v = val(s[i]); row = row * 4 + Math.floor(v / 7); col = col * 7 + (v % 7); nR *= 4; nC *= 7; }
  const south = -90 + (row * 180) / nR, west = -180 + (col * 360) / nC;
  const north = south + 180 / nR, east = west + 360 / nC;
  const centerLat = (south + north) / 2, centerLon = (west + east) / 2;
  return { code: s, length: s.length, south, west, north, east, centerLat, centerLon,
    heightM: (north - south) * 111_320, widthM: (east - west) * 111_320 * Math.cos((centerLat * Math.PI) / 180) };
}
```

## Notes
- Every valid-looking code is a real cell; there are no reserved ranges.
- Decoding a **full address** (`BN-HWA-JMBJ WPMF LJ`): split on `-`, take everything after the second hyphen as the geographical code. Prefixes are optional when decoding and only used for a consistency warning.
- Ambiguity: `-` is both the address separator and an allowed in-code separator. Rule: a full address has exactly two leading prefix tokens of letters only (2 and 3 characters); in-code hyphens may only appear after them.
- Floating output is for display; the cell identity is the integer (row, col, length).

## Worked example
`JMBJWPMFLJ` → south 2.0468888, north 2.0469071, west 45.3181989, east 45.3182108; center 2.0468980, 45.3182049; 2.04 × 1.33 m. Full trace in `ALGORITHM_EXAMPLES.md`.
