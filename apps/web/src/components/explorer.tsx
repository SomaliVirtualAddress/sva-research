'use client';

import { useCallback, useState } from 'react';
import { CODE_LENGTHS, formatAddress, formatCode, type CodeLength } from '@sva/core';
import { MapView, useSelection } from './map/map-view';
import { Button, Segmented, Switch, fmtM, useCopy } from './ui';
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
      <div className="flex flex-wrap items-center justify-end gap-3 border-b border-hairline px-6 py-2">
        <span className="label-caps">Map library</span>
        <Segmented
          label="Map library"
          value={s.engine}
          onChange={(engine) => s.set({ engine })}
          options={ENGINES.map((e) => ({
            value: e.id, label: e.name,
            disabled: e.needsToken && !MAPBOX_TOKEN,
            title: e.needsToken && !MAPBOX_TOKEN ? 'Add NEXT_PUBLIC_MAPBOX_TOKEN to enable' : undefined,
          }))}
        />
      </div>
      <div className="flex flex-1 flex-wrap">
        <aside className="flex w-full max-w-[320px] flex-[1_1_280px] flex-col gap-5 border-r border-hairline bg-surface-soft p-5">
          <LocationForm />
          <div>
            <div className="label-caps mb-1">Layers</div>
            {LAYERS.map(([k, label]) => <Switch key={k} label={label} checked={s.toggles[k]} onChange={() => s.toggle(k)} />)}
          </div>
          <div>
            <div className="label-caps mb-2">Code length</div>
            <Segmented mono label="Code length" value={s.length} onChange={(length) => s.set({ length })} options={CODE_LENGTHS.map((n) => ({ value: n, label: n }))} />
            <p className="mt-2 text-sm text-ink-muted">Cell at {s.length} characters: {SIZES[s.length]}</p>
          </div>
        </aside>

        <main className="relative min-h-[620px] flex-[999_1_560px] overflow-hidden bg-[var(--map-land)]">
          <MapView onViewInfo={onViewInfo} />
          {selected && <AddressCard />}
          <div className="pointer-events-none absolute bottom-4 left-4 z-[500] flex flex-wrap gap-x-3 rounded border border-hairline bg-surface px-3 py-1.5 text-[13px] text-ink-muted">
            <span className="font-semibold text-ink">{ENGINES.find((e) => e.id === s.engine)?.name}</span>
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
  const locate = () => {
    if (!navigator.geolocation) return setMsg('This browser cannot share its location.');
    setMsg('Finding your location…');
    navigator.geolocation.getCurrentPosition(
      (p) => { setLat(p.coords.latitude.toFixed(7)); setLon(p.coords.longitude.toFixed(7)); setMsg(`Accurate to about ${Math.round(p.coords.accuracy)} m.`); go(p.coords.latitude, p.coords.longitude); },
      (err) => setMsg(err.code === 1 ? 'Location permission was denied.' : 'Could not get your location.'),
      { enableHighAccuracy: true, timeout: 15000 },
    );
  };
  return (
    <form onSubmit={submit}>
      <div className="label-caps mb-2.5">Select a location</div>
      <div className="flex gap-2">
        {([['Latitude', lat, setLat], ['Longitude', lon, setLon]] as const).map(([label, v, setV]) => (
          <label key={label} className="flex flex-1 flex-col gap-1 text-sm text-ink-muted">
            {label}
            <input inputMode="decimal" value={v} onChange={(e) => setV(e.target.value)} className="w-full rounded border border-border-strong bg-surface p-2.5 font-mono text-base font-semibold text-ink" />
          </label>
        ))}
      </div>
      <div className="mt-2.5 flex gap-2">
        <Button variant="primary" type="submit" className="flex-1">Go to point</Button>
        <Button onClick={locate} className="flex-1">Use my location</Button>
      </div>
      <p className="mt-2 text-sm text-ink-faint" aria-live="polite">{msg || 'Or click the map. Drag the marker to fine-tune.'}</p>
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
    <section aria-label="Selected address" aria-live="polite" className="absolute top-4 right-4 z-[500] flex w-[360px] max-w-[calc(100%-32px)] flex-col gap-3.5 rounded-[14px] border border-hairline bg-surface p-5 shadow-[0_8px_24px_rgba(14,42,79,0.14)]">
      <div>
        <div className="label-caps">{s.display === 'full' && admin ? 'Full address' : 'Address code'}</div>
        <div className="mt-1 font-mono text-2xl leading-8 font-bold tracking-wide whitespace-nowrap">{s.display === 'full' ? full : formatCode(code)}</div>
        {!admin && <p className="mt-1 text-sm text-ink-muted">Outside Somali district boundaries: address code only.</p>}
      </div>
      {admin && (
        <div className="grid grid-cols-3 gap-2">
          {[['Region', admin.regionCode], ['District', admin.districtCode], ['Code', '…' + formatCode(code).slice(-5)]].map(([k, v]) => (
            <div key={k} className="rounded bg-surface-soft px-2.5 py-2"><div className="text-xs text-ink-muted">{k}</div><div className="font-mono font-semibold whitespace-nowrap">{v}</div></div>
          ))}
        </div>
      )}
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3.5 gap-y-1.5 text-sm">
        {admin && <><dt className="text-ink-muted">Region</dt><dd className="font-semibold">{admin.regionName} ({admin.regionPcode})</dd>
          <dt className="text-ink-muted">District</dt><dd className="font-semibold">{admin.districtName} ({admin.districtPcode})</dd></>}
        {s.toggles.showCoordinates && <><dt className="text-ink-muted">Point</dt><dd className="font-mono tabular-nums">{selected.lat.toFixed(7)}, {selected.lon.toFixed(7)}</dd></>}
        {s.toggles.showCenter && <><dt className="text-ink-muted">Cell center</dt><dd className="font-mono tabular-nums">{cell.centerLat.toFixed(7)}, {cell.centerLon.toFixed(7)}</dd></>}
        {s.toggles.showDimensions && <><dt className="text-ink-muted">Cell size</dt><dd>{fmtM(cell.heightM)} × {fmtM(cell.widthM)} · {cell.length} characters</dd></>}
      </dl>
      <div className="flex gap-2">
        <Button variant="primary" className="flex-1" onClick={() => doCopy('full', full.replace(/ /g, ''))}>{copied === 'full' ? 'Copied' : 'Copy full address'}</Button>
        <Button className="flex-1" onClick={() => doCopy('code', code)}>{copied === 'code' ? 'Copied' : 'Copy address code'}</Button>
      </div>
      {copied === 'blocked' && <p className="text-sm text-error">The browser blocked copying. Select the text instead.</p>}
    </section>
  );
}
