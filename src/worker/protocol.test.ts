import { describe, expect, it } from "vitest";
import { generate } from "../domain/generator";
import { isPuzzle, parseGenerationRequest, parseGenerationResponse } from "./protocol";

const puzzle = generate("protocol-seed", "easy");

describe("parseGenerationRequest", () => {
  it("accepts a valid request", () => {
    expect(
      parseGenerationRequest({
        type: "generate",
        requestId: "request-1",
        seed: "abcd2345",
        difficulty: "hard",
      }),
    ).toEqual({
      type: "generate",
      requestId: "request-1",
      seed: "abcd2345",
      difficulty: "hard",
    });
  });

  it("rejects malformed requests at the worker boundary", () => {
    expect(parseGenerationRequest(null)).toBeNull();
    expect(parseGenerationRequest([])).toBeNull();
    expect(parseGenerationRequest({ type: "other", requestId: "1" })).toBeNull();
    expect(
      parseGenerationRequest({
        type: "generate",
        requestId: "",
        seed: "abcd",
        difficulty: "easy",
      }),
    ).toBeNull();
    expect(
      parseGenerationRequest({
        type: "generate",
        requestId: "x".repeat(65),
        seed: "abcd",
        difficulty: "easy",
      }),
    ).toBeNull();
    expect(
      parseGenerationRequest({
        type: "generate",
        requestId: "1",
        seed: "UPPER",
        difficulty: "easy",
      }),
    ).toBeNull();
    expect(
      parseGenerationRequest({
        type: "generate",
        requestId: "1",
        seed: "abcd",
        difficulty: "impossible",
      }),
    ).toBeNull();
  });
});

describe("parseGenerationResponse", () => {
  it("accepts generated and failed responses", () => {
    expect(parseGenerationResponse({ type: "generated", requestId: "1", puzzle })).toEqual({
      type: "generated",
      requestId: "1",
      puzzle,
    });
    expect(parseGenerationResponse({ type: "failed", requestId: "1" })).toEqual({
      type: "failed",
      requestId: "1",
    });
  });

  it("rejects malformed responses and puzzles", () => {
    expect(parseGenerationResponse(null)).toBeNull();
    expect(parseGenerationResponse({ type: "failed", requestId: "" })).toBeNull();
    expect(parseGenerationResponse({ type: "other", requestId: "1" })).toBeNull();
    expect(parseGenerationResponse({ type: "generated", requestId: "1", puzzle: null })).toBeNull();
    expect(isPuzzle(puzzle)).toBe(true);
    expect(isPuzzle({ ...puzzle, seed: "Bad Seed" })).toBe(false);
    const invalidGivens = puzzle.givens.slice();
    invalidGivens[0] = (((puzzle.solution[0] ?? 1) % 9) + 1) as 1;
    expect(isPuzzle({ ...puzzle, givens: invalidGivens })).toBe(false);
  });
});
