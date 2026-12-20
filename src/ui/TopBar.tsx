import { Pause, Play } from "lucide-react";
import type { Difficulty } from "../domain/types";
import type { GameStatus } from "../game/types";
import type { Settings as SettingsState } from "../storage/settings";
import { DifficultyMenu } from "./DifficultyMenu";
import { IconButton } from "./IconButton";
import { useLocale } from "./i18n/context";
import { ICON_PROPS } from "./icon-props";
import { SettingsMenu } from "./SettingsMenu";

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
  onTogglePause,
}: TopBarProps) {
  const { t, formatTime } = useLocale();
  const paused = status === "paused";
  const pauseLabel = t(paused ? "resume.action" : "pause.action");

  return (
    <header className="game-header flex items-center justify-between gap-2 sm:gap-3">
      <div className="flex min-w-0 items-center gap-1 sm:gap-2">
        <h1 className="m-0 shrink-0 text-2xl font-bold tracking-tight sm:text-3xl">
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
      <div className="flex shrink-0 items-center gap-0.5 sm:gap-1.5">
        <p className="m-0 text-xs font-medium tabular-nums text-text-muted sm:text-sm">
          <span className="sr-only">{t("timer.label")} </span>
          {formatTime(elapsedMs)}
        </p>
        <IconButton
          label={pauseLabel}
          variant="ghost"
          disabled={status === "won" || pauseDisabled}
          onClick={onTogglePause}
        >
          {paused ? <Play {...ICON_PROPS} /> : <Pause {...ICON_PROPS} />}
        </IconButton>
        <SettingsMenu
          settings={settings}
          open={activePanel === "settings"}
          onOpen={() => onPanelChange("settings")}
          onClose={() => onPanelChange(null)}
          onSettingsChange={onSettingsChange}
        />
      </div>
    </header>
  );
}
