import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig, type Plugin } from 'vite';

/**
 * The /advertise page is static (public/advertise/index.html) and loads its booking form from the fixed path
 * /assets/advertise-form.js. In a build that file is emitted from src/booking/advertise-entry.ts (see entryFileNames);
 * in dev this plugin serves the TypeScript source at the same path.
 *
 * Production (Vercel) serves /advertise from that folder index. Vite preview otherwise SPA-falls back to the game
 * homepage, so this plugin rewrites extensionless folder URLs to their trailing-slash index during dev and preview.
 */
const STATIC_PAGE_FOLDERS = new Set([
  '/advertise',
  '/impact',
  '/contact',
  '/terms',
  '/privacy',
  '/refund',
  '/guide',
  '/route',
  '/faq',
  '/admin/ads',
]);

function staticFolderIndex(): Plugin {
  const rewrite = (req: { url?: string }, _res: unknown, next: () => void) => {
    const raw = req.url ?? '';
    const path = raw.split('?')[0];
    if (STATIC_PAGE_FOLDERS.has(path)) {
      req.url = `${path}/${raw.slice(path.length)}`;
    }
    next();
  };
  return {
    name: 'static-folder-index',
    configureServer(server) {
      server.middlewares.use(rewrite);
    },
    configurePreviewServer(server) {
      server.middlewares.use(rewrite);
    },
  };
}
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
  plugins: [advertiseFormDev(), staticFolderIndex()],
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
