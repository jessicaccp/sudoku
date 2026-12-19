import { describe, expect, it } from "vitest";
import {
  BOXES,
  boxOf,
  CELL_COUNT,
  COLUMNS,
  columnOf,
  findConflicts,
  indexOf,
  isValidSolution,
  PEERS,
  ROWS,
  rowOf,
  SIZE,
} from "./board";
import type { Grid } from "./types";

function patternGrid(): Grid {
  const values: number[] = [];
  for (let row = 0; row < SIZE; row++) {
    for (let column = 0; column < SIZE; column++) {
      values.push(((row * 3 + Math.floor(row / 3) + column) % 9) + 1);
    }
  }
  return values as Grid;
}

describe("coordinates", () => {
  it("maps rows, columns, boxes and indexes consistently", () => {
    expect(rowOf(indexOf(4, 7))).toBe(4);
    expect(columnOf(indexOf(4, 7))).toBe(7);
    expect(boxOf(indexOf(0, 0))).toBe(0);
    expect(boxOf(indexOf(8, 8))).toBe(8);
    expect(boxOf(indexOf(4, 4))).toBe(4);
    expect(indexOf(4, 7)).toBe(43);
  });

  it("builds units and peers with the expected shape", () => {
    expect(ROWS).toHaveLength(9);
    expect(COLUMNS).toHaveLength(9);
    expect(BOXES).toHaveLength(9);
    for (const unit of [...ROWS, ...COLUMNS, ...BOXES]) {
      expect(unit).toHaveLength(9);
    }
    expect(PEERS).toHaveLength(CELL_COUNT);
    for (let cell = 0; cell < CELL_COUNT; cell++) {
      const peers = PEERS[cell] ?? [];
      expect(peers).toHaveLength(20);
      expect(new Set(peers).size).toBe(20);
      expect(peers).not.toContain(cell);
      for (const peer of peers) {
        expect(PEERS[peer]).toContain(cell);
      }
    }
  });
});

describe("findConflicts", () => {
  it("returns nothing for an empty grid", () => {
    const empty = new Array(81).fill(0) as Grid;
    expect(findConflicts(empty).size).toBe(0);
  });

  it("flags duplicates in a row, column or box", () => {
    const grid = new Array(81).fill(0) as number[];
    grid[indexOf(0, 0)] = 5;
    grid[indexOf(0, 4)] = 5;
    const rowConflicts = findConflicts(grid as Grid);
    expect(rowConflicts.has(indexOf(0, 0))).toBe(true);
    expect(rowConflicts.has(indexOf(0, 4))).toBe(true);

    const columnGrid = new Array(81).fill(0) as number[];
    columnGrid[indexOf(1, 8)] = 3;
    columnGrid[indexOf(7, 8)] = 3;
    const columnConflicts = findConflicts(columnGrid as Grid);
    expect(columnConflicts.has(indexOf(1, 8))).toBe(true);
    expect(columnConflicts.has(indexOf(7, 8))).toBe(true);

    const boxGrid = new Array(81).fill(0) as number[];
    boxGrid[indexOf(3, 3)] = 9;
    boxGrid[indexOf(5, 5)] = 9;
    const boxConflicts = findConflicts(boxGrid as Grid);
    expect(boxConflicts.has(indexOf(3, 3))).toBe(true);
    expect(boxConflicts.has(indexOf(5, 5))).toBe(true);
  });
});

describe("isValidSolution", () => {
  it("accepts a complete valid grid", () => {
    expect(isValidSolution(patternGrid())).toBe(true);
  });

  it("rejects incomplete grids and duplicates", () => {
    const incomplete = patternGrid().slice() as number[];
    incomplete[10] = 0;
    expect(isValidSolution(incomplete as Grid)).toBe(false);

    const duplicate = patternGrid().slice() as number[];
    duplicate[1] = duplicate[0] ?? 0;
    expect(isValidSolution(duplicate as Grid)).toBe(false);

    expect(isValidSolution(new Array(80).fill(0) as Grid)).toBe(false);
  });
});
