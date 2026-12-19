export const LOCALES = ["en", "pt-BR"] as const;

export type Locale = (typeof LOCALES)[number];

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

export function resolveLocale(saved: Locale | null, browserLanguages: readonly string[]): Locale {
  if (saved) {
    return saved;
  }
  for (const tag of browserLanguages) {
    const normalized = tag.toLowerCase();
    if (normalized === "pt" || normalized.startsWith("pt-")) {
      return "pt-BR";
    }
    if (normalized === "en" || normalized.startsWith("en-")) {
      return "en";
    }
  }
  return "en";
}
