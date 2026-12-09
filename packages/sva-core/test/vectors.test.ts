import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { decode, encode, type CodeLength } from '../src';

// Spec §9: every implementation must reproduce these exactly.
const SPEC: [number, number, string, string | null][] = [
  [2.0469, 45.3182, 'JMBJWPMFLJ', 'JMBJWPMFLJJ'],
  [9.56, 44.065, 'KMHFMXWY6B', 'KMHFMXWY6B5'],
  [-0.3582, 42.5454, 'HMXBGNBCRD', 'HMXBGNBCRDD'],
  [0, 0, 'JJ22222222', 'JJ222222222'],
  [0, 180, 'J222222222', null],
  [0, 540, 'J222222222', null],
  [90, 0, 'YJY2Y2Y2RR', null],
  [-90, 0, '2J22222222', null],
];

describe('spec §9 test values', () => {
  it.each(SPEC)('encode(%d, %d)', (lat, lon, c10, c11) => {
    expect(encode(lat, lon)).toBe(c10);
    if (c11) expect(encode(lat, lon, 11)).toBe(c11);
  });

  it('decodes the Mogadishu worked example', () => {
    const d = decode('JMBJ WPMF LJ');
    expect(d.south).toBeCloseTo(2.0468888, 7);
    expect(d.north).toBeCloseTo(2.0469071, 7);
    expect(d.west).toBeCloseTo(45.3181989, 7);
    expect(d.east).toBeCloseTo(45.3182108, 7);
    expect(d.heightM).toBeCloseTo(2.04, 2);
    expect(d.widthM).toBeCloseTo(1.33, 2);
  });
});

describe('cross-language: matches the Python reference sketch', () => {
  const fixtures: { lat: number; lon: number; length: CodeLength; code: string; south: number; west: number; north: number; east: number }[] =
    JSON.parse(readFileSync(new URL('./fixtures/python-reference.json', import.meta.url), 'utf8'));

  it(`all ${fixtures.length} encodings and decodings agree`, () => {
    for (const f of fixtures) {
      expect(encode(f.lat, f.lon, f.length)).toBe(f.code);
      const d = decode(f.code);
      expect(d.south).toBeCloseTo(f.south, 9);
      expect(d.west).toBeCloseTo(f.west, 9);
      expect(d.north).toBeCloseTo(f.north, 9);
      expect(d.east).toBeCloseTo(f.east, 9);
    }
  });
});
