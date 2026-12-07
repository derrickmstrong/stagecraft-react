import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    setupFiles: ['./test/setup.ts'],
    // All test files share one database, so run them one at a time.
    fileParallelism: false,
  },
});
