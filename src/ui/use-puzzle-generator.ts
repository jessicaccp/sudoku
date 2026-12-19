import { useCallback, useEffect, useRef, useState } from "react";
import type { Difficulty, Puzzle } from "../domain/types";
import { type GenerationRequest, parseGenerationResponse } from "../worker/protocol";

export type GenerationStatus = "idle" | "generating" | "failed";

export interface PuzzleGenerator {
  readonly status: GenerationStatus;
  readonly generate: (seed: string, difficulty: Difficulty) => void;
  readonly retry: () => void;
}

export function usePuzzleGenerator(onPuzzle: (puzzle: Puzzle) => void): PuzzleGenerator {
  const callbackRef = useRef(onPuzzle);
  const workerRef = useRef<Worker | null>(null);
  const requestIdRef = useRef(0);
  const lastRequestRef = useRef<{ seed: string; difficulty: Difficulty } | null>(null);
  const [status, setStatus] = useState<GenerationStatus>("idle");

  useEffect(() => {
    callbackRef.current = onPuzzle;
  }, [onPuzzle]);

  const cancel = useCallback(() => {
    workerRef.current?.terminate();
    workerRef.current = null;
  }, []);

  useEffect(() => cancel, [cancel]);

  const generate = useCallback(
    (seed: string, difficulty: Difficulty) => {
      cancel();
      lastRequestRef.current = { seed, difficulty };
      requestIdRef.current += 1;
      const requestId = `generation-${requestIdRef.current}`;
      setStatus("generating");

      let worker: Worker;
      try {
        worker = new Worker(new URL("../worker/generator.worker.ts", import.meta.url), {
          type: "module",
        });
      } catch {
        setStatus("failed");
        return;
      }
      workerRef.current = worker;

      worker.onmessage = (event) => {
        if (workerRef.current !== worker) {
          return;
        }
        const response = parseGenerationResponse(event.data);
        if (!response || response.requestId !== requestId) {
          worker.terminate();
          workerRef.current = null;
          setStatus("failed");
          return;
        }
        worker.terminate();
        workerRef.current = null;
        if (
          response.type === "failed" ||
          response.puzzle.seed !== seed ||
          response.puzzle.difficulty !== difficulty
        ) {
          setStatus("failed");
          return;
        }
        setStatus("idle");
        callbackRef.current(response.puzzle);
      };

      worker.onerror = () => {
        if (workerRef.current !== worker) {
          return;
        }
        worker.terminate();
        workerRef.current = null;
        setStatus("failed");
      };

      const request: GenerationRequest = {
        type: "generate",
        requestId,
        seed,
        difficulty,
      };
      worker.postMessage(request);
    },
    [cancel],
  );

  const retry = useCallback(() => {
    const last = lastRequestRef.current;
    if (last) {
      generate(last.seed, last.difficulty);
    }
  }, [generate]);

  return { status, generate, retry };
}
