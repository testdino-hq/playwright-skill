import { test, expect } from '@playwright/test';

// api-testing.md:1607 claims the request fixture starts with a clean slate.
test.use({ storageState: { cookies: [{ name: 'sid', value: 'cfg', domain: 'localhost', path: '/', expires: -1, httpOnly: false, secure: false, sameSite: 'Lax' }], origins: [] } });
test('request fixture inherits the configured storageState', async ({ request }) => {
  expect(await (await request.get('/whoami')).text()).toBe('cookie=sid=cfg');
});
