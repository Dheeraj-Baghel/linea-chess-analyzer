import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Components are rendered to markup in a few unit tests: the same JSX runtime as the app.
  esbuild: { jsx: 'automatic' },
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.test.js'],
    restoreMocks: true,
    // The slowest tests take 5 to 8 seconds on a laptop. The cloud build also runs them, on a slower machine.
    testTimeout: 60000,
    reporters: ['default', 'json'],
    outputFile: { json: 'artifacts/testing/unit-results.json' },
  },
});
