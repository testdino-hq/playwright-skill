import { test, devices } from '@playwright/test';
test.describe('iPad', () => { test.use({ ...devices['iPad Pro 11'] }); test('x', async ({ page }) => {}); });
