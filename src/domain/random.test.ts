import { describe, expect, it } from "vitest";
import { createRandom, randomInt, shuffle } from "./random";

describe("createRandom", () => {
  it("returns the same sequence for the same seed", () => {
    const first = createRandom("alpha");
    const second = createRandom("alpha");
    const firstValues = Array.from({ length: 20 }, () => first());
    const secondValues = Array.from({ length: 20 }, () => second());
    expect(firstValues).toEqual(secondValues);
  });

  it("returns different sequences for different seeds", () => {
    const first = createRandom("alpha");
    const second = createRandom("beta");
    expect(first()).not.toBe(second());
  });

  it("stays within unsigned 32-bit values", () => {
    const random = createRandom("range-check");
    for (let i = 0; i < 1000; i++) {
      const value = random();
      expect(Number.isInteger(value)).toBe(true);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(0xffff_ffff);
    }
  });
});

describe("randomInt", () => {
  it("stays within bounds, including the full 32-bit range", () => {
    const random = createRandom("bounds");
    for (let i = 0; i < 1000; i++) {
      const value = randomInt(random, 9);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(9);
    }
    for (let i = 0; i < 100; i++) {
      const value = randomInt(random, 0x1_0000_0000);
      expect(Number.isInteger(value)).toBe(true);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(0xffff_ffff);
    }
  });

  it("rejects invalid bounds", () => {
    const random = createRandom("bounds");
    expect(() => randomInt(random, 0)).toThrow(RangeError);
    expect(() => randomInt(random, -1)).toThrow(RangeError);
    expect(() => randomInt(random, 2.5)).toThrow(RangeError);
    expect(() => randomInt(random, 0x1_0000_0001)).toThrow(RangeError);
  });
});

describe("shuffle", () => {
  it("is deterministic for a seed and keeps every item", () => {
    const items = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    const first = shuffle(items, createRandom("order"));
    const second = shuffle(items, createRandom("order"));
    expect(first).toEqual(second);
    expect([...first].sort((a, b) => a - b)).toEqual(items);
    expect(items).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });
});
