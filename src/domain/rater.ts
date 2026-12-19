import {
  BOXES,
  boxOf,
  CELL_COUNT,
  COLUMNS,
  columnOf,
  countBits,
  DIGIT_MASK,
  DIGITS,
  digitBit,
  LINES,
  PEERS,
  ROWS,
  rowOf,
  SIZE,
  UNITS,
} from "./board";
import type { CellValue, Difficulty, Digit, Grid } from "./types";

export type TechniqueLevel = 1 | 2 | 3 | 4;

export const TECHNIQUE_LEVEL: Record<Difficulty, TechniqueLevel> = {
  easy: 1,
  medium: 2,
  hard: 3,
  expert: 4,
};

function computeCandidates(grid: readonly CellValue[]): Int16Array | null {
  const candidates = new Int16Array(CELL_COUNT);
  for (let index = 0; index < CELL_COUNT; index++) {
    if ((grid[index] ?? 0) !== 0) {
      continue;
    }
    let used = 0;
    for (const peer of PEERS[index] ?? []) {
      const value = grid[peer] ?? 0;
      if (value !== 0) {
        used |= digitBit(value);
      }
    }
    const mask = DIGIT_MASK & ~used;
    if (mask === 0) {
      return null;
    }
    candidates[index] = mask;
  }
  return candidates;
}

function place(grid: CellValue[], candidates: Int16Array, index: number, digit: Digit): void {
  grid[index] = digit;
  candidates[index] = 0;
  const bit = digitBit(digit);
  for (const peer of PEERS[index] ?? []) {
    if ((grid[peer] ?? 0) === 0 && candidates[peer] !== undefined) {
      candidates[peer] = (candidates[peer] ?? 0) & ~bit;
    }
  }
}

function placedDigitsInUnit(unit: readonly number[], grid: readonly CellValue[]): number {
  let placed = 0;
  for (const index of unit) {
    const value = grid[index] ?? 0;
    if (value !== 0) {
      placed |= digitBit(value);
    }
  }
  return placed;
}

function cellsWithCandidate(
  unit: readonly number[],
  grid: readonly CellValue[],
  candidates: Int16Array,
  bit: number,
): number[] {
  const cells: number[] = [];
  for (const index of unit) {
    if ((grid[index] ?? 0) === 0 && ((candidates[index] ?? 0) & bit) !== 0) {
      cells.push(index);
    }
  }
  return cells;
}

function applyNakedSingle(grid: CellValue[], candidates: Int16Array): boolean {
  for (let index = 0; index < CELL_COUNT; index++) {
    if ((grid[index] ?? 0) !== 0) {
      continue;
    }
    const mask = candidates[index] ?? 0;
    if (countBits(mask) === 1) {
      const digit = Math.log2(mask) as Digit;
      place(grid, candidates, index, digit);
      return true;
    }
  }
  return false;
}

function applyHiddenSingle(grid: CellValue[], candidates: Int16Array): boolean {
  for (const unit of UNITS) {
    const placedDigits = placedDigitsInUnit(unit, grid);
    for (const digit of DIGITS) {
      const bit = digitBit(digit);
      if ((placedDigits & bit) !== 0) {
        continue;
      }
      const cells = cellsWithCandidate(unit, grid, candidates, bit);
      if (cells.length === 1) {
        const found = cells[0];
        if (found !== undefined) {
          place(grid, candidates, found, digit);
          return true;
        }
      }
    }
  }
  return false;
}

function eliminateFrom(
  grid: readonly CellValue[],
  candidates: Int16Array,
  cells: readonly number[],
  excluded: ReadonlySet<number>,
  bit: number,
): boolean {
  let changed = false;
  for (const index of cells) {
    if (excluded.has(index) || (grid[index] ?? 0) !== 0) {
      continue;
    }
    const mask = candidates[index] ?? 0;
    if ((mask & bit) !== 0 && countBits(mask) > 1) {
      candidates[index] = mask & ~bit;
      changed = true;
    }
  }
  return changed;
}

