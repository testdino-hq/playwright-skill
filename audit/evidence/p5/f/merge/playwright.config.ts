import { defineConfig } from '@playwright/test';
export default defineConfig({ testDir: './t', fullyParallel: true, reporter: 'blob' });
