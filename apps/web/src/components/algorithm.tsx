"use client";

import { explain, formatCode, gridSize, type CodeLength } from "@sva/core";
import { useSettings } from "@/lib/settings";
import { fmtM } from "./ui";

const n = (x: number) => x.toLocaleString("en");

export function AlgorithmExplorer() {
  const sel = useSettings((s) => s.selection) ?? { lat: 2.0469, lon: 45.3182 };
  const length = useSettings((s) => s.length);
  const e = explain(sel.lat, sel.lon, length);
  const latDigits = e.pairs.map((p) => p.lat);
  const lonDigits = e.pairs.map((p) => p.lon);

  const steps = [
    {
      title: "Input coordinates",
      why: "Latitude and longitude in decimal degrees (WGS84).",
      calc: `lat = ${sel.lat}   lon = ${sel.lon}`,
    },
    {
      title: "Normalize to whole numbers",
      why: "Multiply by 10,000,000 and round with floor(x + 0.5), then shift so nothing is negative. Longitude wraps at ±180°.",
      calc: `latQ = ${n(e.quantized.latQ)} → latS = ${n(e.normalized.latS)}   lonQ = ${n(e.quantized.lonQ)} → lonS = ${n(e.normalized.lonS)}${e.normalized.latClamped ? "   (latitude clamped to the pole)" : ""}`,
    },
    {
      title: "Identify the finest grid cell",
      why: "The world is 39,337,984 rows × 210,827,008 columns at 11 characters. Exact integer division, no floating-point rounding.",
      calc: `row = ${n(e.normalized.latS)} × 76,832 ÷ 3,515,625 = ${n(e.finest.row)}   col = ${n(e.normalized.lonS)} × 823,543 ÷ 14,062,500 = ${n(e.finest.col)}`,
    },
    {
      title: "Calculate the cell index",
      why: "Peel off the three 4 × 7 grid cuts first (row mod 4, column mod 7), then split what is left into base-28 digits.",
      calc: `grid ${e.grid.map((g) => `(${g.row},${g.col})`).join(" ")} · lat digits ${latDigits.join(" ")} · lon digits ${lonDigits.join(" ")}`,
    },
    {
      title: "Convert digits to the alphabet",
      why: "Each digit 0–27 maps to one symbol of 23456789BCDFGHJKLMNPQRSTVWXY.",
      calc: `lat ${e.pairs.map((p) => p.latSymbol).join(" ")} · lon ${e.pairs.map((p) => p.lonSymbol).join(" ")} · grid ${e.grid.map((g) => `${g.row}×7+${g.col}=${g.value}→${g.symbol}`).join("  ")}`,
    },
    {
      title: "Generate the final code",
      why: "Interleave latitude and longitude, add the grid cuts, cut to the chosen length.",
      calc: `${e.pairs.map((p) => p.latSymbol + p.lonSymbol).join(" ")} + ${e.grid.map((g) => g.symbol).join(" ")} → ${e.code11} → ${e.code} → ${formatCode(e.code)}`,
    },
  ];

  const rungs = ([2, 4, 6, 8, 9, 10] as CodeLength[]).map((L, i) => {
    const pair = i < 4;
    const rows = pair ? 28 : 4,
      cols = pair ? 28 : 7;
    const r = pair ? latDigits[i]! : e.grid[i - 4]!.row;
    const c = pair ? lonDigits[i]! : e.grid[i - 4]!.col;
    const { rows: R, cols: C } = gridSize(L);
    return {
      L,
      rows,
      cols,
      r,
      c,
      code: e.code11.slice(0, L),
      size: `${fmtM((180 / R) * 111320)} × ${fmtM((360 / C) * 111320 * Math.cos((sel.lat * Math.PI) / 180))}`,
    };
  });

  const chars = e.code11.split("").map((ch, i) => {
    const isPair = i < 8;
    const pairIdx = Math.floor(i / 2);
    const role = isPair
      ? `${i % 2 === 0 ? "Latitude" : "Longitude"}, pair ${pairIdx + 1}`
      : "Grid cut (4 rows × 7 columns)";
    const g = e.grid[i - 8];
    const value = isPair
      ? i % 2 === 0
        ? latDigits[pairIdx]!
        : lonDigits[pairIdx]!
      : g!.value;
    const L = (i + 1) as CodeLength;
    const size = [2, 4, 6, 8, 9, 10, 11].includes(i + 1)
      ? (() => {
          const { rows: R, cols: C } = gridSize(L);
          return `${fmtM((180 / R) * 111320)} × ${fmtM((360 / C) * 111320)}`;
        })()
      : "";
    return {
      pos: i + 1,
      role,
      value: isPair ? String(value) : `${value} = ${g!.row}×7+${g!.col}`,
      ch,
      size,
      used: i < length,
    };
  });

  return (
    <div className="mx-auto w-full max-w-[1280px] px-6 pt-8 pb-12">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div className="flex-[1_1_520px]">
          <h1 className="mb-2 font-heading text-[44px] leading-[52px] font-bold tracking-[-0.015em]">
            How This Point Becomes an Address Code
          </h1>
          <p className="max-w-[68ch] text-lg text-ink-muted">
            Every number below comes from the real encoder, for the point
            selected on the map. Select another point there and the steps
            recalculate.
          </p>
        </div>
        <div className="flex flex-wrap gap-6 rounded-[14px] bg-surface-soft px-4.5 py-3.5">
          <div>
            <div className="text-xs text-ink-muted">Input</div>
            <div className="font-mono font-semibold">
              {sel.lat.toFixed(5)}, {sel.lon.toFixed(5)}
            </div>
          </div>
          <div>
            <div className="text-xs text-ink-muted">Length</div>
            <div className="font-mono font-semibold">{length}</div>
          </div>
          <div>
            <div className="text-xs text-ink-muted">Result</div>
            <div className="font-mono font-bold whitespace-nowrap">
              {formatCode(e.code)}
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-start gap-8">
        <ol className="flex flex-[999_1_560px] flex-col">
          {steps.map((s, i) => (
            <li
              key={s.title}
              className="flex gap-4 border-t border-hairline py-4.5"
            >
              <div className="grid size-9 flex-none place-items-center rounded-full bg-primary font-heading font-bold text-on-primary">
                {i + 1}
              </div>
              <div className="min-w-0 flex-1">
                <h2 className="mb-1 font-heading text-lg font-bold">
                  {s.title}
                </h2>
                <p className="mb-2 text-[15px] text-ink-muted">{s.why}</p>
                <div className="rounded border border-hairline bg-surface-sunken px-3 py-2.5 font-mono text-sm font-semibold [overflow-wrap:anywhere]">
                  {s.calc}
                </div>
              </div>
            </li>
          ))}
        </ol>
        <aside className="flex flex-[1_1_380px] flex-col gap-3">
          <h2 className="font-heading text-[22px] font-bold">Zoom Ladder</h2>
          <p className="text-sm text-ink-muted">
            Each panel zooms into the blue cell of the one before it. Panels are
            drawn square; real cells are not.
          </p>
          <div className="grid grid-cols-2 gap-3">
            {rungs.map((g) => {
              const cw = 280 / g.cols,
                ch = 280 / g.rows;
              return (
                <figure key={g.L} className="m-0">
                  <svg
                    viewBox="0 0 280 280"
                    className="block w-full rounded bg-tint"
                    role="img"
                    aria-label={`${g.code}: row ${g.r}, column ${g.c}`}
                  >
                    <defs>
                      <pattern
                        id={`p${g.L}`}
                        width={cw}
                        height={ch}
                        patternUnits="userSpaceOnUse"
                      >
                        <path
                          d={`M ${cw} 0 L 0 0 0 ${ch}`}
                          fill="none"
                          stroke="#97BFFE"
                          strokeWidth="1"
                        />
                      </pattern>
                    </defs>
                    <rect width="280" height="280" fill={`url(#p${g.L})`} />
                    <rect
                      x={g.c * cw}
                      y={(g.rows - 1 - g.r) * ch}
                      width={cw}
                      height={ch}
                      fill="#1F5FBF"
                      stroke="#0E2A4F"
                      strokeWidth="1.5"
                    />
                  </svg>
                  <figcaption className="mt-1.5">
                    <div className="font-mono font-bold">{g.code}</div>
                    <div className="text-[13px] text-ink-muted">{g.size}</div>
                  </figcaption>
                </figure>
              );
            })}
          </div>
        </aside>
      </div>

      <h2 className="mt-10 mb-3 font-heading text-[28px] font-bold">
        Every Character, Explained
      </h2>
      <div className="overflow-x-auto rounded-[14px] border border-hairline">
        <table className="data-table text-[15px]">
          <thead>
            <tr>
              <th scope="col">Position</th>
              <th scope="col">Role</th>
              <th scope="col">Digit value</th>
              <th scope="col">Symbol</th>
              <th scope="col">Cell after this character (equator)</th>
            </tr>
          </thead>
          <tbody>
            {chars.map((c) => (
              <tr key={c.pos} className={c.used ? "" : "text-ink-faint"}>
                <th scope="row">{c.pos}</th>
                <td>{c.role}</td>
                <td>{c.value}</td>
                <td className="font-mono font-bold">{c.ch}</td>
                <td>
                  {c.size}
                  {!c.used && " (beyond the chosen length)"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
