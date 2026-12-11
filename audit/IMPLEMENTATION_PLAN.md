# Implementation Plan — Playwright Skill Accuracy

- **Source of findings:** [FINDINGS.md](FINDINGS.md) (IDs `F-xx`).
- **Branch:** `fix/skill-accuracy-audit` (from `main` @ `301af1e`).
- **Rule:** no phase starts until the previous phase's acceptance criteria are met and reviewed.

## Ground rules (apply to every phase)

1. **No public-contract changes.** The following stay as they are:
   - pack folder names, guide file paths and skill `name` fields;
   - install commands, Golden Rule numbering, and the `SKILL.md` index structure.
2. **Minimal diffs.** Fix the defective line or snippet only. Don't rewrite surrounding prose, restyle or reorder. JavaScript twins of a fixed TypeScript snippet get the same fix.
3. **No absolute replacing an absolute.** Every corrected rule states its class (Requirement / Recommendation / Opinion) and its exceptions.
4. **Unverified means not fixed.** `Verify-first` findings are reproduced first. If reproduction fails, the finding moves to **Rejected** in FINDINGS.md with the reason.
5. **Per-finding workflow:**

   | Step | What happens |
   |---|---|
   | **Explore** | Re-read the current lines on the branch, since line numbers drift. |
   | **Verify** | Reproduce with an evidence test (RUN / TYPE / SRC). |
   | **Analyze impact** | `grep` for the same pattern and for links to the section; list every site. |
   | **Fix** | Minimal edit. |
   | **Test** | Phase 1 tooling plus the finding's evidence test now asserts the *corrected* snippet works. |
   | **Review** | Diff read-through for new contradictions; update the Status in FINDINGS.md. |

6. **Commits:** one commit per logically related group (per finding family or per file group), using Conventional Commits (`fix(core): …`, `docs(ci): …`, `chore(tools): …`).
7. **Tracking:** FINDINGS.md `Status` ∈ {Open, Verify-first, Resolved (commit SHA), Deferred (reason), Rejected (reason)}.

---

## Phase 0: Decisions and baseline (no content changes)

**Decisions required before Phase 1 (owner: maintainer):**

