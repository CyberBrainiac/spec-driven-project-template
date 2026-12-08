import { defineConfig } from 'vitest/config';

// Unit tests of the shared helpers (openspec change 261207-1427, HC5).
export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['src/**/*.spec.ts'],
  },
});
