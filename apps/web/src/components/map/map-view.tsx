'use client';

import dynamic from 'next/dynamic';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { decode, encode } from '@sva/core';
import { loadBoundaries, lookupAdmin, type DistrictFC, type RegionFC, type AdminMatch } from '@/lib/admin';
import { buildScene, type ViewState } from '@/lib/scene';
import { useSettings, type EngineId } from '@/lib/settings';
import { effectiveBasemap, type EngineProps } from './types';

const loading = () => <div className="absolute inset-0 grid place-items-center bg-surface-soft text-sm text-ink-muted">Loading map…</div>;
// Each library touches `window` on import, so every engine is browser-only and loaded on demand.
const ENGINES: Record<EngineId, React.ComponentType<EngineProps>> = {
  maplibre: dynamic(() => import('./maplibre-engine'), { ssr: false, loading }),
  openlayers: dynamic(() => import('./openlayers-engine'), { ssr: false, loading }),
  leaflet: dynamic(() => import('./leaflet-engine'), { ssr: false, loading }),
  mapbox: dynamic(() => import('./mapbox-engine'), { ssr: false, loading }),
};

export interface Selected {
  lat: number;
  lon: number;
  code: string;
  cell: ReturnType<typeof decode>;
  admin: AdminMatch | null;
}

/** Hook: boundaries + the current selection's code, cell and admin prefixes. */
export function useSelection() {
  const selection = useSettings((s) => s.selection);
  const length = useSettings((s) => s.length);
  const [data, setData] = useState<{ regions: RegionFC; districts: DistrictFC } | null>(null);
  useEffect(() => {
    let live = true;
    loadBoundaries().then((d) => live && setData(d)).catch(() => {});
    return () => { live = false; };
  }, []);
  const selected: Selected | null = useMemo(() => {
    if (!selection) return null;
    const code = encode(selection.lat, selection.lon, length);
    const cell = decode(code);
    const admin = data ? lookupAdmin(data.districts, cell.centerLat, cell.centerLon) : null;
    return { lat: selection.lat, lon: selection.lon, code, cell, admin };
  }, [selection, length, data]);
  return { data, selected, loaded: !!data };
}

export function MapView({ onViewInfo }: { onViewInfo?: (v: { note: string; zoom: number }) => void }) {
  const s = useSettings();
  const { data, selected } = useSelection();
  const [view, setView] = useState<ViewState | null>(null);
  const setStore = s.set;

  const scene = useMemo(() => buildScene({
    view,
    regions: data?.regions ?? null,
    districts: data?.districts ?? null,
    selection: s.selection,
    length: s.length,
    showGrid: s.toggles.grid,
    showNeighbours: s.toggles.neighbours,
    selectedRegion: selected?.admin?.regionPcode ?? null,
    selectedDistrict: selected?.admin?.districtPcode ?? null,
  }), [view, data, s.selection, s.length, s.toggles.grid, s.toggles.neighbours, selected]);

  useEffect(() => {
    if (view) onViewInfo?.({ note: scene.gridNote, zoom: view.zoom });
  }, [scene.gridNote, view, onViewInfo]);

  const onSelect = useCallback((lat: number, lon: number) => setStore({ selection: { lat, lon } }), [setStore]);
  const onView = useCallback((v: ViewState) => {
    setView(v);
    setStore({ view: { lat: v.lat, lon: v.lon, zoom: v.zoom } });
  }, [setStore]);

  // The engine remounts on switch and starts from the last camera, so nothing is lost.
  const Engine = ENGINES[s.engine];
  return (
    <Engine
      key={s.engine}
      scene={scene}
      toggles={s.toggles}
      visual={s.visual}
      basemap={effectiveBasemap(s.basemap)}
      initialView={s.view}
      onSelect={onSelect}
      onView={onView}
    />
  );
}
