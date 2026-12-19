import { boxOf, columnOf, DIGIT_MASK, digitBit, rowOf, SIZE } from "./board";
import type { Digit } from "./types";

export interface CandidateMasks {
  readonly row: Int32Array;
  readonly column: Int32Array;
  readonly box: Int32Array;
}

export function createCandidateMasks(): CandidateMasks {
  return {
    row: new Int32Array(SIZE),
    column: new Int32Array(SIZE),
    box: new Int32Array(SIZE),
  };
}

function occupiedMaskAt(masks: CandidateMasks, index: number): number {
  return (
    (masks.row[rowOf(index)] ?? 0) |
    (masks.column[columnOf(index)] ?? 0) |
    (masks.box[boxOf(index)] ?? 0)
  );
}

export function candidateMaskAt(masks: CandidateMasks, index: number): number {
  return DIGIT_MASK & ~occupiedMaskAt(masks, index);
}

export function hasPlacedDigit(masks: CandidateMasks, index: number, digit: Digit): boolean {
  return (occupiedMaskAt(masks, index) & digitBit(digit)) !== 0;
}

function updatePlacedDigit(
  masks: CandidateMasks,
  index: number,
  digit: Digit,
  present: boolean,
): void {
  const bit = digitBit(digit);
  const row = rowOf(index);
  const column = columnOf(index);
  const box = boxOf(index);
  if (present) {
    masks.row[row] = (masks.row[row] ?? 0) | bit;
    masks.column[column] = (masks.column[column] ?? 0) | bit;
    masks.box[box] = (masks.box[box] ?? 0) | bit;
    return;
  }
  masks.row[row] = (masks.row[row] ?? 0) & ~bit;
  masks.column[column] = (masks.column[column] ?? 0) & ~bit;
  masks.box[box] = (masks.box[box] ?? 0) & ~bit;
}

export function addPlacedDigit(masks: CandidateMasks, index: number, digit: Digit): void {
  updatePlacedDigit(masks, index, digit, true);
}

export function removePlacedDigit(masks: CandidateMasks, index: number, digit: Digit): void {
  updatePlacedDigit(masks, index, digit, false);
}
