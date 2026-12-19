import type { CellValue, Digit, Grid } from "./types";

export const SIZE = 9;
export const BOX_SIZE = 3;
export const CELL_COUNT = SIZE * SIZE;
export const DIGIT_MASK = 0x3fe;
export const DIGITS: readonly Digit[] = Array.from(
  { length: SIZE },
  (_, offset) => (offset + 1) as Digit,
);

export function digitBit(digit: Digit): number {
  return 1 << digit;
}

export function rowOf(index: number): number {
  return Math.floor(index / SIZE);
}

export function columnOf(index: number): number {
  return index % SIZE;
}

export function boxOf(index: number): number {
  return Math.floor(rowOf(index) / BOX_SIZE) * BOX_SIZE + Math.floor(columnOf(index) / BOX_SIZE);
}

export function indexOf(row: number, column: number): number {
  return row * SIZE + column;
}

export function countBits(mask: number): number {
  let count = 0;
  let value = mask;
  while (value !== 0) {
    value &= value - 1;
    count++;
  }
  return count;
}

export const ROWS: readonly (readonly number[])[] = Array.from({ length: SIZE }, (_, row) =>
  Array.from({ length: SIZE }, (_, column) => indexOf(row, column)),
);

export const COLUMNS: readonly (readonly number[])[] = Array.from({ length: SIZE }, (_, column) =>
  Array.from({ length: SIZE }, (_, row) => indexOf(row, column)),
);

export const BOXES: readonly (readonly number[])[] = Array.from({ length: SIZE }, (_, box) => {
  const startRow = Math.floor(box / BOX_SIZE) * BOX_SIZE;
  const startColumn = (box % BOX_SIZE) * BOX_SIZE;
  return Array.from({ length: SIZE }, (_, offset) =>
    indexOf(startRow + Math.floor(offset / BOX_SIZE), startColumn + (offset % BOX_SIZE)),
  );
});

export const LINES: readonly (readonly number[])[] = [...ROWS, ...COLUMNS];

export const UNITS: readonly (readonly number[])[] = [...LINES, ...BOXES];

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

export function isCellValue(value: unknown): value is CellValue {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value <= SIZE;
}

export function isGrid(value: unknown): value is Grid {
  return Array.isArray(value) && value.length === CELL_COUNT && value.every(isCellValue);
}

export function isCellIndex(value: unknown): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= 0 && value < CELL_COUNT;
}

export function areGivensConsistent(
  givens: readonly CellValue[],
  solution: readonly CellValue[],
): boolean {
  if (givens.length !== CELL_COUNT || solution.length !== CELL_COUNT) {
    return false;
  }
  for (let index = 0; index < CELL_COUNT; index++) {
    const given = givens[index] ?? 0;
    if (given !== 0 && given !== solution[index]) {
      return false;
    }
  }
  return true;
}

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
