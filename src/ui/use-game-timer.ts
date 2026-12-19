import { type Dispatch, useEffect, useRef } from "react";
import type { GameAction, GameStatus } from "../game/types";

const TICK_INTERVAL_MS = 1000;

interface UseGameTimerOptions {
  readonly status: GameStatus;
  readonly suspended: boolean;
  readonly pauseOnBlur: boolean;
  readonly dispatch: Dispatch<GameAction>;
}

export function useGameTimer({
  status,
  suspended,
  pauseOnBlur,
  dispatch,
}: UseGameTimerOptions): void {
  const dispatchRef = useRef(dispatch);
  const running = status === "playing" && !suspended;

  useEffect(() => {
    dispatchRef.current = dispatch;
  }, [dispatch]);

  useEffect(() => {
    if (!running) {
      return;
    }
    let last = Date.now();
    const interval = window.setInterval(() => {
      const now = Date.now();
      const delta = now - last;
      last = now;
      if (delta > 0) {
        dispatchRef.current({ type: "tick", deltaMs: delta });
      }
    }, TICK_INTERVAL_MS);
    return () => window.clearInterval(interval);
  }, [running]);

  useEffect(() => {
    if (!pauseOnBlur) {
      return;
    }
    const pause = () => {
      dispatchRef.current({ type: "pause" });
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        pause();
      }
    };
    window.addEventListener("blur", pause);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.removeEventListener("blur", pause);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [pauseOnBlur]);
}
