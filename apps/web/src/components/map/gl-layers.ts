/**
 * Layer definitions shared by the MapLibre and Mapbox engines. Both implement the
 * Mapbox/MapLibre style specification, so the SVA layers are the same; everything
 * else (basemap, token, glyphs, licensing) is engine-specific.
 */
import type { FeatureCollection, Point } from 'geojson';
import type { Toggles, Visual } from '@/lib/settings';
import type { Scene } from '@/lib/scene';
import { MAP, highlightColor } from './types';

// Minimal structural type covering what we call on maplibregl.Map and mapboxgl.Map.
export interface GlMap {
  addSource(id: string, src: unknown): unknown;
  getSource(id: string): unknown;
  addLayer(layer: unknown): unknown;
  getLayer(id: string): unknown;
  setPaintProperty(layer: string, prop: string, value: unknown): unknown;
  setLayoutProperty(layer: string, prop: string, value: unknown): unknown;
  setFilter(layer: string, filter: unknown): unknown;
}

/** Zoom by which the district fill has faded back to a faint tint (street level). */
export const DISTRICT_FILL_OUT = 14;

const EMPTY: FeatureCollection = { type: 'FeatureCollection', features: [] };

function labelPoints(fc: Scene['regions'] | Scene['districts']): FeatureCollection<Point> {
  if (!fc) return EMPTY as FeatureCollection<Point>;
  return {
    type: 'FeatureCollection',
    features: fc.features.map((f) => ({ type: 'Feature', properties: f.properties, geometry: { type: 'Point', coordinates: f.properties.label } })),
  };
}

export const SOURCES = ['regions', 'districts', 'region-labels', 'district-labels', 'grid', 'grid-labels', 'selection'] as const;

export function addSvaLayers(map: GlMap, font: string[]) {
  for (const id of SOURCES) {
    if (!map.getSource(id)) map.addSource(id, { type: 'geojson', data: EMPTY, ...(id === 'regions' || id === 'districts' ? { promoteId: 'pcode' } : {}) });
  }
  const layers = [
    { id: 'region-fill', type: 'fill', source: 'regions', paint: { 'fill-color': MAP.regionFill } },
    { id: 'district-fill', type: 'fill', source: 'districts', paint: { 'fill-color': MAP.districtFill } },
    { id: 'district-line', type: 'line', source: 'districts', paint: { 'line-color': MAP.districtLine, 'line-width': 1.2, 'line-dasharray': [3, 2] } },
    { id: 'region-line', type: 'line', source: 'regions', paint: { 'line-color': MAP.regionLine, 'line-width': 1.8 } },
    { id: 'district-selected', type: 'line', source: 'districts', paint: { 'line-width': 3 } },
    { id: 'grid-line', type: 'line', source: 'grid', paint: { 'line-color': MAP.grid, 'line-width': 1 } },
    { id: 'selection-fill', type: 'fill', source: 'selection', paint: {} },
    { id: 'selection-line', type: 'line', source: 'selection', paint: {} },
    { id: 'grid-label', type: 'symbol', source: 'grid-labels', layout: { 'text-field': ['get', 'label'], 'text-font': font, 'text-size': 11, 'text-allow-overlap': false }, paint: { 'text-color': MAP.selected, 'text-halo-color': MAP.halo, 'text-halo-width': 1.5 } },
    { id: 'region-label', type: 'symbol', source: 'region-labels', layout: { 'text-field': ['get', 'name'], 'text-font': font, 'text-size': 13, 'text-transform': 'uppercase', 'text-letter-spacing': 0.06 }, paint: { 'text-color': MAP.label, 'text-halo-color': MAP.halo, 'text-halo-width': 2 } },
    { id: 'district-label', type: 'symbol', source: 'district-labels', layout: { 'text-field': ['get', 'name'], 'text-font': font, 'text-size': 12 }, paint: { 'text-color': MAP.label, 'text-halo-color': MAP.halo, 'text-halo-width': 2 } },
  ];
  for (const l of layers) if (!map.getLayer(l.id)) map.addLayer(l);
}

type SetData = { setData(d: unknown): void };

