import {
  ALPHABET, BASE, GRID_ROWS, GRID_COLS, PAIR_LENGTH, DEFAULT_LENGTH, MAX_LENGTH,
  QUANT, LAT_SPAN_Q, LON_SPAN_Q, ROWS_11, COLS_11, LAT_NUM, LAT_DEN, LON_NUM, LON_DEN,
  METERS_PER_DEGREE, type CodeLength, gridSize, isCodeLength,
} from './constants.js';

/** A decoded SVA cell. Bounds are in decimal degrees (WGS84). */
export interface SvaCell {
  code: string;
  length: CodeLength;
  /** Integer row (from the south) and column (from −180°) at this length. */
  row: number;
  col: number;
  south: number;
  west: number;
  north: number;
  east: number;
  centerLat: number;
  centerLon: number;
  heightM: number;
  widthM: number;
}

export class SvaError extends RangeError {
  constructor(message: string) {
    super(message);
    this.name = 'SvaError';
  }
}

const mod = (a: number, m: number) => ((a % m) + m) % m;

/** Spec §4.1: quantize to 1e-7° with floor(x + 0.5), identical in every language. */
export function quantize(x: number): number {
  return Math.floor(x * QUANT + 0.5);
}

/** Spec §4.2: shifted, non-negative quantized coordinates. */
export function normalize(lat: number, lon: number): { latS: number; lonS: number; clamped: boolean } {
  const latQ = quantize(lat);
  const clampedQ = Math.min(Math.max(latQ, -LAT_SPAN_Q / 2), LAT_SPAN_Q / 2);
  return {
    latS: clampedQ + LAT_SPAN_Q / 2,
    lonS: mod(quantize(lon) + LON_SPAN_Q / 2, LON_SPAN_Q),
    clamped: clampedQ !== latQ,
  };
}

function assertCoords(lat: number, lon: number) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) throw new SvaError('coordinates must be finite numbers');
}

function assertLength(length: number): asserts length is CodeLength {
  if (!isCodeLength(length)) throw new SvaError(`invalid length ${length}: use 2, 4, 6, 8, 9, 10 or 11`);
}

/** Spec §4.3: the integer row and column of the finest (11-character) cell. */
export function finestCell(lat: number, lon: number): { row: number; col: number } {
  assertCoords(lat, lon);
  const { latS, lonS } = normalize(lat, lon);
  const row = Math.min(Math.floor((latS * LAT_NUM) / LAT_DEN), ROWS_11 - 1);
  const col = Math.floor((lonS * LON_NUM) / LON_DEN);
  return { row, col };
}

/** Integer cell index at a given length. Cells at shorter lengths contain whole finer cells. */
export function cellIndex(lat: number, lon: number, length: CodeLength = DEFAULT_LENGTH): { row: number; col: number } {
  assertLength(length);
  const f = finestCell(lat, lon);
  const { rows, cols } = gridSize(length);
  return { row: Math.floor(f.row / (ROWS_11 / rows)), col: Math.floor(f.col / (COLS_11 / cols)) };
}

/** Builds the code for an integer cell index at a given length. */
export function codeFromIndex(row: number, col: number, length: CodeLength): string {
  assertLength(length);
  const { rows, cols } = gridSize(length);
  if (!Number.isInteger(row) || !Number.isInteger(col) || row < 0 || row >= rows || col < 0 || col >= cols) {
    throw new SvaError(`cell index out of range for length ${length}`);
  }
  let r = row;
  let c = col;
  const grid: number[] = [];
  for (let i = 0; i < length - PAIR_LENGTH; i++) {
    grid.unshift((r % GRID_ROWS) * GRID_COLS + (c % GRID_COLS));
    r = Math.floor(r / GRID_ROWS);
    c = Math.floor(c / GRID_COLS);
  }
  const pairs = Math.min(length, PAIR_LENGTH) / 2;
  const lat: number[] = [];
  const lon: number[] = [];
  for (let i = 0; i < pairs; i++) {
    lat.unshift(r % BASE);
    lon.unshift(c % BASE);
    r = Math.floor(r / BASE);
    c = Math.floor(c / BASE);
  }
  let s = '';
  for (let i = 0; i < pairs; i++) s += ALPHABET[lat[i]!]! + ALPHABET[lon[i]!]!;
  for (const g of grid) s += ALPHABET[g]!;
  return s;
}

/** Encode latitude/longitude into an SVA address code (no separators). */
export function encode(lat: number, lon: number, length: CodeLength = DEFAULT_LENGTH): string {
  assertLength(length);
  const { row, col } = cellIndex(lat, lon, length);
  return codeFromIndex(row, col, length);
}

/** Removes spaces, '-' and '.', and uppercases. Does not validate. */
export function normalizeCode(input: string): string {
  return String(input).toUpperCase().replace(/[\s.\-]/g, '');
}

/** Why a code is invalid, or null if it is valid. */
export function validateCode(input: string): string | null {
  const s = normalizeCode(input);
  if (!isCodeLength(s.length)) return `invalid code length ${s.length}: use 2, 4, 6, 8, 9, 10 or 11 characters`;
  for (const ch of s) if (!ALPHABET.includes(ch)) return `invalid character "${ch}"`;
  return null;
}

export function isValidCode(input: string): boolean {
  return validateCode(input) === null;
}

/** Integer cell index of a code. */
export function indexFromCode(input: string): { row: number; col: number; length: CodeLength } {
  const err = validateCode(input);
  if (err) throw new SvaError(err);
  const s = normalizeCode(input);
  let row = 0;
  let col = 0;
  for (let i = 0; i < Math.min(s.length, PAIR_LENGTH); i += 2) {
    row = row * BASE + ALPHABET.indexOf(s[i]!);
    col = col * BASE + ALPHABET.indexOf(s[i + 1]!);
  }
  for (let i = PAIR_LENGTH; i < s.length; i++) {
    const v = ALPHABET.indexOf(s[i]!);
    row = row * GRID_ROWS + Math.floor(v / GRID_COLS);
    col = col * GRID_COLS + (v % GRID_COLS);
  }
  return { row, col, length: s.length as CodeLength };
}

/** Cell bounds, center and size for an integer index. */
export function cellFromIndex(row: number, col: number, length: CodeLength): SvaCell {
  const code = codeFromIndex(row, col, length);
  const { rows, cols } = gridSize(length);
  const south = -90 + (row * 180) / rows;
  const west = -180 + (col * 360) / cols;
  const north = south + 180 / rows;
  const east = west + 360 / cols;
  const centerLat = (south + north) / 2;
  const centerLon = (west + east) / 2;
  return {
    code, length, row, col, south, west, north, east, centerLat, centerLon,
    heightM: (north - south) * METERS_PER_DEGREE,
    widthM: (east - west) * METERS_PER_DEGREE * Math.cos((centerLat * Math.PI) / 180),
  };
}

/** Decode an SVA address code (spaces, dashes, lowercase allowed) into its cell. */
export function decode(input: string): SvaCell {
  const { row, col, length } = indexFromCode(input);
  return cellFromIndex(row, col, length);
}

/** Display form: groups of four, e.g. "JMBJ WPMF LJ". */
export function formatCode(input: string): string {
  return normalizeCode(input).replace(/(.{4})(?=.)/g, '$1 ');
}

export { MAX_LENGTH };
