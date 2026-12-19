import { useEffect, useRef } from "react";
import type { GameState } from "../game/types";
import { saveGame } from "../storage/game";

const SAVE_DEBOUNCE_MS = 300;
const SAVE_INTERVAL_MS = 5000;

function persistableRevision(state: GameState | null): string | null {
  if (!state) {
    return null;
  }
  return [
    state.seed,
    state.difficulty,
    state.mistakes,
    state.status,
    state.selected,
    state.notesMode,
    JSON.stringify(state.history),
    JSON.stringify(state.future),
    state.values.join(","),
    state.notes.join(","),
  ].join("|");
}

export function useGamePersistence(state: GameState | null): void {
  const stateRef = useRef(state);
  const revision = persistableRevision(state);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    if (revision === null) {
      return;
    }
    const timeout = window.setTimeout(() => {
      if (stateRef.current) {
        saveGame(stateRef.current);
      }
    }, SAVE_DEBOUNCE_MS);
    return () => window.clearTimeout(timeout);
  }, [revision]);

  useEffect(() => {
    const flush = () => {
      if (stateRef.current) {
        saveGame(stateRef.current);
      }
    };
    const interval = window.setInterval(flush, SAVE_INTERVAL_MS);
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        flush();
      }
    };
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);
}
