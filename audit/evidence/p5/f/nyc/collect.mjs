import { chromium } from '/tmp/p4-harness/audit/evidence/node_modules/playwright/index.mjs';
import fs from 'node:fs'; import crypto from 'node:crypto';
const browser = await chromium.launch(); const page = await browser.newPage();
await page.coverage.startJSCoverage({ resetOnNavigation: false });
await page.route('http://localhost/app.js', (r) => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync('app.js', 'utf8') }));
await page.route('http://localhost/', (r) => r.fulfill({ contentType: 'text/html', body: '<script src="/app.js"></script>' }));
await page.goto('http://localhost/');
const coverage = await page.coverage.stopJSCoverage();
const appCoverage = coverage.filter((e) => e.url.includes('localhost') && !e.url.includes('node_modules'));
fs.mkdirSync('.nyc_output', { recursive: true });
// Exactly what ci/test-coverage.md Step 1 writes
fs.writeFileSync(`.nyc_output/coverage-${crypto.randomUUID()}.json`, JSON.stringify({
  result: appCoverage.map((entry) => ({ scriptId: '0', url: entry.url, functions: entry.functions || [] })),
}));
console.log('entries', appCoverage.length, appCoverage.map((e) => e.url));
await browser.close();
