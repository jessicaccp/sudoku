import { Settings } from "lucide-react";
import type { MessageKey } from "../i18n/en";
import { LOCALES } from "../i18n/locale";
import { type Settings as SettingsState, THEME_PREFERENCES } from "../storage/settings";
import { IconButton } from "./IconButton";
import { LANGUAGE_NAME_KEYS, useLocale } from "./i18n/context";
import { ICON_PROPS } from "./icon-props";
import { useTheme } from "./theme-context";
import { useDisclosure } from "./use-disclosure";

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

const SELECT_CLASSES =
  "min-h-11 rounded-md border border-border-strong bg-surface-raised px-2 py-1 text-sm text-text";

interface SettingsMenuProps {
  readonly settings: SettingsState;
  readonly open: boolean;
  readonly onOpen: () => void;
  readonly onClose: () => void;
  readonly onSettingsChange: (changes: Partial<SettingsState>) => void;
}

export function SettingsMenu({
  settings,
  open,
  onOpen,
  onClose,
  onSettingsChange,
}: SettingsMenuProps) {
  const { t, locale, setLocale } = useLocale();
  const { preference, setPreference } = useTheme();
  const { containerRef, triggerRef, panelId, headingId } = useDisclosure({
    open,
    onClose,
  });

  return (
    <div ref={containerRef} className="relative inline-flex">
      <IconButton
        ref={triggerRef}
        label={t("settings.title")}
        tooltipAlign="end"
        variant="ghost"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={open ? onClose : onOpen}
      >
        <Settings {...ICON_PROPS} />
      </IconButton>
      <section
        id={panelId}
        hidden={!open}
        aria-labelledby={headingId}
        className="settings-panel absolute right-0 top-full z-20 mt-1 flex max-h-[calc(100dvh-4rem)] w-[min(20rem,calc(100vw-1rem))] flex-col gap-3 overflow-auto rounded-lg border border-border-strong bg-surface-raised p-4 shadow-xl"
      >
        <h2 id={headingId} className="m-0 text-base font-semibold">
          {t("settings.title")}
        </h2>

        <label className="flex flex-col gap-1 text-sm" htmlFor={`${headingId}-language`}>
          <span className="font-medium text-text-muted">{t("language.label")}</span>
          <select
            id={`${headingId}-language`}
            className={SELECT_CLASSES}
            value={locale}
            onChange={(event) => setLocale(event.target.value as typeof locale)}
          >
            {LOCALES.map((option) => (
              <option key={option} value={option}>
                {t(LANGUAGE_NAME_KEYS[option])}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-sm" htmlFor={`${headingId}-theme`}>
          <span className="font-medium text-text-muted">{t("theme.label")}</span>
          <select
            id={`${headingId}-theme`}
            className={SELECT_CLASSES}
            value={preference}
            onChange={(event) => setPreference(event.target.value as typeof preference)}
          >
            {THEME_PREFERENCES.map((option) => (
              <option key={option} value={option}>
                {t(`theme.${option}`)}
              </option>
            ))}
          </select>
        </label>

        <fieldset className="m-0 flex flex-col gap-0.5 border-0 p-0">
          <legend className="mb-1 p-0 text-sm font-semibold text-text-muted">
            {t("settings.options")}
          </legend>
          {OPTION_KEYS.map((option) => (
            <label
              key={option}
              className="flex min-h-11 cursor-pointer items-center justify-between gap-3 text-sm"
            >
              <span>{t(OPTION_MESSAGES[option])}</span>
              <input
                type="checkbox"
                className="switch-input sr-only"
                checked={settings[option]}
                onChange={(event) => onSettingsChange({ [option]: event.target.checked })}
              />
              <span aria-hidden="true" className="switch-track">
                <span className="switch-knob" />
              </span>
            </label>
          ))}
        </fieldset>
      </section>
    </div>
  );
}
