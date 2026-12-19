import "@testing-library/jest-dom/vitest";
import { generate } from "./domain/generator";
import { parseGenerationRequest } from "./worker/protocol";

// jsdom does not implement the native modal dialog methods.
if (!HTMLDialogElement.prototype.showModal) {
  HTMLDialogElement.prototype.showModal = function showModal() {
    this.open = true;
  };
}
if (!HTMLDialogElement.prototype.close) {
  HTMLDialogElement.prototype.close = function close() {
    this.open = false;
    this.dispatchEvent(new Event("close"));
  };
}

if (typeof globalThis.Worker === "undefined") {
  class MockWorker {
    onmessage: ((event: MessageEvent<unknown>) => void) | null = null;
    onerror: ((event: ErrorEvent) => void) | null = null;
    private terminated = false;

    postMessage(data: unknown): void {
      if (this.terminated) {
        return;
      }
      const request = parseGenerationRequest(data);
      if (!request) {
        return;
      }
      try {
        const puzzle = generate(request.seed, request.difficulty);
        this.onmessage?.({
          data: { type: "generated", requestId: request.requestId, puzzle },
        } as MessageEvent<unknown>);
      } catch {
        this.onmessage?.({
          data: { type: "failed", requestId: request.requestId },
        } as MessageEvent<unknown>);
      }
    }

    terminate(): void {
      this.terminated = true;
    }
  }
  globalThis.Worker = MockWorker as unknown as typeof Worker;
}
