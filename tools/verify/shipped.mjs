import { execFileSync } from 'node:child_process';

// Markdown that ships in a skill: everything tracked or new, except maintainer folders.
export const shippedMarkdown = (root) =>
  execFileSync('git', ['ls-files', '-co', '--exclude-standard', '*.md'], { cwd: root, encoding: 'utf8' })
    .split('\n')
    .filter((f) => f && !/^(audit|tools)\//.test(f));
