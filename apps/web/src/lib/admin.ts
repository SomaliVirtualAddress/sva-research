import booleanPointInPolygon from '@turf/boolean-point-in-polygon';
import type { Feature, FeatureCollection, MultiPolygon, Polygon } from 'geojson';

export interface DistrictProps {
  pcode: string;
  sourcePcode: string;
  code: string;
  name: string;
  regionPcode: string;
  regionCode: string;
  regionName: string;
  bbox: [number, number, number, number];
  label: [number, number];
}

export interface RegionProps {
  pcode: string;
  code: string;
  name: string;
  datasetName: string;
  bbox: [number, number, number, number];
  label: [number, number];
}

export type DistrictFC = FeatureCollection<Polygon | MultiPolygon, DistrictProps>;
export type RegionFC = FeatureCollection<Polygon | MultiPolygon, RegionProps>;

export interface AdminMatch {
  regionPcode: string;
  regionCode: string;
  regionName: string;
  districtPcode: string;
  districtCode: string;
  districtName: string;
}

export const DATA_VERSION = 'OCHA COD-AB Somalia v3 (2025-01-08)';
export const BOUNDARY_ATTRIBUTION = 'Boundaries © OCHA / HDX, CC BY-IGO';

/**
 * District containing a point (the cell center: decision D7).
 * Bounding-box pre-filter, then point-in-polygon with the boundary counted as inside.
 * Several matches only happen exactly on a shared edge: the lowest P-code wins.
 * Returns null outside every district (decision D8: code only).
 */
export function lookupAdmin(districts: DistrictFC, lat: number, lon: number): AdminMatch | null {
  const hits: Feature<Polygon | MultiPolygon, DistrictProps>[] = [];
  for (const f of districts.features) {
    const [w, s, e, n] = f.properties.bbox;
    if (lon < w || lon > e || lat < s || lat > n) continue;
    if (booleanPointInPolygon([lon, lat], f)) hits.push(f);
  }
  if (!hits.length) return null;
  hits.sort((a, b) => a.properties.pcode.localeCompare(b.properties.pcode));
  const p = hits[0]!.properties;
  return {
    regionPcode: p.regionPcode, regionCode: p.regionCode, regionName: p.regionName,
    districtPcode: p.pcode, districtCode: p.code, districtName: p.name,
  };
}

let cache: Promise<{ regions: RegionFC; districts: DistrictFC }> | null = null;

/** Loads the processed boundary files from /public/data once per page load. */
export function loadBoundaries() {
  cache ??= Promise.all([
    fetch('/data/regions.geojson').then((r) => r.json() as Promise<RegionFC>),
    fetch('/data/districts.geojson').then((r) => r.json() as Promise<DistrictFC>),
  ]).then(([regions, districts]) => ({ regions, districts }));
  return cache;
}
