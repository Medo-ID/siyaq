import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'wxt';
// @ts-expect-error Node's types are not installed, and only this file and a test helper need them.
import { readdirSync } from 'node:fs';

const PDF = 'node_modules/pdfjs-dist';
const OCR = 'node_modules/tesseract.js-core';
const listFiles: (folder: string) => string[] = readdirSync;

/** Library files that load at runtime, copied next to our own: [source, destination]. */
const LIBRARY_FILES: [string, string][] = [
  [`${PDF}/legacy/build/pdf.worker.min.mjs`, 'pdf/pdf.worker.min.mjs'],
  [`${PDF}/LICENSE`, 'pdf/LICENSE'],
  ...['standard_fonts', 'wasm'].flatMap((folder) =>
    listFiles(`${PDF}/${folder}`)
      .filter((name) => !/quickjs|nowasm/i.test(name))
      .map((name): [string, string] => [`${PDF}/${folder}/${name}`, `pdf/${folder}/${name}`]),
  ),
  [`${OCR}/tesseract-core-simd-lstm.js`, 'ocr/tesseract-core-simd-lstm.js'],
  [`${OCR}/tesseract-core-simd-lstm.wasm`, 'ocr/tesseract-core-simd-lstm.wasm'],
  [`${OCR}/LICENSE`, 'ocr/LICENSE'],
];

export default defineConfig({
  manifest: ({ manifestVersion }) => ({
    name: 'Siyaq',
    permissions: ['storage', 'activeTab', ...(manifestVersion === 3 ? ['offscreen'] : [])],
    // Lets the bundled translation engine (WebAssembly) run.
    content_security_policy:
      manifestVersion === 3
        ? { extension_pages: "script-src 'self' 'wasm-unsafe-eval'; object-src 'self'" }
        : undefined,
    browser_specific_settings: {
      gecko: {
        // Temporary: replace before the first Firefox release.
        id: 'siyaq@extension.invalid',
        data_collection_permissions: { required: ['none'] },
      },
    },
  }),
  hooks: {
    'build:publicAssets': (wxt, files) => {
      files.push(...LIBRARY_FILES.map(([source, relativeDest]) => ({ absoluteSrc: `${wxt.config.root}/${source}`, relativeDest })));
    },
  },
  vite: () => ({
    plugins: [tailwindcss()],
  }),
});
