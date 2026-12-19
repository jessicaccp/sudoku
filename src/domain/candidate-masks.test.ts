import { describe, expect, it } from "vitest";
import { DIGIT_MASK, digitBit } from "./board";
import {
  addPlacedDigit,
  candidateMaskAt,
  createCandidateMasks,
  hasPlacedDigit,
  removePlacedDigit,
} from "./candidate-masks";

describe("candidate masks", () => {
  it("tracks placed digits and removes them from peer candidates", () => {
    const masks = createCandidateMasks();
    const index = 0;
    expect(candidateMaskAt(masks, index)).toBe(DIGIT_MASK);
    expect(hasPlacedDigit(masks, index, 1)).toBe(false);

    addPlacedDigit(masks, index, 1);
    expect(hasPlacedDigit(masks, index, 1)).toBe(true);
    expect(candidateMaskAt(masks, 1) & digitBit(1)).toBe(0);
    expect(candidateMaskAt(masks, 80) & digitBit(1)).toBe(digitBit(1));

    removePlacedDigit(masks, index, 1);
    expect(hasPlacedDigit(masks, index, 1)).toBe(false);
    expect(candidateMaskAt(masks, 1)).toBe(DIGIT_MASK);
    expect(candidateMaskAt(masks, 80)).toBe(DIGIT_MASK);
  });

  it("keeps other digits when one placed digit is removed", () => {
    const masks = createCandidateMasks();
    addPlacedDigit(masks, 0, 1);
    addPlacedDigit(masks, 0, 2);
    removePlacedDigit(masks, 0, 1);
    expect(hasPlacedDigit(masks, 0, 1)).toBe(false);
    expect(hasPlacedDigit(masks, 0, 2)).toBe(true);
    expect(candidateMaskAt(masks, 1) & digitBit(1)).toBe(digitBit(1));
    expect(candidateMaskAt(masks, 1) & digitBit(2)).toBe(0);
  });
});
