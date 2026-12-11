import { chromium } from '/tmp/p4-harness/audit/evidence/node_modules/playwright/index.mjs';
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
import v8toIstanbul from 'v8-to-istanbul';
const coverageDir = path.resolve(process.cwd(), '.nyc_output');
const browser = await chromium.launch(); const page = await browser.newPage();
await page.coverage.startJSCoverage({ resetOnNavigation: false });
await page.route('http://localhost/app.js', (r) => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync('app.js', 'utf8') }));
await page.route('http://localhost/', (r) => r.fulfill({ contentType: 'text/html', body: '<script src="/app.js"></script>' }));
await page.goto('http://localhost/');
const coverage = await page.coverage.stopJSCoverage();
const appCoverage = coverage.filter((e) => e.url.includes('localhost') && !e.url.includes('node_modules'));
// --- guide code below ---
fs.mkdirSync(coverageDir, { recursive: true });
const istanbul = {};
for (const entry of appCoverage) {
  // Map the served URL back to a file path so reports point at your sources
  const filePath = path.join(process.cwd(), new URL(entry.url).pathname);
  const converter = v8toIstanbul(filePath, 0, { source: entry.source });
  await converter.load();
  converter.applyCoverage(entry.functions);
  Object.assign(istanbul, converter.toIstanbul());
}
fs.writeFileSync(path.join(coverageDir, `coverage-${crypto.randomUUID()}.json`), JSON.stringify(istanbul));
await browser.close();
