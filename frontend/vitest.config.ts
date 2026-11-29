import path from 'node:path'
import { defineConfig } from 'vitest/config'

// The domain module is pure TypeScript with no DOM, so the default node environment
// is right and no setup file is needed. The `@` alias mirrors vite.config.ts.
export default defineConfig({
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
})
