// @ts-expect-error Node's types are not installed, and only this test helper needs them.
import { readFile as readNodeFile } from 'node:fs/promises';
import { createEngine, type LoadBergamot, type TranslateText } from '@/utils/translation/engine';

const FOLDER = 'public/translation/';
const readFile: (path: string) => Promise<Uint8Array> = readNodeFile;

async function read(name: string): Promise<ArrayBuffer> {
  return Uint8Array.from(await readFile(FOLDER + name)).buffer;
}

/** Runs the bundled model in Node, so tests check real translations. */
export async function loadRealEngine(): Promise<TranslateText> {
  const script = new TextDecoder().decode(await readFile(`${FOLDER}bergamot-translator.js`));
  // Hide Node from Mozilla's script, which is written for browser workers.
  const getLoader = new Function('process', 'require', `${script}; return loadBergamot;`);
  const loadBergamot: LoadBergamot = getLoader(undefined, undefined);
  return createEngine(loadBergamot, {
    wasm: await read('bergamot-translator.wasm'),
    model: await read('model.enar.bin'),
    shortlist: await read('shortlist.enar.bin'),
    vocab: await read('vocab.enar.spm'),
  });
}
