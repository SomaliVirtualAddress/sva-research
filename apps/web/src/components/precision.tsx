'use client';

import { useState } from 'react';
import { precisionTable } from '@sva/core';
import { fmtM } from '@/lib/format';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { SliderField } from './controls';

const LATS = [[0, '0° equator'], [2, '2° Mogadishu'], [5, '5°'], [10, '10° Hargeisa'], [12, '12°'], [30, '30°'], [45, '45°'], [60, '60°'], [80, '80°']] as const;
const LO = Math.log10(0.1), HI = Math.log10(2e6);
const logPct = (m: number) => ((Math.log10(m) - LO) / (HI - LO)) * 100;

export function Precision() {
  const [lat, setLat] = useState(2);
  const rows = precisionTable(lat);
  const eq = precisionTable(0);
  const ten = rows.find((r) => r.length === 10)!;
  const w12 = precisionTable(12).find((r) => r.length === 10)!.widthM;
  const w0 = eq.find((r) => r.length === 10)!.widthM;

  return (
    <div className="mx-auto w-full max-w-[1280px] px-6 pt-8 pb-12">
      <h1 className="mb-2 font-heading text-[44px] leading-[52px] font-bold tracking-[-0.015em]">Ten Characters Give {fmtM(ten.heightM)} × {fmtM(ten.widthM)} Cells</h1>
      <p className="mb-6 max-w-[68ch] text-lg text-muted-foreground">Calculated from the grid, not assumed. Height = Δlat × 111,320 m; width = Δlon × 111,320 × cos(latitude).</p>

      <div className="mb-8 grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-3">
        {[
          ['Default cell', `${fmtM(ten.heightM)} × ${fmtM(ten.widthM)}`, `Longest side under the 3 m target, at ${lat}°`],
          ['Cell area', `${ten.areaM2.toFixed(2)} m²`, `${Math.round((ten.areaM2 / 9) * 100)}% of a 3 × 3 m square`],
          ['Width change across Somalia', `${((1 - w12 / w0) * 100).toFixed(1)}%`, '−1.7° to 12°N'],
          ['Information used', '48.1 bits', 'vs 46.4 minimum: 4% overhead'],
        ].map(([k, v, s]) => (
          <Card key={k}>
            <CardHeader>
              <CardDescription>{k}</CardDescription>
              <CardTitle className="font-heading text-[32px] leading-10 font-bold">{v}</CardTitle>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground">{s}</CardContent>
          </Card>
        ))}
      </div>

      <div className="flex flex-wrap gap-8">
        <section className="flex-[999_1_600px]">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-4">
            <h2 className="font-heading text-[22px] font-bold">Cell Size by Code Length</h2>
            <div className="w-64"><SliderField label="Latitude" value={lat} min={0} max={80} step={1} format={(v) => `${v}°`} onValueChange={setLat} /></div>
          </div>
          <Card className="py-0">
            <Table className="tabular-nums">
              <TableHeader className="bg-muted/50"><TableRow><TableHead scope="col" className="px-3">Length</TableHead><TableHead scope="col" className="px-3">Δlat</TableHead><TableHead scope="col" className="px-3">Δlon</TableHead><TableHead scope="col" className="px-3">Height</TableHead><TableHead scope="col" className="px-3">Width at {lat}°</TableHead><TableHead scope="col" className="px-3">Area</TableHead></TableRow></TableHeader>
              <TableBody>
                {rows.map((r) => (
                  <TableRow key={r.length} data-state={r.length === 10 ? 'selected' : undefined} className={r.length === 10 ? 'font-semibold' : ''}>
                    <TableHead scope="row" className="px-3 font-mono">{r.length}</TableHead>
                    <TableCell className="px-3">{r.dLat.toPrecision(4)}°</TableCell><TableCell className="px-3">{r.dLon.toPrecision(4)}°</TableCell>
                    <TableCell className="px-3">{fmtM(r.heightM)}</TableCell><TableCell className="px-3">{fmtM(r.widthM)}</TableCell>
                    <TableCell className="px-3">{r.areaM2 >= 1e6 ? `${(r.areaM2 / 1e6).toLocaleString('en', { maximumFractionDigits: 2 })} km²` : `${r.areaM2.toLocaleString('en', { maximumFractionDigits: r.areaM2 < 10 ? 3 : 0 })} m²`}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>

          <h2 className="mt-8 mb-1.5 font-heading text-[22px] font-bold">Longest Side, Log Scale</h2>
          <p className="mb-3 text-sm text-muted-foreground">Each character shrinks the cell 4 to 28 times. The dashed line marks the 3 m target.</p>
          <div className="flex flex-col gap-1.5">
            {rows.map((r) => {
              const m = Math.max(r.heightM, r.widthM);
              return (
                <div key={r.length} className="grid grid-cols-[40px_minmax(0,1fr)_100px] items-center gap-3">
                  <span className="font-mono font-bold">{r.length}</span>
                  <div className="relative h-6 rounded bg-muted">
                    <div className={`h-full rounded ${r.length === 10 ? 'bg-primary' : 'bg-[#97BFFE]'}`} style={{ width: `${logPct(m)}%` }} />
                    <div className="absolute -top-1 -bottom-1 border-l-2 border-dashed border-foreground" style={{ left: `${logPct(3)}%` }} aria-hidden />
                  </div>
                  <span className="text-right text-sm whitespace-nowrap tabular-nums">{fmtM(m)}</span>
                </div>
              );
            })}
          </div>
        </section>

        <section className="flex-[1_1_360px]">
          <h2 className="mb-1.5 font-heading text-[22px] font-bold">Width by Latitude (10 Characters)</h2>
          <p className="mb-3 text-sm text-muted-foreground">Height stays {fmtM(ten.heightM)} everywhere. Width shrinks away from the equator, so cells are never larger than in Somalia.</p>
          <div className="flex flex-col gap-1.5">
            {LATS.map(([a, label]) => {
              const w = precisionTable(a).find((r) => r.length === 10)!.widthM;
              return (
                <div key={a} className="grid grid-cols-[100px_minmax(0,1fr)_64px] items-center gap-2.5">
                  <span className="text-sm whitespace-nowrap">{label}</span>
                  <div className="h-[22px] rounded bg-muted"><div className={`h-full rounded ${a <= 12 ? 'bg-primary' : 'bg-[#97BFFE]'}`} style={{ width: `${(w / w0) * 100}%` }} /></div>
                  <span className="text-right text-sm tabular-nums">{w.toFixed(2)} m</span>
                </div>
              );
            })}
          </div>
          <div className="mt-2.5 flex flex-wrap gap-3.5 text-[13px] text-muted-foreground">
            <span><span className="mr-1 inline-block size-3 rounded-sm bg-primary align-[-1px]" />Inside Somalia</span>
            <span><span className="mr-1 inline-block size-3 rounded-sm bg-[#97BFFE] align-[-1px]" />Elsewhere</span>
          </div>
          <h2 className="mt-8 mb-1.5 font-heading text-[22px] font-bold">Why the Last Cuts Are 4 × 7</h2>
          <p className="text-sm text-muted-foreground">After four pairs a cell is 32.6 × 65.2 m, twice as wide as tall. Cutting it into 4 rows × 7 columns evens it out: 8.15 × 9.31 m at 9 characters and 2.04 × 1.33 m at 10. Plain 28 × 28 pairs would give 1.16 × 2.33 m, with a longer longest side.</p>
        </section>
      </div>
    </div>
  );
}
