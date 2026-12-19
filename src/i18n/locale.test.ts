import { describe, expect, it } from "vitest";
import { isLocale, resolveLocale } from "./locale";

describe("resolveLocale", () => {
  it("uses a saved locale over browser preferences", () => {
    expect(resolveLocale("en", ["pt-BR"])).toBe("en");
    expect(resolveLocale("pt-BR", ["en-US"])).toBe("pt-BR");
  });

  it("falls back to the first supported browser language", () => {
    expect(resolveLocale(null, ["pt-BR", "en-US"])).toBe("pt-BR");
    expect(resolveLocale(null, ["pt"])).toBe("pt-BR");
    expect(resolveLocale(null, ["pt-PT"])).toBe("pt-BR");
    expect(resolveLocale(null, ["en-GB"])).toBe("en");
    expect(resolveLocale(null, ["fr-FR", "pt-BR"])).toBe("pt-BR");
    expect(resolveLocale(null, ["fr-FR", "en-US"])).toBe("en");
    expect(resolveLocale(null, ["de-DE", "fr-FR"])).toBe("en");
    expect(resolveLocale(null, [])).toBe("en");
  });
});

describe("isLocale", () => {
  it("accepts only supported locale tags", () => {
    expect(isLocale("en")).toBe(true);
    expect(isLocale("pt-BR")).toBe(true);
    expect(isLocale("pt")).toBe(false);
    expect(isLocale("es")).toBe(false);
    expect(isLocale(null)).toBe(false);
    expect(isLocale(42)).toBe(false);
  });
});
