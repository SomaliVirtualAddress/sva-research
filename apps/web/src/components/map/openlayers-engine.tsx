'use client';

import { useEffect, useLayoutEffect, useRef } from 'react';
import OlMap from 'ol/Map';
import View from 'ol/View';
import TileLayer from 'ol/layer/Tile';
import VectorLayer from 'ol/layer/Vector';
import VectorSource from 'ol/source/Vector';
import XYZ from 'ol/source/XYZ';
import GeoJSON from 'ol/format/GeoJSON';
import Feature from 'ol/Feature';
import Point from 'ol/geom/Point';
import Translate from 'ol/interaction/Translate';
import Collection from 'ol/Collection';
import { fromLonLat, toLonLat, transformExtent } from 'ol/proj';
import { Circle, Fill, Stroke, Style, Text } from 'ol/style';
import { defaults as defaultControls, Attribution } from 'ol/control';
import 'ol/ol.css';
import { districtFill, fade, metersPerPixel } from '@/lib/scene';
import { MAP, RASTER, highlightColor, type EngineProps } from './types';

/** OpenLayers zoom uses 256 px tiles: one level above MapLibre's scale. */
const toGl = (z: number) => z - 1;
const fromGl = (z: number) => z + 1;
const fmt = new GeoJSON({ featureProjection: 'EPSG:3857' });
const rgba = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${Math.max(0, Math.min(1, a))})`;
};

export default function OpenLayersEngine(props: EngineProps) {
  const el = useRef<HTMLDivElement>(null);
  const latest = useRef(props);
  // Keep the latest props for map event handlers; runs before the effects below.
  useLayoutEffect(() => {
    latest.current = props;
  });
  const refs = useRef<{
    map: OlMap; base: TileLayer<XYZ>; regions: VectorSource; districts: VectorSource; grid: VectorSource;
    selection: VectorSource; labels: VectorSource; marker: Feature<Point>; markerLayer: VectorLayer;
    layers: VectorLayer[];
  } | null>(null);

  useEffect(() => {
    const zoomOf = (res: number) => toGl(Math.log2(156543.03392804097 / res));
    const regions = new VectorSource();
    const districts = new VectorSource();
    const grid = new VectorSource();
    const selection = new VectorSource();
    const labels = new VectorSource();

    const regionLayer = new VectorLayer({
      source: regions,
      style: (f, res) => {
        const { toggles: t, visual: v, scene } = latest.current;
        const z = zoomOf(res);
        const sel = f.get('pcode') === scene.selectedRegion ? 1.6 : 1;
        return new Style({
          fill: t.boundaryFill ? new Fill({ color: rgba(MAP.regionFill, fade(z, v.regionFadeStart, v.regionFadeEnd, v.boundaryFillOpacity, 0) * sel) }) : undefined,
          stroke: new Stroke({ color: rgba(MAP.regionLine, fade(z, v.regionFadeStart, v.regionFadeEnd, 1, 0.55)), width: 1.8 }),
        });
      },
    });
    const districtLayer = new VectorLayer({
      source: districts,
      style: (f, res) => {
        const { toggles: t, visual: v, scene } = latest.current;
        const z = zoomOf(res);
        const a = fade(z, v.districtFadeStart, v.districtFadeEnd, 0, 1);
        const selected = f.get('pcode') === scene.selectedDistrict;
        return new Style({
          fill: t.boundaryFill ? new Fill({ color: rgba(MAP.districtFill, (selected ? 1.8 : 1) * districtFill(z, v.districtFadeStart, v.districtFadeEnd, v.boundaryFillOpacity * 0.4)) }) : undefined,
          stroke: new Stroke({ color: rgba(selected ? highlightColor(v) : MAP.districtLine, a), width: selected ? 3 : 1.2, lineDash: selected ? undefined : [6, 4] }),
          zIndex: selected ? 2 : 1,
        });
      },
    });
    const gridLayer = new VectorLayer({
      source: grid,
      style: () => {
        const { toggles: t, visual: v } = latest.current;
        return t.cellBoundaries ? new Style({ stroke: new Stroke({ color: rgba(MAP.grid, v.gridOpacity), width: 1 }) }) : new Style();
      },
    });
    const selectionLayer = new VectorLayer({
      source: selection,
      style: (f) => {
        const v = latest.current.visual;
        const main = f.get('kind') === 'selected';
        return new Style({ fill: new Fill({ color: rgba(highlightColor(v), main ? 0.25 : 0.07) }), stroke: new Stroke({ color: highlightColor(v), width: main ? 2.5 : 1 }) });
      },
    });
    const labelLayer = new VectorLayer({
      source: labels,
      declutter: true,
      style: (f, res) => {
        const { toggles: t, visual: v } = latest.current;
        const z = zoomOf(res);
        const kind = f.get('labelKind');
        let a = 0;
        if (kind === 'region' && t.regionLabels) a = fade(z, v.regionLabelMax - 0.5, v.regionLabelMax, 1, 0);
        if (kind === 'district' && t.districtLabels) a = fade(z, v.districtLabelMin, v.districtLabelMin + 0.5, 0, 1);
        if (kind === 'grid' && t.gridLabels) a = v.gridOpacity;
        if (a <= 0.01) return new Style();
        const text = kind === 'region' ? String(f.get('name')).toUpperCase() : String(f.get(kind === 'grid' ? 'label' : 'name'));
        return new Style({
          text: new Text({
            text, font: `700 ${kind === 'region' ? 13 : kind === 'grid' ? 11 : 12}px Manrope, sans-serif`,
            fill: new Fill({ color: rgba(kind === 'grid' ? MAP.selected : MAP.label, a) }),
            stroke: new Stroke({ color: rgba('#FFFFFF', a), width: 3 }),
          }),
        });
      },
    });
    const marker = new Feature(new Point([0, 0]));
    const markerLayer = new VectorLayer({
      source: new VectorSource({ features: [marker] }),
      style: new Style({ image: new Circle({ radius: 8, fill: new Fill({ color: '#FF6B4A' }), stroke: new Stroke({ color: '#0E2A4F', width: 3 }) }) }),
      zIndex: 10,
    });
    const base = new TileLayer<XYZ>();
    const map = new OlMap({
      target: el.current!,
      layers: [base, regionLayer, districtLayer, gridLayer, selectionLayer, labelLayer, markerLayer],
      view: new View({ center: fromLonLat([props.initialView.lon, props.initialView.lat]), zoom: fromGl(props.initialView.zoom), maxZoom: 23 }),
      controls: defaultControls({ attribution: false }).extend([new Attribution({ collapsible: true })]),
    });
    const translate = new Translate({ features: new Collection([marker]) });
    translate.on('translateend', () => {
      const [lon, lat] = toLonLat(marker.getGeometry()!.getCoordinates());
      latest.current.onSelect(lat!, lon!);
    });
    map.addInteraction(translate);
    map.on('singleclick', (e) => {
      if (map.hasFeatureAtPixel(e.pixel, { layerFilter: (l) => l === markerLayer })) return;
      const [lon, lat] = toLonLat(e.coordinate);
      latest.current.onSelect(lat!, lon!);
    });
    map.on('moveend', () => {
      const view = map.getView();
      const [w, s, e2, n] = transformExtent(view.calculateExtent(map.getSize()), 'EPSG:3857', 'EPSG:4326');
      const [lon, lat] = toLonLat(view.getCenter()!);
      const bounds = { south: s!, west: w!, north: n!, east: e2! };
      latest.current.onView({ lat: lat!, lon: lon!, zoom: toGl(view.getZoom()!), bounds, metersPerPixel: metersPerPixel(bounds, map.getSize()![0]!, lat!) });
    });
    const fly = (e: Event) => {
      const { lat, lon } = (e as CustomEvent<{ lat: number; lon: number }>).detail;
      const v = map.getView();
      v.animate({ center: fromLonLat([lon, lat]), zoom: Math.max(v.getZoom() ?? 0, 17), duration: 600 });
    };
    window.addEventListener('sva:flyto', fly);
    refs.current = { map, base, regions, districts, grid, selection, labels, marker, markerLayer, layers: [regionLayer, districtLayer, gridLayer, selectionLayer, labelLayer] };
    return () => { window.removeEventListener('sva:flyto', fly); map.setTarget(undefined); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const r = refs.current;
    if (!r) return;
    if (props.basemap === 'none') r.base.setSource(null);
    else {
      const b = RASTER[props.basemap];
      r.base.setSource(new XYZ({ urls: b.tiles, attributions: `${b.attribution} · Boundaries © OCHA / HDX, CC BY-IGO`, maxZoom: b.maxzoom, crossOrigin: 'anonymous' }));
    }
  }, [props.basemap]);

  // Boundaries are loaded once; labels are rebuilt with them.
  useEffect(() => {
    const r = refs.current;
    const { regions, districts } = props.scene;
    if (!r || !regions || !districts || r.regions.getFeatures().length) return;
    r.regions.addFeatures(fmt.readFeatures(regions));
    r.districts.addFeatures(fmt.readFeatures(districts));
    r.labels.addFeatures([
      ...regions.features.map((f) => new Feature({ geometry: new Point(fromLonLat(f.properties.label)), labelKind: 'region', name: f.properties.name })),
      ...districts.features.map((f) => new Feature({ geometry: new Point(fromLonLat(f.properties.label)), labelKind: 'district', name: f.properties.name })),
    ]);
  }, [props.scene]);

  useEffect(() => {
    const r = refs.current;
    if (!r) return;
    const { scene, toggles: t } = props;
    r.grid.clear();
    r.selection.clear();
    r.labels.getFeatures().filter((f) => f.get('labelKind') === 'grid').forEach((f) => r.labels.removeFeature(f));
    if (t.grid) {
      r.grid.addFeatures(fmt.readFeatures(scene.grid));
      r.selection.addFeatures(fmt.readFeatures(scene.selection));
      r.labels.addFeatures(scene.gridLabels.features.map((f) => new Feature({ geometry: new Point(fromLonLat(f.geometry.coordinates)), labelKind: 'grid', label: f.properties.label })));
    }
    const show = t.boundaries;
    r.layers[0]!.setVisible(show);
    r.layers[1]!.setVisible(show);
    r.layers.forEach((l) => l.changed());
    r.markerLayer.setVisible(!!scene.marker && t.marker);
    if (scene.marker) r.marker.getGeometry()!.setCoordinates(fromLonLat([scene.marker.lon, scene.marker.lat]));
  }, [props]);

  return <div className="absolute inset-0"><div ref={el} className="h-full w-full" data-engine="openlayers" /></div>;
}