export function updateSvaData(map: GlMap, scene: Scene) {
  const set = (id: string, data: unknown) => (map.getSource(id) as SetData | undefined)?.setData(data);
  set('regions', scene.regions ?? EMPTY);
  set('districts', scene.districts ?? EMPTY);
  set('region-labels', labelPoints(scene.regions));
  set('district-labels', labelPoints(scene.districts));
  set('grid', scene.grid);
  set('grid-labels', scene.gridLabels);
  set('selection', scene.selection);
}

const zoomRamp = (z0: number, a: number, z1: number, b: number) => ['interpolate', ['linear'], ['zoom'], z0, a, Math.max(z1, z0 + 0.01), b];
/** Zoom must be the top-level input, so the selected-feature boost goes inside each stop. */
const zoomRampSel = (z0: number, a: number, z1: number, b: number, pcode: string, boost: number) => {
  const stop = (x: number) => ['case', ['==', ['get', 'pcode'], pcode], Math.min(1, x * boost), x];
  return ['interpolate', ['linear'], ['zoom'], z0, stop(a), Math.max(z1, z0 + 0.01), stop(b)];
};

/** Paint + visibility from settings: smooth zoom fades via interpolate expressions. */
export function applySvaStyle(map: GlMap, t: Toggles, v: Visual, scene: Scene) {
  const vis = (id: string, on: boolean) => map.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none');
  const hl = highlightColor(v);
  const selR = scene.selectedRegion ?? '';
  const selD = scene.selectedDistrict ?? '';

  vis('region-fill', t.boundaries && t.boundaryFill);
  vis('district-fill', t.boundaries && t.boundaryFill);
  vis('region-line', t.boundaries);
  vis('district-line', t.boundaries);
  vis('district-selected', t.boundaries && !!selD);
  vis('region-label', t.boundaries && t.regionLabels);
  vis('district-label', t.boundaries && t.districtLabels);
  vis('grid-line', t.grid && t.cellBoundaries);
  vis('grid-label', t.grid && t.gridLabels);
  vis('selection-fill', t.grid);
  vis('selection-line', t.grid);

  map.setPaintProperty('region-fill', 'fill-opacity', zoomRampSel(v.regionFadeStart, v.boundaryFillOpacity, v.regionFadeEnd, 0, selR, 1.6));
  map.setPaintProperty('region-line', 'line-opacity', zoomRamp(v.regionFadeStart, 1, v.regionFadeEnd, 0.55));
  const dPeak = v.boundaryFillOpacity * 0.4;
  const dStop = (x: number) => ['case', ['==', ['get', 'pcode'], selD], Math.min(1, x * 1.8), x];
  const zEnd = Math.max(v.districtFadeEnd + 0.01, DISTRICT_FILL_OUT);
  map.setPaintProperty('district-fill', 'fill-opacity', ['interpolate', ['linear'], ['zoom'], v.districtFadeStart, dStop(0.01), Math.max(v.districtFadeEnd, v.districtFadeStart + 0.01), dStop(dPeak), zEnd, dStop(0.03)]);
  map.setPaintProperty('district-line', 'line-opacity', zoomRamp(v.districtFadeStart, 0, v.districtFadeEnd, 1));
  map.setFilter('district-selected', ['==', ['get', 'pcode'], selD]);
  map.setPaintProperty('district-selected', 'line-color', hl);
  map.setPaintProperty('district-selected', 'line-opacity', zoomRamp(v.districtFadeStart, 0, v.districtFadeEnd, 1));
  map.setPaintProperty('region-label', 'text-opacity', zoomRamp(v.regionLabelMax - 0.5, 1, v.regionLabelMax, 0));
  map.setPaintProperty('district-label', 'text-opacity', zoomRamp(v.districtLabelMin, 0, v.districtLabelMin + 0.5, 1));
  map.setPaintProperty('grid-line', 'line-opacity', v.gridOpacity);
  map.setPaintProperty('grid-label', 'text-opacity', v.gridOpacity);
  map.setPaintProperty('selection-fill', 'fill-color', hl);
  map.setPaintProperty('selection-fill', 'fill-opacity', ['match', ['get', 'kind'], 'selected', 0.25, 0.07]);
  map.setPaintProperty('selection-line', 'line-color', hl);
  map.setPaintProperty('selection-line', 'line-width', ['match', ['get', 'kind'], 'selected', 2.5, 1]);
}
