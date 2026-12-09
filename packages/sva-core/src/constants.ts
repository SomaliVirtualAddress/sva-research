/**
 * SVA v0.1 constants. See docs/SVA_ALGORITHM_SPECIFICATION.md.
 */

/** The 28-symbol alphabet. A symbol's index is its digit value (0–27). */
export const ALPHABET = '23456789BCDFGHJKLMNPQRSTVWXY';
export const BASE = 28;

/** Grid characters split a cell into GRID_ROWS × GRID_COLS (4 × 7 = 28). */
export const GRID_ROWS = 4;
export const GRID_COLS = 7;

/** Number of characters in the pair section (4 lat/lon pairs). */
export const PAIR_LENGTH = 8;

export const CODE_LENGTHS = [2, 4, 6, 8, 9, 10, 11] as const;
export type CodeLength = (typeof CODE_LENGTHS)[number];
export const DEFAULT_LENGTH: CodeLength = 10;
export const MAX_LENGTH: CodeLength = 11;

/** Input quantization: coordinates are rounded to 1e-7 degree (~1.1 cm). */
export const QUANT = 1e7;
export const LAT_SPAN_Q = 1_800_000_000; // 180° × 1e7
export const LON_SPAN_Q = 3_600_000_000; // 360° × 1e7

/** Finest grid (11 characters): 28^4 × 4^3 rows, 28^4 × 7^3 columns. */
export const ROWS_11 = 39_337_984;
export const COLS_11 = 210_827_008;

/** Reduced fractions: ROWS_11 / LAT_SPAN_Q and COLS_11 / LON_SPAN_Q. */
export const LAT_NUM = 76_832;
export const LAT_DEN = 3_515_625;
export const LON_NUM = 823_543;
export const LON_DEN = 14_062_500;

/** Metres per degree of latitude (spherical approximation used for display). */
export const METERS_PER_DEGREE = 111_320;

/** Rows and columns covering the world at each code length. */
export function gridSize(length: CodeLength): { rows: number; cols: number } {
  const pairs = Math.min(length, PAIR_LENGTH) / 2;
  const gridChars = Math.max(0, length - PAIR_LENGTH);
  return {
    rows: BASE ** pairs * GRID_ROWS ** gridChars,
    cols: BASE ** pairs * GRID_COLS ** gridChars,
  };
}

export function isCodeLength(n: number): n is CodeLength {
  return (CODE_LENGTHS as readonly number[]).includes(n);
}
