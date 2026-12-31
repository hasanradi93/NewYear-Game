import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const from = (path: string): string => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  root: from('../..'),
  resolve: { alias: { '@shared': from('../../shared') } },
  test: { include: ['backend/tests/**/*.rules.test.ts'], environment: 'node', fileParallelism: false, testTimeout: 15000, hookTimeout: 30000 },
});
