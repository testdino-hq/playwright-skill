import { defineConfig, devices } from '@playwright/test';
// F-07: setup project + dependencies, as authentication.md now leads with.
export default defineConfig({
  testDir: './p4a-setup', reporter: 'list', outputDir: '/tmp/p4-out-a-setup',
  use: { baseURL: 'http://localhost:4321' },
  webServer: { command: 'node server.cjs', url: 'http://localhost:4321', reuseExistingServer: true },
  projects: [
    { name: 'setup', testMatch: /.*\.setup\.ts/ },
    { name: 'chromium', use: { ...devices['Desktop Chrome'], storageState: 'playwright/.auth/user.json' }, dependencies: ['setup'] },
  ],
});
