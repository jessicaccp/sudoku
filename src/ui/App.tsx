import {
  type Dispatch,
  type ReactNode,
  useCallback,
  useEffect,
  useReducer,
  useRef,
  useState,
} from "react";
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
import { InstallDialog } from "./InstallDialog";
import { LocaleProvider, useLocale } from "./i18n/context";
import { NewGameDialog } from "./NewGameDialog";
import { ShortcutsDialog } from "./ShortcutsDialog";
import { TopBar, type TopBarPanel } from "./TopBar";
import { ThemeProvider } from "./theme-context";
import { useConflictAnnouncement } from "./use-conflict-announcement";
import { useGameShortcuts } from "./use-game-shortcuts";
import { useGameTimer } from "./use-game-timer";
import { type InstallMode, useInstallPrompt } from "./use-install-prompt";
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
  readonly activePanel: TopBarPanel | null;
  readonly pendingDifficulty: Difficulty | null;
  readonly shortcutsOpen: boolean;
  readonly generationStatus: GenerationStatus;
  readonly onSettingsChange: (changes: Partial<Settings>) => void;
  readonly onPanelChange: (panel: TopBarPanel | null) => void;
  readonly onOpenShortcuts: () => void;
  readonly onCloseShortcuts: () => void;
  readonly onRequestNewGame: (difficulty: Difficulty) => void;
  readonly onConfirmNewGame: () => void;
  readonly onCancelNewGame: () => void;
  readonly onRetry: () => void;
  readonly installMode: InstallMode;
  readonly onInstall: () => void;
  readonly installHelpOpen: boolean;
  readonly onCloseInstallHelp: () => void;
}

function GameView({
  state,
  dispatch,
  settings,
  activePanel,
  pendingDifficulty,
  shortcutsOpen,
  generationStatus,
  onSettingsChange,
  onPanelChange,
  onOpenShortcuts,
  onCloseShortcuts,
  onRequestNewGame,
  onConfirmNewGame,
  onCancelNewGame,
  onRetry,
  installMode,
  onInstall,
  installHelpOpen,
  onCloseInstallHelp,
}: GameViewProps) {
  const { t } = useLocale();
  const busy = generationStatus !== "idle";
  const controlsDisabled = state.status !== "playing" || busy;
  const gameRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) {
        return;
      }
      if (target instanceof Element && target.closest("dialog")) {
        return;
      }
      const game = gameRef.current;
      if (!game) {
        return;
      }
      if (!game.contains(target)) {
        dispatch({ type: "pause" });
        return;
      }
      const handlesOwnClick =
        target instanceof Element &&
        target.closest(
          "button:not(:disabled), a, input:not(:disabled), select, textarea, label, summary, section",
        );
      if (state.status === "paused" && !handlesOwnClick) {
        dispatch({ type: "togglePause" });
      }
    };
    document.addEventListener("pointerdown", handlePointerDown, true);
    return () => document.removeEventListener("pointerdown", handlePointerDown, true);
  }, [state.status, dispatch]);

  useGameShortcuts({
    state,
    autoCleanNotes: settings.autoCleanNotes,
    enabled:
      !shortcutsOpen &&
      activePanel === null &&
      pendingDifficulty === null &&
      generationStatus === "idle",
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
    overlay = <WinPanel state={state} onPlayAgain={() => onRequestNewGame(state.difficulty)} />;
  }

  return (
    <div className="game-shell">
      <div ref={gameRef} className="game-column">
        <TopBar
          difficulty={state.difficulty}
          elapsedMs={state.elapsedMs}
          status={state.status}
          pauseDisabled={busy}
          activePanel={activePanel}
          onPanelChange={onPanelChange}
          onSelectDifficulty={onRequestNewGame}
          settings={settings}
          onSettingsChange={onSettingsChange}
          installMode={installMode}
          onInstall={onInstall}
          onTogglePause={() => dispatch({ type: "togglePause" })}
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
      {pendingDifficulty && (
        <NewGameDialog
          difficulty={pendingDifficulty}
          onCancel={onCancelNewGame}
          onConfirm={onConfirmNewGame}
        />
      )}
      {installHelpOpen && <InstallDialog onClose={onCloseInstallHelp} />}
    </div>
  );
}

function GameScreen() {
  const [initial] = useState(resolveInitialSession);
  const [settings, setSettings] = useState(loadSettings);
  const [state, dispatch] = useReducer(reduceGame, initial.state);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [activePanel, setActivePanel] = useState<TopBarPanel | null>(null);
  const [pendingDifficulty, setPendingDifficulty] = useState<Difficulty | null>(null);
  const [installHelpOpen, setInstallHelpOpen] = useState(false);
  const { mode: installMode, promptInstall } = useInstallPrompt();
  const openShortcuts = useCallback(() => setShortcutsOpen(true), []);
  const closeShortcuts = useCallback(() => setShortcutsOpen(false), []);
  const closeInstallHelp = useCallback(() => setInstallHelpOpen(false), []);
  const handleInstall = useCallback(() => {
    if (installMode === "prompt") {
      void promptInstall();
    } else if (installMode === "instructions") {
      setInstallHelpOpen(true);
    }
  }, [installMode, promptInstall]);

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
      setActivePanel(null);
      setPendingDifficulty(null);
      generate(randomSeed(), nextDifficulty);
    },
    [generate],
  );

  const requestNewGame = useCallback(
    (nextDifficulty: Difficulty) => {
      setActivePanel(null);
      if (state && (state.status === "playing" || state.status === "paused")) {
        setPendingDifficulty(nextDifficulty);
        return;
      }
      startNewGame(nextDifficulty);
    },
    [state, startNewGame],
  );

  const confirmNewGame = useCallback(() => {
    if (pendingDifficulty) {
      startNewGame(pendingDifficulty);
    }
  }, [pendingDifficulty, startNewGame]);

  const cancelNewGame = useCallback(() => setPendingDifficulty(null), []);

  return (
    <>
      {state ? (
        <GameView
          state={state}
          dispatch={dispatch}
          settings={settings}
          activePanel={activePanel}
          pendingDifficulty={pendingDifficulty}
          shortcutsOpen={shortcutsOpen}
          generationStatus={generationStatus}
          onSettingsChange={changeSettings}
          onPanelChange={setActivePanel}
          onOpenShortcuts={openShortcuts}
          onCloseShortcuts={closeShortcuts}
          onRequestNewGame={requestNewGame}
          onConfirmNewGame={confirmNewGame}
          onCancelNewGame={cancelNewGame}
          onRetry={retry}
          installMode={installMode}
          onInstall={handleInstall}
          installHelpOpen={installHelpOpen}
          onCloseInstallHelp={closeInstallHelp}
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
