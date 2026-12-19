import { defineUnlistedScript } from '#imports';
import type { WorkerRequest, WorkerResponse } from '@/utils/translation/engine-client';
import { createEngine, type LoadBergamot } from '@/utils/translation/engine';

// Both exist in this worker: the first is built in, the second comes from Mozilla's script.
declare function importScripts(url: string): void;
declare const loadBergamot: LoadBergamot;

const FOLDER = '/translation/';

async function loadFile(name: string): Promise<ArrayBuffer> {
  return (await fetch(FOLDER + name)).arrayBuffer();
}

async function loadEngine() {
  importScripts(`${FOLDER}bergamot-translator.js`);
  const [wasm, model, shortlist, vocab] = await Promise.all([
    loadFile('bergamot-translator.wasm'),
    loadFile('model.enar.bin'),
    loadFile('shortlist.enar.bin'),
    loadFile('vocab.enar.spm'),
  ]);
  return createEngine(loadBergamot, { wasm, model, shortlist, vocab });
}

export default defineUnlistedScript(() => {
  const engine = loadEngine();

  self.onmessage = async ({ data: { id, text, html } }: MessageEvent<WorkerRequest>) => {
    const reply = (response: WorkerResponse) => self.postMessage(response);
    try {
      reply({ id, translated: (await engine)(text, html) });
    } catch {
      reply({ id, translated: null });
    }
  };
});
