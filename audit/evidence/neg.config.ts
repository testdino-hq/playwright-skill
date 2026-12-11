import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './neg', reporter: 'list', workers: 2,
  use: { baseURL: 'http://localhost:4321' },
  webServer: { command: 'node server.js', url: 'http://localhost:4321', reuseExistingServer: true },
});
