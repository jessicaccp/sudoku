import { useReducer, useState } from "react";
import { generate, randomSeed } from "../domain/generator";
import type { Digit } from "../domain/types";
import { createGame, gameReducer } from "../game/reducer";
import type { GameState } from "../game/types";
import { loadSettings } from "../storage/settings";
import { ActionBar } from "./ActionBar";
import { Board } from "./Board";
import { DigitPad } from "./DigitPad";
import { LocaleProvider } from "./i18n/context";
import { TopBar } from "./TopBar";
import { ThemeProvider } from "./theme-context";

function createInitialGame(): GameState {
  return createGame(generate(randomSeed(), "easy"));
}

function GameScreen() {
  const [settings] = useState(loadSettings);
  const [state, dispatch] = useReducer(gameReducer, undefined, createInitialGame);

  return (
    <div className="flex min-h-dvh flex-col items-center gap-2 px-2 py-1.5 sm:gap-3 sm:py-3">
      <div className="flex w-full max-w-[35rem] flex-col items-center gap-2 sm:gap-3">
        <TopBar
          difficulty={state.difficulty}
          elapsedMs={state.elapsedMs}
          status={state.status}
          onTogglePause={() => dispatch({ type: "togglePause" })}
        />
        <main className="flex w-full flex-col items-center gap-3">
          <Board
            state={state}
            highlightPeers={settings.highlightPeers}
            highlightSameDigit={settings.highlightSameDigit}
            onSelect={(index) => dispatch({ type: "select", index })}
          />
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
