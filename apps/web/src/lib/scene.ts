import { CODE_LENGTHS, cellsInBounds, decode, encode, neighbours, type CodeLength, type SvaCell } from '@sva/core';
import type { Feature, FeatureCollection, Point, Polygon } from 'geojson';
import type { DistrictFC, RegionFC } from './admin';

export interface ViewState {
  lat: number;
  lon: number;
  /** Zoom on the MapLibre/Mapbox scale (512 px tiles). */
  zoom: number;
  bounds: { south: number; west: number; north: number; east: number };
  /** Ground metres per screen pixel at the view center. */
  metersPerPixel: number;
}

export interface CellProps { code: string; label: string; kind: 'grid' | 'selected' | 'neighbour' }

/** Everything an engine draws. Built once, engine-neutral. */
export interface Scene {
  regions: RegionFC | null;
  districts: DistrictFC | null;
  grid: FeatureCollection<Polygon, CellProps>;
  gridLabels: FeatureCollection<Point, CellProps>;
  selection: FeatureCollection<Polygon, CellProps>;
  marker: { lat: number; lon: number } | null;
  selectedRegion: string | null;
  selectedDistrict: string | null;
  gridLength: CodeLength | null;
  gridNote: string;
}

export const GRID_CAP = 2000;
const MIN_CELL_PX = 10;
const LABEL_CELL_PX = 70;

export function cellPolygon(c: SvaCell, kind: CellProps['kind'], label = ''): Feature<Polygon, CellProps> {
  return {
    type: 'Feature',
    properties: { code: c.code, label, kind },
    geometry: { type: 'Polygon', coordinates: [[[c.west, c.south], [c.east, c.south], [c.east, c.north], [c.west, c.north], [c.west, c.south]]] },
  };
}

/** The finest length ≤ the selected one whose cells are visible on screen and within the cap. */
export function chooseGridLength(view: ViewState, selected: CodeLength): { length: CodeLength | null; cells: SvaCell[]; note: string } {
  const lengths = CODE_LENGTHS.filter((l) => l <= selected).reverse();
  for (const L of lengths) {
    const sample = decode(encode(view.lat, view.lon, L));
    const minPx = Math.min(sample.heightM, sample.widthM) / view.metersPerPixel;
    if (minPx < MIN_CELL_PX) continue;
    const r = cellsInBounds(view.bounds, L, GRID_CAP);
    if (r.truncated) continue;
    const note = L === selected ? `${L}-character grid, ${r.count} cells` : `${L}-character grid (zoom in for ${selected})`;
    return { length: L, cells: r.cells, note };
  }
  return { length: null, cells: [], note: 'Zoom in to see the grid' };
}

const short = (code: string) => '…' + code.slice(-3);

export function buildScene(args: {
  view: ViewState | null;
  regions: RegionFC | null;
  districts: DistrictFC | null;
  selection: { lat: number; lon: number } | null;
  length: CodeLength;
  showGrid: boolean;
  showNeighbours: boolean;
  selectedRegion: string | null;
  selectedDistrict: string | null;
}): Scene {
  const { view, selection, length } = args;
  let grid: Feature<Polygon, CellProps>[] = [];
  let gridLength: CodeLength | null = null;
  let gridNote = 'Grid hidden';
  if (args.showGrid && view) {
    const g = chooseGridLength(view, length);
    gridLength = g.length;
    gridNote = g.note;
    grid = g.cells.map((c) => cellPolygon(c, 'grid', short(c.code)));
  }
  const sel: Feature<Polygon, CellProps>[] = [];
  if (selection) {
    const code = encode(selection.lat, selection.lon, length);
    if (args.showNeighbours) {
      for (const n of Object.values(neighbours(code))) if (n) sel.push(cellPolygon(decode(n), 'neighbour', short(n)));
    }
    sel.push(cellPolygon(decode(code), 'selected', short(code)));
  }
  let labelsFit = false;
  if (view && gridLength) {
    const s = decode(encode(view.lat, view.lon, gridLength));
    labelsFit = Math.min(s.widthM, s.heightM) / view.metersPerPixel >= LABEL_CELL_PX;
  }
  const labelSource = labelsFit ? grid : [];
  const gridLabels: FeatureCollection<Point, CellProps> = {
    type: 'FeatureCollection',
    features: labelSource.map((f) => {
      const ring = f.geometry.coordinates[0]!;
      return { type: 'Feature', properties: f.properties, geometry: { type: 'Point', coordinates: [(ring[0]![0]! + ring[2]![0]!) / 2, (ring[0]![1]! + ring[2]![1]!) / 2] } };
    }),
  };
  return {
    regions: args.regions, districts: args.districts,
    grid: { type: 'FeatureCollection', features: grid },
    gridLabels,
    selection: { type: 'FeatureCollection', features: sel },
    marker: selection, selectedRegion: args.selectedRegion, selectedDistrict: args.selectedDistrict,
    gridLength, gridNote,
  };
}

/** Ground metres per pixel from the visible bounds and the map's pixel width. */
export function metersPerPixel(bounds: ViewState['bounds'], widthPx: number, lat: number) {
  let dLon = bounds.east - bounds.west;
  if (dLon < 0) dLon += 360;
  return (dLon * 111_320 * Math.cos((lat * Math.PI) / 180)) / Math.max(widthPx, 1);
}

/** District fill: rises to its peak by z1, then fades to a faint tint by `out` (street level). */
export function districtFill(zoom: number, z0: number, z1: number, peak: number, out = 14) {
  return zoom <= z1 ? fade(zoom, z0, z1, 0.01, peak) : fade(zoom, z1, Math.max(out, z1 + 0.01), peak, 0.03);
}

/** Opacity for a fade between two zooms: from `a` (at z0) to `b` (at z1). */
export function fade(zoom: number, z0: number, z1: number, a: number, b: number) {
  if (zoom <= z0) return a;
  if (zoom >= z1) return b;
  return a + ((zoom - z0) / (z1 - z0)) * (b - a);
}
