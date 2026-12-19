import { type Dispatch, type ReactNode, useCallback, useEffect, useReducer, useState } from "react";
import { randomSeed } from "../domain/generator";
import type { Difficulty, Digit, Puzzle } from "../domain/types";
import { createGame, gameReducer } from "../game/reducer";
import type { GameAction, GameState } from "../game/types";
import { loadGame } from "../storage/game";
import { loadSettings, type Settings, updateSettings } from "../storage/settings";
import { buildGameQuery, parseGameQuery } from "../storage/url";
import { ActionBar } from "./ActionBar";
import { Board } from "./Board";
import { ControlButton } from "./ControlButton";
import { DigitPad } from "./DigitPad";
import { LocaleProvider, useLocale } from "./i18n/context";
import { SettingsDialog } from "./SettingsDialog";
import { ShortcutsDialog } from "./ShortcutsDialog";
import { TopBar } from "./TopBar";
import { ThemeProvider } from "./theme-context";
import { useConflictAnnouncement } from "./use-conflict-announcement";
import { useGameShortcuts } from "./use-game-shortcuts";
import { useGameTimer } from "./use-game-timer";
import { useGamePersistence } from "./use-persisted-game";
import { type GenerationStatus, usePuzzleGenerator } from "./use-puzzle-generator";
import { WinPanel } from "./WinPanel";

interface InitialSession {
  readonly state: GameState | null;
  readonly seed: string;
  readonly difficulty: Difficulty;
}

function resolveInitialSession(): InitialSession {
  const query = parseGameQuery(window.location.search);
  const saved = loadGame();
  if (query) {
    if (saved && saved.seed === query.seed && saved.difficulty === query.difficulty) {
      return { state: saved, seed: query.seed, difficulty: query.difficulty };
    }
    return { state: null, seed: query.seed, difficulty: query.difficulty };
  }
  if (saved) {
    return { state: saved, seed: saved.seed, difficulty: saved.difficulty };
  }
  return { state: null, seed: randomSeed(), difficulty: "easy" };
}

function reduceGame(state: GameState | null, action: GameAction): GameState | null {
  if (state === null) {
    if (action.type === "newGame") {
      return createGame({
        seed: action.seed,
        difficulty: action.difficulty,
        givens: action.givens,
        solution: action.solution,
      });
    }
    return null;
  }
  return gameReducer(state, action);
}

function LoadingScreen({
  status,
  onRetry,
}: {
  readonly status: GenerationStatus;
  readonly onRetry: () => void;
}) {
  const { t } = useLocale();
  const failed = status === "failed";
  return (
    <div className="game-shell">
      <div className="game-column justify-center">
        <main className="flex flex-col items-center gap-4 text-center">
          <h1 className="m-0 text-xl font-semibold tracking-tight">{t("app.title")}</h1>
          {failed ? (
            <>
              <p role="status" aria-live="polite" className="m-0 text-sm">
                {t("generation.failed")}
              </p>
              <ControlButton onClick={onRetry}>{t("generation.retry")}</ControlButton>
            </>
          ) : (
            <p role="status" aria-live="polite" className="m-0 text-sm text-text-muted">
              {t("generation.loading")}
            </p>
          )}
        </main>
      </div>
    </div>
  );
}

interface GameViewProps {
  readonly state: GameState;
  readonly dispatch: Dispatch<GameAction>;
  readonly settings: Settings;
  readonly settingsOpen: boolean;
  readonly shortcutsOpen: boolean;
  readonly generationStatus: GenerationStatus;
  readonly onSettingsChange: (changes: Partial<Settings>) => void;
  readonly onOpenMenu: () => void;
  readonly onCloseSettings: () => void;
  readonly onOpenShortcuts: () => void;
  readonly onCloseShortcuts: () => void;
  readonly onStartNewGame: (difficulty: Difficulty) => void;
  readonly onRetry: () => void;
}

