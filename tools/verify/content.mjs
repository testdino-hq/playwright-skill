// Content checks for the shipped guides: dead links, prose paths to files that don't exist,
// and the Golden Rules copy in core/SKILL.md drifting from the canonical root SKILL.md.
import fs from 'node:fs';
import path from 'node:path';
import { shippedMarkdown } from './shipped.mjs';

const ROOT = path.resolve(import.meta.dirname, '../..');
const problems = [];
const fail = (msg) => problems.push(msg);

const withoutCode = (text) => text.replace(/^```[\s\S]*?^```/gm, (m) => m.replace(/[^\n]/g, ' '));
const lineOf = (text, index) => text.slice(0, index).split('\n').length;

for (const file of shippedMarkdown(ROOT)) {
  const text = withoutCode(fs.readFileSync(path.join(ROOT, file), 'utf8'));
  const dir = path.dirname(path.join(ROOT, file));

  for (const m of text.matchAll(/\]\(([^)\s]+)\)/g)) {
    const target = m[1].split('#')[0];
    if (!target || /^[a-z]+:/i.test(target)) continue;
    if (!fs.existsSync(path.resolve(dir, decodeURI(target)))) fail(`${file}:${lineOf(text, m.index)} dead link ${m[1]}`);
  }

  // Bare `folder/file.md` mentions outside links: resolvable from the file, its pack, or the repo root.
  const pack = path.join(ROOT, file.split('/')[0]);
  for (const m of text.matchAll(/(?<![\w./(-])((?:[\w-]+\/)+[\w-]+\.md)\b/g)) {
    const p = m[1];
    if (![dir, pack, ROOT].some((base) => fs.existsSync(path.join(base, p)))) {
      fail(`${file}:${lineOf(text, m.index)} path ${p} does not exist`);
    }
  }
}

const goldenRules = (file) => {
  const text = fs.readFileSync(path.join(ROOT, file), 'utf8');
  return text.match(/^## Golden Rules\n([\s\S]*?)(?=^## )/m)?.[1].trim();
};
const canonical = goldenRules('SKILL.md');
if (!canonical) fail('SKILL.md has no Golden Rules section');
else if (goldenRules('core/SKILL.md') !== canonical) {
  fail('core/SKILL.md Golden Rules differ from SKILL.md (the root copy is canonical; copy it verbatim)');
}

for (const p of problems) console.log(`FAIL ${p}`);
console.log(problems.length ? `\n${problems.length} content problem(s)` : 'all content checks passed');
process.exit(problems.length ? 1 : 0);
