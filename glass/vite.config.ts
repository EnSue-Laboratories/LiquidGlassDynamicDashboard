// Builds the liquid glass island: one ES module (glass.js) and one stylesheet (glass.css),
// with fixed names so the extension's index.html can point at them. Everything is bundled:
// an extension page runs under `script-src 'self'`, so no CDN, no chunk loaded from anywhere
// else, no inline script and no eval. `scripts/build.mjs` runs this with `outDir` set to
// dist/glass; `npx vite build -c glass/vite.config.ts` alone writes to glass/dist.
import { fileURLToPath } from 'node:url'

import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url))

export default defineConfig({
  root: here('.'),
  base: './',
  // The extension's own files are copied by scripts/build.mjs, not by Vite.
  publicDir: false,
  resolve: { alias: { '@': here('./src') } },
  plugins: [tailwindcss(), react()],
  build: {
    outDir: here('./dist'),
    emptyOutDir: true,
    target: 'es2022',
    // A module script of its own: no preload helper, nothing inlined into the page.
    modulePreload: false,
    cssCodeSplit: false,
    sourcemap: false,
    rollupOptions: {
      input: here('./src/main.tsx'),
      output: {
        format: 'es',
        entryFileNames: 'glass.js',
        assetFileNames: (asset) => (asset.names?.some((name) => name.endsWith('.css')) ? 'glass.css' : 'assets/[name][extname]'),
        // One file: nothing is fetched at run time.
        codeSplitting: false,
      },
    },
  },
})
