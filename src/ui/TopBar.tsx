import type { Difficulty } from "../domain/types";
import type { GameStatus } from "../game/types";
import { ControlButton } from "./ControlButton";
import { useLocale } from "./i18n/context";
import { MenuIcon, PauseIcon, PlayIcon } from "./icons";

interface TopBarProps {
  readonly difficulty: Difficulty;
  readonly elapsedMs: number;
  readonly status: GameStatus;
  readonly pauseDisabled?: boolean;
  readonly menuDisabled?: boolean;
  readonly onTogglePause: () => void;
  readonly onOpenMenu: () => void;
}

export function TopBar({
  difficulty,
  elapsedMs,
  status,
  pauseDisabled = false,
  menuDisabled = false,
  onTogglePause,
  onOpenMenu,
}: TopBarProps) {
  const { t, formatTime } = useLocale();
  const isPaused = status === "paused";

  return (
    <header className="flex w-full flex-col gap-2 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
      <h1 className="m-0 text-xl font-semibold tracking-tight">{t("app.title")}</h1>
      <div className="flex items-center justify-between gap-2 sm:justify-end sm:gap-3">
        <span className="rounded-md bg-surface-muted px-2.5 py-1 text-sm font-medium text-text-muted">
          {t(`difficulty.${difficulty}`)}
        </span>
        <div className="flex items-center gap-2">
          <span className="text-base font-medium">
            <span className="sr-only">{t("timer.label")}</span>
            <span>{formatTime(elapsedMs)}</span>
          </span>
          <ControlButton
            aria-label={t(isPaused ? "resume.action" : "pause.action")}
            disabled={status === "won" || pauseDisabled}
            onClick={onTogglePause}
          >
            {isPaused ? <PlayIcon /> : <PauseIcon />}
          </ControlButton>
          <ControlButton
            aria-label={t("menu.action")}
            aria-haspopup="dialog"
            disabled={menuDisabled}
            onClick={onOpenMenu}
          >
            <MenuIcon />
          </ControlButton>
        </div>
      </div>
    </header>
  );
}
