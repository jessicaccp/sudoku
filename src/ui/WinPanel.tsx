import { useEffect, useRef } from "react";
import type { GameState } from "../game/types";
import { ControlButton } from "./ControlButton";
import { useLocale } from "./i18n/context";

interface WinPanelProps {
  readonly state: GameState;
  readonly onPlayAgain: () => void;
}

export function WinPanel({ state, onPlayAgain }: WinPanelProps) {
  const { t, tPlural, formatTime } = useLocale();
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    buttonRef.current?.focus();
  }, []);

  return (
    <div className="board-overlay">
      <p role="alert" className="sr-only">
        {t("win.title")}
      </p>
      <h2 className="m-0 text-xl font-semibold">{t("win.title")}</h2>
      <p className="m-0 text-sm">{t("win.time", { time: formatTime(state.elapsedMs) })}</p>
      <p className="m-0 text-sm text-text-muted">{tPlural("mistakes", state.mistakes)}</p>
      <ControlButton
        ref={buttonRef}
        variant="soft"
        className="focus-visible:bg-accent focus-visible:text-accent-contrast focus-visible:outline-none"
        onClick={onPlayAgain}
      >
        {t("win.newGame")}
      </ControlButton>
    </div>
  );
}
