import { test } from '@playwright/test';
test('title tag @smoke', () => {});
test('option tag', { tag: '@smoke' }, () => {});
test.describe('group', { tag: ['@regression', '@slow'] }, () => {
  test('in group', () => {});
});
test('untagged', () => {});
test.describe('serial group', () => {
  test.describe.configure({ mode: 'serial' });
  test('s1', () => {});
  test('s2', () => { throw new Error('boom'); });
  test('s3', () => {});
});
