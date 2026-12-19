import { CELL_COUNT, DIGIT_MASK, PEERS, UNITS } from "./board";
import type { Difficulty, Grid } from "./types";

export type TechniqueLevel = 1 | 2 | 3 | 4;

export const TECHNIQUE_LEVEL: Record<Difficulty, TechniqueLevel> = {
  easy: 1,
  medium: 2,
  hard: 3,
  expert: 4,
};

function bitCount(mask: number): number {
  let count = 0;
  let value = mask;
  while (value !== 0) {
    value &= value - 1;
    count++;
  }
  return count;
}

function computeCandidates(grid: readonly number[]): Int16Array | null {
  const candidates = new Int16Array(CELL_COUNT);
  for (let index = 0; index < CELL_COUNT; index++) {
    if ((grid[index] ?? 0) !== 0) {
      continue;
    }
    let used = 0;
    for (const peer of PEERS[index] ?? []) {
      const value = grid[peer] ?? 0;
      if (value !== 0) {
        used |= 1 << value;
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

function place(grid: number[], candidates: Int16Array, index: number, digit: number): void {
  grid[index] = digit;
  candidates[index] = 0;
  const bit = 1 << digit;
  for (const peer of PEERS[index] ?? []) {
    if ((grid[peer] ?? 0) === 0 && candidates[peer] !== undefined) {
      candidates[peer] = (candidates[peer] ?? 0) & ~bit;
    }
  }
}

function applyNakedSingle(grid: number[], candidates: Int16Array): boolean {
  for (let index = 0; index < CELL_COUNT; index++) {
    if ((grid[index] ?? 0) !== 0) {
      continue;
    }
    const mask = candidates[index] ?? 0;
    if (bitCount(mask) === 1) {
      const digit = Math.log2(mask);
      place(grid, candidates, index, digit);
      return true;
    }
  }
  return false;
}

function applyHiddenSingle(grid: number[], candidates: Int16Array): boolean {
  for (const unit of UNITS) {
    let placedDigits = 0;
    for (const index of unit) {
      const value = grid[index] ?? 0;
      if (value !== 0) {
        placedDigits |= 1 << value;
      }
    }
    for (let digit = 1; digit <= 9; digit++) {
      const bit = 1 << digit;
      if ((placedDigits & bit) !== 0) {
        continue;
      }
      let found = -1;
      let count = 0;
      for (const index of unit) {
        if ((grid[index] ?? 0) === 0 && ((candidates[index] ?? 0) & bit) !== 0) {
          found = index;
          count++;
        }
      }
      if (count === 1 && found !== -1) {
        place(grid, candidates, found, digit);
        return true;
      }
    }
  }
  return false;
}

function eliminateFrom(
  grid: readonly number[],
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
    if ((mask & bit) !== 0 && bitCount(mask) > 1) {
      candidates[index] = mask & ~bit;
      changed = true;
    }
  }
  return changed;
}

function applyLockedCandidates(grid: readonly number[], candidates: Int16Array): boolean {
  // Pointing: inside a box, a digit confined to one row or column leaves the rest of that line.
  for (let box = 0; box < 9; box++) {
    const unit = UNITS[18 + box];
    if (!unit) {
      continue;
    }
    const inBox = new Set(unit);
    for (let digit = 1; digit <= 9; digit++) {
      const bit = 1 << digit;
      if (unit.some((index) => (grid[index] ?? 0) === digit)) {
        continue;
      }
      const cells: number[] = [];
      for (const index of unit) {
        if ((grid[index] ?? 0) === 0 && ((candidates[index] ?? 0) & bit) !== 0) {
          cells.push(index);
        }
      }
      if (cells.length < 2) {
        continue;
      }
      const rows = new Set(cells.map((index) => Math.floor(index / 9)));
      if (rows.size === 1) {
        const row = Math.floor((cells[0] ?? 0) / 9);
        const line = UNITS[row];
        if (line && eliminateFrom(grid, candidates, line, inBox, bit)) {
          return true;
        }
      }
      const cols = new Set(cells.map((index) => index % 9));
      if (cols.size === 1) {
        const col = (cells[0] ?? 0) % 9;
        const line = UNITS[9 + col];
        if (line && eliminateFrom(grid, candidates, line, inBox, bit)) {
          return true;
        }
      }
    }
  }

  // Claiming: inside a row or column, a digit confined to one box leaves the rest of that box.
  for (let lineIndex = 0; lineIndex < 18; lineIndex++) {
    const line = UNITS[lineIndex];
    if (!line) {
      continue;
    }
    for (let digit = 1; digit <= 9; digit++) {
      const bit = 1 << digit;
      if (line.some((index) => (grid[index] ?? 0) === digit)) {
        continue;
      }
      const cells: number[] = [];
      for (const index of line) {
        if ((grid[index] ?? 0) === 0 && ((candidates[index] ?? 0) & bit) !== 0) {
          cells.push(index);
        }
      }
      if (cells.length < 2) {
        continue;
      }
      const boxes = new Set(
        cells.map(
          (index) => Math.floor(Math.floor(index / 9) / 3) * 3 + Math.floor((index % 9) / 3),
        ),
      );
      if (boxes.size !== 1) {
        continue;
      }
      const box = [...boxes][0];
      if (box === undefined) {
        continue;
      }
      const boxUnit = UNITS[18 + box];
      const inLine = new Set(line);
      if (boxUnit && eliminateFrom(grid, candidates, boxUnit, inLine, bit)) {
        return true;
      }
    }
  }
  return false;
}

function applyPairs(grid: readonly number[], candidates: Int16Array): boolean {
  for (const unit of UNITS) {
    const emptyCells = unit.filter((index) => (grid[index] ?? 0) === 0);

    // Naked pair: two cells sharing the same two candidates remove them from the rest of the unit.
    const byMask = new Map<number, number[]>();
    for (const index of emptyCells) {
      const mask = candidates[index] ?? 0;
      if (bitCount(mask) === 2) {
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
    const cellsByDigit = new Map<number, number[]>();
    const placed = new Set<number>();
    for (const index of unit) {
      const value = grid[index] ?? 0;
      if (value !== 0) {
        placed.add(value);
      }
    }
    for (let digit = 1; digit <= 9; digit++) {
      if (placed.has(digit)) {
        continue;
      }
      const bit = 1 << digit;
      const cells = emptyCells.filter((index) => ((candidates[index] ?? 0) & bit) !== 0);
      if (cells.length >= 2 && cells.length <= 9) {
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
        const keep = (1 << first) | (1 << second);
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

export function solveWithTechniques(puzzle: Grid): { level: TechniqueLevel; grid: number[] } {
  const grid = puzzle.slice() as number[];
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
