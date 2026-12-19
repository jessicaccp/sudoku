import { CELL_COUNT, countBits, DIGITS, digitBit, SIZE } from "./board";
import {
  addPlacedDigit,
  type CandidateMasks,
  candidateMaskAt,
  createCandidateMasks,
  hasPlacedDigit,
  removePlacedDigit,
} from "./candidate-masks";
import type { CellValue, Digit, Grid } from "./types";

function buildMasks(grid: Grid): CandidateMasks | null {
  const masks = createCandidateMasks();
  for (let index = 0; index < CELL_COUNT; index++) {
    const value = grid[index] ?? 0;
    if (value === 0) {
      continue;
    }
    if (!Number.isInteger(value) || value < 1 || value > SIZE) {
      return null;
    }
    const digit = value as Digit;
    if (hasPlacedDigit(masks, index, digit)) {
      return null;
    }
    addPlacedDigit(masks, index, digit);
  }
  return masks;
}

interface SearchResult {
  count: number;
  solution: CellValue[] | null;
}

function searchSolutions(grid: Grid, limit: number, captureSolution: boolean): SearchResult {
  if (grid.length !== CELL_COUNT) {
    return { count: 0, solution: null };
  }
  const cells = grid.slice();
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
      const candidates = candidateMaskAt(masks, index);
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
        solution = cells.slice();
      }
      return 1;
    }

    let total = 0;
    for (const digit of DIGITS) {
      if ((bestCandidates & digitBit(digit)) === 0) {
        continue;
      }
      cells[bestIndex] = digit;
      addPlacedDigit(masks, bestIndex, digit);
      total += search();
      cells[bestIndex] = 0;
      removePlacedDigit(masks, bestIndex, digit);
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
