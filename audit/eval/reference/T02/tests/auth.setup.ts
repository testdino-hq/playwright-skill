import { test as setup } from '@playwright/test';
for (const [user, password] of [['admin', 'admin-pass'], ['viewer', 'viewer-pass']]) {
  setup(`sign in as ${user}`, async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Username').fill(user);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await page.waitForURL('**/dashboard');
    await page.context().storageState({ path: `.auth/${user}.json` });
  });
}
