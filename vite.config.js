import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import verifiedModels from './scripts/lib/verifiedModels.mjs'
import verifiedFonts from './scripts/lib/verifiedFonts.mjs'
import optimizedImages from './scripts/lib/optimizedImages.mjs'
import desktopLandscapeCss from './scripts/desktopLandscapeCss.mjs'

export default defineConfig({
  cacheDir: process.env.GENESIS_TEST_CACHE_DIR || 'node_modules/.vite',
  base: '/Lar-s-website/',
  plugins: [optimizedImages(), verifiedFonts(), verifiedModels(), react()],
  css: { postcss: { plugins:[desktopLandscapeCss()] } },
  optimizeDeps: {
    include: [
      'three',
      'three/addons/controls/OrbitControls.js',
      'three/addons/loaders/GLTFLoader.js',
    ],
  },
  server: { allowedHosts: ['genesis.test'] },
  preview: { allowedHosts: ['genesis.test'] },
})
