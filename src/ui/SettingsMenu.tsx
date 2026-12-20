import { Download, Settings } from "lucide-react";
import type { MessageKey } from "../i18n/en";
import { LOCALES } from "../i18n/locale";
import type { Settings as SettingsState } from "../storage/settings";
import { ControlButton } from "./ControlButton";
import { IconButton } from "./IconButton";
import { LANGUAGE_NAME_KEYS, useLocale } from "./i18n/context";
import { ICON_PROPS } from "./icon-props";
import { useDisclosure } from "./use-disclosure";
import type { InstallMode } from "./use-install-prompt";

const AUTHOR = "jessicaccp";
const REPOSITORY_URL = "https://github.com/jessicaccp/sudoku";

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

interface SettingsMenuProps {
  readonly settings: SettingsState;
  readonly open: boolean;
  readonly onOpen: () => void;
  readonly onClose: () => void;
  readonly onSettingsChange: (changes: Partial<SettingsState>) => void;
  readonly installMode: InstallMode;
  readonly onInstall: () => void;
}

export function SettingsMenu({
  settings,
  open,
  onOpen,
  onClose,
  onSettingsChange,
  installMode,
  onInstall,
}: SettingsMenuProps) {
  const { t, locale, setLocale } = useLocale();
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
        className="settings-panel absolute right-0 top-full z-20 mt-1 flex max-h-[calc(100dvh-4rem)] w-[min(18rem,calc(100vw-1rem))] flex-col overflow-auto rounded-lg bg-surface-raised p-2 shadow-xl"
      >
        <h2 id={headingId} className="m-0 text-base leading-5 font-semibold">
          {t("settings.title")}
        </h2>

        {installMode !== "unavailable" && (
          <ControlButton
            variant="soft"
            padding="dense"
            className="mt-3 w-full gap-2 text-sm"
            onClick={onInstall}
          >
            <Download {...ICON_PROPS} />
            {t("install.action")}
          </ControlButton>
        )}

        <fieldset className="m-0 mt-4 border-0 p-0">
          <legend className="mb-1 p-0 text-xs leading-4 font-semibold text-text-muted">
            {t("language.label")}
          </legend>
          <div className="flex gap-1">
            {LOCALES.map((option) => (
              <ControlButton
                key={option}
                variant="ghost"
                padding="dense"
                className="flex-1 text-sm"
                aria-pressed={locale === option}
                onClick={() => setLocale(option)}
              >
                {t(LANGUAGE_NAME_KEYS[option])}
              </ControlButton>
            ))}
          </div>
        </fieldset>

        <fieldset className="m-0 mt-5 flex flex-col border-0 p-0">
          <legend className="mb-1 p-0 text-xs leading-4 font-semibold text-text-muted">
            {t("settings.options")}
          </legend>
          {OPTION_KEYS.map((option) => (
            <label
              key={option}
              className="flex min-h-9 cursor-pointer items-center justify-between gap-2 text-sm leading-[1.125rem] hover:text-accent"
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

        <footer className="mt-3 flex items-center justify-between gap-2 text-xs leading-4 text-text-muted">
          <span>{t("settings.credit", { author: AUTHOR })}</span>
          <a
            href={REPOSITORY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-9 items-center underline underline-offset-2 hover:text-accent"
          >
            {t("settings.githubLink")}
          </a>
        </footer>
      </section>
    </div>
  );
}
