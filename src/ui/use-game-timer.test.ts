import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { GameAction, GameStatus } from "../game/types";
import { useGameTimer } from "./use-game-timer";

interface TimerHookProps {
  readonly status: GameStatus;
  readonly suspended: boolean;
  readonly pauseOnBlur: boolean;
  readonly dispatch: (action: GameAction) => void;
}

function renderTimer(overrides: Partial<TimerHookProps> = {}) {
  const dispatch = vi.fn<(action: GameAction) => void>();
  const initialProps: TimerHookProps = {
    status: "playing",
    suspended: false,
    pauseOnBlur: true,
    dispatch,
    ...overrides,
  };
  const hook = renderHook((props: TimerHookProps) => useGameTimer(props), {
    initialProps,
  });
  return { ...hook, dispatch };
}

afterEach(() => {
  vi.useRealTimers();
});

describe("useGameTimer", () => {
  it("dispatches positive ticks while the game is playing", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00.000Z"));
    const { dispatch } = renderTimer();
    act(() => {
      vi.advanceTimersByTime(2500);
    });
    expect(dispatch).toHaveBeenCalledTimes(2);
    expect(dispatch).toHaveBeenNthCalledWith(1, { type: "tick", deltaMs: 1000 });
    expect(dispatch).toHaveBeenNthCalledWith(2, { type: "tick", deltaMs: 1000 });
  });

  it("stops ticking while paused or suspended", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00.000Z"));
    const { dispatch, rerender } = renderTimer();
    rerender({ status: "paused", suspended: false, pauseOnBlur: true, dispatch });
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(dispatch).not.toHaveBeenCalled();
    rerender({ status: "playing", suspended: true, pauseOnBlur: true, dispatch });
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(dispatch).not.toHaveBeenCalled();
  });

  it("pauses on window blur when pause on blur is enabled", () => {
    const { dispatch } = renderTimer({ pauseOnBlur: true });
    act(() => {
      window.dispatchEvent(new Event("blur"));
    });
    expect(dispatch).toHaveBeenCalledWith({ type: "pause" });
  });

  it("ignores window blur when pause on blur is disabled", () => {
    const { dispatch } = renderTimer({ pauseOnBlur: false });
    act(() => {
      window.dispatchEvent(new Event("blur"));
    });
    expect(dispatch).not.toHaveBeenCalled();
  });
});
