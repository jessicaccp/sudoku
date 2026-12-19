import { boxOf, CELL_COUNT, colOf, DIGIT_MASK, rowOf } from "./board";
import type { CellValue, Grid } from "./types";

function popcount(mask: number): number {
  let count = 0;
  let value = mask;
  while (value !== 0) {
    value &= value - 1;
    count++;
  }
  return count;
}

interface Masks {
  row: Int32Array;
  col: Int32Array;
  box: Int32Array;
}

function buildMasks(grid: readonly number[]): Masks | null {
  const masks: Masks = {
    row: new Int32Array(9),
    col: new Int32Array(9),
    box: new Int32Array(9),
  };
  for (let index = 0; index < CELL_COUNT; index++) {
    const value = grid[index] ?? 0;
    if (value === 0) {
      continue;
    }
    if (value < 1 || value > 9) {
      return null;
    }
    const bit = 1 << value;
    const row = rowOf(index);
    const col = colOf(index);
    const box = boxOf(index);
    if ((masks.row[row] ?? 0) & bit || (masks.col[col] ?? 0) & bit || (masks.box[box] ?? 0) & bit) {
      return null;
    }
    masks.row[row] = (masks.row[row] ?? 0) | bit;
    masks.col[col] = (masks.col[col] ?? 0) | bit;
    masks.box[box] = (masks.box[box] ?? 0) | bit;
  }
  return masks;
}

function candidateMask(masks: Masks, index: number): number {
  return (
    DIGIT_MASK &
    ~(
      (masks.row[rowOf(index)] ?? 0) |
      (masks.col[colOf(index)] ?? 0) |
      (masks.box[boxOf(index)] ?? 0)
    )
  );
}

export function countSolutions(grid: Grid, limit = 2): number {
  if (!Number.isInteger(limit) || limit < 1) {
    throw new RangeError("limit must be a positive integer");
  }
  if (grid.length !== CELL_COUNT) {
    return 0;
  }
  const cells = grid.slice() as number[];
  const masks = buildMasks(cells);
  if (!masks) {
    return 0;
  }

  const search = (): number => {
    let bestIndex = -1;
    let bestCandidates = 0;
    let bestCount = 10;
    for (let index = 0; index < CELL_COUNT; index++) {
      if ((cells[index] ?? 0) !== 0) {
        continue;
      }
      const candidates = candidateMask(masks, index);
      const count = popcount(candidates);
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
      return 1;
    }

    const row = rowOf(bestIndex);
    const col = colOf(bestIndex);
    const box = boxOf(bestIndex);
    let total = 0;
    for (let digit = 1; digit <= 9; digit++) {
      const bit = 1 << digit;
      if ((bestCandidates & bit) === 0) {
        continue;
      }
      cells[bestIndex] = digit;
      masks.row[row] = (masks.row[row] ?? 0) | bit;
      masks.col[col] = (masks.col[col] ?? 0) | bit;
      masks.box[box] = (masks.box[box] ?? 0) | bit;
      total += search();
      cells[bestIndex] = 0;
      masks.row[row] = (masks.row[row] ?? 0) & ~bit;
      masks.col[col] = (masks.col[col] ?? 0) & ~bit;
      masks.box[box] = (masks.box[box] ?? 0) & ~bit;
      if (total >= limit) {
        return limit;
      }
    }
    return total;
  };

  return search();
}

export function solveGrid(grid: Grid): Grid | null {
  if (grid.length !== CELL_COUNT) {
    return null;
  }
  const cells = grid.slice() as number[];
  const masks = buildMasks(cells);
  if (!masks) {
    return null;
  }

  const search = (): boolean => {
    let bestIndex = -1;
    let bestCandidates = 0;
    let bestCount = 10;
    for (let index = 0; index < CELL_COUNT; index++) {
      if ((cells[index] ?? 0) !== 0) {
        continue;
      }
      const candidates = candidateMask(masks, index);
      const count = popcount(candidates);
      if (count === 0) {
        return false;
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
      return true;
    }

    const row = rowOf(bestIndex);
    const col = colOf(bestIndex);
    const box = boxOf(bestIndex);
    for (let digit = 1; digit <= 9; digit++) {
      const bit = 1 << digit;
      if ((bestCandidates & bit) === 0) {
        continue;
      }
      cells[bestIndex] = digit;
      masks.row[row] = (masks.row[row] ?? 0) | bit;
      masks.col[col] = (masks.col[col] ?? 0) | bit;
      masks.box[box] = (masks.box[box] ?? 0) | bit;
      if (search()) {
        return true;
      }
      cells[bestIndex] = 0;
      masks.row[row] = (masks.row[row] ?? 0) & ~bit;
      masks.col[col] = (masks.col[col] ?? 0) & ~bit;
      masks.box[box] = (masks.box[box] ?? 0) & ~bit;
    }
    return false;
  };

  if (!search()) {
    return null;
  }
  return cells as CellValue[];
}
