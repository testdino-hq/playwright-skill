import { test, expect } from '@playwright/test';
import fs from 'fs';
test.describe.configure({ retries: 1 });
test.afterEach(async ({}, ti) => { fs.appendFileSync('aftereach.log', `afterEach ran retry=${ti.retry} status=${ti.status}\n`); });
test('retry lands in a fresh worker', async ({}, ti) => {
  fs.appendFileSync('retry.log', `retry=${ti.retry} worker=${ti.workerIndex} pid=${process.pid}\n`);
  expect(ti.retry).toBe(1);
});
