import { test, expect } from '@playwright/test';

// F-25: FrameLocator.nth() is deprecated; locator('iframe').nth(i).contentFrame() reaches the same frame.
test('locator.nth().contentFrame() targets the same iframe as the deprecated frameLocator().nth()', async ({ page }) => {
  await page.setContent(['one', 'two', 'three'].map((t) => `<iframe srcdoc="<button>${t}</button>"></iframe>`).join(''));
  await expect(page.locator('iframe').nth(2).contentFrame().getByRole('button')).toHaveText('three');
  await expect(page.frameLocator('iframe').nth(2).getByRole('button')).toHaveText('three');
});
