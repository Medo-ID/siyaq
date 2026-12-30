import { defineUnlistedScript } from '#imports';
import { decodeCapturedImage } from '@/utils/ocr/captured-image';
import type { WorkerRequest, WorkerResponse } from '@/utils/engines/worker-client';

interface TesseractApi {
  Init(folder: string, language: string, engineMode: number): number;
  SetPageSegMode(mode: number): void;
  SetImageFile(exif: number, angle: number): number;
  Recognize(monitor: null): number;
  GetUTF8Text(): string;
}

interface Tesseract {
  FS: { writeFile(path: string, data: Uint8Array): void };
  TessBaseAPI: new () => TesseractApi;
}

// Both exist in this worker: the first is built in, the second comes from Tesseract's script.
declare function importScripts(url: string): void;
declare const TesseractCore: (options: { locateFile(name: string): string }) => Promise<Tesseract>;

const FOLDER = '/ocr/';
const NEURAL_NETWORK_ONLY = 1;
const ONE_BLOCK_OF_TEXT = 6;

async function loadEngine() {
  importScripts(`${FOLDER}tesseract-core-simd-lstm.js`);
  const [tesseract, model] = await Promise.all([
    TesseractCore({ locateFile: (name) => FOLDER + name }),
    loadModel(),
  ]);
  tesseract.FS.writeFile('/eng.traineddata', model);
  const api = new tesseract.TessBaseAPI();
  if (api.Init('/', 'eng', NEURAL_NETWORK_ONLY) !== 0) throw new Error('Text recognition did not start.');
  api.SetPageSegMode(ONE_BLOCK_OF_TEXT);

  return (image: Uint8Array): string => {
    tesseract.FS.writeFile('/input', image);
    if (api.SetImageFile(1, 0) === 1) throw new Error('The picture could not be read.');
    api.Recognize(null);
    return api.GetUTF8Text();
  };
}

async function loadModel(): Promise<Uint8Array> {
  const { body } = await fetch(`${FOLDER}eng.traineddata.gz`);
  const unzipped = body!.pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(unzipped).arrayBuffer());
}

export default defineUnlistedScript(() => {
  const engine = loadEngine();

  self.onmessage = async ({ data: { id, input } }: MessageEvent<WorkerRequest<string>>) => {
    const reply = (response: WorkerResponse) => self.postMessage(response);
    try {
      reply({ id, output: (await engine)(decodeCapturedImage(input)) });
    } catch {
      reply({ id, output: null });
    }
  };
});