function applyLockedCandidates(grid: readonly CellValue[], candidates: Int16Array): boolean {
  // Pointing: inside a box, a digit confined to one row or column leaves the rest of that line.
  for (const unit of BOXES) {
    const inBox = new Set(unit);
    const placedDigits = placedDigitsInUnit(unit, grid);
    for (const digit of DIGITS) {
      const bit = digitBit(digit);
      if ((placedDigits & bit) !== 0) {
        continue;
      }
      const cells = cellsWithCandidate(unit, grid, candidates, bit);
      if (cells.length < 2) {
        continue;
      }
      const rows = new Set(cells.map(rowOf));
      if (rows.size === 1) {
        const row = rowOf(cells[0] ?? 0);
        const line = ROWS[row];
        if (line && eliminateFrom(grid, candidates, line, inBox, bit)) {
          return true;
        }
      }
      const columns = new Set(cells.map(columnOf));
      if (columns.size === 1) {
        const column = columnOf(cells[0] ?? 0);
        const line = COLUMNS[column];
        if (line && eliminateFrom(grid, candidates, line, inBox, bit)) {
          return true;
        }
      }
    }
  }

  // Claiming: inside a row or column, a digit confined to one box leaves the rest of that box.
  for (const line of LINES) {
    const placedDigits = placedDigitsInUnit(line, grid);
    for (const digit of DIGITS) {
      const bit = digitBit(digit);
      if ((placedDigits & bit) !== 0) {
        continue;
      }
      const cells = cellsWithCandidate(line, grid, candidates, bit);
      if (cells.length < 2) {
        continue;
      }
      const boxes = new Set(cells.map(boxOf));
      if (boxes.size !== 1) {
        continue;
      }
      const box = [...boxes][0];
      if (box === undefined) {
        continue;
      }
      const boxUnit = BOXES[box];
      const inLine = new Set(line);
      if (boxUnit && eliminateFrom(grid, candidates, boxUnit, inLine, bit)) {
        return true;
      }
    }
  }
  return false;
}

function applyPairs(grid: readonly CellValue[], candidates: Int16Array): boolean {
  for (const unit of UNITS) {
    const emptyCells = unit.filter((index) => (grid[index] ?? 0) === 0);

    // Naked pair: two cells sharing the same two candidates remove them from the rest of the unit.
    const byMask = new Map<number, number[]>();
    for (const index of emptyCells) {
      const mask = candidates[index] ?? 0;
      if (countBits(mask) === 2) {
        const cells = byMask.get(mask) ?? [];
        cells.push(index);
        byMask.set(mask, cells);
      }
    }
    for (const [mask, cells] of byMask) {
      if (cells.length !== 2) {
        continue;
      }
      const pair = new Set(cells);
      let changed = false;
      for (const index of emptyCells) {
        if (pair.has(index)) {
          continue;
        }
        const cellMask = candidates[index] ?? 0;
        if ((cellMask & mask) !== 0) {
          candidates[index] = cellMask & ~mask;
          changed = true;
        }
      }
      if (changed) {
        return true;
      }
    }

    // Hidden pair: two digits confined to the same two cells remove other candidates from them.
    const cellsByDigit = new Map<Digit, number[]>();
    const placed = placedDigitsInUnit(unit, grid);
    for (const digit of DIGITS) {
      const bit = digitBit(digit);
      if ((placed & bit) !== 0) {
        continue;
      }
      const cells = cellsWithCandidate(unit, grid, candidates, bit);
      if (cells.length >= 2 && cells.length <= SIZE) {
        cellsByDigit.set(digit, cells);
      }
    }
    const digits = [...cellsByDigit.keys()];
    for (let i = 0; i < digits.length; i++) {
      const first = digits[i];
      if (first === undefined) {
        continue;
      }
      const firstCells = cellsByDigit.get(first) ?? [];
      if (firstCells.length !== 2) {
        continue;
      }
      for (let j = i + 1; j < digits.length; j++) {
        const second = digits[j];
        if (second === undefined) {
          continue;
        }
        const secondCells = cellsByDigit.get(second) ?? [];
        if (
          secondCells.length !== 2 ||
          secondCells[0] !== firstCells[0] ||
          secondCells[1] !== firstCells[1]
        ) {
          continue;
        }
        const keep = digitBit(first) | digitBit(second);
        let changed = false;
        for (const index of firstCells) {
          const cellMask = candidates[index] ?? 0;
          if ((cellMask & ~keep) !== 0) {
            candidates[index] = cellMask & keep;
            changed = true;
          }
        }
        if (changed) {
          return true;
        }
      }
    }
  }
  return false;
}

export function solveWithTechniques(puzzle: Grid): { level: TechniqueLevel; grid: Grid } {
  const grid = puzzle.slice();
  const candidates = computeCandidates(grid);
  if (!candidates) {
    return { level: 4, grid };
  }
  let level: TechniqueLevel = 1;

  for (let guard = 0; guard < 600; guard++) {
    if (grid.every((value) => value !== 0)) {
      return { level, grid };
    }
    if (applyNakedSingle(grid, candidates)) {
      continue;
    }
    if (applyHiddenSingle(grid, candidates)) {
      continue;
    }
    if (applyLockedCandidates(grid, candidates)) {
      level = level < 2 ? 2 : level;
      continue;
    }
    if (applyPairs(grid, candidates)) {
      level = level < 3 ? 3 : level;
      continue;
    }
    return { level: 4, grid };
  }
  return { level: 4, grid };
}

export function rate(puzzle: Grid): TechniqueLevel {
  return solveWithTechniques(puzzle).level;
}
