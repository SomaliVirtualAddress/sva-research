'use client';

import { useState } from 'react';
import { CODE_LENGTHS, SvaError, decode, encode, formatCode, parseAddress, type CodeLength } from '@sva/core';
import { Button, Panel, Segmented, fmtM } from './ui';

const PRESETS = [['Mogadishu', '2.0469', '45.3182'], ['Hargeisa', '9.56', '44.065'], ['Kismaayo', '-0.3582', '42.5454'], ['Null Island', '0', '0']] as const;

export function Codec() {
  const [lat, setLat] = useState('2.0469');
  const [lon, setLon] = useState('45.3182');
  const [len, setLen] = useState<CodeLength>(10);
  const [input, setInput] = useState('JMBJ WPMF LJ');

  const a = parseFloat(lat), b = parseFloat(lon);
  const encErr = !Number.isFinite(a) || !Number.isFinite(b) ? 'Enter numbers, for example 2.0469 and 45.3182.' : '';
  const code = encErr ? '' : encode(a, b, len);
  const enc = code ? decode(code) : null;

  let dec: ReturnType<typeof decode> | null = null;
  let decErr = '';
  let prefix = '';
  try {
    const p = parseAddress(input);
    dec = decode(p.code);
    if (p.regionCode) prefix = `${p.regionCode}-${p.districtCode}`;
  } catch (e) {
    decErr = e instanceof SvaError ? e.message : 'invalid code';
  }

  return (
    <div className="mx-auto w-full max-w-[1280px] px-6 pt-8 pb-12">
      <h1 className="mb-2 font-heading text-[44px] leading-[52px] font-bold tracking-[-0.015em]">Encoder &amp; Decoder</h1>
      <p className="mb-7 max-w-[68ch] text-lg text-ink-muted">Both panels run SVA v0.1 from <code className="font-mono text-base">@sva/core</code>. Results update as you type.</p>
      <div className="flex flex-wrap items-stretch gap-6">
        <Panel title="Coordinates → Address Code" className="flex flex-[1_1_520px] flex-col gap-4.5">
          <div className="flex flex-wrap gap-3">
            {([['Latitude', lat, setLat], ['Longitude', lon, setLon]] as const).map(([l, v, sv]) => (
              <label key={l} className="flex flex-[1_1_160px] flex-col gap-1.5 text-sm text-ink-muted">{l}
                <input inputMode="decimal" value={v} onChange={(e) => sv(e.target.value)} className="rounded border border-border-strong bg-surface p-3 font-mono text-base font-semibold text-ink" />
              </label>
            ))}
          </div>
          <div><div className="mb-1.5 text-sm text-ink-muted">Code length</div>
            <Segmented mono label="Code length" value={len} onChange={setLen} options={CODE_LENGTHS.map((n) => ({ value: n, label: n }))} /></div>
          <div className="flex flex-wrap gap-2">{PRESETS.map(([n, x, y]) => <Button key={n} onClick={() => { setLat(x); setLon(y); }}>{n}</Button>)}</div>
          <div className="mt-auto rounded-[14px] bg-surface-soft p-5">
            {encErr ? <p className="font-semibold text-error">⚠ {encErr}</p> : enc && (
              <>
                <div className="label-caps">Address code</div>
                <div className="my-1 font-mono text-[40px] leading-[48px] font-bold tracking-[0.04em] whitespace-nowrap">{formatCode(code)}</div>
                <p className="text-sm text-ink-muted">{Math.abs(a) > 90 && 'Latitude clamped to ±90°. '}Cell {fmtM(enc.heightM)} × {fmtM(enc.widthM)} · center {enc.centerLat.toFixed(7)}, {enc.centerLon.toFixed(7)}</p>
                <Button variant="primary" className="mt-3.5" onClick={() => setInput(formatCode(code))}>Decode this code →</Button>
              </>
            )}
          </div>
        </Panel>

        <Panel title="Address Code → Cell" className="flex flex-[1_1_520px] flex-col gap-4.5">
          <label className="flex flex-col gap-1.5 text-sm text-ink-muted">Address code or full address (spaces, dashes and lowercase are fine)
            <input value={input} onChange={(e) => setInput(e.target.value)} spellCheck={false} className="rounded border border-border-strong bg-surface p-3 font-mono text-[22px] font-bold tracking-[0.04em] text-ink uppercase" />
          </label>
          {decErr && <p className="rounded bg-error-soft px-3.5 py-3 font-semibold text-error">⚠ Invalid code: {decErr}</p>}
          {dec && (
            <>
              <div className="flex flex-wrap items-center gap-5">
                <CellShape h={dec.heightM} w={dec.widthM} />
                <dl className="grid flex-[1_1_260px] grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-[15px]">
                  {prefix && <><dt className="text-ink-muted">Prefix</dt><dd className="font-mono font-semibold">{prefix} (not used for decoding)</dd></>}
                  <dt className="text-ink-muted">Precision</dt><dd className="font-semibold">{dec.length} characters</dd>
                  <dt className="text-ink-muted">Cell size</dt><dd className="font-semibold">{fmtM(dec.heightM)} tall × {fmtM(dec.widthM)} wide</dd>
                  <dt className="text-ink-muted">Center</dt><dd className="font-mono tabular-nums">{dec.centerLat.toFixed(7)}, {dec.centerLon.toFixed(7)}</dd>
                </dl>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[['North edge', dec.north], ['South edge', dec.south], ['West edge', dec.west], ['East edge', dec.east]].map(([k, v]) => (
                  <div key={k as string} className="rounded bg-surface-soft px-3 py-2.5"><div className="text-[13px] text-ink-muted">{k}</div><div className="font-mono font-semibold tabular-nums">{(v as number).toFixed(7)}°</div></div>
                ))}
              </div>
            </>
          )}
        </Panel>
      </div>
    </div>
  );
}

function CellShape({ h, w }: { h: number; w: number }) {
  const ar = h / Math.max(w, 1e-9);
  const bw = ar > 1 ? 140 / ar : 140, bh = ar > 1 ? 140 : 140 * ar;
  return (
    <svg viewBox="0 0 200 200" className="size-[180px] flex-none" role="img" aria-label="Shape of the decoded cell">
      <rect width="200" height="200" fill="var(--map-land)" />
      <rect x={100 - bw / 2} y={100 - bh / 2} width={bw} height={bh} fill="#E3EEFF" stroke="#1F5FBF" strokeWidth="2.5" />
      <circle cx="100" cy="100" r="5" fill="#0E2A4F" />
      <text x="100" y={100 - bh / 2 - 6} textAnchor="middle" fontSize="12" fill="var(--ink-muted)">N</text>
    </svg>
  );
}
