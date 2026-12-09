'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { districtFill, fade, metersPerPixel } from '@/lib/scene';
import { MAP, RASTER, highlightColor, type EngineProps } from './types';

/** Leaflet zoom uses 256 px tiles: one level above MapLibre's scale. */
const toGl = (z: number) => z - 1;
const fromGl = (z: number) => z + 1;

/**
 * Leaflet has no style expressions, so zoom fades are recomputed on every zoom
 * (with a CSS opacity transition), and label collisions are resolved by a
 * simple greedy pass in screen space.
 */
export default function LeafletEngine(props: EngineProps) {
  const el = useRef<HTMLDivElement>(null);
  const latest = useRef(props);
  // Keep the latest props for map event handlers; runs before the effects below.
  useLayoutEffect(() => {
    latest.current = props;
  });
  const refs = useRef<{
    map: L.Map; base: L.TileLayer | null; regions: L.GeoJSON; districts: L.GeoJSON; grid: L.GeoJSON; selection: L.GeoJSON;
    labels: L.LayerGroup; gridLabels: L.LayerGroup; marker: L.Marker; restyle: () => void;
  } | null>(null);

  useEffect(() => {
    const canvas = L.canvas({ padding: 0.3 });
    const map = L.map(el.current!, { zoomSnap: 0.25, maxZoom: 23, renderer: canvas, attributionControl: true })
      .setView([props.initialView.lat, props.initialView.lon], fromGl(props.initialView.zoom));
    map.attributionControl.addAttribution('Boundaries © OCHA / HDX, CC BY-IGO');
    const regions = L.geoJSON(undefined, { renderer: canvas } as L.GeoJSONOptions).addTo(map);
    const districts = L.geoJSON(undefined, { renderer: canvas } as L.GeoJSONOptions).addTo(map);
    const grid = L.geoJSON(undefined, { renderer: canvas, interactive: false } as L.GeoJSONOptions).addTo(map);
    const selection = L.geoJSON(undefined, { renderer: canvas, interactive: false } as L.GeoJSONOptions).addTo(map);
    const labels = L.layerGroup().addTo(map);
    const gridLabels = L.layerGroup().addTo(map);
    const icon = L.divIcon({ className: '', html: '<div class="sva-dot"></div>', iconSize: [22, 22], iconAnchor: [11, 11] });
    const marker = L.marker([0, 0], { icon, draggable: true, keyboard: true, title: 'Selected location (drag to move)' });
    marker.on('dragend', () => {
      const ll = marker.getLatLng();
      latest.current.onSelect(ll.lat, ll.lng);
    });

    const restyle = () => {
      const { toggles: t, visual: v, scene } = latest.current;
      const z = toGl(map.getZoom());
      const hl = highlightColor(v);
      regions.setStyle((f) => ({
        color: MAP.regionLine, weight: 1.8, opacity: t.boundaries ? fade(z, v.regionFadeStart, v.regionFadeEnd, 1, 0.55) : 0,
        fillColor: MAP.regionFill,
        fillOpacity: t.boundaries && t.boundaryFill ? fade(z, v.regionFadeStart, v.regionFadeEnd, v.boundaryFillOpacity, 0) * (f?.properties.pcode === scene.selectedRegion ? 1.6 : 1) : 0,
      }));
      districts.setStyle((f) => {
        const sel = f?.properties.pcode === scene.selectedDistrict;
        return {
          color: sel ? hl : MAP.districtLine, weight: sel ? 3 : 1.2, dashArray: sel ? undefined : '6 4',
          opacity: t.boundaries ? fade(z, v.districtFadeStart, v.districtFadeEnd, 0, 1) : 0,
          fillColor: MAP.districtFill,
          fillOpacity: t.boundaries && t.boundaryFill ? districtFill(z, v.districtFadeStart, v.districtFadeEnd, v.boundaryFillOpacity * 0.4) * (sel ? 1.8 : 1) : 0,
        };
      });
      // Labels: opacity by zoom band, then greedy collision removal in screen space.
      const placed: L.Bounds[] = [];
      labels.eachLayer((layer) => {
        const m = layer as L.Marker & { options: { kind: string } };
        const node = m.getElement();
        if (!node) return;
        const kind = m.options.kind;
        let a = 0;
        if (t.boundaries && kind === 'region' && t.regionLabels) a = fade(z, v.regionLabelMax - 0.5, v.regionLabelMax, 1, 0);
        if (t.boundaries && kind === 'district' && t.districtLabels) a = fade(z, v.districtLabelMin, v.districtLabelMin + 0.5, 0, 1);
        if (a > 0.01) {
          const p = map.latLngToContainerPoint(m.getLatLng());
          const w = (node.textContent?.length ?? 6) * 7.5;
          const box = L.bounds([p.x - w / 2, p.y - 9], [p.x + w / 2, p.y + 9]);
          if (placed.some((b) => b.intersects(box))) a = 0;
          else placed.push(box);
        }
        node.style.opacity = String(a);
      });
      gridLabels.eachLayer((layer) => {
        const node = (layer as L.Marker).getElement();
        if (node) node.style.opacity = t.gridLabels ? String(v.gridOpacity) : '0';
      });
    };

    const report = () => {
      const b = map.getBounds();
      const c = map.getCenter();
      const bounds = { south: b.getSouth(), west: b.getWest(), north: b.getNorth(), east: b.getEast() };
      latest.current.onView({ lat: c.lat, lon: c.lng, zoom: toGl(map.getZoom()), bounds, metersPerPixel: metersPerPixel(bounds, map.getSize().x, c.lat) });
    };
    map.on('zoomend', restyle);
    map.on('moveend', () => { restyle(); report(); });
    map.on('click', (e) => latest.current.onSelect(e.latlng.lat, e.latlng.lng));
    const fly = (e: Event) => {
      const { lat, lon } = (e as CustomEvent<{ lat: number; lon: number }>).detail;
      map.flyTo([lat, lon], Math.max(map.getZoom(), 17));
    };
    window.addEventListener('sva:flyto', fly);
    refs.current = { map, base: null, regions, districts, grid, selection, labels, gridLabels, marker, restyle };
    report();
    return () => { window.removeEventListener('sva:flyto', fly); map.remove(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const r = refs.current;
    if (!r) return;
    r.base?.remove();
    r.base = null;
    if (props.basemap !== 'none') {
      const b = RASTER[props.basemap];
      r.base = L.tileLayer(b.tiles[0]!.replace('https://a.', 'https://{s}.'), { subdomains: 'abcd', maxNativeZoom: b.maxzoom, maxZoom: 23, attribution: b.attribution }).addTo(r.map);
      r.base.bringToBack();
    }
  }, [props.basemap]);

  useEffect(() => {
    const r = refs.current;
    const { regions, districts } = props.scene;
    if (!r || !regions || !districts || r.regions.getLayers().length) return;
    r.regions.addData(regions);
    r.districts.addData(districts);
    const label = (lonlat: [number, number], text: string, kind: string) =>
      L.marker([lonlat[1], lonlat[0]], { icon: L.divIcon({ className: 'sva-label', html: text, iconSize: undefined }), interactive: false, keyboard: false, kind } as L.MarkerOptions);
    regions.features.forEach((f) => r.labels.addLayer(label(f.properties.label, f.properties.name.toUpperCase(), 'region')));
    districts.features.forEach((f) => r.labels.addLayer(label(f.properties.label, f.properties.name, 'district')));
    r.restyle();
  }, [props.scene]);

  useEffect(() => {
    const r = refs.current;
    if (!r) return;
    const { scene, toggles: t, visual: v } = props;
    const hl = highlightColor(v);
    r.grid.clearLayers();
    r.selection.clearLayers();
    r.gridLabels.clearLayers();
    if (t.grid) {
      if (t.cellBoundaries) r.grid.addData(scene.grid).setStyle({ color: MAP.grid, weight: 1, opacity: v.gridOpacity, fill: false });
      r.selection.addData(scene.selection).setStyle((f) => {
        const main = f?.properties.kind === 'selected';
        return { color: hl, weight: main ? 2.5 : 1, fillColor: hl, fillOpacity: main ? 0.25 : 0.07 };
      });
      for (const f of scene.gridLabels.features) {
        const [lon, lat] = f.geometry.coordinates;
        r.gridLabels.addLayer(L.marker([lat!, lon!], { icon: L.divIcon({ className: 'sva-label', html: `<span style="color:${MAP.selected};font-family:var(--font-mono)">${f.properties.label}</span>` }), interactive: false, keyboard: false }));
      }
    }
    if (scene.marker && t.marker) r.marker.setLatLng([scene.marker.lat, scene.marker.lon]).addTo(r.map);
    else r.marker.remove();
    r.restyle();
  }, [props]);

  return <div className="absolute inset-0"><div ref={el} className="h-full w-full" data-engine="leaflet" /></div>;
}
