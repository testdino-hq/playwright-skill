# Playwright Skill Audit — Verified Findings

- **Baseline:** commit `301af1e` (`main`). Line numbers refer to this commit and must be re-checked before each fix.
- **Date:** 2026-12-11.
- **Playwright verified against:** `@playwright/test@1.65.1` (the skill's stated target). `1.66.0` is `latest` on npm (released 2026-12-10).
- **Status:** findings are open until the [implementation plan](IMPLEMENTATION_PLAN.md) is approved. No guide has been modified.

---

## 1. Method and evidence legend

The first-pass audit used 10 parallel reviewers. This document re-checks that audit. Every finding below carries one evidence tag.

| Tag | Meaning |
|---|---|
| **RUN** | Reproduced at runtime against Playwright 1.65.1 in [`evidence/`](evidence/). The test asserts the audit's claim, so a passing test confirms it. |
| **TYPE** | Proven with `tsc` or the shipped `.d.ts` in `@playwright/test@1.65.1`. |
| **SRC** | Read in the published package source (`node_modules/playwright/lib`) or the official docs source (`microsoft/playwright/docs/src`, `vercel/next.js/docs`, `cypress-documentation`). |
| **REPO** | Read directly in this repository. |
| **REV** | Checked by a first-pass reviewer against official sources; not re-run in this pass. It must be re-verified in the fix workflow's *Verify* step. |
| **UNV** | Plausible but not verified. It is **not** eligible for a fix until verified. |

Each finding is classified as one of:
- **Requirement:** the code fails, hangs or does not compile otherwise.
- **Recommendation:** official guidance from the docs.
- **Opinion:** a house convention. These are legitimate, but must be labelled as such and must not contradict official guidance.

To reproduce the RUN and TYPE evidence:

```bash
cd audit/evidence && npm init -y && npm i -D @playwright/test@1.65.1 typescript@5
npx playwright install chromium
npx playwright test                                         # expect 26 passed + 1 flaky (the retry test fails on purpose, then passes in a new worker)
npx playwright test -c neg.config.ts neg/                   # 3 expected load errors + 1 inheritance check
npx tsc --noEmit --strict --module nodenext --moduleResolution nodenext --skipLibCheck typecheck.ts
```

---

## 2. Corrections to the first-pass audit (self-review)

Re-checking against the installer source and the packages refuted or reduced several first-pass claims. They are recorded here so they don't come back.

| First-pass claim | Outcome | Evidence |
|---|---|---|
| X1: "Two skills trigger for every Playwright task; installing every pack loads root and core" | **Rejected, for a different reason than first recorded.** Today the root is skipped entirely because its YAML is invalid (F-00), so the default install is the 7 subpacks and the root never loads. Overlap arises only if a user installs a root copy (pre-October, or by cloning) alongside subpacks. Low (F-48). | RUN: `skills@1.10.1 add --list` (supersedes the docs-only reasoning) |
| "JS twins are 35–45% of each guide" | **Corrected.** JS code is **18%** of repo bytes, and at most 28% in a single guide (`mobile-and-responsive.md`). The reviewers counted lines inside guide subsets. | REPO: measured by fenced-block language |
| P2: "Rename the `playwright-cli` pack" | **Deferred.** Renaming changes the installed folder name and breaks the public install path `npx skills add testdino-hq/playwright-skill/playwright-cli`. See F-47. | SRC: installer docs |
| P3: "Drop JS twins; merge guide pairs; split `error-index.md`" | **Deferred.** No measured benefit yet. Deleting or renaming guides breaks deep links and the public file layout. Revisit only with eval data (Phase 6). | — |
| H3: "Present `workers: 1` as the default" | **Reworded.** The official docs *recommend* `1` in CI and allow parallel runs on powerful self-hosted CI. The fix is to drop the repo's *anti-pattern* label, not to add a new absolute. | SRC: `docs/src/ci.md:51` |
| H2: "Remove the 4 browser-cache blocks" | **Reduced.** Fix the Golden Rule. Keep the cache blocks only as an explicitly optional trade-off citing the official caveat. | SRC: `docs/src/ci.md:1009` |
| C10: "Rewrite the Next.js loading-state pattern around `instant()`" | **Reduced.** `instant()` from `@next/playwright` is real but *experimental* and Cache-Components-only. Fix the false claim; mention `instant()` with those caveats. | SRC: `vercel/next.js` `docs/01-app/02-guides/testing/playwright.mdx:142,187` |
| api-testing:1607 "request fixture inherits config `storageState`" (was UNV) | **Confirmed.** | RUN: `neg/req-state.spec.ts` printed `cookie=sid=cfg` |

---

## 3. Findings

Columns:
- **Class:** Req = Requirement, Rec = Recommendation, Op = Opinion.
- **Verdict:** Keep / Update / Merge / Remove / Add / Defer.
- **Status:** Open = ready to fix once approved; Verify-first = REV or UNV evidence must be confirmed in the fix workflow; Deferred; Rejected.

### 3.0 Blocker found during Phase 1 install tests

**F-00 (Critical): the root `SKILL.md` frontmatter is invalid YAML.**

- **Cause:** the unquoted `description` contains `QA work: test case design…`, and the `: ` sequence makes it invalid.
- **Evidence:** both parsers reject it:
  - `yaml@2`: "Nested mappings are not allowed in compact mappings";
  - `js-yaml@4`: "bad indentation of a mapping entry (2:571)".
- **Since when:** broken since `178d1cb` (2026-10-12). `d4f1e33` and every earlier commit parse cleanly.

**Observed effect with the real installer (`skills@1.10.1`, RUN, against both GitHub and a local path):**
- The installer logs `[SKILLS_SKILL_SKIPPED] … YAML parse error`.
- `npx skills add testdino-hq/playwright-skill` installs the **7 subpacks**:
  - `playwright-ci`, `-core`, `-frontend`, `-migration`, `-cli`, `-pom`, `-qa`.
- Before 2026-10-12, a valid root shadowed the subpacks and the same command installed **1 skill** (`playwright-skill`), verified against `d4f1e33`.
- The root's "Newer APIs" table and Golden Rules therefore reach no skills-CLI user installing today.
- Any loader that parses this frontmatter with `yaml` or `js-yaml` would reject it too.

**Fix options (both verified with the real installer):**

| Option | Change | Default install | Explicit root install | Who it affects |
|---|---|---|---|---|
| **A** | Quote `description` | Changes from 7 subpacks to 1 root skill | Works | Pre-October users: matches what they have. Since-October users: new installs differ from what they have. |
| **B** | Quote `description` **and** add `metadata.internal: true` | Stays at 7 subpacks (unchanged since 2026-10-12) | Works via `--skill playwright-skill` | Root becomes valid for clone-style users and other loaders; CLI behaviour unchanged |

- **Installer copy rules** (SRC `list-state.mjs:2630-2634`): a root install copies everything except `.git`, `__pycache__`, `__pypackages__` and `metadata.json`.
- **Consequence for `audit/` and `tools/`:**
  - They are excluded from the 7-pack default install and from every per-pack install (verified: no `audit` path in the installed tree).
  - They are **included** in any root (`playwright-skill`) install.
  - No ignore mechanism exists.
- **Status:** **Resolved: Option A, commit `2f9348a`.** Option B was approved first, but verification showed it leaves the pre-October user group unable to update (below). The maintainer then chose Option A: restoring update compatibility for all existing users takes priority over keeping an install behaviour that was caused by a defect.
- **Regression checks:** `tools/verify/packaging.mjs` (`npm run check:packaging` in `tools/`) runs 48 checks:
  - frontmatter validity and public names for all 8 `SKILL.md` files;
  - no skill content links to `audit/` or `tools/`; no `node_modules` committed;
  - fresh default install, explicit root install, all 7 pack installs (the subpath form) and one by-name pack install;
  - pre-October root user update, and since-October pack user update with a content probe.

  Against the original `SKILL.md`, the frontmatter and fresh-install checks fail; against the fix, all pass.
- **Not yet verified:** the public GitHub path. The checks use a local git remote and local subfolders, which exercise the same discovery code. Re-run `npx skills add testdino-hq/playwright-skill --list` after merge.
- **Packaging limitation (documented, not worked around):** a root (`playwright-skill`) install copies `audit/` and `tools/` (without `node_modules`). They are inert: nothing in any `SKILL.md` or guide links to them, and the check enforces that. Excluding them would mean renaming public paths or misusing `__pycache__`, so this is **Deferred** by decision.

**Compatibility verification (RUN):**
- **Setup:** `skills@1.10.1`, against a local git remote whose `main` was moved through `d4f1e33` (pre-October), then `301af1e` (current), then the fix.
- **User groups:**
  - **P1:** installed before 2026-10-12, so has `playwright-skill`.
  - **P2:** installed since then, so has the 7 packs.

| Scenario | Today (`301af1e`) | Option A | Option B |
|---|---|---|---|
| P1 `skills update` | ✗ Root reported "deleted upstream", stuck at `d4f1e33`; `--prune` would delete it | ✓ Updated; later content changes also arrive | ✗ Same as today: "deleted upstream", stuck, `--prune` would delete it. A named `update playwright-skill` also fails |
| P2 `skills update` | ✓ | ✓ Up to date; a later change to `core/locators.md` arrived | ✓ Same as Option A |
| Fresh default install | 7 packs | **1 skill** (`playwright-skill`, the pre-October behaviour) | 7 packs |
| Explicit `--skill playwright-skill` | ✗ (root skipped) | ✓ | ✓ |
| Per-pack `--skill playwright-core` | ✓ | ✓ | ✓ |
| `audit/` files in the install | 0 | **13 in the default install** | 0 in the default install; 13 in an explicit root install |

**Exclusion probe (RUN):** a root install copied `node_modules/`, `dist/`, `build/`, `.next/`, `.github/`, `.tools/`, `audit/` and `tools/`. Only `__pycache__/`, `__pypackages__/` and `.git` were excluded. Keeping tooling out of root installs would mean misusing those names or restructuring public paths. **Deferred**, and the limitation is documented.

### 3.1 Critical: crash on load, guaranteed hang, or false green/red

| ID | File:line | Existing rule / code | Evidence | Class | Correction | Risk of fixing | Verdict | Status |
|---|---|---|---|---|---|---|---|---|
| F-01 | `core/file-operations.md:18-25` | `const download = await page.waitForEvent('download')` before the click; same for `filechooser` | RUN C1: times out after 2s. Official: "Start waiting for download before clicking. Note no await." | Req | `const p = page.waitForEvent('download'); await click; const d = await p;` | None. The file's own body (:292) already does this. | Update | Resolved `264e02c` |
| F-02 | `core/search-and-filter.md` (44 calls, e.g. :153; Tip 2 :1351); `forms-and-validation.md:575,626`; `drag-and-drop.md:183`; `debugging.md:729`; `error-index.md:66,1562`; `multi-context-and-popups.md:206`; `electron-testing.md:465,501`; `crud-testing.md:322` (dialog) | A wait or listener registered **after** the action that triggers the event | RUN C2: a response that already arrived is missed and the wait times out | Req | Create the promise before the action, or replace with a web-first assertion when the response itself isn't asserted | Medium. Each site needs individual review, because some post-action waits await a *later* event and are correct. No blind regex replace. | Update | Resolved `822b0bf` |
| F-03 | `core/flaky-tests.md:307` (+JS :373); `core/test-data-management.md:827` | Worker-scoped fixture `async ({ request }, use)` | RUN: `worker fixture "workerAccount" cannot depend on a test fixture "request"` | Req | `async ({ playwright }, use) => { const api = await playwright.request.newContext({ baseURL }); …; await api.dispose(); }` | None | Update | Resolved `da06608` |
| F-04 | `core/mobile-and-responsive.md:1031,1081,1105,1137,1167,1259` and `:1064-1072` | `test.use({ ...devices[...] })` inside `test.describe`, and inside a test body | RUN: "Cannot use({ defaultBrowserType }) in a describe group…"; "did not expect test.use() to be called here" | Req | Device presets go in a project or a top-level `test.use`; inside a `describe`, set only test-scoped fields. Delete the in-test block (it has no assertions). | None | Update / Remove | Resolved `09b4b92` |
| F-05 | `core/security-testing.md:55-63,79-80`; Decision Guide :583 | "If a dialog fires, the test will fail because it's unhandled"; `expect(innerHTML).not.toContain('onerror')` | RUN C5a: an unhandled `alert()` is auto-dismissed, so the test passes on a vulnerable app. RUN C5b: an escaped payload's `innerHTML` still contains `onerror`, so a secure app fails. | Req | Register a dialog listener before `goto` and assert it never fired; assert `locator('script, img, svg')` has count 0 and the text equals the payload | Low | Update | Resolved `432e927` |
| F-06 | `core/locators.md:781`; `playwright-cli/advanced-workflows.md:30,288` | `page.accessibility.snapshot()` | TYPE: property does not exist (removed in 1.57) | Req | `await page.locator('body').ariaSnapshot()` | None | Update | Resolved `beb51da` |

**Phase 2 notes:**
- **F-02:** 60 sites fixed, 6 kept with reasons (see the commit message). Fixing it surfaced two more defects:
  - `crud-testing.md`'s unsaved-changes test was a false green: the late listener never saw the auto-dismissed `beforeunload`.
  - It also asserted the message, which is empty for `beforeunload` (RUN).
- **F-04:** fixed by dropping `defaultBrowserType` inside describes, keeping the file structure (RUN: viewport, touch and UA still applied).
- **F-05:** the corrected recipe is verified against vulnerable, escaping and sanitizing pages: it fails on the first and passes on the other two (11/11 expected outcomes).
- **Review of #30 (2026-12-11):**
  - **F-05 limitation (`fa31eb1`):** a payload rendered raw in another sink by client-side code after load passes the recipe (RUN: `LIMITATION` test in `xss-recipe.spec.ts`). Widening the selectors can't fix this, because the check runs before the late render. The guide now scopes the claim to the sink it inspects.
  - **F-02 miss (`fa31eb1`):** `core/error-and-edge-cases.md:1127` attached the debug `page.on('request')` logger after `page.goto()`. A rescan for every listener type registered after an action now finds nothing.

### 3.2 High: wrong behaviour, misstated defaults, or contradicts official guidance

| ID | File:line | Existing rule / code | Evidence | Class | Correction | Risk | Verdict | Status |
|---|---|---|---|---|---|---|---|---|
| F-07 | `core/authentication.md:183-185` (decision table :1299,1316); `ci/SKILL.md:20`; `api-testing.md:1658` | `globalSetup` login is "the standard Playwright-recommended approach"; CI Golden Rule 7 | SRC `docs/src/auth.md:40`: a setup project is "the **recommended** approach". The repo's own `ci/global-setup-teardown.md:437` calls browser login in `globalSetup` an anti-pattern. | Rec | Lead with setup project + `dependencies`; keep `globalSetup` as a supported alternative with its trade-offs (no trace or fixtures). Do **not** call `globalSetup` wrong. | Medium. Large section; rewrite only the recommendation and ordering, keep the code. | Update | Resolved `046ddc3` (PR #32) |
| F-08 | `core/authentication.md:611-629` (+JS 656); `core/file-upload-download.md:972-987` | Standalone `request` creates a session, then `page` is expected to be logged in | RUN C7: page shows `cookie=none`; `page.request` shares cookies | Req | `page.request.post(...)` | None | Update | Resolved `d107521` (PR #32) |
| F-09 | `core/api-testing.md:1607` | "The built-in `request` fixture does not carry browser cookies or auth tokens… clean slate" | RUN `neg/req-state`: the fixture inherits configured `storageState` | Req | "Inherits `use` options including configured `storageState`; does not share live cookies with `page`" | None | Update | Resolved `086290b` (PR #32) |
| F-10 | `core/clock-and-time-mocking.md:9,29,101,108-123,386-418` | `install()` "freezes time"; `setFixedTime` stops timers; `resume()` required; `fastForward` "fires all pending timers" | RUN H4a/b/c: `setFixedTime` keeps timers running; time flows after `install`; `fastForward` fires a due interval at most once, while `runFor` fired 10/10 | Req | Correct the semantics; add a `pauseAt` + `runFor` pattern (0 mentions today); drop troubleshooting rows :413,:416,:418 | Low | Update / Add | Resolved `45d2949` (PR #32) |
| F-11 | `core/dynamic-test-selection.md:143` | "The default retry runs immediately, in the same worker" | RUN: retry ran in worker 2, pid 72844 vs 72841 | Req | Retries run in a fresh worker; `'isolated'` removes concurrency; 1.66 adds `'deferred'` | None | Update | Resolved `0960e3d` (PR #32) |
| F-12 | `core/test-organization.md:14,516,525,946` | "`fullyParallel: true` — tests run in parallel by default" | RUN: without `fullyParallel`, both tests in one file ran on worker 1, in order | Req | Files in parallel, tests within a file in order unless `fullyParallel` | None | Update | Resolved `db09332` (PR #32) |
| F-13 | `core/fixtures-and-hooks.md:12-13,914-937,1058` | `afterEach` "might NOT run if the test crashes"; fixture teardown "Guaranteed" | RUN: `afterEach ran retry=0 status=failed` | Req | Both run after failures; neither survives a worker crash. Keep "prefer fixtures" as **Opinion**, justified by co-location and laziness. | Low | Update | Resolved `0c20574, dc2e9ea` (PR #32) |
| F-14 | `core/flaky-tests.md:742` | `testRun` marks a test `fixed` or `failing` | TYPE `testReporter.d.ts:764-814`: `exclude`, `fail`, `fixme`, `skip`, `skipSharding`, `mode` | Req | `testRun.fail(test, reason)` | None | Update | Resolved `b48feb5` (PR #32) |
| F-15 | `core/accessibility.md:75` | `ariaSnapshot({ mode: 'summary' })` | TYPE: rejected; valid values are `'ai'` and `'default'` | Req | `mode: 'ai'` or drop | None | Update | Resolved `240e6cd` (PR #32) |
| F-16 | `SKILL.md:64`; `core/SKILL.md:29`; `README.md:95`; contradicted by `qa/test-review.md:61`, `core/network-mocking.md` (throughout), `when-to-mock.md:811` | Golden Rule 10: "Mock external services only — never mock your own app" | SRC `docs/src/mock.md:13-18`: the first official example mocks the app's own `*/**/api/v1/fruits`. The repo violates the rule in its own guides. | Op stated as Req | "Prefer mocking third-party services. Mock your own API to force states that are hard to reproduce (errors, empty, slow). Keep real-backend coverage for core flows." Align `when-to-mock.md:811`. | Medium. Touches the Golden Rule wording users rely on; keep the rule's number and spirit. | Update | Resolved `65b15ce` |
| F-17 | `ci/SKILL.md:15` | `traces: 'on-first-retry'` | TYPE: the option is `use.trace` | Req | `` `use: { trace: 'on-first-retry' }` `` | None | Update | Resolved `65b15ce` |
| F-18 | `ci/SKILL.md:17`; `ci/ci-github-actions.md:57,134,258,384,523` | Golden Rule "Cache browser binaries"; anti-pattern row "Installing browsers without caching" | SRC `docs/src/ci.md:1009`: "Caching browser binaries is not recommended" | Rec | Remove from Golden Rules and from the anti-pattern table; label the existing cache blocks "optional, officially not recommended because…" | Low | Update | Resolved `65b15ce` |
| F-19 | `ci/SKILL.md:16`; `ci/parallel-and-sharding.md:78,346` | "`--shard=N/M` splits tests evenly" | REV (`test-sharding-js.md`): splits by test only with `fullyParallel`, otherwise by file | Rec | State the `fullyParallel` condition | None | Update | Resolved `65b15ce` (verified: 6+2 tests split 6/2 by file, 4/4 with `fullyParallel`) |
| F-20 | `ci/parallel-and-sharding.md:357` (+:44,:93); `ci/ci-github-actions.md:557` | "`workers: 1` in CI 'to be safe'" listed as an anti-pattern | SRC `docs/src/ci.md:51`: "We recommend setting workers to '1' in CI…" | Rec | Remove the anti-pattern label; present `1` (official) and `'50%'` (opt-in for isolated suites) with context | Low | Update | Resolved `65b15ce` |
| F-21 | `ci/parallel-and-sharding.md:17`; `ci-github-actions.md:12`; `ci-gitlab.md:11`; `ci-other.md:11` | `merge-reports ./blob-report # merge to default HTML` | SRC `reportActions.js:52-56`: without `--reporter` or `-c` it uses `dot`/`list` | Req | Always pass `--reporter html` (or `-c`) | None | Update | Resolved `2946897` (PR #32) |
| F-22 | `core/when-to-mock.md:348,367,587,655` | `'**/{google-analytics,segment,hotjar,intercom}.{com,io}/**'` "blocks analytics" | RUN: the glob did not match `https://www.google-analytics.com/collect` | Req | Regex `/(google-analytics\|segment\|hotjar\|intercom\|mixpanel)\.(com\|io)/` (`network-mocking.md:490` already uses a regex correctly) | None | Update | Resolved `74dd759` (PR #32) |
| F-23 | `core/i18n-and-localization.md:437-444,465-468` | New York, 2025-03-15T14:00Z → "9:00 AM (EST)"; Los Angeles 03-10T07:00Z → "11 PM Mar 9" | RUN (Node Intl): 10:00 AM; 12:00 AM Mar 10 (US DST began 2025-03-09) | Req | Fix the expected values, or move the dates before 9 March | None | Update | Resolved `a040616` (PR #32) |
| F-24 | `frontend/examples.md:198-221` | Strip `data-testid` when `NODE_ENV === 'production'`, Babel `env.production`, Vite `mode === 'production'`; prose: keep IDs in staging/CI | SRC Next.js `errors/non-standard-node-env.mdx:25`: "`next build` creates a production build by default"; `reactRemoveProperties: true` removes `^data-test` | Req | Gate stripping on an explicit flag set only in the production deploy (e.g. `STRIP_TEST_IDS === 'true'`) | Low | Update | Resolved `fb196ec` (PR #32) |
| F-25 | `core/iframes-and-shadow-dom.md:95,116,494`; `core/locators.md:547,570` | `frameLocator(...).nth(2)`; anti-pattern row prefers `frameLocator` over `contentFrame()` | TYPE: `FrameLocator.first/last/nth` are `@deprecated` in favour of `locator.nth().contentFrame()` | Rec | Switch the examples; invert the anti-pattern row | None | Update | Resolved `525cec6, dc2e9ea` (PR #32) |
| F-26 | `core/network-mocking.md:1317`; `playwright-cli/request-mocking.md:369` | "Routes are evaluated in the order they were added" / old handler still fires | RUN H27: the last-registered matching route wins | Req | State the reverse order; introduce `route.fallback()` (0 mentions in the repo) | None | Update / Add | Resolved `17df15e` (PR #32) |
| F-27 | `core/nextjs.md:169-184,1012` | `page.route('**/api/dashboard/stats')` delays App Router streaming | SRC Next.js guide: route handlers only intercept browser requests and disable the HTTP cache in dev; App Router streaming fetches are server-side. `instant()` is experimental and Cache-Components-only (:187). | Req | State that `page.route` can't reach server fetches; show a client-fetch example; mention `instant()` with its caveats | Low | Update | Resolved `fb9c932` (PR #32) |
| F-28 | `playwright-cli/*` (≈10 recipes, e.g. `tracing-and-debugging.md:188-246`); `request-mocking.md:239` | `console.log` inside `run-code` listeners; `require('fs')` inside `run-code` | REV: `run-code` uses a `vm` sandbox without `require`; output never reaches the agent | Req | Use the built-ins (`console`, `requests`, `route --body`) | Low | Remove / Update | Resolved `318504b` (PR #33): reproduced on @playwright/cli 0.1.25; `run-code` has no `require`/`import` and its `console.log` never reaches the CLI. Recipes use the built-in `console`/`requests`/`route --body` |
| F-29 | `playwright-cli/core-commands.md:179`; `SKILL.md:84`; `advanced-workflows.md:247,425`; `tracing-and-debugging.md:10,45,465`; `device-emulation.md:89-252` | `upload e8 ./file`; `tracing-start` before `open`; top-level config keys | REV against 0.1.25 `--help` and README | Req | Match 0.1.25 syntax | Low | Update | Resolved `d91ac54` (PR #33): `upload` takes files only after a chooser opens; `tracing-start` needs an open browser; config keys belong under `browser.contextOptions` (top-level keys are silently ignored) |
| F-30 | `core/multi-context-and-popups.md:135` | `isVisible({ timeout: 3000 })` | RUN: returned `false` for an element appearing at 300 ms; TYPE: "@deprecated This option is ignored" | Req | `waitFor({ timeout })` | None | Update | Resolved `8139ee2, dc2e9ea` (PR #32) |
| F-31 | `core/vue.md:796-816` (+JS 849) | `addStyleTag` (disable animations) before `goto` | RUN: navigation discards the style | Req | Add after `goto`, or `reducedMotion`. Note: `toHaveScreenshot` already disables animations. | None | Update | Resolved `b0b642c` (PR #32) |
| F-32 | `core/browser-apis.md:543-555,584-595` | Mock `window.Notification` with `page.evaluate`, then `goto` | RUN: the mock is lost; `addInitScript` survives | Req | `addInitScript` | None | Update | Resolved `382e5c8` (PR #32) |
| F-33 | `core/angular.md:465-472` | `getByRole('option', { name: 'Admin' })` alongside "Administrator" | RUN: matches 2 elements, so actions fail in strict mode | Req | `exact: true` | None | Update | Resolved `ed7506d` (PR #32) |
| F-34 | `core/file-operations.md:212-218,660`; `drag-and-drop.md:543`; `file-upload-download.md:298` | `dispatchEvent('drop', { dataTransfer: { files: [...] } })` | RUN H14: throws | Req | `locator.drop({ files })` (1.60+, already used in sibling guides) | None | Update | Resolved `be4c131` (PR #32) |
| F-35 | `core/crud-testing.md` (shared "Wireless Keyboard" across tests); `:138-143` sort; `:309` row regex; `:322-329` dialog | Order-dependent data; `cell.nth(2)` sort check; `getByRole('row', { name: /^Wireless Keyboard$/ })` with `not.toBeVisible`; dialog listener after click | RUN: anchored row regex matches 0 rows, so the negative assertion always passes. REV: nth/sort logic. Breaks Golden Rule 4. | Req | Per-test seeded record; `toHaveText([...sorted])`; cell-level assertion; listener before the click | Medium. Whole-file pattern; change data setup once at the top. | Update | Resolved `d451c89` (PR #32) |
| F-36 | `core/flaky-tests.md:166-204` (+JS 233-252) | "FIX 2": `toHaveCount` after a click is flaky; "FIX 3": `toBeVisible` waits for stability | RUN: `toHaveCount` retries until items appear. REV (actionability): stability is an action check, not an assertion check. | Req | Remove FIX 2 and FIX 3 (or reword FIX 3: "actions already wait for stability") | None | Remove | Resolved `5ee752f` (PR #32) |
| F-37 | `core/common-pitfalls.md:1216-1268` | GOOD: `if (await alert.count() > 0)` dismiss | REPO: `addLocatorHandler` has 0 mentions; `count()` doesn't wait | Rec | Replace with `page.addLocatorHandler(...)`; add a short note in `flaky-tests.md` | Low | Update / Add | Resolved `1ce7f82` (PR #32) |

### 3.3 Medium

| ID | File:line | Issue | Evidence | Class | Correction | Verdict | Status |
|---|---|---|---|---|---|---|---|
| F-38 | `core/accessibility.md:56-61,99-104,131` | `expect(await ariaSnapshot()).toContain(...)`, a one-shot read | REV; breaks Golden Rule 3 | Rec | `toMatchAriaSnapshot` | Update | Resolved `240e6cd` (PR #32) |
| F-39 | `core/accessibility.md:868-879` | AAA contrast checked with `color-contrast` (the AA rule) | UNV (axe rule semantics) | Req | `color-contrast-enhanced` | Update | Resolved `aff323e` (PR #33): axe-core 4.14.1 tags `color-contrast` AA and `color-contrast-enhanced` AAA; the old AAA check passed 4.54:1 text |
| F-40 | `core/assertions-and-waiting.md:715-722` | Troubleshooting entry: `toHaveText('Dashboard')` fails on surrounding whitespace | RUN: it passes | Req | Remove the entry | Remove | Resolved `9cfc197` (PR #32) |
| F-41 | `migration/from-cypress.md:950-960` | "`toBeVisible()` does not scroll… scroll first" | RUN: passes for an element 5000px down (`not.toBeInViewport`) | Req | Drop the scroll; mention `toBeInViewport` | Update | Resolved `d101025` (PR #35): scroll dropped, `toBeInViewport()` added; re-run on 1.66 (`toBeVisible` passes 5000px down, `not.toBeInViewport` holds) |
| F-42 | `core/forms-and-validation.md:993-1008` | "`fill()` does nothing on contenteditable" | RUN: `fill` works; TYPE doc lists `[contenteditable]` | Req | Correct the cause | Update | Resolved `172b565` (PR #32) |
| F-43 | `core/search-and-filter.md:1108,1223` | `toHaveURL(/page=1\|(?!.*page=)/)` | RUN: matches `?page=5` | Req | Predicate on `searchParams.get('page')` | Update | Resolved `a3571ea` (PR #32) |
| F-44 | `core/mobile-and-responsive.md:12-22,1066,1070` | Comments give device sizes such as `iPhone 14 // 390x844` | SRC devices: viewport 390×664 (844 is the *screen* height) | Req | Label as screen, or use viewport values | Update | Resolved `7eb8ed5` (PR #32) |
| F-45 | `core/mobile-and-responsive.md:34` | `npx playwright test --list-devices` | RUN: `unknown option '--list-devices'` | Req | Keep only the `node -e` line | Update | Resolved `7eb8ed5` (PR #32) |
| F-46 | `core/mobile-and-responsive.md:1638-1649` | "`setViewportSize` does not trigger resize" | RUN: resize fired | Req | Remove | Remove | Resolved `7eb8ed5` (PR #32) |
| F-47 | `playwright-cli/SKILL.md` (frontmatter `name: playwright-cli`, :31 `install --skills`) | The subpack shares its name with the official skill that `install --skills` installs | SRC installer docs; REV official skill name | — | **Do not rename** (public path). Add one line saying the official skill is authoritative for command syntax, and that the two should not be installed side by side. | Update (minimal) | Resolved `3a7716f` (PR #33): `install --skills` writes the official `playwright-cli` skill into the same folder and overwrote this pack; the Quick Start no longer tells users to run it. No rename |
| F-48 | `SKILL.md` description vs `core/SKILL.md` | Root and core descriptions overlap; both trigger only if a user installs root **and** a subpack | SRC installer (shallow shadows nested) | Op | Add a README note: install the root *or* individual packs, not both. No description changes. | Update (README) | Resolved `2f9348a` (PR #28): the README install section says to use the root skill or individual packs, not both |
| F-49 | `SKILL.md:16-18`; `README.md` | Claims "verified against 1.65"; 1.66 is out with 3 breaking changes (async `waitForFunction`, aria `[required]`, cookie default path) touching `assertions-and-waiting.md`, `canvas-and-webgl.md`, `accessibility.md`, `api-testing.md` | SRC: v1.66.0 release notes §Breaking Changes | Rec | Add a 1.66 note and rows; keep "1.65" as the verified baseline until examples are re-run on 1.66 | Add | Resolved `cf867f9`, `f66d01f` (PR #34): snippets, evidence suite (169 + 1 flaky by design), negative cases and `tsc` pass on 1.66.0; `tests/p7-breaking.spec.ts` fails on 1.65.1 and passes on 1.66.0; new APIs run in `p7/`; version claim 1.66, `metadata.version` 2.10.0 |
| F-50 | `SKILL.md` table + `README.md` | Empty-shard row too broad; `npx playwright trace` is 1.59 (`--phase` is 1.63); CT deprecation dated 1.62 (announced 1.63); `quality` applies only to `page.screenshot` | REV (release notes v1.59–1.65) | Req | Wording fixes | Update | Resolved `b8569e6` (PR #33): versions checked against release notes and the 1.59/1.62/1.63 `--help` |
| F-51 | Repo-wide | No rule says "register the wait or listener before the action", yet that is the most frequent defect class (F-01, F-02, F-35, F-08 family) | REPO + RUN | Req | Add as a Golden Rule (official requirement, not opinion) | Add | Resolved `65b15ce` (rule 11) |
| F-52 | `core/locators.md:9-17` vs `locator-strategy.md:59-77,167` vs `common-pitfalls.md:177` vs `frontend/data-testid-conventions.md:24` | Three different locator priority orders; "NEVER CSS/XPath" in a file that uses CSS itself | REPO; SRC `docs/src/locators.md` (role, text, label, placeholder, alt, title, test ID; "prefer user-facing", no ban) | Rec / Op | One order (official) in `locators.md`; others match it; "last resort" instead of "never" | Update | Resolved `4c7dc65, dc2e9ea` (PR #32) (docs do not rank label vs text; majority order kept and stated. CLI codegen table corrected to the generator's 1.65 scoring) |
| F-53 | `core/authentication.md:14,24,264,1333`; `auth-flows.md:564,1014,1034` | `.auth/` vs `playwright/.auth/`; the gitignore advice misses the passkey private-key file | SRC `docs/src/auth.md:14` | Rec (security) | Standardize on `playwright/.auth/` | Update | Resolved `45a03eb, dc2e9ea` (PR #32) (the gitignore sub-claim was wrong: `.auth/` matches at any depth; a third path convention `auth/` was also found and fixed) |
| F-54 | `core/crud-testing.md:942`; `file-upload-download.md:1010`; `drag-and-drop.md:990`; `search-and-filter.md:1363`; `auth-flows.md:1086` | Plain-text references to non-existent `recipes/`, `foundations/`, `patterns/` folders | REPO: the folders don't exist (the link checker misses them because they're plain text, not Markdown links) | Req | Point to real files | Update | Resolved `d101025` (PR #35): the 17 references point to real core guides or are dropped (no cross-pack links added; core still has 47, as on `main`); `check:content` passes and now blocks CI |
| F-55 | All packs (138 `../` links: core 47, qa 39, ci 17, migration 17, pom 7, frontend 7, playwright-cli 4) | Cross-pack links break when a subpack is installed alone (the installer copies only that folder) | SRC installer docs; REPO count | Req (for standalone installs) | **Defer** a structural fix. Do not add new cross-pack links. Consider absolute GitHub URLs in a later phase. | Defer | Deferred |
| F-56 | `core/test-organization.md:281-310,551-600` | Tags only in titles; `test.describe.serial` | REV (class-test: `describe.serial` discouraged; `{ tag }` since 1.42) | Rec | Lead with `{ tag }`, `describe.configure({ mode: 'serial' })` | Update | Resolved `27d4e17`, `f7f92a3` (PR #33) |
| F-57 | `core/fixtures-and-hooks.md:725,1059` | "`beforeAll` receives only worker-scoped fixtures: `request`…" | RUN: `beforeAll(({ request }))` works; REV: only `page` and `context` are rejected | Req | Correct | Update | Resolved `0c20574` (PR #32) |
| F-58 | `core/third-party-integrations.md:505-513,573-579` | `page.route('**/recaptcha/api/siteverify**')` | UNV in general; reCAPTCHA `siteverify` is a server-to-server call by design | Req | Remove the mock; test keys or a backend flag | Remove | Resolved `4453b48` (PR #33): the route handler ran 0 times; the server makes the siteverify call |
| F-59 | `core/service-workers-and-pwa.md:9,30,41,111…` | "Service workers require a persistent context"; a shared `userDataDir`; `swContext` under a plain import | REV (`docs/service-workers`) | Req | Default fixtures plus a Chromium skip | Update | Resolved `bd2237c` (PR #33): a service worker registers and serves offline in the default context |
| F-60 | `migration/from-cypress.md:78,363-381` | `cy.intercept('GET', …)` → `page.route` drops the method filter; request body asserted right after `click()` | SRC Cypress intercept.mdx:162 ("matches any method by default" only when no method is given). The body race is REV. | Req | Method check plus `fallback()`; `waitForRequest` before the click | Update | Resolved `5862e1e`, `b29b091` (PR #33): `page.route` also fulfilled POST; body was `undefined` right after `click()` in 25/25 runs |
| F-61 | `migration/from-selenium.md:73,88,286` | `findElements` → `all()`; `getText` → `textContent`; `>= 3` → `toHaveCount(3)` | TYPE (`all()` note); semantics of `toHaveCount` (exact) | Req | `nth(2)` visible or `expect.poll(count) >= 3`; `innerText` / `toHaveText` | Update | Resolved `d101025` (PR #35): `all()` doesn't wait; `getText()` → `innerText()`; at least 3 → `nth(2)` visible |
| F-62 | `ci/ci-github-actions.md:241`; `ci/test-coverage.md:24-105`; `ci/ci-other.md:217-300`; `ci/ci-gitlab.md:118` | Reusable workflow matrix JSON; nyc fed raw V8 output; Azure nested artifact folders; GitLab `needs` without `rules` | SRC: merge reads only top-level `.zip` (`runner/index.js:8546`). The rest is UNV (needs a CI run). | Req | Fix only after reproduction (`actionlint` / a sample run / an nyc run) | Update | Resolved `300966a` (PR #33): GitHub matrix expression emulated and actionlint 1.7.12; nyc rejects raw V8 output (now `v8-to-istanbul`); Azure nesting reproduced against the 1.65.1 merge source; GitLab `needs`/`rules` fixed from the CI YAML docs. Azure and GitLab not run on their platforms |
| F-63 | Framework recipes: `nextjs.md:350,669`; `angular.md:1011,166,516`; `react.md:181,1040`; `canvas-and-webgl.md:129,284,294,309` | 404 under streaming, hydration claims, SSR port, `NG_APP_*` env, en dash, JSX in `.ct.ts`, React 18 warning, canvas coordinates, WebGL buffer | REV / UNV (JSX in `.ts` is a certain TS error) | Req | Fix individually after verification | Update | Resolved `0bdf3c8` (PR #33); the JSX part was F-73 |
| F-64 | `core/third-party-integrations.md:56-102`; `multi-context-and-popups.md:95-199` | Real Google/GitHub/PayPal logins; JSON mock of the app's own OAuth callback | REV; conflicts with the Security Trust Boundary and Golden Rule 10 | Op / Req | Mocked identity-provider page | Update | Resolved `e45a020`, `f7f92a3` (PR #33): popup recipes use a mocked provider page via `context.route`; fulfilled 302s replaced (WebKit throws "Cannot fulfill with redirect status: 302", `p5-r-oauth-302`) |
| F-65 | `core/performance-testing.md:59-80,21,293-402` | Measures FID (superseded by INP in 2024); CDP code without a Chromium guard | REV | Rec | Drop FID; add `test.skip` for non-Chromium | Update | Resolved `4f52a5e`, `f7f92a3` (PR #33): FID stayed green with a 300 ms handler; INP replaces it; CDP examples skip outside Chromium; CLS observer kept a running total |
| F-66 | `core/electron-testing.md:269-280,402-428`; `browser-extensions.md:280,311` | IPC "simulated" with a DOM event; `require` inside `evaluate`; "cannot call service worker functions" | REV / UNV | Req | After verification | Update | Resolved `8885f48` (PR #33): Electron 45.7.0 runs; extension SW functions are reachable via `serviceWorker.evaluate()` |

### 3.4 Low (batched with the phase touching each file)

| ID | Summary | Status |
|---|---|---|
| F-67 | Redundant `animations: 'disabled'` (already the default; TYPE), the magenta mask comment, the duplicate `video` key (`reporting-and-artifacts.md:343`, a TS1117 compile error), and `test` redeclared in single blocks (`debugging.md:330`, `third-party-integrations.md:242`, `flaky-tests.md:324`) | Resolved `d101025` (PR #35): animations default and mechanism per the docs (`screenshot-option-animations-default-disabled`), default mask color, single `video` key, `test` declared once per block (`debugging.md`, `third-party-integrations.md`); the remaining double declarations are deliberate BAD/GOOD comparisons |
| F-68 | `toHaveLength(expect.any(Number))` (`service-workers-and-pwa.md:326`, RUN: throws); `toBeLessThanOrEqual(1)` for the double-submit check | Resolved `d101025` (PR #35): 192/512 icon sizes asserted; exactly one POST. RUN on 1.66: the old icon assertion throws on a valid manifest, and `<= 1` passes with zero requests |
| F-69 | Misc wording: `pickLocator` in headless runs, `description` "other getBy*", `css:light`, the `/accept/i` comment, `--project=chromium` labelled "production build" | Resolved `49438b0` (PR #33); the `css:light` sub-claim Rejected (wording accurate: removed in 1.58 notes, 1.65.1 still parses it without piercing) |
| F-70 | POM: "assertions never in page objects" vs the sibling guide's `expectTotal()`; different thresholds for when to use a page object | Op. Resolved `d101025`, `a12e02a` (PR #35): assertions-in-tests labelled a convention with the `expectX()` alternative in both guides; the threshold (5+ interactions in 2+ files, fixture at 3+) is the same in both guides' prose, tables and decision trees |
| F-71 | Missing imports: `core/auth-flows.md:934` uses `expect` (imports only `test as setup`); `core/browser-apis.md:617` uses `test` (imports only `chromium` from `playwright`). Copied as-is, both throw a ReferenceError. **Medium.** TYPE (snippet check). | Resolved `dfd6508, 382e5c8` (PR #32) |
| F-72 | `core/service-workers-and-pwa.md:110,196,282,360,432` import `test` from `@playwright/test` but use the `swContext` fixture defined in the block at :39. RUN: `Test has unknown parameter "swContext"`. **Medium.** Fix: import from the fixture file. | Resolved `0c799e1` (PR #32) |
| F-73 | `core/react.md:180` puts JSX in `tests/components/Counter.ct.ts`; JSX needs `.tsx`. TYPE: `'>' expected`. Also uses the deprecated `@playwright/experimental-ct-react` (see F-50). **Low.** | Resolved `bbb5c4d` (PR #32) |
| F-74 | Type-only errors that run but show red under `tsc`/IDE (16 blocks): untyped `base.extend({...})` ×9 (including two GOOD examples; `fixtures-and-hooks.md:1024` says the untyped form gives "no compile-time errors", but it is a compile error); custom project `use` options without `defineConfig<T>` ×3; option default `'viewer'` widened to `string`; `ReturnType<typeof base['page']>` (`pom-vs-fixtures-vs-helpers.md:245`); `new Promise((resolve) => stream.on('finish', resolve))`; `JSON.parse(message)` on `string \| Buffer` ×2; `processingStart` on `PerformanceEntry`. **Low.** Fix the GOOD examples and the invalid type; defer the rest unless a file is touched anyway. | Partial fix, rest deferred. `e64a4db`, `dc2e9ea` (PR #32): GOOD examples and invalid types fixed. **Deferred:** the remaining type-only errors (they run correctly, classified `defect` in the snippet exclusions): blocks in performance-testing, websockets-and-realtime, from-selenium, fixtures-and-hooks (3), authentication, flaky-tests, file-operations, projects-and-dependencies (2) deferred |
| F-75 | `core/search-and-filter.md` multi-filter tests: each wait matches `'**/api/products?*'`, so a slow response to the previous filter can satisfy the next wait. A URL predicate (e.g. `r.url().includes('Clothing')`) would make it deterministic. Pre-existing; raised in review of #30. **Low.** | Resolved `8c8911d` (PR #32) |
| F-76 | `core/crud-testing.md` Recipe 6 bulk tests check, delete or change the first table rows, so in a parallel run they can act on a product another test seeded. Found during the F-35 fix. **Low.** | Resolved `6f81dad` (PR #33): bulk tests seed three products per test and find rows by SKU |
| F-77 | `core/common-pitfalls.md:625,647`, `fixtures-and-hooks.md:200,237,955,986`, `flaky-tests.md:408,467`, `network-mocking.md:490,543`; `third-party-integrations.md:19,250,296` | Analytics blocked with unanchored full-URL regexes (`/google-analytics\|segment\|.../`) or a `'**/segment.io/**'` glob | RUN (`p5-r-analytics-sites`): each old regex blocks the app's own `/api/segments` and misses the GA4 loader `www.googletagmanager.com`; the glob misses `api.segment.io`. Same defect class as F-22; raised in review of #32. | Req | `url.hostname` predicate from F-22 | Low | Update | Resolved `7a07588`, `f7f92a3` (PR #33) |

### 3.4.1 Phase 1 tooling baseline (2026-12-11)

- **`check:snippets`:**
  - 844 TypeScript blocks: 731 compile, 113 explicitly classified in `tools/verify/snippets-exclusions.json` (63 fragment, 16 intentional-bad, 6 other-language, 28 defect).
  - Defect entries cite F-03, F-06, F-15, F-67, F-71, F-72, F-73 and F-74; each disappears when its block is fixed (the hash changes and the entry goes stale).
  - Regression proof: appending `page.accessibility.snapshot()` to a guide turns it red.
- **`check:content`:**
  - 17 problems, all F-54 (plain-text `recipes/`, `foundations/`, `patterns/` paths); 0 dead markdown links.
  - Golden Rules: root and `core/SKILL.md` identical.
  - Regression proof: a dead link and a one-word rule edit both turn it red.
- **`check:packaging`:** 48/48 (see F-00).
- **Reproduction evidence** (`audit/evidence`, temporary, archived with this file): 25 claims plus 1 flaky by design (`npm run verify`); 4 negative cases plus `req-state`, including F-72.

### 3.5 Verified correct (Keep)

- Every row of the root "Newer APIs (1.59–1.65)" table and about 25 other version tags (REV against the release notes, spot-checked with TYPE). No invented APIs.
- `qa/` pack: correct. Its only conflict (Pattern 2 vs Golden Rule 10) is resolved by F-16.
- `core/webmcp-testing.md`: matches `class-webmcp.md` (REV).
- Golden Rules 1–9 in their intent: they match official best practices. Rule 6 (`retries: 2` in CI) and rule 7 (`trace: 'on-first-retry'`) match the official `create-playwright` template. Rule 9 is labelled Opinion.
- All 284 Markdown links in the `SKILL.md` files and `README.md` resolve, and the guide counts (79) match.

---

## 4. Token consumption (measured)

| Item | Size | Approx. tokens (chars ÷ 4) |
|---|---|---|
| Root `SKILL.md` (loaded on trigger) | 14.3 KB | ~3,600 |
| Largest guide (`core/error-index.md`) | 66.8 KB | ~16,600 |
| Median-to-large guide (`authentication.md`, `network-mocking.md`) | 46–51 KB | ~11,500–12,800 |
| Entire repo | 2.08 MB | ~519,000 |
| JS-only code blocks | 18% of bytes | — |

Progressive disclosure works as intended: only the root `SKILL.md` loads on trigger, and guides load on demand. The cost is per guide. No guide over 500 lines has a table of contents, so an agent must read a whole 11–17k-token file to find one section. Whether a table of contents or splitting improves agent accuracy has to be measured (Phase 6) before files are restructured.

## 5. Risks of fixing (summary)

- **Public contract:** file paths, pack folder names, skill `name` fields and the install commands are relied on by users, so they stay unchanged. No guide is deleted or renamed in this effort.
- **Shipping footprint:** the installer copies *every* file in the root skill folder (except `.git` and `metadata.json`), so this `audit/` folder and any tooling would ship to root-skill users. See plan Phase 0 for the decision.
- **Mass edits:** F-02 touches about 60 call sites. Each must be reviewed individually; a mechanical replace would break the correct ones.
- **Unverifiable items** (UNV) are not fixed until reproduced. If a finding can't be reproduced, it is moved to Rejected with the reason.
