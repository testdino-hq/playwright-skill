// Type-checks every ```ts / ```typescript block in the shipped guides against the pinned
// @playwright/test types. Blocks that are not meant to compile are listed explicitly in
// snippets-exclusions.json, keyed by file and content hash, with a category and reason.
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import ts from 'typescript';
import { shippedMarkdown } from './shipped.mjs';

const ROOT = path.resolve(import.meta.dirname, '../..');
const EXCLUSIONS_FILE = path.join(import.meta.dirname, 'snippets-exclusions.json');
const CATEGORIES = new Set(['fragment', 'intentional-bad', 'other-language', 'defect']);
const exclusions = JSON.parse(fs.readFileSync(EXCLUSIONS_FILE, 'utf8'));

const prelude = (code) => `import { ${/\b(const|let|var)\s+test\b/.test(code) ? '' : 'test, '}test as base, expect, devices, chromium, firefox, webkit, defineConfig } from '@playwright/test';
import type { Page, BrowserContext, Browser, APIRequestContext, Locator, TestInfo, Route, Request, Response } from '@playwright/test';
`;
// Blocks without imports are excerpts: they get the usual imports plus the objects a test
// body has in scope, declared in an outer scope so the snippet may shadow them.
const SCOPE = `declare const page: Page, context: BrowserContext, browser: Browser, request: APIRequestContext, testInfo: TestInfo, baseURL: string;
`;
const prepare = (code) => {
  if (/^\s*import\s/m.test(code)) return `${code}\nexport {};\n`;
  if (/^\s*export\s/m.test(code)) return `${prelude(code)}${SCOPE}${code}\n`;
  return `${prelude(code)}${SCOPE}export {};\nasync function __snippet() {\n${code}\n}\n`;
};

const blocks = [];
for (const file of shippedMarkdown(ROOT)) {
  const text = fs.readFileSync(path.join(ROOT, file), 'utf8');
  // Fences may be indented inside a list item; the indent is removed before compiling.
  for (const m of text.matchAll(/^( *)```(?:ts|typescript)\s*\n([\s\S]*?)^\1```/gm)) {
    const indent = m[1].length;
    const code = indent ? m[2].split('\n').map((l) => l.slice(Math.min(indent, l.search(/\S|$/)))).join('\n') : m[2];
    blocks.push({
      file,
      line: text.slice(0, m.index).split('\n').length,
      hash: crypto.createHash('sha256').update(code).digest('hex').slice(0, 12),
      source: prepare(code),
    });
  }
}

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'pw-skill-snippets-'));
const names = blocks.map((b, i) => {
  const name = path.join(dir, `s${i}.ts`);
  fs.writeFileSync(name, b.source);
  return name;
});
// Imports of the reader's own files or third-party packages resolve to `any`; only
// Playwright and Node APIs are checked.
fs.writeFileSync(path.join(dir, 'ambient.d.ts'), "declare module '*';\n");
const program = ts.createProgram([...names, path.join(dir, 'ambient.d.ts')], {
  strict: false,
  noEmit: true,
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  skipLibCheck: true,
  types: ['node'],
  typeRoots: [path.join(import.meta.dirname, '../node_modules/@types')],
  baseUrl: path.join(import.meta.dirname, '..'),
  paths: { '@playwright/test': [path.join(import.meta.dirname, '../node_modules/@playwright/test')] },
});
const errorsByFile = new Map();
// Errors with no file come from the compiler setup itself (e.g. unresolved types) and invalidate the run.
const setupErrors = [];
// 2709 and 2347 only arise because unresolved imports are typed `any` by the wildcard module.
const WILDCARD_ARTIFACTS = new Set([2709, 2347]);
for (const d of ts.getPreEmitDiagnostics(program)) {
  if (!d.file) { setupErrors.push(`TS${d.code}: ${ts.flattenDiagnosticMessageText(d.messageText, ' ')}`); continue; }
  if (WILDCARD_ARTIFACTS.has(d.code)) continue;
  const list = errorsByFile.get(d.file.fileName) ?? [];
  list.push(ts.flattenDiagnosticMessageText(d.messageText, ' '));
  errorsByFile.set(d.file.fileName, list);
}
fs.rmSync(dir, { recursive: true, force: true });

const key = (b) => `${b.file}#${b.hash}`;
const failing = blocks.filter((_, i) => errorsByFile.has(names[i]));
const unclassified = failing.filter((b) => !exclusions[key(b)]);
const live = new Set(blocks.map(key));
const stale = Object.keys(exclusions).filter((k) => !live.has(k));
// After a dependency bump an excluded block may start compiling; its entry should go.
const unneeded = blocks.filter((b, i) => exclusions[key(b)] && !errorsByFile.has(names[i])).map(key);
// A defect entry must name its finding, so it is removed when the finding is fixed.
const badCategory = Object.entries(exclusions).filter(([, v]) =>
  !CATEGORIES.has(v.category) || !v.reason || (v.category === 'defect' && !/^F-\d+:/.test(v.reason)));

const counts = { blocks: blocks.length, compile: blocks.length - failing.length, excluded: failing.length - unclassified.length };
for (const c of CATEGORIES) counts[c] = Object.values(exclusions).filter((v) => v.category === c).length;
console.log(`snippets: ${JSON.stringify(counts)}`);
for (const b of unclassified) {
  console.log(`FAIL ${b.file}:${b.line} (${b.hash})\n     ${errorsByFile.get(names[blocks.indexOf(b)]).slice(0, 2).join('\n     ')}`);
}
for (const k of stale) console.log(`STALE exclusion ${k} (block changed or removed; re-classify)`);
for (const k of unneeded) console.log(`UNNEEDED exclusion ${k} (block now compiles; remove the entry)`);
for (const e of setupErrors) console.log(`SETUP ${e}`);
for (const [k] of badCategory) console.log(`INVALID exclusion ${k} (category must be one of ${[...CATEGORIES].join(', ')} with a reason; defects start with a finding id)`);
const problems = setupErrors.length + unclassified.length + stale.length + unneeded.length + badCategory.length;
console.log(problems ? `\n${problems} snippet problem(s)` : '\nall snippets compile or are classified');
process.exit(problems ? 1 : 0);
