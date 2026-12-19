import type { CellValue, Grid } from "./types";

export const SIZE = 9;
export const BOX_SIZE = 3;
export const CELL_COUNT = SIZE * SIZE;
export const DIGIT_MASK = 0x3fe;

export function rowOf(index: number): number {
  return Math.floor(index / SIZE);
}

export function colOf(index: number): number {
  return index % SIZE;
}

export function boxOf(index: number): number {
  return Math.floor(rowOf(index) / BOX_SIZE) * BOX_SIZE + Math.floor(colOf(index) / BOX_SIZE);
}

export function indexOf(row: number, col: number): number {
  return row * SIZE + col;
}

export const ROWS: readonly (readonly number[])[] = Array.from({ length: SIZE }, (_, row) =>
  Array.from({ length: SIZE }, (_, col) => indexOf(row, col)),
);

export const COLS: readonly (readonly number[])[] = Array.from({ length: SIZE }, (_, col) =>
  Array.from({ length: SIZE }, (_, row) => indexOf(row, col)),
);

export const BOXES: readonly (readonly number[])[] = Array.from({ length: SIZE }, (_, box) => {
  const startRow = Math.floor(box / BOX_SIZE) * BOX_SIZE;
  const startCol = (box % BOX_SIZE) * BOX_SIZE;
  return Array.from({ length: SIZE }, (_, offset) =>
    indexOf(startRow + Math.floor(offset / BOX_SIZE), startCol + (offset % BOX_SIZE)),
  );
});

export const UNITS: readonly (readonly number[])[] = [...ROWS, ...COLS, ...BOXES];

export const PEERS: readonly (readonly number[])[] = Array.from(
  { length: CELL_COUNT },
  (_, cell) => [
    ...new Set(
      UNITS.filter((unit) => unit.includes(cell)).flatMap((unit) =>
        unit.filter((peer) => peer !== cell),
      ),
    ),
  ],
);

export function findConflicts(grid: Grid): Set<number> {
  const conflicts = new Set<number>();
  for (const unit of UNITS) {
    const seen = new Map<CellValue, number>();
    for (const index of unit) {
      const value = grid[index] ?? 0;
      if (value === 0) {
        continue;
      }
      const first = seen.get(value);
      if (first === undefined) {
        seen.set(value, index);
      } else {
        conflicts.add(first);
        conflicts.add(index);
      }
    }
  }
  return conflicts;
}

export function isValidSolution(grid: Grid): boolean {
  if (grid.length !== CELL_COUNT) {
    return false;
  }
  for (const unit of UNITS) {
    const seen = new Set<number>();
    for (const index of unit) {
      const value = grid[index] ?? 0;
      if (value < 1 || value > SIZE || seen.has(value)) {
        return false;
      }
      seen.add(value);
    }
  }
  return true;
}
