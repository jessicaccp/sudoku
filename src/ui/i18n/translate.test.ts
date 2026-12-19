import { describe, expect, it } from "vitest";
import { en } from "./en";
import { formatNumber, formatTime } from "./format";
import { ptBR } from "./pt-BR";
import { DICTIONARIES, interpolate, translate, translatePlural } from "./translate";

function placeholders(template: string): string[] {
  return [...template.matchAll(/\{(\w+)\}/g)].map((match) => match[1] ?? "").sort();
}

describe("dictionaries", () => {
  it("have identical keys in both languages", () => {
    expect(Object.keys(ptBR).sort()).toEqual(Object.keys(en).sort());
  });

  it("keep the same placeholders for every key", () => {
    for (const key of Object.keys(en) as (keyof typeof en)[]) {
      expect(placeholders(ptBR[key])).toEqual(placeholders(en[key]));
    }
  });

  it("define singular and plural forms for every plural base", () => {
    for (const base of ["mistakes"] as const) {
      expect(en[`plural.${base}.one`]).toBeTruthy();
      expect(en[`plural.${base}.other`]).toBeTruthy();
      expect(ptBR[`plural.${base}.one`]).toBeTruthy();
      expect(ptBR[`plural.${base}.other`]).toBeTruthy();
    }
  });

  it("covers both locales", () => {
    expect(DICTIONARIES.en).toBe(en);
    expect(DICTIONARIES["pt-BR"]).toBe(ptBR);
  });
});

describe("translate and interpolation", () => {
  it("looks up keys in the requested locale", () => {
    expect(translate("en", "language.label")).toBe("Language");
    expect(translate("pt-BR", "language.label")).toBe("Idioma");
  });

  it("interpolates string and locale-formatted number values", () => {
    expect(translate("en", "language.changed", { language: "English" })).toBe(
      "Language changed to English.",
    );
    expect(interpolate("{count} items", { count: 1234 })).toBe("1234 items");
    expect(interpolate("{count} items", { count: 1234 }, "pt-BR")).toBe("1.234 items");
    expect(interpolate("{count} items", { count: 1234 }, "en")).toBe("1,234 items");
    expect(interpolate("Keep {unknown}", {})).toBe("Keep {unknown}");
  });

  it("picks singular and plural forms with Intl.PluralRules", () => {
    expect(translatePlural("en", "mistakes", 0)).toBe("0 mistakes");
    expect(translatePlural("en", "mistakes", 1)).toBe("1 mistake");
    expect(translatePlural("en", "mistakes", 2)).toBe("2 mistakes");
    expect(translatePlural("pt-BR", "mistakes", 0)).toBe("0 erro");
    expect(translatePlural("pt-BR", "mistakes", 1)).toBe("1 erro");
    expect(translatePlural("pt-BR", "mistakes", 2)).toBe("2 erros");
  });
});

describe("formatNumber and formatTime", () => {
  it("uses locale grouping", () => {
    expect(formatNumber("en", 1234)).toBe("1,234");
    expect(formatNumber("pt-BR", 1234)).toBe("1.234");
  });

  it("formats elapsed time as mm:ss and h:mm:ss", () => {
    expect(formatTime("en", 0)).toBe("00:00");
    expect(formatTime("en", 999)).toBe("00:00");
    expect(formatTime("en", 65_000)).toBe("01:05");
    expect(formatTime("en", 1000)).toBe("00:01");
    expect(formatTime("en", 3_665_000)).toBe("1:01:05");
    expect(formatTime("pt-BR", 65_000)).toBe("01:05");
  });
});
