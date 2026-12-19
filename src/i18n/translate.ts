import { en, type MessageKey, type Messages, type PluralBase } from "./en";
import { formatNumber } from "./format";
import type { Locale } from "./locale";
import { ptBR } from "./pt-BR";

export const DICTIONARIES: Record<Locale, Messages> = {
  en,
  "pt-BR": ptBR,
};

export type TranslationValues = Record<string, string | number>;

export function interpolate(template: string, values?: TranslationValues, locale?: Locale): string {
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = values?.[name];
    if (value === undefined) {
      return match;
    }
    if (typeof value === "number" && locale) {
      return formatNumber(locale, value);
    }
    return String(value);
  });
}

export function translate(locale: Locale, key: MessageKey, values?: TranslationValues): string {
  return interpolate(DICTIONARIES[locale][key], values, locale);
}

export function translatePlural(locale: Locale, base: PluralBase, count: number): string {
  const category = new Intl.PluralRules(locale).select(count) === "one" ? "one" : "other";
  const oneKey = `plural.${base}.one` as MessageKey;
  const otherKey = `plural.${base}.other` as MessageKey;
  const key = category === "one" ? oneKey : otherKey;
  return interpolate(DICTIONARIES[locale][key], { count: formatNumber(locale, count) }, locale);
}
