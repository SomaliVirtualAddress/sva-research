'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { metersPerPixel } from '@/lib/scene';
import { MAPBOX_TOKEN, type BasemapId } from '@/lib/settings';
import { addSvaLayers, applySvaStyle, updateSvaData, type GlMap } from './gl-layers';
import type { EngineProps } from './types';

/**
 * Mapbox GL JS. Unlike MapLibre it needs an access token (NEXT_PUBLIC_MAPBOX_TOKEN),
 * uses Mapbox-hosted styles and glyphs, and each Map initialization is a billed map load.
 */
const FONT = ['DIN Pro Medium', 'Arial Unicode MS Regular'];
const STYLE: Record<BasemapId, string> = {
  positron: 'mapbox://styles/mapbox/light-v11',
  osm: 'mapbox://styles/mapbox/streets-v12',
  none: 'mapbox://styles/mapbox/light-v11',
};

export default function MapboxEngine(props: EngineProps) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<mapboxgl.Map | null>(null);
  const marker = useRef<mapboxgl.Marker | null>(null);
  const latest = useRef(props);
  // Keep the latest props for map event handlers; runs before the effects below.
  useLayoutEffect(() => {
    latest.current = props;
  });

  useEffect(() => {
    if (!MAPBOX_TOKEN) return;
    mapboxgl.accessToken = MAPBOX_TOKEN;
    const m = new mapboxgl.Map({
      container: el.current!,
      style: STYLE[props.basemap],
      center: [props.initialView.lon, props.initialView.lat],
      zoom: props.initialView.zoom,
      maxZoom: 22,
      projection: 'mercator',
      customAttribution: 'Boundaries © OCHA / HDX, CC BY-IGO',
    });
    map.current = m;
    const report = () => {
      const b = m.getBounds();
      const c = m.getCenter();
      if (!b) return;
      const bounds = { south: b.getSouth(), west: b.getWest(), north: b.getNorth(), east: b.getEast() };
      latest.current.onView({ lat: c.lat, lon: c.lng, zoom: m.getZoom(), bounds, metersPerPixel: metersPerPixel(bounds, m.getContainer().clientWidth, c.lat) });
    };
    // 'style.load' fires again after setStyle, so the SVA layers are re-added on basemap change.
    m.on('style.load', () => {
      addSvaLayers(m as unknown as GlMap, FONT);
      const p = latest.current;
      updateSvaData(m as unknown as GlMap, p.scene);
      applySvaStyle(m as unknown as GlMap, p.toggles, p.visual, p.scene);
      report();
    });
    m.on('moveend', report);
    m.on('click', (e) => latest.current.onSelect(e.lngLat.lat, e.lngLat.lng));
    const dot = document.createElement('div');
    dot.className = 'sva-dot';
    marker.current = new mapboxgl.Marker({ element: dot, draggable: true });
    marker.current.on('dragend', () => {
      const ll = marker.current!.getLngLat();
      latest.current.onSelect(ll.lat, ll.lng);
    });
    const fly = (e: Event) => {
      const { lat, lon } = (e as CustomEvent<{ lat: number; lon: number }>).detail;
      m.flyTo({ center: [lon, lat], zoom: Math.max(m.getZoom(), 16) });
    };
    window.addEventListener('sva:flyto', fly);
    return () => { window.removeEventListener('sva:flyto', fly); m.remove(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    map.current?.setStyle(STYLE[props.basemap]);
  }, [props.basemap]);

  useEffect(() => {
    const m = map.current;
    if (!m || !m.getLayer('region-fill')) return;
    updateSvaData(m as unknown as GlMap, props.scene);
    applySvaStyle(m as unknown as GlMap, props.toggles, props.visual, props.scene);
  }, [props.scene, props.toggles, props.visual]);

  useEffect(() => {
    const m = map.current;
    const mk = marker.current;
    if (!m || !mk) return;
    if (props.scene.marker && props.toggles.marker) mk.setLngLat([props.scene.marker.lon, props.scene.marker.lat]).addTo(m);
    else mk.remove();
  }, [props.scene.marker, props.toggles.marker]);

  if (!MAPBOX_TOKEN) {
    return (
      <div className="absolute inset-0 grid place-items-center bg-surface-soft p-6 text-center">
        <div className="max-w-md">
          <p className="font-heading text-lg font-bold">Mapbox needs an access token</p>
          <p className="mt-2 text-sm text-ink-muted">Add <code className="font-mono">NEXT_PUBLIC_MAPBOX_TOKEN=pk.…</code> to <code className="font-mono">apps/web/.env.local</code> and restart the dev server.</p>
        </div>
      </div>
    );
  }
  return <div className="absolute inset-0"><div ref={el} className="h-full w-full" data-engine="mapbox" /></div>;
}
