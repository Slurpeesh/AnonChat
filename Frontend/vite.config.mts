import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

const projectRoot = fileURLToPath(new URL('.', import.meta.url))
const repoRoot = fileURLToPath(new URL('..', import.meta.url))
const zodEntry = fileURLToPath(
  new URL('./node_modules/zod/index.js', import.meta.url),
)

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss()],
  server: {
    host: '127.0.0.1',
    port: 3000,
    strictPort: true,
    open: true,
    fs: {
      allow: [projectRoot, repoRoot],
    },
  },
  build: {
    outDir: 'build',
    sourcemap: mode === 'development',
  },
  resolve: {
    tsconfigPaths: true,
    alias: {
      zod: zodEntry,
    },
  },
  css: {
    devSourcemap: mode === 'development',
  },
}))
