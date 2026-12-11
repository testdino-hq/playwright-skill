// Scores every run in runs/ and writes results.json plus a Markdown summary to stdout.
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';

const here = import.meta.dirname;
const tasks = JSON.parse(readFileSync(path.join(here, 'tasks.json'), 'utf8')).map((t) => t.id);
const configs = ['A', 'B', 'C'];
const rows = [];
for (const c of configs) for (const t of tasks) {
  const dir = path.join(here, 'runs', `${c}-${t}`);
  if (!existsSync(dir)) continue;
  const score = JSON.parse(spawnSync('node', [path.join(here, 'score.mjs'), dir, t], { encoding: 'utf8' }).stdout);
  const usage = JSON.parse(spawnSync('node', [path.join(here, 'usage.mjs'), `${dir}.jsonl`], { encoding: 'utf8' }).stdout);
  rows.push({ config: c, ...score, ...usage });
}
writeFileSync(path.join(here, 'results.json'), JSON.stringify(rows, null, 2));

const yn = (b) => (b ? '✓' : '✗');
console.log('| Task | ' + configs.map((c) => `${c}: compiles / passes / catches / lint / anti / skill`).join(' | ') + ' |');
console.log('|---|' + configs.map(() => '---').join('|') + '|');
for (const t of tasks) {
  console.log(`| ${t} | ` + configs.map((c) => {
    const r = rows.find((x) => x.config === c && x.task === t);
    return r ? `${yn(r.compiles)} ${yn(r.passes)} ${yn(r.catches)} ${r.lint ?? '?'} ${r.antiPatternTotal} ${r.skillCalls.length || r.guidesRead.length ? 'used' : '–'}` : 'missing';
  }).join(' | ') + ' |');
}
console.log('\n| Config | Compiles | Passes (10×) | Catches the bug | Lint issues | Anti-patterns | Used the skill | Input tokens (sum) | Output tokens (sum) | Cost USD (sum) | Turns (mean) |');
console.log('|---|---|---|---|---|---|---|---|---|---|---|');
for (const c of configs) {
  const rs = rows.filter((r) => r.config === c);
  const sum = (f) => rs.reduce((a, r) => a + (f(r) || 0), 0);
  console.log(`| ${c} | ${sum((r) => r.compiles)}/${rs.length} | ${sum((r) => r.passes)}/${rs.length} | ${sum((r) => r.catches)}/${rs.length} | ${sum((r) => r.lint)} | ${sum((r) => r.antiPatternTotal)} | ${rs.filter((r) => r.skillCalls.length || r.guidesRead.length).length}/${rs.length} | ${sum((r) => r.inputTokens).toLocaleString('en-US')} | ${sum((r) => r.outputTokens).toLocaleString('en-US')} | ${sum((r) => r.costUsd).toFixed(2)} | ${(sum((r) => r.turns) / rs.length).toFixed(1)} |`);
}
