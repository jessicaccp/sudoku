import { describe, expect, it } from "vitest";
import { isValidSolution, SIZE } from "./board";
import { countSolutions, solveGrid } from "./solver";
import type { Grid } from "./types";

function patternGrid(): Grid {
  const values: number[] = [];
  for (let row = 0; row < 9; row++) {
    for (let column = 0; column < SIZE; column++) {
      values.push(((row * 3 + Math.floor(row / 3) + column) % 9) + 1);
    }
  }
  return values as Grid;
}

function emptyGrid(): Grid {
  return new Array(81).fill(0) as Grid;
}

function withCells(base: Grid, changes: Record<number, number>): Grid {
  const copy = base.slice() as number[];
  for (const [index, value] of Object.entries(changes)) {
    copy[Number(index)] = value;
  }
  return copy as Grid;
}

describe("countSolutions", () => {
  it("counts a complete grid as one solution", () => {
    expect(countSolutions(patternGrid())).toBe(1);
  });

  it("respects the limit on an empty grid", () => {
    expect(countSolutions(emptyGrid(), 2)).toBe(2);
    expect(countSolutions(emptyGrid(), 1)).toBe(1);
  });

  it("returns zero for contradictory givens", () => {
    const contradictory = withCells(emptyGrid(), { 0: 1, 1: 1 });
    expect(countSolutions(contradictory)).toBe(0);
  });

  it("caps the count when a partial grid has many solutions", () => {
    const partial = withCells(emptyGrid(), {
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
    expect(countSolutions(new Array(80).fill(0) as Grid)).toBe(0);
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
    const givens = withCells(solved, {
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
      for (let index = 0; index < 81; index++) {
        const given = givens[index] ?? 0;
        if (given !== 0) {
          expect(result[index]).toBe(given);
        }
      }
    }
  });

  it("returns null when there is no solution", () => {
    expect(solveGrid(withCells(emptyGrid(), { 0: 1, 1: 1 }))).toBeNull();
  });

  it("returns null for grids of the wrong length", () => {
    expect(solveGrid(new Array(80).fill(0) as Grid)).toBeNull();
  });
});
