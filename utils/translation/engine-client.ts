export interface WorkerRequest<Input> {
  id: number;
  input: Input;
}

export interface WorkerResponse {
  id: number;
  /** null when the engine failed. */
  output: string | null;
}

const IDLE_MS = 60_000;

/** Runs an engine in a worker, and ends the worker when idle to free its memory (about 200 MB for translation). */
export function createEngineClient<Input>(createWorker: () => Worker) {
  let worker: Worker | undefined;
  let nextId = 0;
  let idleTimer: ReturnType<typeof setTimeout> | undefined;
  const pending = new Map<number, PromiseWithResolvers<string>>();

  function stop() {
    clearTimeout(idleTimer);
    worker?.terminate();
    worker = undefined;
    for (const { reject } of pending.values()) reject(new Error('The engine stopped.'));
    pending.clear();
  }

  function start(): Worker {
    const started = createWorker();
    started.onerror = stop;
    started.onmessage = ({ data }: MessageEvent<WorkerResponse>) => {
      if (data.output === null) return stop();
      pending.get(data.id)?.resolve(data.output);
      pending.delete(data.id);
      if (pending.size === 0) idleTimer = setTimeout(stop, IDLE_MS);
    };
    return started;
  }

  return function run(input: Input): Promise<string> {
    clearTimeout(idleTimer);
    worker ??= start();
    const id = nextId++;
    const result = Promise.withResolvers<string>();
    pending.set(id, result);
    worker.postMessage({ id, input } satisfies WorkerRequest<Input>);
    return result.promise;
  };
}
