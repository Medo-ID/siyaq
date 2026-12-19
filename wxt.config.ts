import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'wxt';

export default defineConfig({
  manifest: {
    name: '[PROJECT_NAME_TBD]',
    permissions: ['storage', 'activeTab'],
    browser_specific_settings: {
      gecko: {
        // Temporary: replace before the first Firefox release.
        id: 'project-name-tbd@extension.invalid',
        data_collection_permissions: { required: ['none'] },
      },
    },
  },
  vite: () => ({
    plugins: [tailwindcss()],
  }),
});
