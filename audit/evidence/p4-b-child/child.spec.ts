import { test as base, expect } from '@playwright/test';
import fs from 'node:fs';
const dir = process.env.P4B_MARKS!;
const test = base.extend<{ res: void }>({
  res: async ({}, use, testInfo) => { await use(); fs.writeFileSync(`${dir}/teardown`, testInfo.status!); },
});
test.afterEach(({}, testInfo) => { fs.writeFileSync(`${dir}/afterEach`, testInfo.status!); });
test('fails', async ({ res }) => { expect(1).toBe(2); });
test('times out', async ({ res }) => { test.setTimeout(500); await new Promise((r) => setTimeout(r, 5000)); });
test('worker crash', async ({ res }) => { process.exit(1); });
