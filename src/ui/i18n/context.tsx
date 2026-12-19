import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { MessageKey, PluralBase } from "../../i18n/en";
import { formatNumber, formatTime } from "../../i18n/format";
import { type Locale, resolveLocale } from "../../i18n/locale";
import { type TranslationValues, translate, translatePlural } from "../../i18n/translate";
import { loadSettings, saveSettings } from "../../storage/settings";
import { browserLanguages } from "./browser-languages";

interface LocaleContextValue {
  readonly locale: Locale;
  readonly t: (key: MessageKey, values?: TranslationValues) => string;
  readonly tPlural: (base: PluralBase, count: number) => string;
  readonly formatNumber: (value: number) => string;
  readonly formatTime: (elapsedMs: number) => string;
  readonly setLocale: (locale: Locale) => void;
  readonly announce: (message: string) => void;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() =>
    resolveLocale(loadSettings().language, browserLanguages()),
  );
  const [announcement, setAnnouncement] = useState("");

  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = translate(locale, "app.title");
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute("content", translate(locale, "app.description"));
  }, [locale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    saveSettings({ ...loadSettings(), language: next });
    const languageName = translate(next, next === "en" ? "language.en" : "language.ptBR");
    setAnnouncement(translate(next, "language.changed", { language: languageName }));
  }, []);

  const announce = useCallback((message: string) => {
    setAnnouncement(message);
  }, []);

  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      t: (key, values) => translate(locale, key, values),
      tPlural: (base, count) => translatePlural(locale, base, count),
      formatNumber: (number) => formatNumber(locale, number),
      formatTime: (elapsedMs) => formatTime(locale, elapsedMs),
      setLocale,
      announce,
    }),
    [locale, setLocale, announce],
  );

  return (
    <LocaleContext.Provider value={value}>
      <div role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {announcement}
      </div>
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale(): LocaleContextValue {
  const context = useContext(LocaleContext);
  if (!context) {
    throw new Error("useLocale must be used inside LocaleProvider");
  }
  return context;
}
