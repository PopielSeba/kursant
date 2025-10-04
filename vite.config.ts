
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'
import { resolve } from 'node:path'

const base = process.env.BASE_PATH || '/'
const isPreview = process.env.IS_PREVIEW === 'true'

export default defineConfig({
  define: {
   '__BASE_PATH__': JSON.stringify(base),
   '__IS_PREVIEW__': JSON.stringify(isPreview)
  },
  plugins: [react()],
  base,
  build: {
    sourcemap: false,
    outDir: 'dist',
    minify: 'esbuild',
    rollupOptions: {
      onwarn(warning, warn) {
        if (warning.code === 'UNUSED_EXTERNAL_IMPORT') return
        if (warning.code === 'MODULE_LEVEL_DIRECTIVE') return
        if (warning.code === 'EVAL') return
        warn(warning)
      }
    }
  },
  resolve: {
    alias: {
      '@': resolve(__dirname, './src')
    }
  },
  server: {
    port: 3000,
    host: '0.0.0.0',
  }
})
