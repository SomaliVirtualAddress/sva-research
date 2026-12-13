'use client';

import { useId } from 'react';
import { CODE_LENGTHS, type CodeLength } from '@sva/core';
import { ENGINES, MAPBOX_TOKEN, useSettings, type BasemapId, type EngineId, type ThemeId, type Toggles, type Visual } from '@/lib/settings';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldSeparator } from '@/components/ui/field';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { OptionGroup, SliderField, SwitchField } from './controls';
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

type Item<T> = { value: T; label: string; disabled?: boolean };
const ENGINE_ITEMS: Item<EngineId>[] = ENGINES.map((e) => ({
  value: e.id,
  label: `${e.name}${e.needsToken && !MAPBOX_TOKEN ? ' (needs token)' : ''}`,
  disabled: e.needsToken && !MAPBOX_TOKEN,
}));
const BASEMAP_ITEMS: Item<BasemapId>[] = [
  { value: 'osm', label: 'OpenStreetMap' },
  { value: 'positron', label: `Light (CARTO Positron)${CARTO_KEY ? '' : ' (needs NEXT_PUBLIC_CARTO_KEY)'}`, disabled: !CARTO_KEY },
  { value: 'none', label: 'No basemap' },
];
const THEME_ITEMS: Item<ThemeId>[] = [
  { value: 'system', label: 'Match system' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

function SelectField<T extends string>({ label, value, items, onValueChange }: { label: string; value: T; items: Item<T>[]; onValueChange: (v: T) => void }) {
  const id = useId();
  return (
    <Field>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Select items={items} value={value} onValueChange={(v) => v && onValueChange(v as T)}>
        <SelectTrigger id={id} className="w-full">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {items.map((i) => <SelectItem key={i.value} value={i.value} disabled={i.disabled}>{i.label}</SelectItem>)}
          </SelectGroup>
        </SelectContent>
      </Select>
    </Field>
  );
}

export function SettingsScreen() {
  const s = useSettings();
  return (
    <div className="flex-1 bg-muted/40">
      <div className="mx-auto w-full max-w-[1280px] px-6 pt-8 pb-12">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="mb-2 font-heading text-[44px] leading-[52px] font-bold tracking-[-0.015em]">Settings</h1>
            <p className="text-lg text-muted-foreground">Changes apply to the map immediately, are saved in this browser, and are kept when you switch map library. Zoom values use the MapLibre scale.</p>
          </div>
          <Button variant="outline" onClick={s.reset}>Reset to defaults</Button>
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(340px,1fr))] items-start gap-5">
          <Card>
            <CardHeader><CardTitle>Map</CardTitle></CardHeader>
            <CardContent>
              <FieldGroup className="gap-4">
                <SelectField label="Map library" value={s.engine} items={ENGINE_ITEMS} onValueChange={(engine) => s.set({ engine })} />
                <SelectField label="Map style" value={s.basemap} items={BASEMAP_ITEMS} onValueChange={(basemap) => s.set({ basemap })} />
                <SelectField label="Theme" value={s.theme} items={THEME_ITEMS} onValueChange={(theme) => s.set({ theme })} />
                <FieldSeparator />
                <div className="flex flex-col">
                  {MAP_TOGGLES.map(([k, l]) => <SwitchField key={k} label={l} checked={s.toggles[k]} onCheckedChange={() => s.toggle(k)} />)}
                </div>
              </FieldGroup>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Algorithm</CardTitle></CardHeader>
            <CardContent>
              <FieldGroup className="gap-4">
                <Field>
                  <FieldLabel>Address code length</FieldLabel>
                  <OptionGroup mono label="Address code length" value={s.length} onValueChange={(length) => s.set({ length })} options={CODE_LENGTHS.map((n) => ({ value: n, label: n }))} />
                  <FieldDescription>Cell: {SIZES[s.length]}</FieldDescription>
                </Field>
                <Field>
                  <FieldLabel>Show in popup</FieldLabel>
                  <OptionGroup label="Show in popup" value={s.display} onValueChange={(display) => s.set({ display })} options={[{ value: 'full', label: 'Full address' }, { value: 'code', label: 'Address code only' }]} />
                </Field>
                <FieldSeparator />
                <div className="flex flex-col">
                  {ALGO_TOGGLES.map(([k, l]) => <SwitchField key={k} label={l} checked={s.toggles[k]} onCheckedChange={() => s.toggle(k)} />)}
                </div>
              </FieldGroup>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Visualization</CardTitle></CardHeader>
            <CardContent>
              <FieldGroup className="gap-2">
                {SLIDERS.map(([k, l, min, max, step, f]) => (
                  <SliderField key={k} label={l} value={s.visual[k] as number} min={min} max={max} step={step} format={f} onValueChange={(v) => s.setVisual({ [k]: v })} />
                ))}
                <FieldSeparator />
                <Field orientation="horizontal" className="justify-between">
                  <FieldLabel className="font-normal">Selected cell highlight</FieldLabel>
                  <OptionGroup label="Selected cell highlight" value={s.visual.highlight} onValueChange={(highlight) => s.setVisual({ highlight })} options={[{ value: 'blue', label: 'Blue' }, { value: 'navy', label: 'Navy' }]} />
                </Field>
                <FieldDescription>Coral stays reserved for the selected address dot.</FieldDescription>
              </FieldGroup>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
