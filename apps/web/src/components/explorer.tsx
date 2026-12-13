'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { CODE_LENGTHS, formatAddress, formatCode, type CodeLength } from '@sva/core';
import { MapView, useSelection } from './map/map-view';
import { fmtM, useCopy } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardDescription, CardTitle } from '@/components/ui/card';
import { Field, FieldDescription, FieldGroup, FieldLabel, FieldLegend, FieldSet } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { OptionGroup, SwitchField } from './controls';
import { ENGINES, MAPBOX_TOKEN, useSettings, type Toggles } from '@/lib/settings';

const SIZES: Record<CodeLength, string> = {
  2: '716 km × 1,431 km', 4: '25.6 km × 51.1 km', 6: '913 m × 1.8 km', 8: '32.6 m × 65.2 m', 9: '8.15 m × 9.31 m', 10: '2.04 m × 1.33 m', 11: '0.51 m × 0.19 m',
};
const LAYERS: [keyof Toggles, string][] = [
  ['boundaries', 'Administrative boundaries'], ['grid', 'Address grid'], ['neighbours', 'Neighbouring cells'], ['gridLabels', 'Grid labels'], ['marker', 'Selected marker'],
];

export function Explorer() {
  const s = useSettings();
  const { selected } = useSelection();
  const [info, setInfo] = useState({ note: '', zoom: 0 });
  const onViewInfo = useCallback((v: { note: string; zoom: number }) => setInfo(v), []);

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-wrap items-center justify-end gap-3 border-b px-6 py-2">
        <span className="label-caps">Map library</span>
        <OptionGroup
          label="Map library"
          value={s.engine}
          onValueChange={(engine) => s.set({ engine })}
          options={ENGINES.map((e) => ({
            value: e.id, label: e.name,
            disabled: e.needsToken && !MAPBOX_TOKEN,
            title: e.needsToken && !MAPBOX_TOKEN ? 'Add NEXT_PUBLIC_MAPBOX_TOKEN to enable' : undefined,
          }))}
        />
      </div>
      <div className="flex flex-1 flex-wrap">
        <aside className="flex w-full max-w-[320px] flex-[1_1_280px] flex-col gap-5 border-r bg-muted/40 p-5">
          <LocationForm />
          <FieldSet className="gap-0">
            <FieldLegend variant="label" className="label-caps mb-1">Layers</FieldLegend>
            {LAYERS.map(([k, label]) => <SwitchField key={k} label={label} checked={s.toggles[k]} onCheckedChange={() => s.toggle(k)} />)}
          </FieldSet>
          <Field>
            <FieldLabel className="label-caps">Code length</FieldLabel>
            <OptionGroup mono label="Code length" value={s.length} onValueChange={(length) => s.set({ length })} options={CODE_LENGTHS.map((n) => ({ value: n, label: n }))} />
            <FieldDescription>Cell at {s.length} characters: {SIZES[s.length]}</FieldDescription>
          </Field>
        </aside>

        <main className="relative min-h-[620px] flex-[999_1_560px] overflow-hidden bg-[var(--map-land)]">
          <MapView onViewInfo={onViewInfo} />
          {selected && <AddressCard />}
          <div className="pointer-events-none absolute bottom-4 left-4 z-[500] flex flex-wrap gap-x-3 rounded-lg border bg-background px-3 py-1.5 text-[13px] text-muted-foreground">
            <span className="font-semibold text-foreground">{ENGINES.find((e) => e.id === s.engine)?.name}</span>
            <span>zoom {info.zoom.toFixed(1)}</span>
            <span>{info.note}</span>
          </div>
        </main>
      </div>
    </div>
  );
}

