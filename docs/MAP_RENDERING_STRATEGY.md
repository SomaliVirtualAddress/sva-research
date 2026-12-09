# Map Rendering Strategy

## 1. One scene, four engines
`lib/scene` describes **what** to draw; each engine decides **how**.
```ts
interface Scene {
  sources: { regions: FeatureCollection; districts: FeatureCollection; grid: FeatureCollection; selection: FeatureCollection };
  thresholds: { regionFadeStart: number; regionFadeEnd: number; districtFadeStart: number; districtFadeEnd: number;
                regionLabelMax: number; districtLabelMin: number; gridMinZoom: number };
  opacity: { boundaryFill: number; boundaryLine: number; grid: number };
  toggles: Settings['map'];
  selected: { regionPcode?: string; districtPcode?: string; cell?: SvaCell };
}
interface MapEngine { mount(el: HTMLElement, camera: Camera): void; update(scene: Scene): void;
  getCamera(): Camera; on(e: 'click'|'moveend'|'markerdrag', cb: Function): void; destroy(): void; }
```

## 2. Zoom-based fading (defaults)
| Layer | Opacity rule |
|---|---|
| Region fill | 0.25 → 0 between z 6 and 8 |
| Region line | 1 → 0.6 between z 6 and 8 (stays visible) |
| Region label | visible ≤ z 7.5, fading 7–7.5 |
| District fill | 0 → 0.15 between z 6.5 and 8.5 |
| District line | 0 → 1 between z 6.5 and 8.5 |
| District label | fades in 8–8.5 |
| Selected region/district | fill highlight independent of zoom fades |

- **MapLibre / Mapbox:** `["interpolate", ["linear"], ["zoom"], a, x, b, y]` on `*-opacity`; `feature-state` for selection.
- **OpenLayers:** style function computes opacity from `view.getZoom()`; re-render on `change:resolution`; `declutter: true` for labels.
- **Leaflet:** listen to `zoom`, call `setStyle` with computed opacity; CSS `transition: opacity 200ms` on SVG paths; labels as `L.tooltip`s with a simple greedy collision pass.

## 3. Grid rendering
1. On `moveend`, take viewport bounds and zoom.
2. Choose the **display length**: the longest length whose cell height is ≥ 24 px on screen. If the selected precision is finer, show it only around the selection.
3. Count cells = rows × cols in view. If > 2,000, show a coarser length and a "zoom in to see 10-character cells" hint.
4. Generate cells by stepping the integer row/col range (from `sva-core`), not by floating-point degrees — so drawn lines are the real cell lines.
5. Labels only when a cell is ≥ 80 px wide; show the trailing characters (e.g. `…LJ`) with the full code in a tooltip.
6. Selected cell: filled highlight; neighbours (8) outlined when enabled.

## 4. Selection marker and popup
A single store holds `{lat, lon}`. All engines render a draggable marker and an anchored popup from the same React component (portal), so content is identical across libraries.

## 5. Performance budgets
| Item | Budget |
|---|---|
| Grid cells drawn | ≤ 2,000 |
| Grid recompute | ≤ 16 ms |
| Admin lookup | ≤ 1 ms (bbox pre-filter) |
| Engine switch | ≤ 1.5 s to interactive |
