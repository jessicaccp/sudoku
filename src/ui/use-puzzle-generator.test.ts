import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { generate } from "../domain/generator";
import type { Difficulty, Puzzle } from "../domain/types";
import { parseGenerationRequest } from "../worker/protocol";
import { usePuzzleGenerator } from "./use-puzzle-generator";

const puzzle = generate("generator-hook-seed", "easy");

class FakeWorker {
  static instances: FakeWorker[] = [];
  onmessage: ((event: MessageEvent<unknown>) => void) | null = null;
  onerror: ((event: ErrorEvent) => void) | null = null;
  readonly requests: unknown[] = [];
  terminated = false;

  constructor(
    readonly url: string | URL,
    readonly options?: WorkerOptions,
  ) {
    FakeWorker.instances.push(this);
  }

  postMessage(data: unknown): void {
    this.requests.push(data);
  }

  terminate(): void {
    this.terminated = true;
  }

  respond(data: unknown): void {
    this.onmessage?.({ data } as MessageEvent<unknown>);
  }

  fail(): void {
    this.onerror?.({} as ErrorEvent);
  }
}

const originalWorker = globalThis.Worker;

afterEach(() => {
  globalThis.Worker = originalWorker;
  FakeWorker.instances = [];
});

function installFakeWorker(): void {
  globalThis.Worker = FakeWorker as unknown as typeof Worker;
}

function lastRequest(worker: FakeWorker): {
  requestId: string;
  seed: string;
  difficulty: Difficulty;
} {
  const request = parseGenerationRequest(worker.requests.at(-1));
  if (request?.type !== "generate") {
    throw new Error("No generation request posted");
  }
  return request;
}

describe("usePuzzleGenerator", () => {
  it("posts a request and emits a matching generated puzzle", () => {
    installFakeWorker();
    const onPuzzle = vi.fn<(puzzle: Puzzle) => void>();
    const { result } = renderHook(() => usePuzzleGenerator(onPuzzle));

    act(() => result.current.generate(puzzle.seed, puzzle.difficulty));
    expect(result.current.status).toBe("generating");
    const worker = FakeWorker.instances[0];
    if (!worker) {
      throw new Error("No worker created");
    }
    const request = lastRequest(worker);
    expect(worker.url.toString()).toContain("generator.worker.ts");
    expect(worker.options).toEqual({ type: "module" });

    act(() => {
      worker.respond({ type: "generated", requestId: request.requestId, puzzle });
    });
    expect(result.current.status).toBe("idle");
    expect(onPuzzle).toHaveBeenCalledWith(puzzle);
    expect(worker.terminated).toBe(true);
  });

  it("reports a failed generation and retries the same request", () => {
    installFakeWorker();
    const onPuzzle = vi.fn();
    const { result } = renderHook(() => usePuzzleGenerator(onPuzzle));

    act(() => result.current.generate("retry-seed", "medium"));
    const firstWorker = FakeWorker.instances[0];
    if (!firstWorker) {
      throw new Error("No worker created");
    }
    const firstRequest = lastRequest(firstWorker);

    act(() => {
      firstWorker.respond({ type: "failed", requestId: firstRequest.requestId });
    });
    expect(result.current.status).toBe("failed");
    expect(onPuzzle).not.toHaveBeenCalled();

    act(() => result.current.retry());
    expect(result.current.status).toBe("generating");
    const secondWorker = FakeWorker.instances[1];
    if (!secondWorker) {
      throw new Error("No retry worker created");
    }
    const secondRequest = lastRequest(secondWorker);
    expect(secondRequest.seed).toBe("retry-seed");
    expect(secondRequest.difficulty).toBe("medium");

    act(() => {
      secondWorker.respond({
        type: "generated",
        requestId: secondRequest.requestId,
        puzzle: { ...puzzle, seed: "retry-seed", difficulty: "medium" },
      });
    });
    expect(result.current.status).toBe("idle");
    expect(onPuzzle).toHaveBeenCalledWith({ ...puzzle, seed: "retry-seed", difficulty: "medium" });
  });

  it("cancels an in-flight request and ignores stale responses", () => {
    installFakeWorker();
    const onPuzzle = vi.fn();
    const { result } = renderHook(() => usePuzzleGenerator(onPuzzle));

    act(() => result.current.generate("first-seed", "easy"));
    const firstWorker = FakeWorker.instances[0];
    if (!firstWorker) {
      throw new Error("No first worker created");
    }
    const firstRequest = lastRequest(firstWorker);

    act(() => result.current.generate("second-seed", "hard"));
    expect(firstWorker.terminated).toBe(true);
    const secondWorker = FakeWorker.instances[1];
    if (!secondWorker) {
      throw new Error("No second worker created");
    }
    const secondRequest = lastRequest(secondWorker);
    expect(secondRequest.seed).toBe("second-seed");

    act(() => {
      firstWorker.respond({ type: "generated", requestId: firstRequest.requestId, puzzle });
    });
    expect(onPuzzle).not.toHaveBeenCalled();
    expect(result.current.status).toBe("generating");

    act(() => {
      secondWorker.respond({
        type: "generated",
        requestId: secondRequest.requestId,
        puzzle: { ...puzzle, seed: "second-seed", difficulty: "hard" },
      });
    });
    expect(onPuzzle).toHaveBeenCalledTimes(1);
    expect(onPuzzle).toHaveBeenCalledWith({ ...puzzle, seed: "second-seed", difficulty: "hard" });
  });

  it("reports a worker error as a failed generation", () => {
    installFakeWorker();
    const { result } = renderHook(() => usePuzzleGenerator(vi.fn()));
    act(() => result.current.generate("error-seed", "easy"));
    const worker = FakeWorker.instances[0];
    if (!worker) {
      throw new Error("No worker created");
    }
    act(() => worker.fail());
    expect(result.current.status).toBe("failed");
    expect(worker.terminated).toBe(true);
  });

  it("fails and terminates the worker when the response is malformed", () => {
    installFakeWorker();
    const { result } = renderHook(() => usePuzzleGenerator(vi.fn()));
    act(() => result.current.generate("malformed-seed", "easy"));
    const worker = FakeWorker.instances[0];
    if (!worker) {
      throw new Error("No worker created");
    }
    act(() => worker.respond({ type: "generated", requestId: "wrong", puzzle }));
    expect(result.current.status).toBe("failed");
    expect(worker.terminated).toBe(true);
  });

  it("fails without leaving a worker when worker construction throws", () => {
    globalThis.Worker = class {
      constructor() {
        throw new Error("Worker unavailable");
      }
    } as unknown as typeof Worker;
    const { result } = renderHook(() => usePuzzleGenerator(vi.fn()));
    act(() => result.current.generate("no-worker", "easy"));
    expect(result.current.status).toBe("failed");
  });
});
