import { Pause, Play } from "lucide-react";
import type { Difficulty } from "../domain/types";
import type { GameStatus } from "../game/types";
import type { Settings as SettingsState } from "../storage/settings";
import { DifficultyMenu } from "./DifficultyMenu";
import { IconButton } from "./IconButton";
import { useLocale } from "./i18n/context";
import { ICON_PROPS } from "./icon-props";
import { SettingsMenu } from "./SettingsMenu";
import { ThemeToggle } from "./ThemeToggle";
import type { InstallMode } from "./use-install-prompt";

export type TopBarPanel = "difficulty" | "settings";

interface TopBarProps {
  readonly difficulty: Difficulty;
  readonly elapsedMs: number;
  readonly status: GameStatus;
  readonly pauseDisabled?: boolean;
  readonly activePanel: TopBarPanel | null;
  readonly onPanelChange: (panel: TopBarPanel | null) => void;
  readonly onSelectDifficulty: (difficulty: Difficulty) => void;
  readonly settings: SettingsState;
  readonly onSettingsChange: (changes: Partial<SettingsState>) => void;
  readonly installMode: InstallMode;
  readonly onInstall: () => void;
  readonly onTogglePause: () => void;
}

export function TopBar({
  difficulty,
  elapsedMs,
  status,
  pauseDisabled = false,
  activePanel,
  onPanelChange,
  onSelectDifficulty,
  settings,
  onSettingsChange,
  installMode,
  onInstall,
  onTogglePause,
}: TopBarProps) {
  const { t, formatTime } = useLocale();
  const paused = status === "paused";
  const pauseLabel = t(paused ? "resume.action" : "pause.action");

  return (
    <header className="game-header flex h-11 items-center">
      <div className="flex w-full items-baseline justify-between gap-1">
        <div className="flex min-w-0 items-baseline gap-3">
          <h1 className="m-0 shrink-0 text-[clamp(1.25rem,5vw,1.875rem)] font-bold leading-[1.12] tracking-tight">
            {t("app.title")}
          </h1>
          <DifficultyMenu
            difficulty={difficulty}
            open={activePanel === "difficulty"}
            onOpen={() => onPanelChange("difficulty")}
            onClose={() => onPanelChange(null)}
            onSelect={onSelectDifficulty}
          />
        </div>
        <div className="flex shrink-0 items-baseline">
          <p className="m-0 mr-[11px] text-lg leading-none font-medium tabular-nums text-text-muted">
            <span className="sr-only">{t("timer.label")} </span>
            {formatTime(elapsedMs)}
          </p>
          <div className="flex items-baseline gap-1.5 pr-2">
            <IconButton
              label={pauseLabel}
              disabled={status === "won" || pauseDisabled}
              onClick={onTogglePause}
            >
              {paused ? <Play {...ICON_PROPS} /> : <Pause {...ICON_PROPS} />}
            </IconButton>
            <ThemeToggle />
            <SettingsMenu
              settings={settings}
              open={activePanel === "settings"}
              onOpen={() => onPanelChange("settings")}
              onClose={() => onPanelChange(null)}
              onSettingsChange={onSettingsChange}
              installMode={installMode}
              onInstall={onInstall}
            />
          </div>
        </div>
      </div>
    </header>
  );
}
