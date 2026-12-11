import { test, expect } from '@playwright/test';
test.use({ storageState: { cookies: [{ name: 'sid', value: 'cfg', domain: 'localhost', path: '/', expires: -1, httpOnly: false, secure: false, sameSite: 'Lax' }], origins: [] } });
test('request fixture sees config storageState', async ({ request }) => {
  console.log('REQSTATE', await (await request.get('/whoami')).text());
});
