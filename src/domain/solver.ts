import { boxOf, CELL_COUNT, columnOf, countBits, DIGIT_MASK, rowOf, SIZE } from "./board";
import type { CellValue, Grid } from "./types";

interface Masks {
  row: Int32Array;
  column: Int32Array;
  box: Int32Array;
}

function buildMasks(grid: readonly number[]): Masks | null {
  const masks: Masks = {
    row: new Int32Array(SIZE),
    column: new Int32Array(SIZE),
    box: new Int32Array(SIZE),
  };
  for (let index = 0; index < CELL_COUNT; index++) {
    const value = grid[index] ?? 0;
    if (value === 0) {
      continue;
    }
    if (value < 1 || value > SIZE) {
      return null;
    }
    const bit = 1 << value;
    const row = rowOf(index);
    const column = columnOf(index);
    const box = boxOf(index);
    if (
      (masks.row[row] ?? 0) & bit ||
      (masks.column[column] ?? 0) & bit ||
      (masks.box[box] ?? 0) & bit
    ) {
      return null;
    }
    masks.row[row] = (masks.row[row] ?? 0) | bit;
    masks.column[column] = (masks.column[column] ?? 0) | bit;
    masks.box[box] = (masks.box[box] ?? 0) | bit;
  }
  return masks;
}

function candidateMask(masks: Masks, index: number): number {
  return (
    DIGIT_MASK &
    ~(
      (masks.row[rowOf(index)] ?? 0) |
      (masks.column[columnOf(index)] ?? 0) |
      (masks.box[boxOf(index)] ?? 0)
    )
  );
}

interface SearchResult {
  count: number;
  solution: CellValue[] | null;
}

function searchSolutions(grid: Grid, limit: number, captureSolution: boolean): SearchResult {
  if (grid.length !== CELL_COUNT) {
    return { count: 0, solution: null };
  }
  const cells = grid.slice() as number[];
  const masks = buildMasks(cells);
  if (!masks) {
    return { count: 0, solution: null };
  }

  let solution: CellValue[] | null = null;
  const search = (): number => {
    let bestIndex = -1;
    let bestCandidates = 0;
    let bestCount = SIZE + 1;
    for (let index = 0; index < CELL_COUNT; index++) {
      if ((cells[index] ?? 0) !== 0) {
        continue;
      }
      const candidates = candidateMask(masks, index);
      const count = countBits(candidates);
      if (count === 0) {
        return 0;
      }
      if (count < bestCount) {
        bestCount = count;
        bestIndex = index;
        bestCandidates = candidates;
        if (count === 1) {
          break;
        }
      }
    }
    if (bestIndex === -1) {
      if (captureSolution && solution === null) {
        solution = cells.slice() as CellValue[];
      }
      return 1;
    }

    const row = rowOf(bestIndex);
    const column = columnOf(bestIndex);
    const box = boxOf(bestIndex);
    let total = 0;
    for (let digit = 1; digit <= SIZE; digit++) {
      const bit = 1 << digit;
      if ((bestCandidates & bit) === 0) {
        continue;
      }
      cells[bestIndex] = digit;
      masks.row[row] = (masks.row[row] ?? 0) | bit;
      masks.column[column] = (masks.column[column] ?? 0) | bit;
      masks.box[box] = (masks.box[box] ?? 0) | bit;
      total += search();
      cells[bestIndex] = 0;
      masks.row[row] = (masks.row[row] ?? 0) & ~bit;
      masks.column[column] = (masks.column[column] ?? 0) & ~bit;
      masks.box[box] = (masks.box[box] ?? 0) & ~bit;
      if (total >= limit) {
        return limit;
      }
    }
    return total;
  };

  return { count: search(), solution };
}

export function countSolutions(grid: Grid, limit = 2): number {
  if (!Number.isInteger(limit) || limit < 1) {
    throw new RangeError("limit must be a positive integer");
  }
  return searchSolutions(grid, limit, false).count;
}

export function solveGrid(grid: Grid): Grid | null {
  return searchSolutions(grid, 1, true).solution;
}
