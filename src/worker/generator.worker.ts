import { generate } from "../domain/generator";
import { type GenerationResponse, parseGenerationRequest } from "./protocol";

interface WorkerScope {
  onmessage: ((event: MessageEvent<unknown>) => void) | null;
  postMessage(message: GenerationResponse): void;
}

const workerScope = self as unknown as WorkerScope;

workerScope.onmessage = (event) => {
  const request = parseGenerationRequest(event.data);
  if (!request) {
    return;
  }
  let response: GenerationResponse;
  try {
    response = {
      type: "generated",
      requestId: request.requestId,
      puzzle: generate(request.seed, request.difficulty),
    };
  } catch {
    response = { type: "failed", requestId: request.requestId };
  }
  workerScope.postMessage(response);
};
