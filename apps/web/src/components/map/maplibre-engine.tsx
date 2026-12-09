'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';
import * as maplibregl from 'maplibre-gl';
import type { StyleSpecification } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { metersPerPixel } from '@/lib/scene';
import type { BasemapId } from '@/lib/settings';
import { addSvaLayers, applySvaStyle, updateSvaData, type GlMap } from './gl-layers';
import { MAP, RASTER, type EngineProps } from './types';

const FONT = ['Open Sans Semibold'];
// Served from /public/vendor by scripts/copy-vendor.mjs (see that file).
maplibregl.setWorkerUrl('/vendor/maplibre-gl-worker.mjs');

function baseStyle(basemap: BasemapId): StyleSpecification {
  const raster = basemap === 'none' ? null : RASTER[basemap];
  return {
    version: 8,
    glyphs: 'https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf',
    sources: raster ? { base: { type: 'raster', tiles: raster.tiles, tileSize: 256, maxzoom: raster.maxzoom, attribution: raster.attribution } } : {},
    layers: [
      { id: 'land', type: 'background', paint: { 'background-color': MAP.land } },
      ...(raster ? [{ id: 'base', type: 'raster' as const, source: 'base' }] : []),
    ],
  };
}

export default function MapLibreEngine(props: EngineProps) {
  const el = useRef<HTMLDivElement>(null);
  const map = useRef<maplibregl.Map | null>(null);
  const marker = useRef<maplibregl.Marker | null>(null);
  const latest = useRef(props);
  // Keep the latest props for map event handlers; runs before the effects below.
  useLayoutEffect(() => {
    latest.current = props;
  });

  useEffect(() => {
    const m = new maplibregl.Map({
      container: el.current!,
      style: baseStyle(props.basemap),
      center: [props.initialView.lon, props.initialView.lat],
      zoom: props.initialView.zoom,
      maxZoom: 22,
      attributionControl: { compact: true, customAttribution: 'Boundaries © OCHA / HDX, CC BY-IGO' },
    });
    map.current = m;
    const report = () => {
      const b = m.getBounds();
      const c = m.getCenter();
      const bounds = { south: b.getSouth(), west: b.getWest(), north: b.getNorth(), east: b.getEast() };
      latest.current.onView({ lat: c.lat, lon: c.lng, zoom: m.getZoom(), bounds, metersPerPixel: metersPerPixel(bounds, m.getContainer().clientWidth, c.lat) });
    };
    m.on('load', () => {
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
    dot.setAttribute('aria-label', 'Selected location (drag to move)');
    marker.current = new maplibregl.Marker({ element: dot, draggable: true });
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

  // Basemap change: swap only the raster layer, keep SVA layers.
  useEffect(() => {
    const m = map.current;
    if (!m || !m.isStyleLoaded()) return;
    if (m.getLayer('base')) m.removeLayer('base');
    if (m.getSource('base')) m.removeSource('base');
    if (props.basemap !== 'none') {
      const r = RASTER[props.basemap];
      m.addSource('base', { type: 'raster', tiles: r.tiles, tileSize: 256, maxzoom: r.maxzoom, attribution: r.attribution });
      m.addLayer({ id: 'base', type: 'raster', source: 'base' }, 'region-fill');
    }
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

  return <div className="absolute inset-0"><div ref={el} className="h-full w-full" data-engine="maplibre" /></div>;
}
