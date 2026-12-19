import { describe, expect, it } from "vitest";
import { isValidSeed, SEED_MAX_LENGTH } from "./seed";

describe("isValidSeed", () => {
  it("accepts bounded lowercase seeds with digits and hyphens", () => {
    expect(isValidSeed("abcd2345")).toBe(true);
    expect(isValidSeed("serialize-fixture")).toBe(true);
    expect(isValidSeed("a".repeat(SEED_MAX_LENGTH))).toBe(true);
  });

  it("rejects empty, oversized and unexpected characters", () => {
    expect(isValidSeed("")).toBe(false);
    expect(isValidSeed("a".repeat(SEED_MAX_LENGTH + 1))).toBe(false);
    expect(isValidSeed("Upper")).toBe(false);
    expect(isValidSeed("with space")).toBe(false);
    expect(isValidSeed("seed;alert(1)")).toBe(false);
    expect(isValidSeed(42)).toBe(false);
    expect(isValidSeed(null)).toBe(false);
  });
});
