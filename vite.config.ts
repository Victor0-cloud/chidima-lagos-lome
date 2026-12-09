import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';

/**
 * The /advertise page is static (public/advertise/index.html) and loads its booking form from the fixed path
 * /assets/advertise-form.js. In a build that file is emitted from src/booking/advertise-entry.ts (see entryFileNames);
 * in dev this plugin serves the TypeScript source at the same path.
 */
const root = fileURLToPath(new URL('.', import.meta.url));
const ADVERTISE_FORM_PATH = '/assets/advertise-form.js';
function advertiseFormDev(): Plugin {
  return {
    name: 'advertise-form-dev',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        if (req.url && req.url.split('?')[0] === ADVERTISE_FORM_PATH) req.url = '/src/booking/advertise-entry.ts';
        next();
      });
    },
  };
}

export default defineConfig({
  base: './',
  server: { host: '127.0.0.1', port: 4317, strictPort: true },
  preview: { host: '127.0.0.1', port: 4317, strictPort: true },
  plugins: [advertiseFormDev()],
  build: {
    rollupOptions: {
      input: {
        main: resolve(root, 'index.html'),
        'admin-ads': resolve(root, 'admin/ads/index.html'),
        'advertise-form': resolve(root, 'src/booking/advertise-entry.ts'),
      },
      output: {
        entryFileNames: (chunk) => (chunk.name === 'advertise-form' ? ADVERTISE_FORM_PATH.slice(1) : 'assets/[name]-[hash].js'),
      },
    },
  },
});
