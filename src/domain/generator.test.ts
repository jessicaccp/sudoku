import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { CELL_COUNT, findConflicts, isValidSolution } from "./board";
import { generate, randomSeed } from "./generator";
import { rate, TECHNIQUE_LEVEL } from "./rater";
import { countSolutions } from "./solver";
import { DIFFICULTIES, type Difficulty } from "./types";

function expectValidPuzzle(seed: string, difficulty: Difficulty): void {
  const puzzle = generate(seed, difficulty);
  expect(puzzle.seed).toBe(seed);
  expect(puzzle.difficulty).toBe(difficulty);
  expect(puzzle.givens).toHaveLength(CELL_COUNT);
  expect(puzzle.solution).toHaveLength(CELL_COUNT);
  expect(isValidSolution(puzzle.solution)).toBe(true);
  expect(findConflicts(puzzle.givens).size).toBe(0);
  expect(countSolutions(puzzle.givens, 2)).toBe(1);
  for (let index = 0; index < CELL_COUNT; index++) {
    const given = puzzle.givens[index] ?? 0;
    if (given !== 0) {
      expect(given).toBe(puzzle.solution[index]);
    }
    expect((puzzle.givens[CELL_COUNT - 1 - index] ?? 0) === 0).toBe(given === 0);
  }
  expect(rate(puzzle.givens)).toBe(TECHNIQUE_LEVEL[difficulty]);
}

describe("generate", () => {
  it("is deterministic for seed and difficulty", () => {
    const first = generate("alpha", "medium");
    const second = generate("alpha", "medium");
    expect(first.givens).toEqual(second.givens);
    expect(first.solution).toEqual(second.solution);
  });

  it("produces different puzzles for different seeds", () => {
    const first = generate("alpha", "medium");
    const second = generate("beta", "medium");
    expect(first.givens).not.toEqual(second.givens);
  });

  it("produces different puzzles for different difficulties", () => {
    const easy = generate("alpha", "easy");
    const hard = generate("alpha", "hard");
    expect(easy.givens).not.toEqual(hard.givens);
  });

  it("meets the tier and validity rules across seed samples", () => {
    for (const difficulty of DIFFICULTIES) {
      for (let sample = 0; sample < 4; sample++) {
        expectValidPuzzle(`sample-${sample}`, difficulty);
      }
    }
  });

  it("meets the tier and validity rules for arbitrary seeds", () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 24 }),
        fc.constantFrom(...DIFFICULTIES),
        (seed, difficulty) => {
          expectValidPuzzle(seed, difficulty);
        },
      ),
      { numRuns: 12 },
    );
  });

  it("stays within the generation time budget", () => {
    const durations: number[] = [];
    for (const difficulty of DIFFICULTIES) {
      for (let sample = 0; sample < 10; sample++) {
        const started = performance.now();
        generate(`budget-${sample}`, difficulty);
        durations.push(performance.now() - started);
      }
    }
    durations.sort((a, b) => a - b);
    const p95 = durations[Math.floor(durations.length * 0.95)] ?? 0;
    expect(p95).toBeLessThan(1000);
  });
});

describe("randomSeed", () => {
  it("returns short lowercase alphanumeric seeds", () => {
    for (let i = 0; i < 20; i++) {
      expect(randomSeed()).toMatch(/^[a-z2-9]{8}$/);
    }
  });

  it("is deterministic when given a random source", () => {
    const first = randomSeed(() => 0.5);
    const second = randomSeed(() => 0.5);
    expect(first).toBe(second);
    expect(first).toHaveLength(8);
  });

  it("uses distinct characters from the random source", () => {
    const fractions = [0, 1, 2, 3, 4, 5, 6, 7].map((index) => index / 32);
    let cursor = 0;
    const seed = randomSeed(() => fractions[cursor++] ?? 0);
    expect(seed).toBe("abcdefgh");
  });
});
