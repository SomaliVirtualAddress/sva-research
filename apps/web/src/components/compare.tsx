'use client';

import Link from 'next/link';
import { MAPBOX_TOKEN } from '@/lib/settings';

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
      <p className="mb-6 max-w-[72ch] text-lg text-ink-muted">Same boundaries, same grid, same scene. Each library gets its own engine; switch between them on the <Link href="/" className="text-link">Map Explorer</Link>. Capabilities are from documentation and this implementation; measured numbers come in Phase 7.</p>
      <div className="mb-8 overflow-x-auto rounded-[14px] border border-hairline">
        <table className="data-table text-[15px]">
          <thead><tr><th scope="col" className="w-[16%]" /><th scope="col">Leaflet</th><th scope="col">OpenLayers</th><th scope="col">MapLibre GL JS</th><th scope="col">Mapbox GL JS</th></tr></thead>
          <tbody>{ROWS.map(([k, ...v]) => <tr key={k}><th scope="row" className="align-top font-semibold text-ink-muted">{k}</th>{v.map((x, i) => <td key={i} className="align-top">{x}</td>)}</tr>)}</tbody>
        </table>
      </div>
      <div className="flex flex-wrap gap-8">
        <section className="flex-[999_1_620px]">
          <h2 className="mb-1.5 font-heading text-[22px] font-bold">Measured Results</h2>
          <p className="mb-3 text-sm text-ink-muted">Method: production build, Chrome, scripted fly-over of Banadir, then 4× CPU throttling (docs/MAP_LIBRARY_COMPARISON.md §3).</p>
          <div className="overflow-x-auto rounded-[14px] border border-hairline">
            <table className="data-table text-[15px]">
              <thead><tr><th scope="col">Metric</th><th scope="col">Leaflet</th><th scope="col">OpenLayers</th><th scope="col">MapLibre</th><th scope="col">Mapbox</th></tr></thead>
              <tbody>{METRICS.map((m) => <tr key={m}><th scope="row" className="font-semibold text-ink-muted">{m}</th>{[0, 1, 2, 3].map((i) => <td key={i} className="text-ink-faint">Not measured</td>)}</tr>)}</tbody>
            </table>
          </div>
        </section>
        <aside className="flex flex-[1_1_340px] flex-col gap-4">
          <div className="rounded-[14px] bg-info-soft p-5">
            <h2 className="mb-2 font-heading text-lg font-bold">Mapbox Is Not MapLibre</h2>
            <p className="text-[15px]">MapLibre began as an open fork of Mapbox GL JS 1.x. Today they have different licences, different hosting rules and APIs that have drifted apart, so each has its own engine here. They share only the SVA layer definitions, because both read the same style specification.</p>
          </div>
          <div className="rounded-[14px] border border-hairline p-5">
            <h2 className="mb-2 font-heading text-lg font-bold">Mapbox: {MAPBOX_TOKEN ? 'Enabled' : 'Not Configured'}</h2>
            <p className="mb-2.5 text-[15px]">Add a public token, restricted to your domains, to <code className="font-mono text-sm">apps/web/.env.local</code>, then restart the dev server:</p>
            <pre className="overflow-x-auto rounded border border-hairline bg-surface-sunken px-3 py-2.5 font-mono text-sm font-semibold">NEXT_PUBLIC_MAPBOX_TOKEN=pk.…</pre>
          </div>
        </aside>
      </div>
    </div>
  );
}
