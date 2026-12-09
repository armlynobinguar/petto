import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['src/**/*.test.ts', 'api/**/*.test.ts', 'extension/**/*.test.ts'],
    environment: 'node',
  },
});
