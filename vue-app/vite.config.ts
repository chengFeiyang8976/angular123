import { fileURLToPath, URL } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: false,
  },
  optimizeDeps: {
    // htengine3d is vendored via file: dependencies (junctions), so Vite must
    // be told explicitly to pre-bundle it from CommonJS into browser ESM.
    include: ['htengine3d'],
  },
})
