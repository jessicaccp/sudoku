import { describe, expect, it } from "vitest";
import { buildGameQuery, parseGameQuery } from "./url";

describe("parseGameQuery", () => {
  it("parses a valid seed and difficulty pair", () => {
    expect(parseGameQuery("?seed=abcd2345&d=hard")).toEqual({
      seed: "abcd2345",
      difficulty: "hard",
    });
    expect(parseGameQuery("?d=expert&seed=serialize-fixture")).toEqual({
      seed: "serialize-fixture",
      difficulty: "expert",
    });
  });

  it("ignores missing, invalid, duplicate-free or oversized parameters", () => {
    expect(parseGameQuery("")).toBeNull();
    expect(parseGameQuery("?seed=abcd2345")).toBeNull();
    expect(parseGameQuery("?d=easy")).toBeNull();
    expect(parseGameQuery("?seed=ABCD2345&d=easy")).toBeNull();
    expect(parseGameQuery("?seed=abcd2345&d=impossible")).toBeNull();
    expect(parseGameQuery(`?seed=${"a".repeat(40)}&d=easy`)).toBeNull();
    expect(parseGameQuery(`?seed=abcd2345&d=easy&padding=${"x".repeat(300)}`)).toBeNull();
  });
});

describe("buildGameQuery", () => {
  it("round-trips through parseGameQuery", () => {
    const query = buildGameQuery("abcd2345", "medium");
    expect(query).toBe("?seed=abcd2345&d=medium");
    expect(parseGameQuery(query)).toEqual({ seed: "abcd2345", difficulty: "medium" });
  });
});
