import type { BasemapId, Toggles, Visual } from '@/lib/settings';
import type { Scene, ViewState } from '@/lib/scene';

/** The contract every map engine implements. Engines never compute SVA data themselves. */
export interface EngineProps {
  scene: Scene;
  toggles: Toggles;
  visual: Visual;
  basemap: BasemapId;
  /** Initial camera, on the MapLibre zoom scale. */
  initialView: { lat: number; lon: number; zoom: number };
  onSelect: (lat: number, lon: number) => void;
  onView: (view: ViewState) => void;
}

/** Map palette from the SVA design system (map-* and brand tokens). */
export const MAP = {
  regionLine: '#0E2A4F',
  regionFill: '#1F5FBF',
  districtLine: '#677485',
  districtFill: '#407EDE',
  selected: '#1F5FBF',
  selectedNavy: '#0E2A4F',
  grid: '#407EDE',
  label: '#3D4958',
  halo: '#FFFFFF',
  land: '#F4F6F9',
};

/** Optional: CARTO basemaps need a free key (carto.com/basemaps/apikey); without it tiles carry an "API key required" watermark. */
export const CARTO_KEY = process.env.NEXT_PUBLIC_CARTO_KEY ?? '';

export const RASTER: Record<Exclude<BasemapId, 'none'>, { tiles: string[]; attribution: string; maxzoom: number }> = {
  positron: {
    tiles: [`https://basemaps.cartocdn.com/rastertiles/light_all/{z}/{x}/{y}.png?key=${encodeURIComponent(CARTO_KEY)}`],
    attribution: '© OpenStreetMap contributors © CARTO',
    maxzoom: 20,
  },
  osm: {
    tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
    attribution: '© OpenStreetMap contributors',
    maxzoom: 19,
  },
};

/** The basemap actually used: CARTO falls back to OpenStreetMap when no key is configured. */
export const effectiveBasemap = (b: BasemapId): BasemapId => (b === 'positron' && !CARTO_KEY ? 'osm' : b);

export const highlightColor = (v: Visual) => (v.highlight === 'navy' ? MAP.selectedNavy : MAP.selected);
