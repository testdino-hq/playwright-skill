// Runs eval agents: node run.mjs <config A|B|C> <taskId...>  (env PORT_BASE, MODEL)
import { spawn, spawnSync } from 'node:child_process';
import { cpSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';

const here = import.meta.dirname;
const [config, ...ids] = process.argv.slice(2);
const tasks = JSON.parse(readFileSync(path.join(here, 'tasks.json'), 'utf8'));
const model = process.env.MODEL || 'sonnet';
const portBase = Number(process.env.PORT_BASE || 4410);
mkdirSync(path.join(here, 'runs'), { recursive: true });

const SUFFIX = '\n\nThe app under test is served by app/server.cjs, and playwright.config.ts starts it. Run your tests with npx playwright test to check they pass before you finish.';

function runOne(task, i) {
  const dir = path.join(here, 'runs', `${config}-${task.id}`);
  spawnSync(path.join(here, 'mkproj.sh'), [dir, task.id]);
  if (config !== 'A') cpSync(path.join(here, `skill-${config}`), path.join(dir, '.claude/skills/playwright-skill'), { recursive: true });
  const args = ['-p', task.prompt + SUFFIX, '--model', model, '--setting-sources', 'project', '--strict-mcp-config',
    '--output-format', 'stream-json', '--verbose', '--no-session-persistence', '--permission-mode', 'acceptEdits',
    '--max-budget-usd', '3',
    '--allowedTools', 'Read', 'Write', 'Edit', 'Glob', 'Grep', 'Skill',
    'Bash(npx playwright *)', 'Bash(npx tsc *)', 'Bash(ls *)', 'Bash(cat *)', 'Bash(mkdir *)', 'Bash(node *)'];
  return new Promise((resolve) => {
    const started = Date.now();
    const child = spawn('claude', args, { cwd: dir, env: { ...process.env, APP_PORT: String(portBase + i) } });
    let out = '';
    child.stdout.on('data', (c) => (out += c));
    child.stderr.on('data', (c) => (out += c));
    const timer = setTimeout(() => child.kill('SIGTERM'), 20 * 60_000);
    child.on('close', (code) => {
      clearTimeout(timer);
      writeFileSync(path.join(here, 'runs', `${config}-${task.id}.jsonl`), out);
      console.log(`${config}-${task.id} exit=${code} ${Math.round((Date.now() - started) / 1000)}s`);
      resolve();
    });
  });
}

const selected = ids.length ? tasks.filter((t) => ids.includes(t.id)) : tasks;
const limit = Number(process.env.CONCURRENCY || 4);
let next = 0;
await Promise.all(Array.from({ length: limit }, async (_, slot) => {
  while (next < selected.length) { const i = next++; await runOne(selected[i], slot); }
}));
