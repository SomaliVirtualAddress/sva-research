import { type CodeLength, gridSize } from './constants.js';
import { cellFromIndex, cellIndex, indexFromCode, type SvaCell } from './codec.js';

export type Direction = 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW';
const OFFSETS: Record<Direction, [number, number]> = {
  N: [1, 0], NE: [1, 1], E: [0, 1], SE: [-1, 1], S: [-1, 0], SW: [-1, -1], W: [0, -1], NW: [1, -1],
};

/**
 * The 8 neighbouring cells at the same length. Longitude wraps at ±180°;
 * beyond the poles there is no neighbour (null).
 */
export function neighbours(code: string): Record<Direction, string | null> {
  const { row, col, length } = indexFromCode(code);
  const { rows, cols } = gridSize(length);
  const out = {} as Record<Direction, string | null>;
  for (const [dir, [dr, dc]] of Object.entries(OFFSETS) as [Direction, [number, number]][]) {
    const r = row + dr;
    out[dir] = r < 0 || r >= rows ? null : cellFromIndex(r, (((col + dc) % cols) + cols) % cols, length).code;
  }
  return out;
}

export interface Bounds { south: number; west: number; north: number; east: number }

/**
 * All cells of a length that intersect a bounding box, for map rendering.
 * If west > east the box crosses the antimeridian. When more than `cap` cells
 * would be returned, returns none and sets `truncated` with the count.
 */
export function cellsInBounds(b: Bounds, length: CodeLength, cap = 2000): { cells: SvaCell[]; count: number; truncated: boolean } {
  const { rows, cols } = gridSize(length);
  const lo = cellIndex(Math.max(b.south, -90), b.west, length);
  const hi = cellIndex(Math.min(b.north, 90), b.east, length);
  const nRows = hi.row - lo.row + 1;
  const nCols = (((hi.col - lo.col) % cols) + cols) % cols + 1;
  const count = nRows * nCols;
  if (count > cap) return { cells: [], count, truncated: true };
  const cells: SvaCell[] = [];
  for (let r = lo.row; r <= hi.row && r < rows; r++) {
    for (let k = 0; k < nCols; k++) cells.push(cellFromIndex(r, (lo.col + k) % cols, length));
  }
  return { cells, count, truncated: false };
}
