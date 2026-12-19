/** The parts of Mozilla's Bergamot module that we use. */
interface Bergamot {
  AlignedMemory: new (size: number, alignment: number) => AlignedMemory;
  AlignedMemoryList: new () => Vector<AlignedMemory>;
  TranslationModel: new (
    from: string,
    to: string,
    config: string,
    model: AlignedMemory,
    shortlist: AlignedMemory,
    vocabs: Vector<AlignedMemory>,
    qualityModel: null,
  ) => object;
  BlockingService: new (options: { cacheSize: number }) => {
    translate(model: object, texts: Vector<string>, options: Vector<ResponseOptions>): Vector<EngineResponse>;
  };
  VectorString: new () => Vector<string>;
  VectorResponseOptions: new () => Vector<ResponseOptions>;
}

interface AlignedMemory {
  getByteArrayView(): Uint8Array;
}

interface Vector<T> {
  push_back(item: T): void;
  get(index: number): T;
  delete(): void;
}

interface ResponseOptions {
  qualityScores: boolean;
  alignment: boolean;
  html: boolean;
}

interface EngineResponse {
  getTranslatedText(): string;
}

export type LoadBergamot = (options: {
  wasmBinary: ArrayBuffer;
  INITIAL_MEMORY: number;
  print: () => void;
  onAbort: () => void;
  onRuntimeInitialized: () => void;
}) => Bergamot;

export interface EngineFiles {
  wasm: ArrayBuffer;
  model: ArrayBuffer;
  shortlist: ArrayBuffer;
  vocab: ArrayBuffer;
}

export type TranslateText = (text: string, html: boolean) => string;

// The same settings Firefox uses for its own translations.
const MODEL_CONFIG = `
beam-size: 1
normalize: 1.0
word-penalty: 0
max-length-break: 128
mini-batch-words: 1024
workspace: 128
max-length-factor: 2.0
skip-cost: true
cpu-threads: 0
quiet: true
quiet-translation: true
gemm-precision: int8shiftAlphaAll
alignment: soft
`;
const INITIAL_MEMORY_BYTES = 40 * 1024 * 1024;

export async function createEngine(loadBergamot: LoadBergamot, files: EngineFiles): Promise<TranslateText> {
  const bergamot = await startBergamot(loadBergamot, files.wasm);

  const copyToEngine = (buffer: ArrayBuffer, alignment: number) => {
    const memory = new bergamot.AlignedMemory(buffer.byteLength, alignment);
    memory.getByteArrayView().set(new Uint8Array(buffer));
    return memory;
  };

  const vocabs = new bergamot.AlignedMemoryList();
  vocabs.push_back(copyToEngine(files.vocab, 64));
  const model = new bergamot.TranslationModel(
    'en',
    'ar',
    MODEL_CONFIG,
    copyToEngine(files.model, 256),
    copyToEngine(files.shortlist, 64),
    vocabs,
    null,
  );
  const service = new bergamot.BlockingService({ cacheSize: 0 });

  return (text, html) => {
    const texts = new bergamot.VectorString();
    const options = new bergamot.VectorResponseOptions();
    texts.push_back(text);
    options.push_back({ qualityScores: false, alignment: true, html });
    const responses = service.translate(model, texts, options);
    const translated = responses.get(0).getTranslatedText();
    for (const vector of [texts, options, responses]) vector.delete();
    return translated;
  };
}

function startBergamot(loadBergamot: LoadBergamot, wasmBinary: ArrayBuffer): Promise<Bergamot> {
  return new Promise((resolve, reject) => {
    const bergamot = loadBergamot({
      wasmBinary,
      INITIAL_MEMORY: INITIAL_MEMORY_BYTES,
      print: () => {},
      onAbort: () => reject(new Error('The translation engine failed to start.')),
      // Wait a tick so that `bergamot` is assigned before it is used.
      onRuntimeInitialized: () => queueMicrotask(() => resolve(bergamot)),
    });
  });
}
