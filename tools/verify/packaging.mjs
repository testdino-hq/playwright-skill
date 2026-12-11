// Packaging regression checks (audit F-00): frontmatter validity, skill discovery,
// fresh installs, per-pack installs, and updates for both existing user groups.
// Runs the real `skills` CLI against a throwaway git remote built from the working tree.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { parse } from 'yaml';

const ROOT = path.resolve(import.meta.dirname, '../..');
const SKILLS_BIN = path.resolve(import.meta.dirname, '../node_modules/.bin/skills');

const ROOT_SKILL = 'playwright-skill';
const PACKS = {
  core: 'playwright-core',
  ci: 'playwright-ci',
  pom: 'playwright-pom',
  qa: 'playwright-qa',
  frontend: 'playwright-frontend',
  migration: 'playwright-migration',
  'playwright-cli': 'playwright-cli',
};
// Users who installed while the root SKILL.md was valid got the root skill;
// users who installed while it was invalid YAML got the seven packs.
const PRE_OCTOBER = 'd4f1e335825825da6a524fd29e172304947afaf9';
const SINCE_OCTOBER = '301af1e4f068147251832e9c8c85935c1a23d46a';

const failures = [];
const check = (label, ok, detail = '') => {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${ok || !detail ? '' : `\n     ${detail}`}`);
  if (!ok) failures.push(label);
};
const sameList = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort());

const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
const skills = (cwd, ...args) =>
  execFileSync(SKILLS_BIN, args, {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, DO_NOT_TRACK: '1', DISABLE_TELEMETRY: '1' },
  });

function frontmatter(file) {
  const match = fs.readFileSync(file, 'utf8').match(/^---\n([\s\S]*?)\n---/);
  if (!match) throw new Error('no frontmatter block');
  return parse(match[1]);
}

// 1. Every SKILL.md parses as YAML and keeps its public name.
for (const [dir, name] of [['.', ROOT_SKILL], ...Object.entries(PACKS)]) {
  const file = path.join(ROOT, dir, 'SKILL.md');
  try {
    const data = frontmatter(file);
    check(`${dir}/SKILL.md frontmatter is valid YAML with name "${name}"`,
      data.name === name && typeof data.description === 'string' && data.description.length > 0,
      `got name=${JSON.stringify(data.name)}`);
    check(`${dir}/SKILL.md is not hidden from discovery`, data.metadata?.internal !== true);
  } catch (e) {
    check(`${dir}/SKILL.md frontmatter is valid YAML`, false, e.message.split('\n')[0]);
  }
}

// 2. Maintainer files never enter agent context: no guide or SKILL.md points at them,
//    and no dependency folders are committed.
const tracked = git(ROOT, 'ls-files').split('\n');
const shipped = tracked.filter((f) => f.endsWith('.md') && !/^(audit|tools)\//.test(f));
const leaks = shipped.filter((f) =>
  /\]\((\.\.\/|\.\/)*(audit|tools)\//.test(fs.readFileSync(path.join(ROOT, f), 'utf8')));
check('no skill content links to audit/ or tools/', leaks.length === 0, leaks.join(', '));
check('no node_modules committed', !tracked.some((f) => f.includes('node_modules/')));

// 3. Real installs from a throwaway remote.
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-skill-packaging-'));
try {
  const scratch = path.join(tmp, 'scratch');
  git(tmp, 'clone', '--quiet', '--no-hardlinks', ROOT, scratch);
  for (const sha of [PRE_OCTOBER, SINCE_OCTOBER]) {
    try { git(scratch, 'cat-file', '-e', `${sha}^{commit}`); } catch {
      throw new Error(`commit ${sha} missing; run with full history (fetch-depth: 0)`);
    }
  }
  // Overlay the working tree so uncommitted changes are what gets tested.
  const files = git(ROOT, 'ls-files', '-co', '--exclude-standard').split('\n').filter(Boolean);
  for (const f of files) {
    const src = path.join(ROOT, f);
    if (!fs.existsSync(src)) continue;
    fs.mkdirSync(path.dirname(path.join(scratch, f)), { recursive: true });
    fs.copyFileSync(src, path.join(scratch, f));
  }
  // Remove anything deleted from the working tree, whether staged or not.
  const present = new Set(files.filter((f) => fs.existsSync(path.join(ROOT, f))));
  for (const f of git(scratch, 'ls-files').split('\n').filter(Boolean)) {
    if (!present.has(f)) fs.rmSync(path.join(scratch, f), { force: true });
  }
  git(scratch, 'add', '-A');
  git(scratch, '-c', 'user.name=check', '-c', 'user.email=check@local', 'commit', '--quiet', '--allow-empty', '-m', 'working tree');
  const CURRENT = git(scratch, 'rev-parse', 'HEAD');

  const remote = path.join(tmp, 'remote.git');
  git(tmp, 'init', '--quiet', '--bare', remote);
  git(remote, 'symbolic-ref', 'HEAD', 'refs/heads/main');
  const URL = `file://${remote}`;
  const publish = (sha) => git(scratch, 'push', '--quiet', '--force', remote, `${sha}:refs/heads/main`);

  const project = (label) => {
    const dir = path.join(tmp, 'projects', label);
    fs.mkdirSync(dir, { recursive: true });
    git(dir, 'init', '--quiet');
    return dir;
  };
  const add = (dir, ...args) => {
    skills(dir, 'add', ...args, '-a', 'claude-code', '-y', '--no-gitignore', '--copy');
    return installed(dir);
  };
  const installed = (dir) => {
    const d = path.join(dir, '.claude', 'skills');
    return fs.existsSync(d) ? fs.readdirSync(d) : [];
  };
  const lockCommit = (dir, name) =>
    JSON.parse(fs.readFileSync(path.join(dir, 'skills-lock.json'), 'utf8')).skills[name]?.commit;
  const read = (dir, skill, file) => fs.readFileSync(path.join(dir, '.claude', 'skills', skill, file), 'utf8');
  // Each scenario runs even if an earlier one throws, so a broken SKILL.md still exercises the update paths.
  const scenario = (label, fn) => {
    try { fn(); } catch (e) {
      check(`${label} ran`, false, (e.stderr?.toString() || e.message).split('\n').slice(0, 3).join(' | '));
    }
  };

  // Fresh default install: the root skill, containing every pack.
  scenario('fresh default install', () => {
    publish(CURRENT);
    const fresh = project('fresh-default');
    check('fresh default install = [playwright-skill]', sameList(add(fresh, URL), [ROOT_SKILL]), installed(fresh).join(','));
    for (const dir of Object.keys(PACKS)) {
      check(`fresh default install contains ${dir}/SKILL.md`,
        fs.existsSync(path.join(fresh, '.claude', 'skills', ROOT_SKILL, dir, 'SKILL.md')));
    }
    // Audit records live on the audit/2026-12 branch and must never ship.
    check('fresh default install ships no audit/',
      !fs.existsSync(path.join(fresh, '.claude', 'skills', ROOT_SKILL, 'audit')));

  });

  // Explicit root install.
  scenario('explicit root install', () => {
    publish(CURRENT);
    const root = project('explicit-root');
    check('explicit --skill playwright-skill installs the root skill',
      sameList(add(root, URL, '--skill', ROOT_SKILL), [ROOT_SKILL]), installed(root).join(','));
  });

  // Individual packs via the public subpath form (owner/repo/<pack>), exercised as a local subfolder.
  for (const [dir, name] of Object.entries(PACKS)) scenario(`pack install ${dir}/`, () => {
    const p = project(`pack-${dir}`);
    const got = add(p, path.join(scratch, dir));
    check(`pack install ${dir}/ = [${name}]`, sameList(got, [name]), got.join(','));
    const contents = fs.readdirSync(path.join(p, '.claude', 'skills', name));
    check(`pack install ${dir}/ ships no audit/ or tools/`, !contents.includes('audit') && !contents.includes('tools'));
  });
  scenario('pack install by name', () => {
    publish(CURRENT);
    const byName = project('pack-by-name');
    check('--skill playwright-core installs only that pack',
      sameList(add(byName, URL, '--skill', 'playwright-core'), ['playwright-core']), installed(byName).join(','));
  });

  // Existing user group 1: installed the root skill before October; must update.
  scenario('pre-October root user update', () => {
    const p1 = project('existing-root-user');
    publish(PRE_OCTOBER);
    check('pre-October install = [playwright-skill]', sameList(add(p1, URL), [ROOT_SKILL]), installed(p1).join(','));
    publish(CURRENT);
    skills(p1, 'update', '-p', '-y');
    check('pre-October root user updates to the current commit', lockCommit(p1, ROOT_SKILL) === CURRENT,
      `lock commit ${lockCommit(p1, ROOT_SKILL)}`);
    check('pre-October root user receives the current SKILL.md',
      read(p1, ROOT_SKILL, 'SKILL.md') === fs.readFileSync(path.join(scratch, 'SKILL.md'), 'utf8'));
  });

  // Existing user group 2: installed the seven packs since October; must keep updating.
  scenario('since-October pack user update', () => {
    const p2 = project('existing-pack-user');
    publish(SINCE_OCTOBER);
    check('since-October install = seven packs', sameList(add(p2, URL), Object.values(PACKS)), installed(p2).join(','));
    fs.appendFileSync(path.join(scratch, 'core', 'SKILL.md'), '\n<!-- packaging-probe -->\n');
    git(scratch, '-c', 'user.name=check', '-c', 'user.email=check@local', 'commit', '--quiet', '-am', 'probe');
    publish(git(scratch, 'rev-parse', 'HEAD'));
    skills(p2, 'update', '-p', '-y');
    check('since-October pack user still has the seven packs', sameList(installed(p2), Object.values(PACKS)), installed(p2).join(','));
    check('since-October pack user receives pack content changes',
      read(p2, 'playwright-core', 'SKILL.md').includes('packaging-probe'));
  });
} catch (e) {
  check('install setup ran', false, (e.stderr?.toString() || e.message).split('\n').slice(0, 5).join(' | '));
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}

console.log(failures.length ? `\n${failures.length} check(s) failed` : '\nall packaging checks passed');
process.exit(failures.length ? 1 : 0);
