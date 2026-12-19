import { useEffect, useId, useRef, useState } from "react";
import { DIFFICULTIES, type Difficulty } from "../domain/types";
import type { MessageKey } from "../i18n/en";
import { LOCALES, type Locale } from "../i18n/locale";
import { type Settings, THEME_PREFERENCES } from "../storage/settings";
import { ControlButton } from "./ControlButton";
import { LANGUAGE_NAME_KEYS, useLocale } from "./i18n/context";
import { useTheme } from "./theme-context";

interface SettingsDialogProps {
  readonly settings: Settings;
  readonly initialDifficulty: Difficulty;
  readonly onSettingsChange: (changes: Partial<Settings>) => void;
  readonly onStartNewGame: (difficulty: Difficulty) => void;
  readonly onClose: () => void;
}

const OPTION_KEYS = [
  "highlightPeers",
  "highlightSameDigit",
  "autoCleanNotes",
  "pauseOnBlur",
] as const;

type OptionKey = (typeof OPTION_KEYS)[number];

const OPTION_MESSAGES: Record<OptionKey, MessageKey> = {
  highlightPeers: "settings.highlightPeers",
  highlightSameDigit: "settings.highlightSameDigit",
  autoCleanNotes: "settings.autoCleanNotes",
  pauseOnBlur: "settings.pauseOnBlur",
};

export function SettingsDialog({
  settings,
  initialDifficulty,
  onSettingsChange,
  onStartNewGame,
  onClose,
}: SettingsDialogProps) {
  const { t, locale, setLocale } = useLocale();
  const { preference, setPreference } = useTheme();
  const [difficulty, setDifficulty] = useState<Difficulty>(initialDifficulty);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const radioGroupName = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }
    const activeElement = document.activeElement;
    const previousFocus = activeElement instanceof HTMLElement ? activeElement : null;
    dialog.showModal();
    dialog.focus();
    dialog.scrollTop = 0;
    return () => {
      if (dialog.open) {
        dialog.close();
      }
      previousFocus?.focus();
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className="settings-dialog"
      aria-labelledby={titleId}
      tabIndex={-1}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.preventDefault();
          event.stopPropagation();
          onClose();
        }
      }}
    >
      <div className="flex flex-col gap-5">
        <h2 id={titleId} className="m-0 text-lg font-semibold">
          {t("settings.title")}
        </h2>

        <section className="flex flex-col gap-2">
          <h3 className="m-0 text-sm font-semibold text-text-muted">{t("settings.newGame")}</h3>
          <div className="flex flex-wrap items-end gap-2">
            <label
              className="flex min-w-0 flex-1 flex-col gap-1 text-sm"
              htmlFor={`${titleId}-difficulty`}
            >
              <span className="text-text-muted">{t("settings.difficulty")}</span>
              <select
                id={`${titleId}-difficulty`}
                className="min-h-11 rounded-md border border-border bg-surface-raised px-2 py-1 text-base text-text"
                value={difficulty}
                onChange={(event) => setDifficulty(event.target.value as Difficulty)}
              >
                {DIFFICULTIES.map((option) => (
                  <option key={option} value={option}>
                    {t(`difficulty.${option}`)}
                  </option>
                ))}
              </select>
            </label>
            <ControlButton onClick={() => onStartNewGame(difficulty)}>
              {t("settings.start")}
            </ControlButton>
          </div>
        </section>

        <fieldset className="m-0 flex flex-col gap-1 border-0 p-0">
          <legend className="mb-1 p-0 text-sm font-semibold text-text-muted">
            {t("language.label")}
          </legend>
          <div className="flex flex-wrap gap-x-4">
            {LOCALES.map((option: Locale) => (
              <label
                key={option}
                className="flex min-h-11 cursor-pointer items-center gap-2 text-sm"
              >
                <input
                  type="radio"
                  name={`${radioGroupName}-language`}
                  value={option}
                  checked={locale === option}
                  onChange={() => setLocale(option)}
                />
                <span>{t(LANGUAGE_NAME_KEYS[option])}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="m-0 flex flex-col gap-1 border-0 p-0">
          <legend className="mb-1 p-0 text-sm font-semibold text-text-muted">
            {t("theme.label")}
          </legend>
          <div className="flex flex-wrap gap-x-4">
            {THEME_PREFERENCES.map((option) => (
              <label
                key={option}
                className="flex min-h-11 cursor-pointer items-center gap-2 text-sm"
              >
                <input
                  type="radio"
                  name={`${radioGroupName}-theme`}
                  value={option}
                  checked={preference === option}
                  onChange={() => setPreference(option)}
                />
                <span>{t(`theme.${option}`)}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="m-0 flex flex-col gap-1 border-0 p-0">
          <legend className="mb-1 p-0 text-sm font-semibold text-text-muted">
            {t("settings.options")}
          </legend>
          {OPTION_KEYS.map((option) => (
            <label key={option} className="flex min-h-11 cursor-pointer items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={settings[option]}
                onChange={(event) => onSettingsChange({ [option]: event.target.checked })}
              />
              <span>{t(OPTION_MESSAGES[option])}</span>
            </label>
          ))}
        </fieldset>

        <ControlButton className="self-end" onClick={onClose}>
          {t("settings.close")}
        </ControlButton>
      </div>
    </dialog>
  );
}
