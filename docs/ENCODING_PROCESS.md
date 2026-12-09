# Encoding Process

Normative rules are in `SVA_ALGORITHM_SPECIFICATION.md` §4–5. This file walks through the process with a reference TypeScript implementation.

## Steps
1. **Validate** — lat, lon finite; length ∈ {2,4,6,8,9,10,11}.
2. **Quantize** — `q = floor(x × 1e7 + 0.5)` (1e-7° ≈ 1.1 cm).
3. **Normalize** — clamp lat to ±90°; shift to `latS ∈ [0, 1.8e9]`; wrap lon to `lonS ∈ [0, 3.6e9)`.
4. **Find the finest cell** (11-char grid: 39,337,984 rows × 210,827,008 cols)
   `row = floor(latS × 76832 / 3515625)`, `col = floor(lonS × 823543 / 14062500)`, `row = min(row, R11−1)`.
5. **Peel off the grid characters** (3×, smallest first): `value = (row mod 4)·7 + (col mod 7)`, then `row ÷= 4`, `col ÷= 7`.
6. **Peel off the pair digits** (4×): `latDigit = row mod 28`, `lonDigit = col mod 28`, then `÷= 28`.
7. **Assemble** — lat/lon digits interleaved, then the grid characters; map values to symbols.
8. **Truncate** to the requested length.

## Reference implementation (TypeScript)
```ts
export const ALPHABET = '23456789BCDFGHJKLMNPQRSTVWXY';
const R11 = 39_337_984, LAT_NUM = 76_832, LAT_DEN = 3_515_625;
const LON_NUM = 823_543, LON_DEN = 14_062_500;
export const LENGTHS = [2, 4, 6, 8, 9, 10, 11] as const;

const q7 = (x: number) => Math.floor(x * 1e7 + 0.5);
const mod = (a: number, m: number) => ((a % m) + m) % m;

export function encode(lat: number, lon: number, length = 10): string {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) throw new RangeError('coordinates must be finite');
  if (!LENGTHS.includes(length as any)) throw new RangeError('invalid length');
  const latS = Math.min(Math.max(q7(lat), -9e8), 9e8) + 9e8;
  const lonS = mod(q7(lon) + 1.8e9, 3.6e9);
  let row = Math.min(Math.floor((latS * LAT_NUM) / LAT_DEN), R11 - 1);
  let col = Math.floor((lonS * LON_NUM) / LON_DEN);
  const grid: number[] = [];
  for (let i = 0; i < 3; i++) { grid.unshift((row % 4) * 7 + (col % 7)); row = Math.floor(row / 4); col = Math.floor(col / 7); }
  const la: number[] = [], lo: number[] = [];
  for (let i = 0; i < 4; i++) { la.unshift(row % 28); lo.unshift(col % 28); row = Math.floor(row / 28); col = Math.floor(col / 28); }
  let s = '';
  for (let i = 0; i < 4; i++) s += ALPHABET[la[i]] + ALPHABET[lo[i]];
  for (const g of grid) s += ALPHABET[g];
  return s.slice(0, length);
}
```
All products stay below 2⁵³ (largest: 3.6e9 × 823,543 ≈ 2.96 × 10¹⁵), so `Number` is exact.

## Worked example
See `ALGORITHM_EXAMPLES.md` §1 (Mogadishu → `JMBJWPMFLJ`).

## Common mistakes
- Using `Math.round` in Python or C# banker's rounding → different codes on half values.
- Using `%` on negative numbers in JS → negative longitude index. Always use `mod`.
- Computing `(lat + 90) / 180 × R` in floating point → points on a line may land in the wrong cell.
