// Specs that must fail to load or fail in a specific way; each is run on its own.
import { spawnSync } from 'node:child_process';

const cases = [
  ['neg/worker-request.spec.ts', 'cannot depend on a test fixture "request"'],
  ['neg/device-describe.spec.ts', 'Cannot use({ defaultBrowserType }) in a describe group'],
  ['neg/use-in-test.spec.ts', 'did not expect test.use() to be called here'],
  ['neg/unknown-fixture.spec.ts', 'Test has unknown parameter "swContext"'],
];
let failed = 0;
for (const [spec, expected] of cases) {
  const r = spawnSync('npx', ['playwright', 'test', '-c', 'neg.config.ts', spec], { cwd: import.meta.dirname, encoding: 'utf8' });
  const ok = r.status !== 0 && (r.stdout + r.stderr).includes(expected);
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${spec} fails with: ${expected}`);
  if (!ok) failed++;
}
const r = spawnSync('npx', ['playwright', 'test', '-c', 'neg.config.ts', 'neg/req-state.spec.ts'], { cwd: import.meta.dirname, encoding: 'utf8' });
console.log(`${r.status === 0 ? 'ok  ' : 'FAIL'} neg/req-state.spec.ts passes`);
if (r.status !== 0) failed++;
// F-49: conditional retries (1.66). The crash-like error gets 3 retries, a plain error only 1.
const p7 = spawnSync('npx', ['playwright', 'test', '-c', 'p7.config.ts'], { cwd: import.meta.dirname, encoding: 'utf8' });
const p7out = p7.stdout + p7.stderr;
const p7ok = p7.status !== 0 && p7out.includes('RESULT retry=3') && p7out.includes('RESULT plain retry=1') && !p7out.includes('RESULT plain retry=2');
console.log(`${p7ok ? 'ok  ' : 'FAIL'} p7/new-apis.spec.ts: retries follow the matching rule`);
if (!p7ok) failed++;
process.exit(failed ? 1 : 0);
