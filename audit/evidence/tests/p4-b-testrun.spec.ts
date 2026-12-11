import { test, expect } from '@playwright/test';
import { spawnSync } from 'node:child_process';

// F-14 (flaky-tests.md): reporter.preprocess() quarantines with testRun.fail(test, reason).
// The broken test counts as expected; a test that passes again fails the run.
test('testRun.fail: expected failure passes, unexpected pass fails the run', () => {
  const run = (g: string) => spawnSync('npx', ['playwright', 'test', '-c', 'p4-b-testrun/p4-b-testrun.config.ts', '-g', g],
    { cwd: process.cwd(), encoding: 'utf8' });
  expect(run('still broken$').status).toBe(0);
  const recovered = run('recovered$');
  expect(recovered.status).toBe(1);
  expect(recovered.stdout).toMatch(/Expected to fail, but passed/);
});
