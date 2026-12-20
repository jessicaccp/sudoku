import { describe, expect, it } from "vitest";
import { buildGameQuery, parseGameQuery } from "./url";

describe("parseGameQuery", () => {
  it("parses a valid seed and difficulty pair", () => {
    expect(parseGameQuery("?game=abcd2345&level=hard")).toEqual({
      seed: "abcd2345",
      difficulty: "hard",
    });
    expect(parseGameQuery("?level=expert&game=serialize-fixture")).toEqual({
      seed: "serialize-fixture",
      difficulty: "expert",
    });
  });

  it("ignores missing, invalid, duplicate-free or oversized parameters", () => {
    expect(parseGameQuery("")).toBeNull();
    expect(parseGameQuery("?game=abcd2345")).toBeNull();
    expect(parseGameQuery("?level=easy")).toBeNull();
    expect(parseGameQuery("?game=ABCD2345&level=easy")).toBeNull();
    expect(parseGameQuery("?game=abcd2345&level=impossible")).toBeNull();
    expect(parseGameQuery(`?game=${"a".repeat(40)}&level=easy`)).toBeNull();
    expect(parseGameQuery(`?game=abcd2345&level=easy&padding=${"x".repeat(300)}`)).toBeNull();
    expect(parseGameQuery("?seed=abcd2345&d=easy")).toBeNull();
  });
});

describe("buildGameQuery", () => {
  it("round-trips through parseGameQuery", () => {
    const query = buildGameQuery("abcd2345", "medium");
    expect(query).toBe("?game=abcd2345&level=medium");
    expect(parseGameQuery(query)).toEqual({ seed: "abcd2345", difficulty: "medium" });
  });
});
