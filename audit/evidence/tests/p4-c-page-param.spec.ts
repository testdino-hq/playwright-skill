import { test, expect } from '@playwright/test';

// F-43: /page=1|(?!.*page=)/ matches any URL (the lookahead matches at the end of every string).
test('OLD regex passes on a URL still at page 3', async ({ page }) => {
  await page.goto('/?page=3&cat=electronics');
  await expect(page).toHaveURL(/page=1|(?!.*page=)/);
});

const onFirstPage = (url: URL) => [null, '1'].includes(url.searchParams.get('page'));
test('NEW predicate rejects page 3 and accepts page=1 or no page param', async ({ page }) => {
  await page.goto('/?page=3&cat=electronics');
  await expect(page).not.toHaveURL(onFirstPage, { timeout: 500 });
  await page.goto('/?cat=electronics');
  await expect(page).toHaveURL(onFirstPage);
  await page.goto('/?page=1&cat=electronics');
  await expect(page).toHaveURL(onFirstPage);
});
