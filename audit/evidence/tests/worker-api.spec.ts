import { test as base, expect } from '@playwright/test';

// F-03 fix: worker fixtures build their own API context from the worker-scoped `playwright` fixture.
const test = base.extend<{}, { workerData: string }>({
  workerData: [async ({ playwright }, use, workerInfo) => {
    const api = await playwright.request.newContext({ baseURL: workerInfo.project.use.baseURL });
    const res = await api.get('/api/data');
    await use(await res.text());
    await api.dispose();
  }, { scope: 'worker' }],
});

test('F-03 fix: worker fixture with playwright.request resolves relative URLs', async ({ workerData }) => {
  expect(workerData).toBe('{"v":1}');
});
