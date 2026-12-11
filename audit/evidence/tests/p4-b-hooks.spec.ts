import { test, expect } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// F-13 (fixtures-and-hooks.md): afterEach and fixture teardown both run after a failed
// or timed-out test; neither runs when the worker process crashes.
function run(title: string) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'p4b-'));
  try {
    execFileSync('npx', ['playwright', 'test', '-c', 'p4-b-child/p4-b-child.config.ts', '-g', `${title}$`],
      { cwd: process.cwd(), env: { ...process.env, P4B_MARKS: dir }, stdio: 'pipe' });
  } catch (e: any) { fs.writeFileSync(path.join(os.tmpdir(), 'p4b-last.log'), String(e.message) + String(e.stdout)); }
  return Object.fromEntries(fs.readdirSync(dir).map((f) => [f, fs.readFileSync(path.join(dir, f), 'utf8')]));
}

test('after a failed test: afterEach and fixture teardown both run', () => {
  expect(run('fails')).toEqual({ afterEach: 'failed', teardown: 'failed' });
});
test('after a timeout: afterEach and fixture teardown both run', () => {
  expect(run('times out')).toEqual({ afterEach: 'timedOut', teardown: 'timedOut' });
});
test('after a worker crash: neither runs', () => {
  expect(run('worker crash')).toEqual({});
});

// F-57: beforeAll can use `request` (only page and context are rejected).
let status = 0;
test.describe('beforeAll with request', () => {
  test.beforeAll(async ({ request }) => { status = (await request.get('/')).status(); });
  test('request worked in beforeAll', () => { expect(status).toBe(200); });
});
