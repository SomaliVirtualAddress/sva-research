'use client';

import { useState } from 'react';
import { CODE_LENGTHS, SvaError, decode, encode, formatCode, parseAddress, type CodeLength } from '@sva/core';
import { AlertCircleIcon } from 'lucide-react';
import { fmtM } from '@/lib/format';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Field, FieldDescription, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { OptionGroup } from './controls';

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
      <p className="mb-7 max-w-[68ch] text-lg text-muted-foreground">Both panels run SVA v0.1 from <code className="font-mono text-base">@sva/core</code>. Results update as you type.</p>
      <div className="flex flex-wrap items-stretch gap-6">
        <Card className="flex-[1_1_520px]">
          <CardHeader><CardTitle>Coordinates → Address Code</CardTitle></CardHeader>
          <CardContent className="flex flex-1 flex-col gap-4.5">
            <FieldGroup className="flex-row flex-wrap gap-3">
              {([['Latitude', 'enc-lat', lat, setLat], ['Longitude', 'enc-lon', lon, setLon]] as const).map(([l, id, v, sv]) => (
                <Field key={l} className="flex-[1_1_160px]">
                  <FieldLabel htmlFor={id}>{l}</FieldLabel>
                  <Input id={id} inputMode="decimal" value={v} onChange={(e) => sv(e.target.value)} aria-invalid={!!encErr} className="font-mono" />
                </Field>
              ))}
            </FieldGroup>
            <Field>
              <FieldLabel>Code length</FieldLabel>
              <OptionGroup mono label="Code length" value={len} onValueChange={setLen} options={CODE_LENGTHS.map((n) => ({ value: n, label: n }))} />
            </Field>
            <div className="flex flex-wrap gap-2">{PRESETS.map(([n, x, y]) => <Button key={n} variant="outline" onClick={() => { setLat(x); setLon(y); }}>{n}</Button>)}</div>
            {encErr ? (
              <Alert variant="destructive" className="mt-auto">
                <AlertCircleIcon />
                <AlertDescription>{encErr}</AlertDescription>
              </Alert>
            ) : enc && (
              <div className="mt-auto rounded-xl bg-muted p-5">
                <div className="label-caps">Address code</div>
                <div className="my-1 font-mono text-[40px] leading-[48px] font-bold tracking-[0.04em] whitespace-nowrap">{formatCode(code)}</div>
                <p className="text-sm text-muted-foreground">{Math.abs(a) > 90 && 'Latitude clamped to ±90°. '}Cell {fmtM(enc.heightM)} × {fmtM(enc.widthM)} · center {enc.centerLat.toFixed(7)}, {enc.centerLon.toFixed(7)}</p>
                <Button className="mt-3.5" onClick={() => setInput(formatCode(code))}>Decode this code →</Button>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="flex-[1_1_520px]">
          <CardHeader><CardTitle>Address Code → Cell</CardTitle></CardHeader>
          <CardContent className="flex flex-col gap-4.5">
          <Field data-invalid={!!decErr || undefined}>
            <FieldLabel htmlFor="dec-code">Address code or full address</FieldLabel>
            <Input id="dec-code" value={input} onChange={(e) => setInput(e.target.value)} spellCheck={false} aria-invalid={!!decErr} className="h-12 font-mono text-[22px] font-bold tracking-[0.04em] uppercase md:text-[22px]" />
            <FieldDescription>Spaces, dashes and lowercase are fine.</FieldDescription>
          </Field>
          {decErr && (
            <Alert variant="destructive">
              <AlertCircleIcon />
              <AlertDescription>Invalid code: {decErr}</AlertDescription>
            </Alert>
          )}
          {dec && (
            <>
              <div className="flex flex-wrap items-center gap-5">
                <CellShape h={dec.heightM} w={dec.widthM} />
                <dl className="grid flex-[1_1_260px] grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-2 text-[15px]">
                  {prefix && <><dt className="text-muted-foreground">Prefix</dt><dd className="font-mono font-semibold">{prefix} (not used for decoding)</dd></>}
                  <dt className="text-muted-foreground">Precision</dt><dd className="font-semibold">{dec.length} characters</dd>
                  <dt className="text-muted-foreground">Cell size</dt><dd className="font-semibold">{fmtM(dec.heightM)} tall × {fmtM(dec.widthM)} wide</dd>
                  <dt className="text-muted-foreground">Center</dt><dd className="font-mono tabular-nums">{dec.centerLat.toFixed(7)}, {dec.centerLon.toFixed(7)}</dd>
                </dl>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {[['North edge', dec.north], ['South edge', dec.south], ['West edge', dec.west], ['East edge', dec.east]].map(([k, v]) => (
                  <div key={k as string} className="rounded-lg bg-muted px-3 py-2.5"><div className="text-[13px] text-muted-foreground">{k}</div><div className="font-mono font-semibold tabular-nums">{(v as number).toFixed(7)}°</div></div>
                ))}
              </div>
            </>
          )}
          </CardContent>
        </Card>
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
