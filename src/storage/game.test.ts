import { describe, expect, it, vi } from "vitest";
import { generate } from "../domain/generator";
import { createGame, gameReducer } from "../game/reducer";
import { serializeGame } from "../game/serialize";
import { GAME_KEY, loadGame, saveGame } from "./game";

function fakeStorage(initial: string | null = null): Storage {
  let value = initial;
  return {
    getItem: vi.fn((key: string) => (key === GAME_KEY ? value : null)),
    setItem: vi.fn((key: string, next: string) => {
      if (key === GAME_KEY) {
        value = next;
      }
    }),
    removeItem: vi.fn(),
    clear: vi.fn(),
    key: vi.fn(),
    get length() {
      return value === null ? 0 : 1;
    },
  } as unknown as Storage;
}

describe("loadGame / saveGame", () => {
  it("uses the versioned save key", () => {
    expect(GAME_KEY).toBe("sudoku.save.v1");
  });

  it("round-trips through the versioned key", () => {
    const storage = fakeStorage();
    const state = gameReducer(createGame(generate("storage-seed", "medium")), {
      type: "tick",
      deltaMs: 1200,
    });
    saveGame(state, storage);
    expect(storage.setItem).toHaveBeenCalledWith(GAME_KEY, serializeGame(state));
    expect(loadGame(storage)).toEqual(state);
  });

  it("returns null for missing, corrupted or tampered data", () => {
    expect(loadGame(fakeStorage())).toBeNull();
    expect(loadGame(fakeStorage("{"))).toBeNull();
    expect(loadGame(fakeStorage('{"v":1,"seed":"x"}'))).toBeNull();
  });

  it("survives storage failures", () => {
    const failingLoad = {
      getItem: vi.fn(() => {
        throw new Error("denied");
      }),
      setItem: vi.fn(),
    } as unknown as Storage;
    expect(loadGame(failingLoad)).toBeNull();
    const failingSave = {
      getItem: vi.fn(() => null),
      setItem: vi.fn(() => {
        throw new Error("quota");
      }),
    } as unknown as Storage;
    expect(() => saveGame(createGame(generate("storage-fail", "easy")), failingSave)).not.toThrow();
  });
});
