import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { CODE_LENGTHS, decode, encode, type CodeLength } from '../src';

// Inputs are quantized to 1e-7°, so a point may sit up to half a step outside its cell.
const TOL = 5.1e-8;
// Float error in computed cell bounds only.
const EPS = 1e-9;
const RUNS = Number(process.env.SVA_RUNS ?? 20_000);

const lat = fc.double({ min: -90, max: 90, noNaN: true });
const lon = fc.double({ min: -180, max: 180, noNaN: true, maxExcluded: true });
const len = fc.constantFrom(...CODE_LENGTHS) as fc.Arbitrary<CodeLength>;

describe('properties', () => {
  it('the decoded cell contains the input point', () => {
    fc.assert(
      fc.property(lat, lon, len, (a, b, L) => {
        // Compare against the quantized point the encoder actually uses (spec §4.1–4.2):
        // rounding can carry 179.99999995° onto 180°, which wraps to −180°.
        const qa = Math.floor(a * 1e7 + 0.5) / 1e7;
        let qb = Math.floor(b * 1e7 + 0.5) / 1e7;
        if (qb >= 180) qb -= 360;
        const d = decode(encode(a, b, L));
        return d.south - EPS <= qa && qa <= d.north + EPS && d.west - EPS <= qb && qb <= d.east + EPS;
      }),
      { numRuns: RUNS },
    );
  });

  it('encoding the cell center gives the same code', () => {
    fc.assert(
      fc.property(lat, lon, len, (a, b, L) => {
        const c = encode(a, b, L);
        const d = decode(c);
        return encode(d.centerLat, d.centerLon, L) === c;
      }),
      { numRuns: RUNS },
    );
  });

  it('shorter codes are prefixes of longer ones', () => {
    fc.assert(
      fc.property(lat, lon, (a, b) => {
        const full = encode(a, b, 11);
        return CODE_LENGTHS.every((L) => encode(a, b, L) === full.slice(0, L));
      }),
      { numRuns: RUNS },
    );
  });

  it('is deterministic', () => {
    fc.assert(fc.property(lat, lon, len, (a, b, L) => encode(a, b, L) === encode(a, b, L)), { numRuns: RUNS });
  });

  it('accepts lowercase and separators when decoding', () => {
    fc.assert(
      fc.property(lat, lon, len, (a, b, L) => {
        const c = encode(a, b, L);
        const messy = c.toLowerCase().replace(/(.{3})/g, '$1-').replace(/-$/, '');
        return decode(messy).code === c;
      }),
      { numRuns: 2_000 },
    );
  });
});

describe('uniqueness', () => {
  it('90,000 points at ~1 m spacing near Mogadishu: every distinct cell has a distinct code', () => {
    const byCode = new Map<string, string>();
    for (let i = 0; i < 300; i++) {
      for (let j = 0; j < 300; j++) {
        const d = decode(encode(2.04 + i * 1e-5, 45.31 + j * 1e-5));
        byCode.set(d.code, `${d.row}:${d.col}`);
      }
    }
    expect(new Set(byCode.values()).size).toBe(byCode.size);
    expect(byCode.size).toBe(164 * 251); // 0.003° patch ÷ cell size
  });
});

describe('global coverage', () => {
  it('every 1° grid point encodes, decodes and is contained', () => {
    for (let a = -90; a <= 90; a++) {
      for (let b = -180; b < 180; b++) {
        const d = decode(encode(a, b));
        expect(d.south - TOL <= a && a <= d.north + TOL).toBe(true);
        expect(d.west - TOL <= b && b <= d.east + TOL).toBe(true);
      }
    }
  });
});
