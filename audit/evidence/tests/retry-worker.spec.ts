import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// dynamic-test-selection.md:143 (retry "in the same worker") and
// fixtures-and-hooks.md:12 ("afterEach might NOT run" on failure).
test.describe.configure({ retries: 1 });
const state = (id: string) => path.join(os.tmpdir(), `pw-claims-${id}.json`);

test.afterEach(async ({}, testInfo) => {
  const f = state(testInfo.testId);
  const data = JSON.parse(fs.readFileSync(f, 'utf8'));
  data.afterEach.push(testInfo.status);
  if (testInfo.retry === 0) fs.writeFileSync(f, JSON.stringify(data));
  else fs.rmSync(f);
});

test('retry runs in a fresh worker and afterEach ran after the failure', async ({}, testInfo) => {
  const f = state(testInfo.testId);
  if (testInfo.retry === 0) {
    fs.writeFileSync(f, JSON.stringify({ pid: process.pid, afterEach: [] }));
    throw new Error('intentional first-attempt failure');
  }
  const first = JSON.parse(fs.readFileSync(f, 'utf8'));
  expect(process.pid).not.toBe(first.pid);
  expect(first.afterEach).toEqual(['failed']);
});
