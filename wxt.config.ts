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
  manifest: ({ manifestVersion, browser }) => ({
    name: 'Siyaq',
    permissions: [
      'storage',
      'activeTab',
      ...(manifestVersion === 3 ? ['offscreen'] : []),
      // Firefox keeps extensions out of its PDF viewer, so PDFs must be noticed before it opens.
      ...(browser === 'firefox' ? ['webRequest', 'webRequestBlocking', '*://*/*'] : []),
    ],
    // Lets a PDF tab move to our reader page.
    web_accessible_resources:
      manifestVersion === 3 ? [{ resources: ['reader.html'], matches: ['*://*/*'] }] : ['reader.html'],
    commands: {
      // Not Alt+Shift, which switches the keyboard language on Windows.
      toggle: { suggested_key: { default: 'Alt+Q' }, description: 'Turn Siyaq on or off' },
      translate: { suggested_key: { default: 'Alt+W' }, description: 'Translate the selected text' },
      listen: { suggested_key: { default: 'Alt+L' }, description: 'Listen to the selected text, or pause' },
      'read-article': { suggested_key: { default: 'Alt+R' }, description: 'Read this article aloud' },
    },
    // Lets the bundled translation engine (WebAssembly) run.
    content_security_policy:
      manifestVersion === 3
        ? { extension_pages: "script-src 'self' 'wasm-unsafe-eval'; object-src 'self'" }
        : undefined,
    browser_specific_settings: {
      gecko: {
        // Never change this: Firefox uses it to recognize updates.
        id: 'siyaq@medo-id.github.io',
        data_collection_permissions: { required: ['none'] },
      },
    },
  }),
  // Not needed to build the extension.
  zip: { excludeSources: ['site/**', 'docs/**', 'INSTRUCTIONS.md', 'CLAUDE.md'] },
  hooks: {
    'build:publicAssets': (wxt, files) => {
      files.push(...LIBRARY_FILES.map(([source, relativeDest]) => ({ absoluteSrc: `${wxt.config.root}/${source}`, relativeDest })));
    },
  },
  vite: () => ({
    plugins: [tailwindcss()],
  }),
});
