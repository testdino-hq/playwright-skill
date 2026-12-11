import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests', reporter: 'list', workers: 2,
  use: { baseURL: 'http://localhost:4321' },
  webServer: { command: 'node server.cjs', url: 'http://localhost:4321', reuseExistingServer: true },
});
