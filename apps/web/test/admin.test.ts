import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { decode, encode } from '@sva/core';
import { lookupAdmin, type DistrictFC } from '../src/lib/admin';

const districts: DistrictFC = JSON.parse(readFileSync(new URL('../public/data/districts.geojson', import.meta.url), 'utf8'));
const abbr = JSON.parse(readFileSync(new URL('../public/data/abbreviations.json', import.meta.url), 'utf8'));

describe('admin lookup (TESTING_STRATEGY §2)', () => {
  it.each([
    ['Mogadishu', 2.0469, 45.3182, 'SO2207', 'BN', 'HWA'],
    ['Hargeisa', 9.56, 44.065, 'SO1201', 'WG', 'HAR'],
    ['Kismaayo', -0.3582, 42.5454, 'SO2801', 'JH', 'KIS'],
  ])('%s resolves from its cell center', (_n, lat, lon, pcode, rc, dc) => {
    const c = decode(encode(lat, lon));
    expect(lookupAdmin(districts, c.centerLat, c.centerLon)).toMatchObject({ districtPcode: pcode, regionCode: rc, districtCode: dc });
  });

  it.each([['Indian Ocean', 2.0, 47.0], ['Nairobi', -1.2864, 36.8172], ['Addis Ababa', 9.03, 38.74]])('%s has no prefix', (_n, lat, lon) => {
    expect(lookupAdmin(districts, lat, lon)).toBeNull();
  });

  it('every district label point resolves to its own district (incl. the 3 repaired)', () => {
    for (const f of districts.features) {
      const [lon, lat] = f.properties.label;
      expect(lookupAdmin(districts, lat, lon)?.districtPcode).toBe(f.properties.pcode);
    }
  });

  it('region codes are unique; district codes unique within their region', () => {
    expect(new Set(abbr.regions.map((r: { code: string }) => r.code)).size).toBe(18);
    const pairs = abbr.districts.map((d: { regionCode: string; code: string }) => `${d.regionCode}-${d.code}`);
    expect(new Set(pairs).size).toBe(91);
  });

  it('uses Somali names for the four regions (decision D17)', () => {
    const names = Object.fromEntries(abbr.regions.map((r: { code: string; name: string }) => [r.code, r.name]));
    expect(names).toMatchObject({ JD: 'Jubbada Dhexe', JH: 'Jubbada Hoose', SD: 'Shabeellaha Dhexe', SH: 'Shabeellaha Hoose' });
  });
});
