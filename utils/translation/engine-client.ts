export interface WorkerRequest {
  id: number;
  text: string;
  html: boolean;
}

export interface WorkerResponse {
  id: number;
  /** null when the engine failed. */
  translated: string | null;
}

const IDLE_MS = 60_000;

/** Runs the engine in a worker, and ends the worker when idle to free about 200 MB of memory. */
export function createEngineClient(createWorker: () => Worker) {
  let worker: Worker | undefined;
  let nextId = 0;
  let idleTimer: ReturnType<typeof setTimeout> | undefined;
  const pending = new Map<number, PromiseWithResolvers<string>>();

  function stop() {
    clearTimeout(idleTimer);
    worker?.terminate();
    worker = undefined;
    for (const { reject } of pending.values()) reject(new Error('The translation engine stopped.'));
    pending.clear();
  }

  function start(): Worker {
    const started = createWorker();
    started.onerror = stop;
    started.onmessage = ({ data }: MessageEvent<WorkerResponse>) => {
      if (data.translated === null) return stop();
      pending.get(data.id)?.resolve(data.translated);
      pending.delete(data.id);
      if (pending.size === 0) idleTimer = setTimeout(stop, IDLE_MS);
    };
    return started;
  }

  return function translate(text: string, html: boolean): Promise<string> {
    clearTimeout(idleTimer);
    worker ??= start();
    const id = nextId++;
    const result = Promise.withResolvers<string>();
    pending.set(id, result);
    worker.postMessage({ id, text, html } satisfies WorkerRequest);
    return result.promise;
  };
}
