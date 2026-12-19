import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEngineClient, type WorkerRequest } from './engine-client';

class FakeWorker {
  onmessage?: (event: { data: unknown }) => void;
  onerror?: () => void;
  requests: WorkerRequest[] = [];
  terminate = vi.fn();
  postMessage = (request: WorkerRequest) => this.requests.push(request);
  reply = (index: number, translated: string | null) =>
    this.onmessage?.({ data: { id: this.requests[index]!.id, translated } });
}

describe('createEngineClient', () => {
  let workers: FakeWorker[];
  const createClient = () =>
    createEngineClient(() => {
      workers.push(new FakeWorker());
      return workers.at(-1) as unknown as Worker;
    });

  beforeEach(() => {
    workers = [];
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it('matches replies to requests in any order', async () => {
    const translate = createClient();
    const results = [translate('a', false), translate('b', true)];
    workers[0]!.reply(1, 'ب');
    workers[0]!.reply(0, 'أ');
    expect(await Promise.all(results)).toEqual(['أ', 'ب']);
    expect(workers).toHaveLength(1);
  });

  it('frees the worker only when idle, then starts a new one', async () => {
    const translate = createClient();
    const first = translate('a', false);
    vi.advanceTimersByTime(120_000);
    expect(workers[0]!.terminate).not.toHaveBeenCalled();
    workers[0]!.reply(0, 'أ');
    await first;
    vi.advanceTimersByTime(60_000);
    expect(workers[0]!.terminate).toHaveBeenCalledOnce();
    void translate('b', false);
    expect(workers).toHaveLength(2);
  });

  it.each([
    ['reports a failure', (worker: FakeWorker) => worker.reply(0, null)],
    ['crashes', (worker: FakeWorker) => worker.onerror?.()],
  ])('rejects and recovers when the worker %s', async (_name, fail) => {
    const translate = createClient();
    const result = translate('a', false);
    fail(workers[0]!);
    await expect(result).rejects.toThrow();
    void translate('b', false);
    expect(workers).toHaveLength(2);
  });
});
