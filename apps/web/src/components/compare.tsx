'use client';

import Link from 'next/link';
import { InfoIcon } from 'lucide-react';
import { MAPBOX_TOKEN } from '@/lib/settings';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

const ROWS: [string, string, string, string, string][] = [
  ['Rendering', 'DOM / SVG / Canvas, raster-first', 'Canvas / WebGL', 'WebGL, vector-first', 'WebGL, vector-first'],
  ['Licence', 'BSD-2-Clause', 'BSD-2-Clause', 'BSD-3-Clause', 'Mapbox terms; token required'],
  ['Cost', 'Free; tiles only', 'Free; tiles only', 'Free; tiles only', 'Billed per map load after a free monthly allowance'],
  ['Fade by zoom', 'Manual: restyle on zoom (here: setStyle + CSS transition)', 'Style function per resolution', 'Native interpolate expressions', 'Native interpolate expressions'],
  ['Label collision', 'Manual (here: greedy screen-space pass)', 'Built-in declutter', 'Built-in symbol placement', 'Built-in symbol placement'],
  ['2,000 grid cells', 'Canvas renderer', 'Good', 'Very good', 'Very good'],
  ['Zoom scale', '256 px tiles (MapLibre zoom + 1)', '256 px tiles (MapLibre zoom + 1)', '512 px tiles', '512 px tiles'],
  ['Integration here', 'leaflet-engine.tsx', 'openlayers-engine.tsx', 'maplibre-engine.tsx + gl-layers.ts', 'mapbox-engine.tsx + gl-layers.ts'],
];
const METRICS = ['Initial load', 'Bundle (gzip)', 'Pan / zoom FPS', '2,000-cell grid draw', 'Heap after 60 s'];

export function Compare() {
  return (
    <div className="mx-auto w-full max-w-[1280px] px-6 pt-8 pb-12">
      <h1 className="mb-2 font-heading text-[44px] leading-[52px] font-bold tracking-[-0.015em]">Four Map Libraries, One Dataset</h1>
      <p className="mb-6 max-w-[72ch] text-lg text-muted-foreground">Same boundaries, same grid, same scene. Each library gets its own engine; switch between them on the <Link href="/" className="text-primary underline underline-offset-4">Map Explorer</Link>. Capabilities are from documentation and this implementation; measured numbers come in Phase 7.</p>
      <Card className="mb-8 py-0">
        <Table>
          <TableHeader className="bg-muted/50"><TableRow><TableHead scope="col" className="w-[16%] px-3" /><TableHead scope="col" className="px-3">Leaflet</TableHead><TableHead scope="col" className="px-3">OpenLayers</TableHead><TableHead scope="col" className="px-3">MapLibre GL JS</TableHead><TableHead scope="col" className="px-3">Mapbox GL JS</TableHead></TableRow></TableHeader>
          <TableBody>{ROWS.map(([k, ...v]) => <TableRow key={k}><TableHead scope="row" className="px-3 py-2.5 align-top text-muted-foreground">{k}</TableHead>{v.map((x, i) => <TableCell key={i} className="px-3 py-2.5 align-top whitespace-normal">{x}</TableCell>)}</TableRow>)}</TableBody>
        </Table>
      </Card>
      <div className="flex flex-wrap gap-8">
        <section className="flex-[999_1_620px]">
          <h2 className="mb-1.5 font-heading text-[22px] font-bold">Measured Results</h2>
          <p className="mb-3 text-sm text-muted-foreground">Method: production build, Chrome, scripted fly-over of Banadir, then 4× CPU throttling (docs/MAP_LIBRARY_COMPARISON.md §3).</p>
          <Card className="py-0">
            <Table>
              <TableHeader className="bg-muted/50"><TableRow><TableHead scope="col" className="px-3">Metric</TableHead><TableHead scope="col" className="px-3">Leaflet</TableHead><TableHead scope="col" className="px-3">OpenLayers</TableHead><TableHead scope="col" className="px-3">MapLibre</TableHead><TableHead scope="col" className="px-3">Mapbox</TableHead></TableRow></TableHeader>
              <TableBody>{METRICS.map((m) => <TableRow key={m}><TableHead scope="row" className="px-3 text-muted-foreground">{m}</TableHead>{[0, 1, 2, 3].map((i) => <TableCell key={i} className="px-3"><Badge variant="outline">Not measured</Badge></TableCell>)}</TableRow>)}</TableBody>
            </Table>
          </Card>
        </section>
        <aside className="flex flex-[1_1_340px] flex-col gap-4">
          <Alert>
            <InfoIcon />
            <AlertTitle>Mapbox Is Not MapLibre</AlertTitle>
            <AlertDescription>MapLibre began as an open fork of Mapbox GL JS 1.x. Today they have different licences, different hosting rules and APIs that have drifted apart, so each has its own engine here. They share only the SVA layer definitions, because both read the same style specification.</AlertDescription>
          </Alert>
          <Card>
            <CardHeader>
              <CardTitle>Mapbox: {MAPBOX_TOKEN ? 'Enabled' : 'Not Configured'}</CardTitle>
              <CardDescription>Add a public token, restricted to your domains, to <code className="font-mono text-sm">apps/web/.env.local</code>, then restart the dev server:</CardDescription>
            </CardHeader>
            <CardContent>
              <pre className="overflow-x-auto rounded-lg bg-muted px-3 py-2.5 font-mono text-sm font-semibold">NEXT_PUBLIC_MAPBOX_TOKEN=pk.…</pre>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
