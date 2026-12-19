import { useCallback, useReducer, useState } from "react";
import { generate, randomSeed } from "../domain/generator";
import type { Digit } from "../domain/types";
import { createGame, gameReducer } from "../game/reducer";
import type { GameState } from "../game/types";
import { loadSettings } from "../storage/settings";
import { ActionBar } from "./ActionBar";
import { Board } from "./Board";
import { DigitPad } from "./DigitPad";
import { LocaleProvider } from "./i18n/context";
import { ShortcutsDialog } from "./ShortcutsDialog";
import { TopBar } from "./TopBar";
import { ThemeProvider } from "./theme-context";
import { useGameShortcuts } from "./use-game-shortcuts";

function createInitialGame(): GameState {
  return createGame(generate(randomSeed(), "easy"));
}

function GameScreen() {
  const [settings] = useState(loadSettings);
  const [state, dispatch] = useReducer(gameReducer, undefined, createInitialGame);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const openShortcuts = useCallback(() => setShortcutsOpen(true), []);
  const closeShortcuts = useCallback(() => setShortcutsOpen(false), []);

  useGameShortcuts({
    state,
    autoCleanNotes: settings.autoCleanNotes,
    enabled: !shortcutsOpen,
    dispatch,
    onShowShortcuts: openShortcuts,
  });

  return (
    <div className="game-shell">
      <div className="game-column">
        <TopBar
          difficulty={state.difficulty}
          elapsedMs={state.elapsedMs}
          status={state.status}
          onTogglePause={() => dispatch({ type: "togglePause" })}
        />
        <main className="game-main">
          <div className="board-area">
            <Board
              state={state}
              highlightPeers={settings.highlightPeers}
              highlightSameDigit={settings.highlightSameDigit}
              onSelect={(index) => dispatch({ type: "select", index })}
            />
          </div>
          <ActionBar
            notesMode={state.notesMode}
            canUndo={state.history.length > 0}
            canRedo={state.future.length > 0}
            onUndo={() => dispatch({ type: "undo" })}
            onRedo={() => dispatch({ type: "redo" })}
            onErase={() => dispatch({ type: "erase" })}
            onToggleNotes={() => dispatch({ type: "setNotesMode", enabled: !state.notesMode })}
          />
          <DigitPad
            notesMode={state.notesMode}
            onDigit={(digit: Digit) =>
              dispatch({
                type: "inputDigit",
                digit,
                autoCleanNotes: settings.autoCleanNotes,
              })
            }
          />
        </main>
      </div>
      {shortcutsOpen && <ShortcutsDialog onClose={closeShortcuts} />}
    </div>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <LocaleProvider>
        <GameScreen />
      </LocaleProvider>
    </ThemeProvider>
  );
}
