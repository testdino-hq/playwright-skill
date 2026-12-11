import { test } from '@playwright/test';
test('jsx', () => { const el = () => <div />; void el; });
