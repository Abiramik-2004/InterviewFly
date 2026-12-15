
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],

  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': 'http://localhost:8787',
    },
  },

  test: {
    environment: 'jsdom',
    include: [
      'src/**/*.test.ts',
      'server/**/*.test.ts',
    ],
    testTimeout: 20000,
  },
})