function LocationForm() {
  const set = useSettings((s) => s.set);
  const selection = useSettings((s) => s.selection);
  const [lat, setLat] = useState(String(selection?.lat ?? ''));
  const [lon, setLon] = useState(String(selection?.lon ?? ''));
  const [msg, setMsg] = useState('');

  const go = (a: number, b: number) => {
    set({ selection: { lat: a, lon: b }, view: { lat: a, lon: b, zoom: Math.max(useSettings.getState().view.zoom, 16) } });
    // Remount-free recentre: engines read the store's view when they next mount; nudge them via a custom event.
    window.dispatchEvent(new CustomEvent('sva:flyto', { detail: { lat: a, lon: b } }));
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const a = parseFloat(lat), b = parseFloat(lon);
    if (!Number.isFinite(a) || !Number.isFinite(b) || Math.abs(a) > 90) return setMsg('Enter a latitude between −90 and 90 and a longitude.');
    setMsg('');
    go(a, b);
  };
  // The first fix is often a rough Wi-Fi/IP guess. Keep listening for up to 20 s and keep
  // the most accurate reading, stopping early once it is within 15 m (GPS quality).
  const watchId = useRef<number | null>(null);
  const stopWatch = () => {
    if (watchId.current !== null) navigator.geolocation.clearWatch(watchId.current);
    watchId.current = null;
  };
  useEffect(() => stopWatch, []);
  const locate = () => {
    if (!navigator.geolocation) return setMsg('This browser cannot share its location.');
    if (!window.isSecureContext) return setMsg('Location needs a secure page: use http://localhost or https://.');
    stopWatch();
    setMsg('Finding your location…');
    let best = Infinity;
    const finish = () => {
      stopWatch();
      setMsg(best <= 50
        ? `Location found, accurate to about ${Math.round(best)} m.`
        : `Best estimate is only accurate to about ${Math.round(best)} m. This device has no GPS fix and is guessing from Wi-Fi or your internet connection. For an exact location use a phone outdoors (see "npm run dev:phone" in the README).`);
    };
    watchId.current = navigator.geolocation.watchPosition(
      (p) => {
        const acc = p.coords.accuracy;
        if (acc >= best) return;
        best = acc;
        setLat(p.coords.latitude.toFixed(7));
        setLon(p.coords.longitude.toFixed(7));
        go(p.coords.latitude, p.coords.longitude);
        setMsg(`Improving… accurate to about ${Math.round(acc)} m so far.`);
        if (acc <= 15) finish();
      },
      (err) => { stopWatch(); setMsg(err.code === 1 ? 'Location permission was denied. Allow it in the browser address bar and try again.' : 'Could not get your location.'); },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 },
    );
    setTimeout(() => { if (watchId.current !== null) finish(); }, 20000);
  };
  return (
    <form onSubmit={submit}>
      <FieldSet className="gap-2.5">
        <FieldLegend variant="label" className="label-caps">Select a location</FieldLegend>
        <FieldGroup className="flex-row gap-2">
          {([['Latitude', 'loc-lat', lat, setLat], ['Longitude', 'loc-lon', lon, setLon]] as const).map(([label, id, v, setV]) => (
            <Field key={label} className="flex-1 gap-1">
              <FieldLabel htmlFor={id}>{label}</FieldLabel>
              <Input id={id} inputMode="decimal" value={v} onChange={(e) => setV(e.target.value)} className="font-mono" />
            </Field>
          ))}
        </FieldGroup>
        <div className="flex gap-2">
          <Button type="submit" className="flex-1">Go to point</Button>
          <Button type="button" variant="outline" onClick={locate} className="flex-1">Use my location</Button>
        </div>
        <FieldDescription aria-live="polite">{msg || 'Or click the map. Drag the marker to fine-tune.'}</FieldDescription>
      </FieldSet>
    </form>
  );
}

function AddressCard() {
  const s = useSettings();
  const { selected } = useSelection();
  const copy = useCopy();
  const [copied, setCopied] = useState('');
  if (!selected) return null;
  const { cell, admin, code } = selected;
  const full = formatAddress(code, admin?.regionCode, admin?.districtCode);
  const doCopy = async (what: string, text: string) => { setCopied((await copy(text)) ? what : 'blocked'); setTimeout(() => setCopied(''), 1500); };

  return (
    <Card role="region" aria-label="Selected address" aria-live="polite" className="absolute top-4 right-4 z-[500] w-[360px] max-w-[calc(100%-32px)] shadow-lg">
      <CardHeader>
        <CardDescription className="label-caps">{s.display === 'full' && admin ? 'Full address' : 'Address code'}</CardDescription>
        <CardTitle className="font-mono text-2xl leading-8 font-bold tracking-wide whitespace-nowrap">{s.display === 'full' ? full : formatCode(code)}</CardTitle>
        {!admin && <CardDescription>Outside Somali district boundaries: address code only.</CardDescription>}
      </CardHeader>
      <CardContent className="flex flex-col gap-3.5">
      {admin && (
        <div className="grid grid-cols-3 gap-2">
          {[['Region', admin.regionCode], ['District', admin.districtCode], ['Code', '…' + formatCode(code).slice(-5)]].map(([k, v]) => (
            <div key={k} className="rounded-lg bg-muted px-2.5 py-2"><div className="text-xs text-muted-foreground">{k}</div><div className="font-mono font-semibold whitespace-nowrap">{v}</div></div>
          ))}
        </div>
      )}
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3.5 gap-y-1.5 text-sm">
        {admin && <><dt className="text-muted-foreground">Region</dt><dd className="font-semibold">{admin.regionName} ({admin.regionPcode})</dd>
          <dt className="text-muted-foreground">District</dt><dd className="font-semibold">{admin.districtName} ({admin.districtPcode})</dd></>}
        {s.toggles.showCoordinates && <><dt className="text-muted-foreground">Point</dt><dd className="font-mono tabular-nums">{selected.lat.toFixed(7)}, {selected.lon.toFixed(7)}</dd></>}
        {s.toggles.showCenter && <><dt className="text-muted-foreground">Cell center</dt><dd className="font-mono tabular-nums">{cell.centerLat.toFixed(7)}, {cell.centerLon.toFixed(7)}</dd></>}
        {s.toggles.showDimensions && <><dt className="text-muted-foreground">Cell size</dt><dd>{fmtM(cell.heightM)} × {fmtM(cell.widthM)} · {cell.length} characters</dd></>}
      </dl>
      {copied === 'blocked' && <p className="text-sm text-destructive">The browser blocked copying. Select the text instead.</p>}
      </CardContent>
      <CardFooter className="gap-2">
        <Button className="flex-1" onClick={() => doCopy('full', full.replace(/ /g, ''))}>{copied === 'full' ? 'Copied' : 'Copy full address'}</Button>
        <Button variant="outline" className="flex-1" onClick={() => doCopy('code', code)}>{copied === 'code' ? 'Copied' : 'Copy address code'}</Button>
      </CardFooter>
    </Card>
  );
}
