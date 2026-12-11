import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './p7', reporter: 'list', outputDir: './test-results/p7', workers: 2,
  retries: [{ count: 1 }, { count: 3, condition: /Target crashed|worker process exited unexpectedly/ }],
  retryStrategy: 'deferred',
});
