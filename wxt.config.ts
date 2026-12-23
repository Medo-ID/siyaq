import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'wxt';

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
  vite: () => ({
    plugins: [tailwindcss()],
  }),
});
