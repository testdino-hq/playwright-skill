#!/bin/sh
# F-73: JSX parses in .js/.jsx/.tsx test files but not in .ts. Expected:
# a.spec.js, b.spec.jsx, d.spec.tsx -> "Cannot find module/package react" (parsed fine; React not installed)
# c.spec.ts -> SyntaxError: Unexpected token
cd "$(dirname "$0")"
for f in a.spec.js b.spec.jsx c.spec.ts d.spec.tsx; do
  printf "export default { testDir: '.', testMatch: '$f' };\n" > pw.config.js
  echo "$f: $(npx playwright test -c pw.config.js 2>&1 | grep -E 'SyntaxError|Cannot find (module|package)' | head -1)"
done
rm -f pw.config.js
