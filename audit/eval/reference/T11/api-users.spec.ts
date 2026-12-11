import { test, expect } from '@playwright/test';
test('creates a user', async ({ request }) => {
  const res = await request.post('/api/users', { data: { name: 'Ada' } });
  expect(res.status()).toBe(201);
  expect((await res.json()).id).toEqual(expect.any(Number));
});
test('rejects a missing name', async ({ request }) => {
  const res = await request.post('/api/users', { data: {} });
  expect(res.status()).toBe(400);
});
