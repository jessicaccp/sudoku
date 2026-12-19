import { describe, expect, it } from "vitest";
import { SIZE } from "./board";
import { rate } from "./rater";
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

describe("rate", () => {
  it("rates a complete grid at level 1", () => {
    expect(rate(patternGrid())).toBe(1);
  });

  it("rates a grid that singles cannot advance as needing search", () => {
    expect(rate(new Array(81).fill(0) as Grid)).toBe(4);
  });

  it("solves a grid with a single missing cell using singletons only", () => {
    const puzzle = patternGrid().slice() as number[];
    puzzle[0] = 0;
    expect(rate(puzzle as Grid)).toBe(1);
  });
});
