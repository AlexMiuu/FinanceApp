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
    // `npm run test:coverage` (CI). Everything under src counts, components included, so the figure
    // is honest about what the tests do not reach. Report only; no threshold fails the run yet.
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: ['src/**/__tests__/**', 'src/**/*.d.ts', 'src/domain/fixtures/**', 'src/main.tsx'],
      reporter: ['text-summary', 'json-summary', 'lcov', 'html'],
      reportsDirectory: 'coverage',
    },
  },
})
