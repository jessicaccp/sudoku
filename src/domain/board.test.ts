import { describe, expect, it } from "vitest";
import { emptyGrid, gridWithCells, patternGrid } from "../../tests/fixtures/grid";
import {
  areGivensConsistent,
  BOXES,
  boxOf,
  CELL_COUNT,
  COLUMNS,
  columnOf,
  DIGITS,
  digitBit,
  findConflicts,
  indexOf,
  isCellIndex,
  isGrid,
  isValidSolution,
  PEERS,
  ROWS,
  rowOf,
} from "./board";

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

describe("digit encoding", () => {
  it("maps every digit to a single bit", () => {
    expect(DIGITS).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    for (const digit of DIGITS) {
      expect(digitBit(digit)).toBe(1 << digit);
    }
  });
});

describe("runtime guards", () => {
  it("accepts only complete grids with values in range", () => {
    expect(isGrid(emptyGrid())).toBe(true);
    expect(isGrid(patternGrid())).toBe(true);
    expect(isGrid(emptyGrid().slice(0, CELL_COUNT - 1))).toBe(false);
    expect(isGrid(emptyGrid().map((value, index) => (index === 0 ? 10 : value)))).toBe(false);
    expect(isGrid("grid")).toBe(false);
  });

  it("accepts cell indexes only inside the board", () => {
    expect(isCellIndex(0)).toBe(true);
    expect(isCellIndex(CELL_COUNT - 1)).toBe(true);
    expect(isCellIndex(-1)).toBe(false);
    expect(isCellIndex(CELL_COUNT)).toBe(false);
    expect(isCellIndex(1.5)).toBe(false);
    expect(isCellIndex("0")).toBe(false);
    expect(isCellIndex(null)).toBe(false);
  });

  it("checks that givens match the solution", () => {
    const solution = patternGrid();
    expect(areGivensConsistent(emptyGrid(), solution)).toBe(true);
    expect(areGivensConsistent(gridWithCells(emptyGrid(), { 0: solution[0] ?? 0 }), solution)).toBe(
      true,
    );
    expect(areGivensConsistent(gridWithCells(emptyGrid(), { 0: 2 }), solution)).toBe(false);
    expect(areGivensConsistent(emptyGrid().slice(0, CELL_COUNT - 1), solution)).toBe(false);
  });
});

describe("findConflicts", () => {
  it("returns nothing for an empty grid", () => {
    expect(findConflicts(emptyGrid()).size).toBe(0);
  });

  it("flags duplicates in a row, column or box", () => {
    const grid = gridWithCells(emptyGrid(), { [indexOf(0, 0)]: 5, [indexOf(0, 4)]: 5 });
    const rowConflicts = findConflicts(grid);
    expect(rowConflicts.has(indexOf(0, 0))).toBe(true);
    expect(rowConflicts.has(indexOf(0, 4))).toBe(true);

    const columnGrid = gridWithCells(emptyGrid(), {
      [indexOf(1, 8)]: 3,
      [indexOf(7, 8)]: 3,
    });
    const columnConflicts = findConflicts(columnGrid);
    expect(columnConflicts.has(indexOf(1, 8))).toBe(true);
    expect(columnConflicts.has(indexOf(7, 8))).toBe(true);

    const boxGrid = gridWithCells(emptyGrid(), {
      [indexOf(3, 3)]: 9,
      [indexOf(5, 5)]: 9,
    });
    const boxConflicts = findConflicts(boxGrid);
    expect(boxConflicts.has(indexOf(3, 3))).toBe(true);
    expect(boxConflicts.has(indexOf(5, 5))).toBe(true);
  });
});

describe("isValidSolution", () => {
  it("accepts a complete valid grid", () => {
    expect(isValidSolution(patternGrid())).toBe(true);
  });

  it("rejects incomplete grids and duplicates", () => {
    const incomplete = patternGrid().slice();
    incomplete[10] = 0;
    expect(isValidSolution(incomplete)).toBe(false);

    const duplicate = patternGrid().slice();
    duplicate[1] = duplicate[0] ?? 0;
    expect(isValidSolution(duplicate)).toBe(false);

    expect(isValidSolution(emptyGrid().slice(0, CELL_COUNT - 1))).toBe(false);
  });
});
