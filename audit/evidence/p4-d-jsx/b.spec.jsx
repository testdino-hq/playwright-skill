const { test } = require('@playwright/test');
test('jsx', () => { const el = () => <div />; void el; });
