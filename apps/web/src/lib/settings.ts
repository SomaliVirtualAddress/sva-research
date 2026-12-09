'use client';

import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CodeLength } from '@sva/core';

export type EngineId = 'leaflet' | 'openlayers' | 'maplibre' | 'mapbox';
export type BasemapId = 'positron' | 'osm' | 'none';
export type ThemeId = 'system' | 'light' | 'dark';

export interface Toggles {
  boundaries: boolean;
  regionLabels: boolean;
  districtLabels: boolean;
  boundaryFill: boolean;
  grid: boolean;
  gridLabels: boolean;
  marker: boolean;
  cellBoundaries: boolean;
  neighbours: boolean;
  showDimensions: boolean;
  showCenter: boolean;
  showCoordinates: boolean;
}

/** Zoom thresholds use the MapLibre/Mapbox scale (512 px tiles). Leaflet and OpenLayers add 1. */
export interface Visual {
  boundaryFillOpacity: number;
  gridOpacity: number;
  regionFadeStart: number;
  regionFadeEnd: number;
  districtFadeStart: number;
  districtFadeEnd: number;
  regionLabelMax: number;
  districtLabelMin: number;
  highlight: 'blue' | 'navy';
}

export interface View { lat: number; lon: number; zoom: number }

export interface SettingsState {
  engine: EngineId;
  basemap: BasemapId;
  theme: ThemeId;
  length: CodeLength;
  display: 'full' | 'code';
  toggles: Toggles;
  visual: Visual;
  selection: { lat: number; lon: number } | null;
  view: View;
  set: (patch: Partial<Omit<SettingsState, 'set' | 'toggle' | 'setVisual' | 'reset'>>) => void;
  toggle: (key: keyof Toggles) => void;
  setVisual: (patch: Partial<Visual>) => void;
  reset: () => void;
}

export const DEFAULTS = {
  engine: 'maplibre' as EngineId,
  basemap: 'positron' as BasemapId,
  theme: 'system' as ThemeId,
  length: 10 as CodeLength,
  display: 'full' as const,
  toggles: {
    boundaries: true, regionLabels: true, districtLabels: true, boundaryFill: true, grid: true, gridLabels: true,
    marker: true, cellBoundaries: true, neighbours: true, showDimensions: true, showCenter: true, showCoordinates: true,
  } as Toggles,
  visual: {
    boundaryFillOpacity: 0.25, gridOpacity: 0.8, regionFadeStart: 6, regionFadeEnd: 8,
    districtFadeStart: 6.5, districtFadeEnd: 8.5, regionLabelMax: 7.5, districtLabelMin: 8, highlight: 'blue',
  } as Visual,
  selection: { lat: 2.0469, lon: 45.3182 },
  view: { lat: 2.0469, lon: 45.3182, zoom: 20.5 },
};

export const useSettings = create<SettingsState>()(
  persist(
    (setState) => ({
      ...DEFAULTS,
      set: (patch) => setState(patch),
      toggle: (key) => setState((s) => ({ toggles: { ...s.toggles, [key]: !s.toggles[key] } })),
      setVisual: (patch) => setState((s) => ({ visual: { ...s.visual, ...patch } })),
      reset: () => setState({ ...DEFAULTS }),
    }),
    { name: 'sva-settings-v1', skipHydration: true },
  ),
);

export const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? '';

export const ENGINES: { id: EngineId; name: string; needsToken?: boolean }[] = [
  { id: 'leaflet', name: 'Leaflet' },
  { id: 'openlayers', name: 'OpenLayers' },
  { id: 'maplibre', name: 'MapLibre' },
  { id: 'mapbox', name: 'Mapbox', needsToken: true },
];
