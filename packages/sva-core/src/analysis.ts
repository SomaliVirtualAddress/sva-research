import {
  ALPHABET, BASE, CODE_LENGTHS, DEFAULT_LENGTH, GRID_COLS, GRID_ROWS, LAT_DEN, LAT_NUM,
  LON_DEN, LON_NUM, METERS_PER_DEGREE, ROWS_11, COLS_11, type CodeLength, gridSize,
} from './constants.js';
import { decode, encode, finestCell, normalize, quantize, type SvaCell } from './codec.js';

export interface PrecisionRow {
  length: CodeLength;
  rows: number;
  cols: number;
  dLat: number;
  dLon: number;
  heightM: number;
  widthM: number;
  areaM2: number;
}

/** Cell dimensions for every code length at a given latitude (default: the equator). */
export function precisionTable(latitude = 0): PrecisionRow[] {
  const cos = Math.cos((latitude * Math.PI) / 180);
  return CODE_LENGTHS.map((length) => {
    const { rows, cols } = gridSize(length);
    const dLat = 180 / rows;
    const dLon = 360 / cols;
    const heightM = dLat * METERS_PER_DEGREE;
    const widthM = dLon * METERS_PER_DEGREE * cos;
    return { length, rows, cols, dLat, dLon, heightM, widthM, areaM2: heightM * widthM };
  });
}

export interface ExplainResult {
  input: { lat: number; lon: number; length: CodeLength };
  quantized: { latQ: number; lonQ: number };
  normalized: { latS: number; lonS: number; latClamped: boolean };
  finest: { row: number; col: number; rowProduct: number; colProduct: number };
  grid: { row: number; col: number; value: number; symbol: string }[];
  pairs: { lat: number; lon: number; latSymbol: string; lonSymbol: string }[];
  code11: string;
  code: string;
  cell: SvaCell;
}

/**
 * Every intermediate value of the encoder, for the Algorithm Explorer.
 * Derived from the same functions as encode(), so it can never drift from it.
 */
export function explain(lat: number, lon: number, length: CodeLength = DEFAULT_LENGTH): ExplainResult {
  const { row, col } = finestCell(lat, lon);
  const { latS, lonS, clamped } = normalize(lat, lon);
  let r = row;
  let c = col;
  const grid: ExplainResult['grid'] = [];
  for (let i = 0; i < 3; i++) {
    const gr = r % GRID_ROWS;
    const gc = c % GRID_COLS;
    const value = gr * GRID_COLS + gc;
    grid.unshift({ row: gr, col: gc, value, symbol: ALPHABET[value]! });
    r = Math.floor(r / GRID_ROWS);
    c = Math.floor(c / GRID_COLS);
  }
  const pairs: ExplainResult['pairs'] = [];
  for (let i = 0; i < 4; i++) {
    const la = r % BASE;
    const lo = c % BASE;
    pairs.unshift({ lat: la, lon: lo, latSymbol: ALPHABET[la]!, lonSymbol: ALPHABET[lo]! });
    r = Math.floor(r / BASE);
    c = Math.floor(c / BASE);
  }
  const code = encode(lat, lon, length);
  return {
    input: { lat, lon, length },
    quantized: { latQ: quantize(lat), lonQ: quantize(lon) },
    normalized: { latS, lonS, latClamped: clamped },
    finest: { row, col, rowProduct: latS * LAT_NUM, colProduct: lonS * LON_NUM },
    grid,
    pairs,
    code11: encode(lat, lon, 11),
    code,
    cell: decode(code),
  };
}

/** Largest intermediate products, for the integer-safety check. */
export const MAX_PRODUCTS = {
  lat: 1_800_000_000 * LAT_NUM,
  lon: 3_600_000_000 * LON_NUM,
} as const;

export const FINEST_GRID = { rows: ROWS_11, cols: COLS_11, latDen: LAT_DEN, lonDen: LON_DEN } as const;
