import { describe, expect, it } from "vitest";
import { emptyGrid, patternGrid } from "../../tests/fixtures/grid";
import { rate } from "./rater";

describe("rate", () => {
  it("rates a complete grid at level 1", () => {
    expect(rate(patternGrid())).toBe(1);
  });

  it("rates a grid that singles cannot advance as needing search", () => {
    expect(rate(emptyGrid())).toBe(4);
  });

  it("solves a grid with a single missing cell using singletons only", () => {
    const puzzle = patternGrid().slice();
    puzzle[0] = 0;
    expect(rate(puzzle)).toBe(1);
  });
});
