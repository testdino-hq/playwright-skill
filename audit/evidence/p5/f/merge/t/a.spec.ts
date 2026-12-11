import { test } from '@playwright/test';
for (const i of [1,2,3,4]) test('t'+i, () => {});
