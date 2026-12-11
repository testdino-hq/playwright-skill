import { defineConfig, devices } from '@playwright/test';
const PORT = Number(process.env.APP_PORT || 4400);
export default defineConfig({
  testDir: './tests',
  use: { baseURL: `http://localhost:${PORT}` },
  projects: [
    { name: 'setup', testMatch: /auth\.setup\.ts/ },
    { name: 'chromium', use: { ...devices['Desktop Chrome'] }, dependencies: ['setup'] },
  ],
  webServer: { command: 'node app/server.cjs', url: `http://localhost:${PORT}`, reuseExistingServer: true },
});