| ID | Decision | Options | Recommendation |
|---|---|---|---|
| D-1 | **Where the audit documents and verification tooling live.** The `skills` installer copies *every* file in the root skill folder, so anything committed here ships to every root-skill user. | (a) Keep `audit/` and `tools/` in this repo. They are never referenced from any `SKILL.md`, so no tokens are loaded, but they add a small disk footprint. (b) Keep them on this branch only and remove them before merging. (c) A separate tooling repo that checks this one out in CI. | **(a) for `tools/`** (CI needs it next to the content). **Move `audit/` out before merge** (it's a one-off record). |
| D-2 | **New dev-only dependencies** for tooling: `@playwright/test` (pinned 1.65.1), `typescript@5`, `eslint` and `eslint-plugin-playwright` | Isolated in `tools/package.json`, never in the user-facing skill | Approve, isolated |
| D-3 | **GitHub Actions workflow** (the repo has none) | Add `.github/workflows/verify.yml` with actions pinned by SHA (per `SKILL.md`'s own trust-boundary rule) | Approve |
| D-4 | **Eval budget** for Phase 6 (it runs an agent many times) | Number of tasks × runs | 12 tasks × 3 runs × 3 configurations (approved: 12 × 1 × 3 = 36) |

**Decisions recorded (2026-12-11):**
- **D-1 (revised after the tooling review):** permanent `tools/` and `.github/` stay on `main`. They ship inertly in root installs and are never referenced; `check:packaging` enforces this. `audit/` (findings, plan, `audit/evidence`) is archived to the branch `audit/2026-12` after final verification and removed from the branch before it merges to `main`.
- **D-2:** approved. Dev-only, exact-pinned, lockfile committed, isolated in `tools/`.
- **D-3:** approved. Report-only until a verified baseline exists.
- **D-4:** 36 runs (12 tasks × 1 run × 3 configurations); expand if inconclusive.

**Done:** F-00 fixed and committed (`2f9348a`) with packaging regression checks.

**Baseline tasks:**
- Record the baseline: guide count, link-check result, token table (FINDINGS §4).
- Confirm `main` == `301af1e` and the branch is clean.

**Acceptance criteria:** D-1 to D-4 answered in writing.

---

## Phase 1: Verification tooling (report-only, before any content fix)

**Why first:** every later fix needs an automatic way to prove it compiles, runs and can fail. The tooling starts **report-only** (non-blocking), so existing users and PRs are unaffected.

**Depends on:** Phase 0 (D-1, D-2, D-3).

**Status: done (2026-12-11).** Rescoped after the tooling review: permanent checks only where they catch a regression in the guides themselves.

| Step | Deliverable | Outcome |
|---|---|---|
| 1.1 | `tools/` package, exact-pinned: `@playwright/test` (types only), `@types/node`, `typescript`, `yaml`, `skills` | Done. No browsers installed. |
| 1.2 | `check:snippets` | Done. Exclusions are explicit per block (file + hash, category, reason) in `snippets-exclusions.json`, not a heuristic. Coverage and limits in `tools/README.md`. |
| 1.3 | Lint (`eslint-plugin-playwright`) | **Rejected.** Guides deliberately show BAD code, so it would need the fragile BAD-label heuristic. It also misses the defect classes actually found (listener ordering, wrong semantics). |
| 1.4 + 1.6 | `check:content`: links, prose paths, Golden Rules sync | Done, in one dependency-free script. Cross-pack `../` links (F-55) are not checked (deferred). |
| 1.5 | False-green harness | **Moved to temporary evidence.** Each corrected recipe gets a pass/fail pair in `audit/evidence` during its fix, not a permanent suite that copies recipes and drifts. |
| 1.7 | `.github/workflows/verify.yml` | Done. Report-only (`continue-on-error`), actions pinned by SHA. |
| — | Claims suite | **Moved back to `audit/evidence`.** It verifies Playwright behaviour, not guide text, so it is reproduction evidence, not a regression check. |

**Baseline:** FINDINGS §3.4.1. The snippet check found 4 new findings (F-71 to F-74).

---

## Phase 2: Critical correctness (F-01 to F-06)

**Status: done (2026-12-11).** All six resolved; SHAs in FINDINGS §3.1. Lint criterion dropped with step 1.3.

**Depends on:** Phase 1 (tests that prove each fix).

| Commit | Findings | Files |
|---|---|---|
| `fix(core): register download/filechooser waits before the click` | F-01 | `core/file-operations.md` |
| `fix(core): register response and event waits before the triggering action` | F-02 | `search-and-filter.md`, `forms-and-validation.md`, `drag-and-drop.md`, `debugging.md`, `error-index.md`, `multi-context-and-popups.md`, `electron-testing.md`, `crud-testing.md` |
| `fix(core): worker-scoped fixtures must not depend on request` | F-03 | `flaky-tests.md`, `test-data-management.md` |
| `fix(core): device presets via projects, not describe-level test.use` | F-04 | `mobile-and-responsive.md` |
| `fix(core): XSS recipe detects execution and accepts escaped output` | F-05 | `security-testing.md` |
| `fix: replace removed page.accessibility with ariaSnapshot` | F-06 | `core/locators.md`, `playwright-cli/advanced-workflows.md` |

**F-02 procedure (the highest-risk item):**
1. Generate the site list with `grep -n "waitForResponse\|waitForRequest\|waitForEvent\|on('dialog'"` and record it in the PR description.
2. Classify each site as *registered after its trigger* (fix) or *awaits a later event* (keep, with the reason).
3. Fix only the first class.
4. Where the response value is never used, prefer a web-first assertion over adding a promise. This needs judgement per site, and each decision is noted in the PR.

**Acceptance criteria:**
- Every changed snippet type-checks (1.2) and lints clean (1.3).
- A claim or false-green test exists for each finding, asserting the **corrected** pattern works on 1.65.1.
- `grep` shows no remaining after-the-action wait in the F-02 site list that is classified "fix".
- FINDINGS.md statuses are updated with commit SHAs.

**Verification:** tooling green on the changed files; manual diff review against the per-finding workflow.

---

## Phase 3: One canonical rule source (F-16, F-17, F-18, F-19, F-20, F-51, F-07 for the CI rule)

**Status: done (2026-12-11), PR #31, commit `65b15ce`.** Checked against microsoft/playwright `docs/src` at `38e4388`. CI rules renumbered 1-7 after dropping the cache rule (no references by number). F-07 here covers only the CI rule and the "recommended" claim in `authentication.md`; the section rewrite stays in Phase 4.

**Design:**
- **Canonical source:** the root `SKILL.md` "Golden Rules" section, with a scope line and a precedence line: Requirement > Recommendation > Opinion; a guide may narrow a rule for its context but never contradict it, and must name the exception.
- **Why copies are unavoidable:** `core/` and `ci/` can be installed on their own, and a link to `../SKILL.md` breaks in that case (F-55). So `core/SKILL.md` keeps a **verbatim copy** of the root rules, and the sync check (1.6) enforces it.
- **`ci/SKILL.md`:** keeps its CI-specific rules, which must not contradict the root. README keeps its 5-rule excerpt, verified as a verbatim subset.
- **Rule changes (wording only; numbering preserved):**
  - Rule 10 reworded per F-16; scoped, not absolute.
  - **New rule 11** (append-only, so existing numbers stay stable): "Start waiting before you act: create `waitForResponse` / `waitForEvent` / dialog listeners before the action that triggers them" (F-51, Requirement).
  - CI rules: fix `traces` → `use.trace` (F-17), drop "cache browsers" (F-18), state the `fullyParallel` condition for sharding (F-19, after verification), and setup project as the recommended auth approach with `globalSetup` still allowed (F-07).
- **Sweep the contradicting content:**
  - `when-to-mock.md:811` and its anti-pattern row;
  - `parallel-and-sharding.md:357` (F-20);
  - `ci-github-actions.md` cache anti-pattern row and "optional" labels on the cache blocks (F-18).

**Acceptance criteria:**
- The sync check passes.
- `grep` finds no remaining statement contradicting the new rules 10 and 11 or the CI rules.
- `qa/test-review.md` Pattern 2 is consistent with rule 10 without being edited.
- Rule numbering 1–10 is unchanged.

---

## Phase 4: High-severity guide fixes (F-07 to F-37, excluding Phase 3 items)

**Status: done (2026-12-11), PR #32.** Review fixes in `b8c5490`: CRUD inline-edit rows keyed on SKU (the row name includes the input value; `p4-r-inline-edit`), analytics blocking by hostname (`p4-r-analytics-host`), aria snapshot nesting (`p4-r-aria-nesting`), plus leftover F-07/F-13/F-21/F-52/F-53 lines. 38 findings resolved, F-74 partial, F-76 opened. Done as four parallel workstreams with disjoint files, then a repo-wide sweep (`dc2e9ea`) for each old statement. Evidence: `tests/p4-*.spec.ts`, `p4a-setup.config.ts`, `p4-b-*/`, `p4-d-jsx/` (110 passed + 1 flaky by design).

Grouped into commits by guide family. Each finding follows the per-finding workflow.

| Commit group | Findings |
|---|---|
| Auth | F-07 (guide ordering), F-08, F-09, F-53 |
| Clock | F-10 |
| Runner semantics | F-11, F-12, F-13, F-14, F-57 |
| Assertions and flakiness | F-36, F-37 (adds `addLocatorHandler`), F-40, F-42 |
| Network | F-22, F-26 (adds `route.fallback()`) |
| CI reporting | F-21 |
| Accessibility | F-15, F-38 |
| Locators and frames | F-25, F-52 |
| Framework / app | F-27, F-31, F-32, F-33 |
| Data / UI flows | F-34, F-35, F-43 |
| i18n | F-23 |
| Frontend | F-24 |
| Mobile | F-30, F-44, F-45, F-46 |

**Acceptance criteria:**
- Each corrected snippet type-checks and lints.
- Runtime claims have a passing evidence test.
- No new contradictions: the sync check passes, and a `grep` for each old wrong statement returns 0.

---

## Phase 5: Verify-first items

**Status: done (2026-12-11), PR #33.** All 16 items reproduced first: 16 Resolved (F-69 has one rejected sub-claim), none deferred. F-76 and F-77 (from the review of #32) were folded in. Three parallel workstreams, then a sweep (`f7f92a3`). Evidence: `tests/p5-*`, `p5/{e,f,g,electron}` with a README per workstream; 161 passed + 1 flaky by design.

Reproduce each one first; then fix it or reject it.

| Item | How to verify |
|---|---|
| F-28, F-29, F-47 (`playwright-cli`) | Install `@playwright/cli@0.1.25` in a temp dir; run `--help` per command and the actual `run-code` / `upload` / `tracing-start` sequences. Add one line pointing to the official skill for command syntax. **No rename.** |
| F-62 (CI YAML) | `actionlint` on the GitHub workflow; a throwaway GitHub run for the reusable workflow; a local nyc run on V8 output; GitLab CI Lint for `needs`. Azure: if it can't be reproduced, mark **Deferred** with the reason. |
| F-19, F-39, F-50, F-56, F-58, F-59, F-60, F-63, F-64, F-65, F-66, F-69 | Per-item runtime or docs reproduction, recorded in FINDINGS.md |

**Acceptance criteria:** every Verify-first item ends as Resolved, Rejected or Deferred, each with evidence or a reason.

---

## Phase 6: Effectiveness evaluation (with vs. without the skill)

**Purpose:** measure whether the skill (before and after the fixes) improves the tests agents generate, and decide whether the deferred restructuring is worth its risk.

**Depends on:** Phase 1 tooling (as scorers) and D-4 budget approval. It can run in parallel with Phases 4–5 for the *before* baseline.

**Design:**
- **Fixture app:** extend the tooling server with pages for downloads, login (setup project), a mocked API, a clock-driven countdown, a flaky async list, and an XSS-able field. Each page has a "broken" variant for false-green scoring.
- **Tasks:** 12 prompts, for example "write a test that the CSV export downloads", "set up auth for 2 roles", or "fix this flaky test" (seeded with a defective spec).
- **Configurations:**
  - A: no skill;
  - B: the skill at `main` (before the fixes);
  - C: the skill on this branch (after the fixes).
- **Runs:** 1 per task per configuration (36 total, approved), via headless agent runs in isolated temp projects. Expand to 3 if results are inconclusive.
- **Scored automatically (no LLM judging):**
  1. Compiles (`tsc`).
  2. Passes on the correct app.
  3. **Fails on the broken app** (false-green rate).
  4. Lint violations (`eslint-plugin-playwright`).
  5. Count of known anti-patterns (after-the-action waits, `waitForTimeout`, non-retrying `expect(await …)`).
  6. Tokens consumed per task (from the agent's usage report).
- **Report:** per-task and aggregate tables in `audit/EVAL.md`, including the variance across runs.

**Acceptance criteria:**
- Configuration C is no worse than B on every metric.
- A regression on any task blocks the merge until explained.

**Decision gate:** the deferred items (tables of contents, JS-twin reduction, guide splitting) are reconsidered **only** if the eval shows a measurable effect, for example a token or accuracy difference when the agent must locate a section in a large guide.

**Outcome (`EVAL.md`):** 36 runs done. All configurations scored 12/12 on compiles, passes and catches. C is no worse than B on any metric (lint 1 vs 4, tokens 8% lower). The skill was opened in 3 of 24 runs. The result is inconclusive because of a ceiling effect, so the decision gate is not triggered and the deferred items stay deferred. The harness, reference solutions and results are in `audit/eval/`.

---

## Phase 7: Playwright 1.66 currency (F-49, F-50)

**Depends on:** Phases 2–5 (so evidence tests exist to re-run).

- Re-run the claims suite and the snippet type-check on `@playwright/test@1.66.0`.
- Add the 1.66 breaking-change notes where content is affected:
  - async `waitForFunction`: `assertions-and-waiting.md`, `canvas-and-webgl.md`;
  - aria `[required]` and option labels: `accessibility.md`;
  - cookie default path: `api-testing.md`, `authentication.md`.
- Add the new-API rows: `retryStrategy: 'deferred'`, `TestProject.webServer`, `locateOnlyVisible`.
- Bump the "verified against" version **only after** the suite passes on 1.66. Bump `metadata.version` (minor).

**Acceptance criteria:**
- Claims suite and type-check are green on 1.66.0.
- The version claim matches the version actually tested.

**Outcome (PR #34, `cf867f9`, `f66d01f`):** done. The evidence suite now pins 1.66.0. Each breaking change was observed on both versions before the guides were edited; the three checks in `tests/p7-breaking.spec.ts` fail on 1.65.1. `authentication.md` and `canvas-and-webgl.md` had no affected code (no `url` cookies, no async predicates), so only the canvas anti-pattern row changed. Docker and `@playwright/test` pins moved 1.65.1 → 1.66.0 after checking the noble, jammy and resolute tags exist.

---

## Phase 8: Hardening and release

- Switch `verify.yml` from report-only to **blocking** (remove `continue-on-error`) once `check:content` is clean (F-54 fixed) and the snippet exclusions contain no `defect` entries other than deferred ones.
- Final regression pass:
  - install the root skill and each subpack into a temp agent directory with `npx skills add <local path>`;
  - confirm discovery, the `name` fields and that file layout are unchanged;
  - confirm that links inside each pack resolve.
- Update the README only where facts changed (the install-scope note from F-48). Archive `audit/` to `audit/2026-12` and delete it from this branch per D-1, then verify a root install contains no `audit/` files.

**Acceptance criteria:**
- Install paths and skill names are byte-identical to `main`.
- All blocking checks are green.
- Every FINDINGS.md item is in a final state.

**Outcome (PR #35, `d101025`):** done.
- **Blocking checks:** `check:content` is clean and blocks CI, so all three checks are blocking.
- **Snippet exclusions:** the only `defect` entries left are the 11 deferred F-74 blocks.
- **Final install regression** (`skills` 1.10.1, `main` vs PR #35):
  - pack names and installed file lists are identical;
  - the root install gives `playwright-skill`, where `main` gives seven packs (F-00);
  - a root install has no `audit/` files;
  - within-pack links resolve in every install. Cross-pack links (F-55, deferred) are unchanged: core has 47, as on `main`.
- **Findings:** every finding is Resolved or Deferred.
- **README:** the F-48 note was already in PR #28, so the README needed no further change.
- **`audit/`:** it lives only on this branch and has never been on a PR branch.

---

## Deferred (with reasons)

| Item | Reason |
|---|---|
| Rename the `playwright-cli` pack (F-47) | Breaks a public install path and the installed folder name |
| Merge or split guides; delete JS twins | Deletes or renames public files; benefit unmeasured (Phase 6 gate). JS is 18% of bytes, not the 35–45% first estimated. |
| Fix cross-pack links structurally (F-55) | Needs a convention decision (absolute GitHub URLs vs. duplication); no new cross-pack links are added meanwhile |
| Tables of contents for guides over 500 lines | Low risk, but value unmeasured; Phase 6 gate |

## Dependency graph

```
Phase 0 ─► Phase 1 ─► Phase 2 ─► Phase 3 ─► Phase 4 ─► Phase 5 ─► Phase 7 ─► Phase 8
                 └──────────────► Phase 6 (baseline "B" can start after Phase 1;
                                          "C" after Phase 5; gates the deferred items)
```
