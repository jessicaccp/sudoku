import { BOX_SIZE, CELL_COUNT, columnOf, rowOf, SIZE } from "../../src/domain/board";
import type { CellValue, Digit, Grid } from "../../src/domain/types";

export function emptyGrid(): Grid {
  return new Array<CellValue>(CELL_COUNT).fill(0);
}

export function patternGrid(): Grid {
  return Array.from({ length: CELL_COUNT }, (_, index) => {
    const row = rowOf(index);
    const column = columnOf(index);
    return (((row * BOX_SIZE + Math.floor(row / BOX_SIZE) + column) % SIZE) + 1) as Digit;
  });
}

export function gridWithCells(base: Grid, changes: Readonly<Record<number, CellValue>>): Grid {
  const next = base.slice();
  for (const [index, value] of Object.entries(changes)) {
    next[Number(index)] = value;
  }
  return next;
}
