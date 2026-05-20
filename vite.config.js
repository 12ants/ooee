import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  resolve: {
    alias: {
      '@': new URL('./src', import.meta.url).pathname,
    },
  },
  server: {
    port: 5173,
    open: true,
  },
  build: {
    target: 'esnext',
    outDir: 'dist',
    sourcemap: true,
  },
  test: mode === 'test'
    ? {
        environment: 'happy-dom',
        globals: true,
        setupFiles: ['./src/test/setup.js'],
        css: {
          modules: {
            classNameStrategy: 'non-scoped',
          },
        },
        coverage: {
          provider: 'v8',
          reporter: ['text', 'html'],
          include: ['src/**/*.jsx', 'src/**/*.js', 'src/**/*.ts'],
        },
      }
    : undefined,
}))
