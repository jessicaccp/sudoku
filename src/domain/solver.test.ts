import { describe, expect, it } from "vitest";
import { emptyGrid, gridWithCells, patternGrid } from "../../tests/fixtures/grid";
import { CELL_COUNT, isValidSolution } from "./board";
import { countSolutions, solveGrid } from "./solver";

describe("countSolutions", () => {
  it("counts a complete grid as one solution", () => {
    expect(countSolutions(patternGrid())).toBe(1);
  });

  it("respects the limit on an empty grid", () => {
    expect(countSolutions(emptyGrid(), 2)).toBe(2);
    expect(countSolutions(emptyGrid(), 1)).toBe(1);
  });

  it("returns zero for contradictory givens", () => {
    const contradictory = gridWithCells(emptyGrid(), { 0: 1, 1: 1 });
    expect(countSolutions(contradictory)).toBe(0);
  });

  it("caps the count when a partial grid has many solutions", () => {
    const partial = gridWithCells(emptyGrid(), {
      0: 1,
      1: 2,
      2: 3,
      3: 4,
      4: 5,
      5: 6,
      6: 7,
      7: 8,
      8: 9,
    });
    expect(countSolutions(partial, 2)).toBe(2);
  });

  it("returns zero for grids of the wrong length", () => {
    expect(countSolutions(emptyGrid().slice(0, CELL_COUNT - 1))).toBe(0);
  });

  it("rejects invalid solution limits", () => {
    expect(() => countSolutions(emptyGrid(), 0)).toThrow(RangeError);
    expect(() => countSolutions(emptyGrid(), -1)).toThrow(RangeError);
    expect(() => countSolutions(emptyGrid(), 1.5)).toThrow(RangeError);
  });
});

describe("solveGrid", () => {
  it("solves a grid with a unique solution and keeps the givens", () => {
    const solved = patternGrid();
    const givens = gridWithCells(solved, {
      0: 0,
      1: 0,
      10: 0,
      40: 0,
      80: 0,
    });
    const result = solveGrid(givens);
    expect(result).not.toBeNull();
    if (result) {
      expect(isValidSolution(result)).toBe(true);
      for (let index = 0; index < CELL_COUNT; index++) {
        const given = givens[index] ?? 0;
        if (given !== 0) {
          expect(result[index]).toBe(given);
        }
      }
    }
  });

  it("returns null when there is no solution", () => {
    expect(solveGrid(gridWithCells(emptyGrid(), { 0: 1, 1: 1 }))).toBeNull();
  });

  it("returns null for grids of the wrong length", () => {
    expect(solveGrid(emptyGrid().slice(0, CELL_COUNT - 1))).toBeNull();
  });
});
