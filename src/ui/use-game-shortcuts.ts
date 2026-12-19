import type { Dispatch } from "react";
import { useHotkeys } from "react-hotkeys-hook";
import { DIGITS } from "../domain/board";
import type { Digit } from "../domain/types";
import type { GameAction, GameState } from "../game/types";

interface UseGameShortcutsOptions {
  readonly state: GameState;
  readonly autoCleanNotes: boolean;
  readonly enabled: boolean;
  readonly dispatch: Dispatch<GameAction>;
  readonly onShowShortcuts: () => void;
}

const DIGIT_KEYS = DIGITS.join(",");

const BASE_OPTIONS = {
  useKey: true,
  ignoreEventWhen: (event: KeyboardEvent): boolean => event.repeat,
} as const;

export function useGameShortcuts({
  state,
  autoCleanNotes,
  enabled,
  dispatch,
  onShowShortcuts,
}: UseGameShortcutsOptions): void {
  const playing = enabled && state.status === "playing";
  const pauseEnabled = enabled && state.status !== "won";

  useHotkeys(
    DIGIT_KEYS,
    (event) => {
      const digit = Number(event.key);
      if (!Number.isInteger(digit) || digit < 1 || digit > 9) {
        return;
      }
      dispatch({ type: "inputDigit", digit: digit as Digit, autoCleanNotes });
    },
    { ...BASE_OPTIONS, enabled: playing },
    [autoCleanNotes, dispatch],
  );

  useHotkeys(
    "backspace, delete",
    () => dispatch({ type: "erase" }),
    { ...BASE_OPTIONS, enabled: playing, preventDefault: true },
    [dispatch],
  );

  useHotkeys(
    "n",
    () => dispatch({ type: "setNotesMode", enabled: !state.notesMode }),
    { ...BASE_OPTIONS, enabled: playing },
    [dispatch, state.notesMode],
  );

  useHotkeys(
    "mod+z",
    () => dispatch({ type: "undo" }),
    { ...BASE_OPTIONS, enabled: playing, preventDefault: true },
    [dispatch],
  );

  useHotkeys(
    "mod+shift+z",
    () => dispatch({ type: "redo" }),
    { ...BASE_OPTIONS, enabled: playing, preventDefault: true },
    [dispatch],
  );

  useHotkeys(
    "p",
    () => dispatch({ type: "togglePause" }),
    { ...BASE_OPTIONS, enabled: pauseEnabled },
    [dispatch],
  );

  useHotkeys(
    "?",
    onShowShortcuts,
    { ...BASE_OPTIONS, enabled, ignoreModifiers: true, preventDefault: true },
    [onShowShortcuts],
  );
}
