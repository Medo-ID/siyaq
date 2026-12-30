import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createEngineClient, type WorkerRequest } from '@/utils/engines/worker-client';

class FakeWorker {
  onmessage?: (event: { data: unknown }) => void;
  onerror?: () => void;
  requests: WorkerRequest<string>[] = [];
  terminate = vi.fn();
  postMessage = (request: WorkerRequest<string>) => this.requests.push(request);
  reply = (index: number, output: string | null) =>
    this.onmessage?.({ data: { id: this.requests[index]!.id, output } });
}

describe('createEngineClient', () => {
  let workers: FakeWorker[];
  const createClient = () =>
    createEngineClient<string>(() => {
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
    const run = createClient();
    const results = [run('a'), run('b')];
    workers[0]!.reply(1, 'ب');
    workers[0]!.reply(0, 'أ');
    expect(await Promise.all(results)).toEqual(['أ', 'ب']);
    expect(workers).toHaveLength(1);
  });

  it('frees the worker only when idle, then starts a new one', async () => {
    const run = createClient();
    const first = run('a');
    vi.advanceTimersByTime(120_000);
    expect(workers[0]!.terminate).not.toHaveBeenCalled();
    workers[0]!.reply(0, 'أ');
    await first;
    vi.advanceTimersByTime(60_000);
    expect(workers[0]!.terminate).toHaveBeenCalledOnce();
    void run('b');
    expect(workers).toHaveLength(2);
  });

  it.each([
    ['reports a failure', (worker: FakeWorker) => worker.reply(0, null)],
    ['crashes', (worker: FakeWorker) => worker.onerror?.()],
  ])('rejects and recovers when the worker %s', async (_name, fail) => {
    const run = createClient();
    const result = run('a');
    fail(workers[0]!);
    await expect(result).rejects.toThrow();
    void run('b');
    expect(workers).toHaveLength(2);
  });
});
