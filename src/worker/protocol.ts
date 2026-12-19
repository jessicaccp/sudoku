import { areGivensConsistent, isGrid, isValidSolution } from "../domain/board";
import { isValidSeed } from "../domain/seed";
import { type Difficulty, isDifficulty, type Puzzle } from "../domain/types";

const MAX_REQUEST_ID_LENGTH = 64;

export interface GenerationRequest {
  readonly type: "generate";
  readonly requestId: string;
  readonly seed: string;
  readonly difficulty: Difficulty;
}

export interface GeneratedResponse {
  readonly type: "generated";
  readonly requestId: string;
  readonly puzzle: Puzzle;
}

export interface FailedResponse {
  readonly type: "failed";
  readonly requestId: string;
}

export type GenerationResponse = GeneratedResponse | FailedResponse;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isValidRequestId(value: unknown): value is string {
  return typeof value === "string" && value.length > 0 && value.length <= MAX_REQUEST_ID_LENGTH;
}

export function isPuzzle(value: unknown): value is Puzzle {
  if (!isRecord(value)) {
    return false;
  }
  const { seed, difficulty, givens, solution } = value;
  return (
    isValidSeed(seed) &&
    isDifficulty(difficulty) &&
    isGrid(givens) &&
    isGrid(solution) &&
    isValidSolution(solution) &&
    areGivensConsistent(givens, solution)
  );
}

export function parseGenerationRequest(raw: unknown): GenerationRequest | null {
  if (!isRecord(raw) || raw.type !== "generate") {
    return null;
  }
  const { requestId, seed, difficulty } = raw;
  if (!isValidRequestId(requestId) || !isValidSeed(seed) || !isDifficulty(difficulty)) {
    return null;
  }
  return { type: "generate", requestId, seed, difficulty };
}

export function parseGenerationResponse(raw: unknown): GenerationResponse | null {
  if (!isRecord(raw) || !isValidRequestId(raw.requestId)) {
    return null;
  }
  if (raw.type === "failed") {
    return { type: "failed", requestId: raw.requestId };
  }
  if (raw.type === "generated" && isPuzzle(raw.puzzle)) {
    return { type: "generated", requestId: raw.requestId, puzzle: raw.puzzle };
  }
  return null;
}
