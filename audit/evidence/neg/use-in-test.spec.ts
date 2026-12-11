import { test, devices } from '@playwright/test';
test('portrait', async () => { test.use({ ...devices['iPhone 14'] }); });
