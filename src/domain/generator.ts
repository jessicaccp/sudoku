import { CELL_COUNT, countBits, DIGITS, digitBit } from "./board";
import {
  addPlacedDigit,
  candidateMaskAt,
  createCandidateMasks,
  removePlacedDigit,
} from "./candidate-masks";
import { createRandom, shuffle } from "./random";
import { rate, TECHNIQUE_LEVEL } from "./rater";
import { countSolutions } from "./solver";
import type { CellValue, Difficulty, Puzzle } from "./types";

const TARGET_GIVENS: Record<Difficulty, number> = {
  easy: 40,
  medium: 31,
  hard: 27,
  expert: 26,
};

const MAX_ATTEMPTS = 1000;

function generateSolution(random: () => number): CellValue[] {
  const grid = new Array<CellValue>(CELL_COUNT).fill(0);
  const masks = createCandidateMasks();

  const fill = (): boolean => {
    let bestIndex = -1;
    let bestCandidates = 0;
    let bestCount = DIGITS.length + 1;
    for (let index = 0; index < CELL_COUNT; index++) {
      if ((grid[index] ?? 0) !== 0) {
        continue;
      }
      const mask = candidateMaskAt(masks, index);
      const count = countBits(mask);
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

    const digits = DIGITS.filter((digit) => (bestCandidates & digitBit(digit)) !== 0);
    for (const digit of shuffle(digits, random)) {
      grid[bestIndex] = digit;
      addPlacedDigit(masks, bestIndex, digit);
      if (fill()) {
        return true;
      }
      grid[bestIndex] = 0;
      removePlacedDigit(masks, bestIndex, digit);
    }
    return false;
  };

  if (!fill()) {
    throw new Error("Failed to build a complete grid");
  }
  return grid;
}

function digPuzzle(
  solution: readonly CellValue[],
  random: () => number,
  target: number,
): CellValue[] {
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
    if (countSolutions(puzzle, 2) === 1) {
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
    if (rate(puzzle) === TECHNIQUE_LEVEL[difficulty]) {
      return {
        seed,
        difficulty,
        givens: puzzle,
        solution,
      };
    }
  }
  throw new Error(`Could not generate a ${difficulty} puzzle for seed "${seed}"`);
}

export function randomSeed(random: () => number = Math.random): string {
  const alphabet = "abcdefghijkmnpqrstuvwxyz23456789";
  let seed = "";
  for (let i = 0; i < 8; i++) {
    const index = Math.min(alphabet.length - 1, Math.floor(random() * alphabet.length));
    seed += alphabet.charAt(index);
  }
  return seed;
}
