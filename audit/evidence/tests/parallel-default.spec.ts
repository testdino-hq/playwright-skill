import { test, expect } from '@playwright/test';

// core/test-organization.md:14 claims tests run in parallel by default.
// Without fullyParallel, tests in one file share a worker and run in order.
const seen: number[] = [];
test('pd-1', async ({}, testInfo) => { seen.push(testInfo.workerIndex); });
test('pd-2 runs after pd-1 in the same worker', async ({}, testInfo) => {
  expect(seen).toEqual([testInfo.workerIndex]);
});
