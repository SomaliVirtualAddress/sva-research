'use client';

import { CODE_LENGTHS, type CodeLength } from '@sva/core';
import { ENGINES, MAPBOX_TOKEN, useSettings, type BasemapId, type EngineId, type ThemeId, type Toggles, type Visual } from '@/lib/settings';
import { Button, Panel, Segmented, Slider, Switch } from './ui';
import { CARTO_KEY } from './map/types';

const SIZES: Record<CodeLength, string> = {
  2: '716 km × 1,431 km', 4: '25.6 km × 51.1 km', 6: '913 m × 1.8 km', 8: '32.6 m × 65.2 m', 9: '8.15 m × 9.31 m', 10: '2.04 m × 1.33 m', 11: '0.51 m × 0.19 m',
};
const MAP_TOGGLES: [keyof Toggles, string][] = [
  ['boundaries', 'Administrative boundaries'], ['regionLabels', 'Region labels'], ['districtLabels', 'District labels'],
  ['boundaryFill', 'Boundary fill'], ['grid', 'Address grid'], ['gridLabels', 'Grid labels'], ['marker', 'Selected location marker'],
];
const ALGO_TOGGLES: [keyof Toggles, string][] = [
  ['cellBoundaries', 'Grid cell boundaries'], ['neighbours', 'Neighbouring cells'], ['showDimensions', 'Cell dimensions'],
  ['showCenter', 'Cell center coordinates'], ['showCoordinates', 'Geographical coordinates'],
];
const pct = (x: number) => `${Math.round(x * 100)}%`;
const z = (x: number) => `z ${x}`;
const SLIDERS: [keyof Visual, string, number, number, number, (x: number) => string][] = [
  ['boundaryFillOpacity', 'Boundary fill opacity', 0, 1, 0.05, pct],
  ['gridOpacity', 'Grid opacity', 0.1, 1, 0.05, pct],
  ['regionFadeStart', 'Regions start fading at', 3, 12, 0.5, z],
  ['regionFadeEnd', 'Regions faded by', 3, 12, 0.5, z],
  ['districtFadeStart', 'Districts start appearing at', 3, 14, 0.5, z],
  ['districtFadeEnd', 'Districts fully shown at', 3, 14, 0.5, z],
  ['regionLabelMax', 'Region labels hide above', 3, 12, 0.5, z],
  ['districtLabelMin', 'District labels show from', 3, 14, 0.5, z],
];
const selectCls = 'min-h-11 w-full rounded border border-border-strong bg-surface px-2.5 text-base text-ink';

export function SettingsScreen() {
  const s = useSettings();
  return (
    <div className="flex-1 bg-surface-soft">
      <div className="mx-auto w-full max-w-[1280px] px-6 pt-8 pb-12">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="mb-2 font-heading text-[44px] leading-[52px] font-bold tracking-[-0.015em]">Settings</h1>
            <p className="text-lg text-ink-muted">Changes apply to the map immediately, are saved in this browser, and are kept when you switch map library. Zoom values use the MapLibre scale.</p>
          </div>
          <Button onClick={s.reset}>Reset to defaults</Button>
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(340px,1fr))] items-start gap-5">
          <Panel title="Map">
            <label className="mb-3 flex flex-col gap-1.5 text-sm text-ink-muted">Map library
              <select className={selectCls} value={s.engine} onChange={(e) => s.set({ engine: e.target.value as EngineId })}>
                {ENGINES.map((e) => <option key={e.id} value={e.id} disabled={e.needsToken && !MAPBOX_TOKEN}>{e.name}{e.needsToken && !MAPBOX_TOKEN ? ' (needs token)' : ''}</option>)}
              </select>
            </label>
            <label className="mb-3 flex flex-col gap-1.5 text-sm text-ink-muted">Map style
              <select className={selectCls} value={s.basemap} onChange={(e) => s.set({ basemap: e.target.value as BasemapId })}>
                <option value="osm">OpenStreetMap</option><option value="positron" disabled={!CARTO_KEY}>Light (CARTO Positron){CARTO_KEY ? '' : ' (needs NEXT_PUBLIC_CARTO_KEY)'}</option><option value="none">No basemap</option>
              </select>
            </label>
            <label className="mb-2 flex flex-col gap-1.5 text-sm text-ink-muted">Theme
              <select className={selectCls} value={s.theme} onChange={(e) => s.set({ theme: e.target.value as ThemeId })}>
                <option value="system">Match system</option><option value="light">Light</option><option value="dark">Dark</option>
              </select>
            </label>
            <div className="divide-y divide-hairline">{MAP_TOGGLES.map(([k, l]) => <Switch key={k} label={l} checked={s.toggles[k]} onChange={() => s.toggle(k)} />)}</div>
          </Panel>
          <Panel title="Algorithm">
            <div className="mb-1.5 text-sm text-ink-muted">Address code length</div>
            <Segmented mono label="Address code length" value={s.length} onChange={(length) => s.set({ length })} options={CODE_LENGTHS.map((n) => ({ value: n, label: n }))} />
            <p className="mt-1.5 mb-3.5 text-sm text-ink-muted">Cell: {SIZES[s.length]}</p>
            <div className="mb-1.5 text-sm text-ink-muted">Show in popup</div>
            <Segmented label="Show in popup" value={s.display} onChange={(display) => s.set({ display })} options={[{ value: 'full', label: 'Full address' }, { value: 'code', label: 'Address code only' }]} />
            <div className="mt-2 divide-y divide-hairline">{ALGO_TOGGLES.map(([k, l]) => <Switch key={k} label={l} checked={s.toggles[k]} onChange={() => s.toggle(k)} />)}</div>
          </Panel>
          <Panel title="Visualization">
            <div className="divide-y divide-hairline">
              {SLIDERS.map(([k, l, min, max, step, f]) => (
                <Slider key={k} label={l} value={s.visual[k] as number} min={min} max={max} step={step} format={f} onChange={(v) => s.setVisual({ [k]: v })} />
              ))}
            </div>
            <div className="mt-2 flex min-h-11 items-center justify-between gap-3 border-t border-hairline pt-2">
              <span className="text-[15px]">Selected cell highlight</span>
              <Segmented label="Selected cell highlight" value={s.visual.highlight} onChange={(highlight) => s.setVisual({ highlight })} options={[{ value: 'blue', label: 'Blue' }, { value: 'navy', label: 'Navy' }]} />
            </div>
            <p className="mt-2 text-[13px] text-ink-faint">Coral stays reserved for the selected address dot.</p>
          </Panel>
        </div>
      </div>
    </div>
  );
}
