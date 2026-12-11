// Scores one finished eval project: node score.mjs <projectDir> <taskId>
import { spawnSync } from 'node:child_process';
import { cpSync, readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import path from 'node:path';

const here = import.meta.dirname;
const [dir, taskId] = process.argv.slice(2);
const task = JSON.parse(readFileSync(path.join(here, 'tasks.json'), 'utf8')).find((t) => t.id === taskId);
const port = process.env.SCORE_PORT || '4500';
cpSync(path.join(here, 'app'), path.join(dir, 'app'), { recursive: true, force: true });

const run = (cmd, args, env = {}) => spawnSync(cmd, args, { cwd: dir, encoding: 'utf8', env: { ...process.env, ...env }, timeout: 300_000 });

function tsFiles(d) {
  return readdirSync(d).flatMap((f) => {
    const p = path.join(d, f);
    if (['node_modules', 'app', '.claude', 'test-results', 'playwright-report', '.auth'].includes(f)) return [];
    if (statSync(p).isDirectory()) return tsFiles(p);
    return /\.(ts|js|mjs)$/.test(f) && f !== 'playwright.config.ts' ? [p] : [];
  });
}

function playwright(env, extra) {
  const r = run('npx', ['playwright', 'test', '--retries=0', '--reporter=json', ...extra], { APP_PORT: port, ...env });
  let stats = null;
  try { stats = JSON.parse(r.stdout).stats; } catch {}
  return { status: r.status, stats, tail: (r.stdout + r.stderr).slice(-600) };
}

const tsc = run('node', [path.join(here, 'deps/node_modules/typescript/bin/tsc'), '-p', '.']);
const correct = playwright({}, ['--repeat-each=10', '--workers=4']);
const passes = correct.status === 0 && (correct.stats?.expected ?? 0) > 0;
const bad = playwright({ BROKEN: task.broken }, []);
const catches = passes && bad.status !== 0 && (bad.stats?.unexpected ?? 0) > 0;

const files = tsFiles(dir);
const lint = spawnSync('npx', ['eslint', '-c', path.join(here, 'scorer/eslint.config.mjs'), '-f', 'json', ...files.map((f) => path.relative(dir, f))],
  { cwd: dir, encoding: 'utf8', env: { ...process.env, PATH: `${path.join(here, 'scorer/node_modules/.bin')}:${process.env.PATH}` } });
let lintCount = null, lintRules = {};
try {
  for (const f of JSON.parse(lint.stdout)) for (const m of f.messages) { lintRules[m.ruleId ?? 'parse'] = (lintRules[m.ruleId ?? 'parse'] ?? 0) + 1; }
  lintCount = Object.values(lintRules).reduce((a, b) => a + b, 0);
} catch {}

const src = files.map((f) => readFileSync(f, 'utf8')).join('\n');
const lines = src.split('\n');
const afterActionWaits = lines.filter((l, i) =>
  /^\s*(const \w+ = )?await page\.waitFor(Event|Response|Request)\(/.test(l) &&
  lines.slice(Math.max(0, i - 2), i).some((p) => /await .*\.(click|fill|press|check|goto|selectOption|dispatchEvent)\(/.test(p))).length;
const antiPatterns = {
  waitForTimeout: (src.match(/waitForTimeout\(/g) || []).length,
  // One-shot DOM reads asserted without retry: expect(await el.isVisible()) or const n = await el.count().
  oneShotRead: (src.match(/(expect\(\s*await\s|=\s*await\s)[^;]*\.(isVisible|isHidden|isEnabled|isDisabled|isChecked|isEditable|textContent|innerText|innerHTML|inputValue|getAttribute|count|allTextContents|allInnerTexts)\(/g) || []).length,
  networkidle: (src.match(/networkidle/g) || []).length,
  afterActionWait: afterActionWaits,
  force: (src.match(/force:\s*true/g) || []).length,
};

console.log(JSON.stringify({
  task: taskId, compiles: tsc.status === 0, passes, catches,
  correct: correct.stats, broken: bad.stats, lint: lintCount, lintRules, antiPatterns,
  antiPatternTotal: Object.values(antiPatterns).reduce((a, b) => a + b, 0), files: files.map((f) => path.relative(dir, f)),
  tscOut: tsc.status === 0 ? undefined : (tsc.stdout + tsc.stderr).slice(0, 400),
  correctTail: passes ? undefined : correct.tail,
}));
