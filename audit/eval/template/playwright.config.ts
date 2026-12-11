import { defineConfig, devices } from '@playwright/test';

const PORT = Number(process.env.APP_PORT || 4400);

export default defineConfig({
  testDir: './tests',
  use: { baseURL: `http://localhost:${PORT}` },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: { command: 'node app/server.cjs', url: `http://localhost:${PORT}`, reuseExistingServer: true },
});
