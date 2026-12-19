import { deserializeGame, serializeGame } from "../game/serialize";
import type { GameState } from "../game/types";
import { resolveStorage } from "./local-storage";

export const GAME_KEY = "sudoku.save.v1";

export function loadGame(storage?: Storage): GameState | null {
  const store = resolveStorage(storage);
  if (!store) {
    return null;
  }
  try {
    return deserializeGame(store.getItem(GAME_KEY));
  } catch {
    return null;
  }
}

export function saveGame(state: GameState, storage?: Storage): void {
  const store = resolveStorage(storage);
  if (!store) {
    return;
  }
  try {
    store.setItem(GAME_KEY, serializeGame(state));
  } catch {
    // Storage can be unavailable or full; the game stays playable for the session.
  }
}
