// Downloads Mozilla's translation engine and English-Arabic model (MPL-2.0) into public/translation/,
// and Tesseract's English text recognition model (Apache-2.0) into public/ocr/.
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { zstdDecompressSync } from 'node:zlib';

const OUTPUT = new URL('../public/', import.meta.url);
const FIREFOX = 'https://raw.githubusercontent.com/mozilla-firefox/firefox/48d55cf7ec80093903e2ef7f58b61a84a22ef716';
const MOZILLA = 'https://firefox-settings-attachments.cdn.mozilla.net/main-workspace';

const FILES = [
  {
    name: 'translation/bergamot-translator.js',
    url: `${FIREFOX}/toolkit/components/translations/bergamot-translator/bergamot-translator.js`,
    sha256: 'faff1ef6285b0d26f01787776fd49299dfb756ecb9688aa990c250e66797b47d',
  },
  {
    name: 'translation/bergamot-translator.wasm',
    url: `${MOZILLA}/translations-wasm/05082c31-aee8-4249-9e01-c1865afd7520.wasm`,
    sha256: 'a3a89d9ad0a4ed8f27bf3e403701b23f5709816f6376438503f2fa5b0182c2dc',
  },
  {
    name: 'translation/model.enar.bin',
    url: `${MOZILLA}/translations-models-v2/0d56ac93-c0ac-4854-b48e-09e38d51dace.zst`,
    sha256: 'ae659d7045fc2e5d6ba50583586a5d94ee4358d92c019847e37b57a0e627faa8',
  },
  {
    name: 'translation/shortlist.enar.bin',
    url: `${MOZILLA}/translations-models-v2/6b7c1061-729a-44e3-858d-409a7061a704.zst`,
    sha256: '2b7194817c5dd9225ca90c0d908cc92e1d6d1f45625781a5feb037ac568d6a61',
  },
  {
    name: 'translation/vocab.enar.spm',
    url: `${MOZILLA}/translations-models-v2/371728a2-8c02-4528-bd76-4cd1c4e8f05e.zst`,
    sha256: '8d93c54aa5e2044c416ec680b5ff9af0227bd698521666e8b1a1ea1b041fbae8',
  },
  {
    name: 'ocr/eng.traineddata.gz',
    url: 'https://cdn.jsdelivr.net/npm/@tesseract.js-data/eng@1.0.0/4.0.0_best_int/eng.traineddata.gz',
    sha256: '45b4cb346724ac1774f1c36f42f182b887bcdb28ebe63e6fff90ac41f3fcff91',
  },
];

const hash = (data) => createHash('sha256').update(data).digest('hex');

async function isReady({ name, sha256 }) {
  const data = await readFile(new URL(name, OUTPUT)).catch(() => null);
  return data !== null && hash(data) === sha256;
}

const ATTEMPTS = 3;

/** A dropped connection should not fail the whole install. */
async function downloadWithRetry(file, attempt = 1) {
  try {
    await download(file);
  } catch (error) {
    if (attempt === ATTEMPTS) throw error;
    await downloadWithRetry(file, attempt + 1);
  }
}

async function download({ name, url, sha256 }) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${name}: download failed with status ${response.status}`);
  const body = Buffer.from(await response.arrayBuffer());
  const data = url.endsWith('.zst') ? zstdDecompressSync(body) : body;
  if (hash(data) !== sha256) throw new Error(`${name}: checksum does not match`);
  await writeFile(new URL(name, OUTPUT), data);
  console.log(`Downloaded ${name}`);
}

await Promise.all(['translation/', 'ocr/'].map((folder) => mkdir(new URL(folder, OUTPUT), { recursive: true })));
await Promise.all(
  FILES.map(async (file) => {
    if (!(await isReady(file))) await downloadWithRetry(file);
  }),
);
