import { boxOf, CELL_COUNT, colOf, DIGIT_MASK, rowOf } from "./board";
import { createRandom, randomInt, shuffle } from "./random";
import { rate, TECHNIQUE_LEVEL } from "./rater";
import { countSolutions } from "./solver";
import type { CellValue, Difficulty, Grid, Puzzle } from "./types";

export const DIFFICULTIES: readonly Difficulty[] = ["easy", "medium", "hard", "expert"];

const TARGET_GIVENS: Record<Difficulty, number> = {
  easy: 40,
  medium: 31,
  hard: 27,
  expert: 26,
};

const MAX_ATTEMPTS = 1000;

function popcount(mask: number): number {
  let count = 0;
  let value = mask;
  while (value !== 0) {
    value &= value - 1;
    count++;
  }
  return count;
}

function generateSolution(random: () => number): number[] {
  const grid = new Array<number>(CELL_COUNT).fill(0);
  const rows = new Int32Array(9);
  const cols = new Int32Array(9);
  const boxes = new Int32Array(9);

  const fill = (): boolean => {
    let bestIndex = -1;
    let bestCandidates = 0;
    let bestCount = 10;
    for (let index = 0; index < CELL_COUNT; index++) {
      if (grid[index] !== 0) {
        continue;
      }
      const mask =
        DIGIT_MASK &
        ~((rows[rowOf(index)] ?? 0) | (cols[colOf(index)] ?? 0) | (boxes[boxOf(index)] ?? 0));
      const count = popcount(mask);
      if (count === 0) {
        return false;
      }
      if (count < bestCount) {
        bestCount = count;
        bestIndex = index;
        bestCandidates = mask;
        if (count === 1) {
          break;
        }
      }
    }
    if (bestIndex === -1) {
      return true;
    }

    const digits: number[] = [];
    for (let digit = 1; digit <= 9; digit++) {
      if ((bestCandidates & (1 << digit)) !== 0) {
        digits.push(digit);
      }
    }
    const row = rowOf(bestIndex);
    const col = colOf(bestIndex);
    const box = boxOf(bestIndex);
    for (const digit of shuffle(digits, random)) {
      const bit = 1 << digit;
      grid[bestIndex] = digit;
      rows[row] = (rows[row] ?? 0) | bit;
      cols[col] = (cols[col] ?? 0) | bit;
      boxes[box] = (boxes[box] ?? 0) | bit;
      if (fill()) {
        return true;
      }
      grid[bestIndex] = 0;
      rows[row] = (rows[row] ?? 0) & ~bit;
      cols[col] = (cols[col] ?? 0) & ~bit;
      boxes[box] = (boxes[box] ?? 0) & ~bit;
    }
    return false;
  };

  if (!fill()) {
    throw new Error("Failed to build a complete grid");
  }
  return grid;
}

function digPuzzle(solution: readonly number[], random: () => number, target: number): number[] {
  const puzzle = solution.slice();
  const pairs: number[][] = [];
  for (let index = 0; index <= Math.floor(CELL_COUNT / 2); index++) {
    const mirror = CELL_COUNT - 1 - index;
    pairs.push(index === mirror ? [index] : [index, mirror]);
  }
  let givens = CELL_COUNT;
  for (const pair of shuffle(pairs, random)) {
    if (givens <= target) {
      break;
    }
    const saved = pair.map((index) => puzzle[index] ?? 0);
    for (const index of pair) {
      puzzle[index] = 0;
    }
    if (countSolutions(puzzle as Grid, 2) === 1) {
      givens -= pair.length;
    } else {
      pair.forEach((index, position) => {
        puzzle[index] = saved[position] ?? 0;
      });
    }
  }
  return puzzle;
}

export function generate(seed: string, difficulty: Difficulty): Puzzle {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const random = createRandom(`${seed}:${difficulty}:${attempt}`);
    const solution = generateSolution(random);
    const puzzle = digPuzzle(solution, random, TARGET_GIVENS[difficulty]);
    if (rate(puzzle as Grid) === TECHNIQUE_LEVEL[difficulty]) {
      return {
        seed,
        difficulty,
        givens: puzzle as CellValue[],
        solution: solution as CellValue[],
      };
    }
  }
  throw new Error(`Could not generate a ${difficulty} puzzle for seed "${seed}"`);
}

export function randomSeed(random: () => number = Math.random): string {
  const alphabet = "abcdefghijkmnpqrstuvwxyz23456789";
  let seed = "";
  for (let i = 0; i < 8; i++) {
    seed += alphabet.charAt(randomInt(random, alphabet.length));
  }
  return seed;
}
