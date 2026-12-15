import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Components are rendered to markup in a few unit tests: the same JSX runtime as the app.
  esbuild: { jsx: 'automatic' },
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.test.js'],
    restoreMocks: true,
    testTimeout: 12000,
    reporters: ['default', 'json'],
    outputFile: { json: 'artifacts/testing/unit-results.json' },
  },
});
