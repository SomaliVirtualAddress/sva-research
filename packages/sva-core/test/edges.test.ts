import { describe, expect, it } from 'vitest';
import {
  MAX_PRODUCTS, SvaError, cellsInBounds, decode, encode, explain, formatAddress, formatCode,
  isValidCode, neighbours, parseAddress, precisionTable, validateCode,
} from '../src';

describe('cell boundaries', () => {
  it('points 2 cm apart across a cell line get neighbouring codes', () => {
    expect(encode(2.046907, 45.3182)).toBe('JMBJWPMFLJ');
    expect(encode(2.0469072, 45.3182)).toBe('JMBJWPMFLR');
  });

  it('a point exactly on a line belongs to the cell to its north and east', () => {
    // The equator and the prime meridian are cell lines at every length.
    const d = decode(encode(0, 0));
    expect(d.south).toBe(0);
    expect(d.west).toBe(0);
    expect(encode(-1e-7, 0)[0]).toBe('H');
    expect(encode(0, 0)[0]).toBe('J');
  });

  it('wraps longitude both ways', () => {
    expect(encode(0, -540)).toBe(encode(0, 180));
    expect(encode(10, 190)).toBe(encode(10, -170));
  });

  it('clamps latitude beyond the poles', () => {
    expect(encode(95, 0)).toBe(encode(90, 0));
    expect(encode(-95, 0)).toBe(encode(-90, 0));
  });
});

describe('invalid input', () => {
  it.each([[NaN, 0], [0, NaN], [Infinity, 0], [0, -Infinity]])('rejects encode(%s, %s)', (a, b) => {
    expect(() => encode(a, b)).toThrow(SvaError);
  });

  it('rejects invalid lengths', () => {
    expect(() => encode(0, 0, 7 as never)).toThrow(/invalid length/);
  });

  it.each(['', 'ABC', 'JMBJWPM', 'JMBJWPMFL0', 'JMBJWPMFLA', 'JMBJWPMFLJJJ', 'JMBJ_WPMF'])('rejects code %j', (c) => {
    expect(isValidCode(c)).toBe(false);
    expect(() => decode(c)).toThrow(SvaError);
  });

  it('explains why a code is invalid', () => {
    expect(validateCode('JMBJWPMFL0')).toMatch(/"0"/);
    expect(validateCode('ABC')).toMatch(/length 3/);
  });
});

describe('neighbours', () => {
  it('matches the values shown in the Map Explorer design', () => {
    expect(neighbours('JMBJWPMFLJ')).toEqual({
      N: 'JMBJWPMFLR', NE: 'JMBJWPMFLS', E: 'JMBJWPMFLK', SE: 'JMBJWPMFLB',
      S: 'JMBJWPMFL9', SW: 'JMBJWPMFKH', W: 'JMBJWPMFKQ', NW: 'JMBJWPMFKY',
    });
  });

  it('has no neighbours beyond the pole and wraps at ±180°', () => {
    const n = neighbours(encode(90, 0));
    expect(n.N).toBeNull();
    expect(n.S).not.toBeNull();
    expect(decode(neighbours(encode(0, 179.9999999)).E!).west).toBeCloseTo(-180, 9);
  });
});

describe('cellsInBounds', () => {
  it('returns every cell touching a small box, without gaps', () => {
    const { cells, truncated } = cellsInBounds({ south: 2.0468, west: 45.3181, north: 2.047, east: 45.3183 }, 10);
    expect(truncated).toBe(false);
    expect(cells.length).toBe(12 * 18);
    expect(new Set(cells.map((c) => c.code)).size).toBe(cells.length);
  });

  it('refuses to return more than the cap', () => {
    const r = cellsInBounds({ south: 0, west: 40, north: 12, east: 52 }, 10);
    expect(r.truncated).toBe(true);
    expect(r.cells).toHaveLength(0);
  });

  it('handles a box across the antimeridian', () => {
    const r = cellsInBounds({ south: 0, west: 170, north: 10, east: -170 }, 2);
    expect(r.cells.map((c) => c.code)).toEqual(expect.arrayContaining([encode(5, 175, 2), encode(5, -175, 2)]));
  });
});

describe('precision', () => {
  it('meets the ~3 m target at 10 characters', () => {
    const r = precisionTable(0).find((x) => x.length === 10)!;
    expect(r.heightM).toBeCloseTo(2.04, 2);
    expect(r.widthM).toBeCloseTo(1.33, 2);
    expect(Math.max(r.heightM, r.widthM)).toBeLessThan(3);
  });

  it('width varies by at most 2.2% across Somalia', () => {
    const w0 = precisionTable(0)[5]!.widthM;
    const w12 = precisionTable(12)[5]!.widthM;
    expect(1 - w12 / w0).toBeLessThan(0.022);
  });

  it('all intermediate products are safe JavaScript integers', () => {
    expect(MAX_PRODUCTS.lat).toBeLessThan(Number.MAX_SAFE_INTEGER);
    expect(MAX_PRODUCTS.lon).toBeLessThan(Number.MAX_SAFE_INTEGER);
  });
});

describe('explain()', () => {
  it('reproduces the worked example in ALGORITHM_EXAMPLES.md', () => {
    const e = explain(2.0469, 45.3182);
    expect(e.normalized).toMatchObject({ latS: 920_469_000, lonS: 2_253_182_000 });
    expect(e.finest).toMatchObject({ row: 20_116_330, col: 131_953_227, rowProduct: 70_721_474_208_000 });
    expect(e.grid.map((g) => g.symbol).join('')).toBe('LJJ');
    expect(e.pairs.map((p) => p.lat)).toEqual([14, 8, 25, 17]);
    expect(e.pairs.map((p) => p.lon)).toEqual([17, 14, 19, 11]);
    expect(e.code).toBe('JMBJWPMFLJ');
  });
});

describe('addresses', () => {
  it('formats and parses full addresses', () => {
    expect(formatCode('JMBJWPMFLJ')).toBe('JMBJ WPMF LJ');
    expect(formatAddress('JMBJWPMFLJ', 'bn', 'hwa')).toBe('BN-HWA-JMBJ WPMF LJ');
    expect(formatAddress('JMBNPCWXP4')).toBe('JMBN PCWX P4');
    expect(parseAddress('BN-HWA-JMBJ WPMF LJ')).toEqual({ regionCode: 'BN', districtCode: 'HWA', code: 'JMBJWPMFLJ' });
    expect(parseAddress('jmbj-wpmf-lj')).toEqual({ code: 'JMBJWPMFLJ' });
  });
});