function GameView({
  state,
  dispatch,
  settings,
  settingsOpen,
  shortcutsOpen,
  generationStatus,
  onSettingsChange,
  onOpenMenu,
  onCloseSettings,
  onOpenShortcuts,
  onCloseShortcuts,
  onStartNewGame,
  onRetry,
}: GameViewProps) {
  const { t } = useLocale();
  const busy = generationStatus !== "idle";
  const controlsDisabled = state.status !== "playing" || busy;

  useGameShortcuts({
    state,
    autoCleanNotes: settings.autoCleanNotes,
    enabled: !shortcutsOpen && !settingsOpen && generationStatus === "idle",
    dispatch,
    onShowShortcuts: onOpenShortcuts,
  });

  useGameTimer({
    status: state.status,
    suspended: busy,
    pauseOnBlur: settings.pauseOnBlur,
    dispatch,
  });

  useConflictAnnouncement(state);

  let overlay: ReactNode = null;
  if (generationStatus === "generating") {
    overlay = (
      <p role="status" aria-live="polite" className="board-overlay m-0 text-base font-medium">
        {t("generation.loading")}
      </p>
    );
  } else if (generationStatus === "failed") {
    overlay = (
      <div role="status" aria-live="polite" className="board-overlay">
        <p className="m-0 text-base font-medium">{t("generation.failed")}</p>
        <ControlButton onClick={onRetry}>{t("generation.retry")}</ControlButton>
      </div>
    );
  } else if (state.status === "won") {
    overlay = <WinPanel state={state} onPlayAgain={() => onStartNewGame(state.difficulty)} />;
  }

  return (
    <div className="game-shell">
      <div className="game-column">
        <TopBar
          difficulty={state.difficulty}
          elapsedMs={state.elapsedMs}
          status={state.status}
          pauseDisabled={busy}
          menuDisabled={generationStatus === "generating"}
          onTogglePause={() => dispatch({ type: "togglePause" })}
          onOpenMenu={onOpenMenu}
        />
        <main className="game-main">
          <div className="board-area">
            <Board
              state={state}
              highlightPeers={settings.highlightPeers}
              highlightSameDigit={settings.highlightSameDigit}
              onSelect={(index) => dispatch({ type: "select", index })}
              overlay={overlay}
              inert={state.status !== "playing" || busy}
              busy={generationStatus === "generating"}
            />
          </div>
          <ActionBar
            notesMode={state.notesMode}
            canUndo={state.history.length > 0}
            canRedo={state.future.length > 0}
            disabled={controlsDisabled}
            onUndo={() => dispatch({ type: "undo" })}
            onRedo={() => dispatch({ type: "redo" })}
            onErase={() => dispatch({ type: "erase" })}
            onToggleNotes={() => dispatch({ type: "setNotesMode", enabled: !state.notesMode })}
          />
          <DigitPad
            notesMode={state.notesMode}
            disabled={controlsDisabled}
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
      {shortcutsOpen && <ShortcutsDialog onClose={onCloseShortcuts} />}
      {settingsOpen && (
        <SettingsDialog
          settings={settings}
          initialDifficulty={state.difficulty}
          onSettingsChange={onSettingsChange}
          onStartNewGame={onStartNewGame}
          onClose={onCloseSettings}
        />
      )}
    </div>
  );
}

function GameScreen() {
  const [initial] = useState(resolveInitialSession);
  const [settings, setSettings] = useState(loadSettings);
  const [state, dispatch] = useReducer(reduceGame, initial.state);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const openShortcuts = useCallback(() => setShortcutsOpen(true), []);
  const closeShortcuts = useCallback(() => setShortcutsOpen(false), []);
  const openSettings = useCallback(() => setSettingsOpen(true), []);
  const closeSettings = useCallback(() => setSettingsOpen(false), []);

  const handlePuzzle = useCallback((puzzle: Puzzle) => {
    dispatch({
      type: "newGame",
      seed: puzzle.seed,
      difficulty: puzzle.difficulty,
      givens: puzzle.givens,
      solution: puzzle.solution,
    });
  }, []);
  const { status: generationStatus, generate, retry } = usePuzzleGenerator(handlePuzzle);

  useEffect(() => {
    if (!initial.state) {
      generate(initial.seed, initial.difficulty);
    }
  }, [initial, generate]);

  useGamePersistence(state);

  const seed = state?.seed;
  const difficulty = state?.difficulty;
  useEffect(() => {
    if (!seed || !difficulty) {
      return;
    }
    window.history.replaceState(null, "", buildGameQuery(seed, difficulty));
  }, [seed, difficulty]);

  const changeSettings = useCallback((changes: Partial<Settings>) => {
    setSettings((current) => ({ ...current, ...changes }));
    updateSettings(changes);
  }, []);

  const startNewGame = useCallback(
    (nextDifficulty: Difficulty) => {
      setSettingsOpen(false);
      generate(randomSeed(), nextDifficulty);
    },
    [generate],
  );

  return (
    <>
      {state ? (
        <GameView
          state={state}
          dispatch={dispatch}
          settings={settings}
          settingsOpen={settingsOpen}
          shortcutsOpen={shortcutsOpen}
          generationStatus={generationStatus}
          onSettingsChange={changeSettings}
          onOpenMenu={openSettings}
          onCloseSettings={closeSettings}
          onOpenShortcuts={openShortcuts}
          onCloseShortcuts={closeShortcuts}
          onStartNewGame={startNewGame}
          onRetry={retry}
        />
      ) : (
        <LoadingScreen status={generationStatus} onRetry={retry} />
      )}
    </>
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
