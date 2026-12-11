# Maintainer checks

Not part of any skill. Nothing in a `SKILL.md` or guide links here, and `check:packaging` enforces that. Skill users never run or install its dependencies. A root install (`npx skills add testdino-hq/playwright-skill`) still copies this folder, because the installer has no ignore mechanism; the files are inert there.

Finding ids (F-nn) and the implementation plan live on the [`audit/2026-12`](https://github.com/testdino-hq/playwright-skill/tree/audit/2026-12) branch, not on `main`.

```bash
cd tools && npm ci
npm run check:content    # dead links, prose paths to missing files, Golden Rules sync
npm run check:snippets   # type-check TypeScript blocks in the guides
npm run check:packaging  # frontmatter, discovery, installs, updates (uses the real `skills` CLI)
```

Dependencies are exact-pinned. `@playwright/test` is used for its types only; no browsers are installed.

## Snippet check: coverage and limits

**Coverage.**
- **Checked:** every ```` ```ts ```` and ```` ```typescript ```` block in the shipped markdown, against `@playwright/test` and `@types/node` types at the pinned versions.
- **Excerpt context:** blocks without imports get the usual `@playwright/test` imports, plus `page`, `context`, `browser`, `request`, `testInfo` and `baseURL` in scope.

**Explicit exclusions.**
- **Where:** blocks that are not meant to compile are listed in `verify/snippets-exclusions.json`, keyed by file and content hash.
- **Categories:**
  - `fragment`: an excerpt, or several files in one block;
  - `intentional-bad`: a BAD example or a BAD/GOOD pair;
  - `other-language`: Cypress, JSON or JSX;
  - `defect`: a known error; the reason starts with its finding id.
- **Editing a block:** changing a block changes its hash, so the old entry is reported as stale. Either the block now compiles, or it must be classified again.
- **Upgrading dependencies:** an excluded block that starts compiling is reported as unneeded, so its entry gets removed.

**Limits.**
- **Not checked at all:**
  - JavaScript blocks;
  - code that only exists in prose;
  - runtime behaviour (passing type checks says nothing about waits, races or flakiness).
- **Imports outside Playwright and Node** (the reader's page objects, `@axe-core/playwright`, Vue, and so on) are typed `any`, so their APIs are not checked. TypeScript errors 2709 and 2347 come only from that wildcard and are ignored.
- **Type-checking is loose** (`strict: false`), so errors that appear only under `strict` are not reported.
