import { test, expect } from './sw-fixture';

test('F-72: swContext resolves when test is imported from the fixture module', async ({ swContext }) => {
  const page = await swContext.newPage();
  await page.goto('/');
  expect(page.url()).toContain('localhost:4321');
});
