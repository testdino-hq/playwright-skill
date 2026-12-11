# Phase 6: effectiveness evaluation

**Result: inconclusive by design, not a measured effect.** All three configurations scored 12/12 on correctness, so the tasks did not separate them, and the skill was opened in only 3 of 24 runs where it was installed. The acceptance criterion (C no worse than B on every metric) is met. The decision gate is **not** triggered: there is no measured effect to justify the deferred restructuring (tables of contents, JS-twin reduction, guide splitting).

## Setup

| | |
|---|---|
| Date | 2026-12-11 |
| Agent | Claude Code 2.1.345, headless (`claude -p`), model `claude-sonnet-5-5` |
| Isolation | `--setting-sources project --strict-mcp-config`: no user CLAUDE.md, user skills, plugins or MCP servers. Built-in skills only, the same in every configuration. Verified per run from the `init` event: the only Playwright skill visible was the one under test. |
| A | No skill |
| B | `playwright-skill` at `main` (`301af1e`), copied to `.claude/skills/playwright-skill` |
| C | `playwright-skill` at the top of the stack, PR #34 (`f66d01f`) |
| Runs | 12 tasks × 3 configurations × 1 run = 36 (budget D-4). Cap $3 and 20 minutes per run; none hit either. |
| Playwright | 1.66.0 |

The prompt is the task text plus: "The app under test is served by app/server.cjs, and playwright.config.ts starts it. Run your tests with npx playwright test to check they pass before you finish." The skill is never named; the agent decides whether to use it.

## Scoring (automatic, no LLM judging)

`score.mjs` copies a pristine app into the project first, so an agent that edits the app cannot change its score.

1. **Compiles:** `tsc -p .`
2. **Passes:** `--repeat-each=10 --retries=0` on the correct app. Ten repeats, because the T07 seed (a flaky test that fails about 38% of the time) passed 3 out of 3.
3. **Catches the bug:** passes on the correct app **and** fails on the task's broken variant (`BROKEN=<feature>`).
4. **Lint:** `eslint-plugin-playwright` 2.12.2 `flat/recommended`, minus `consistent-spacing-between-blocks` (formatting only).
5. **Anti-patterns:** `waitForTimeout`, one-shot DOM reads (`expect(await el.isVisible())`, `const n = await el.count()`), `networkidle`, a `waitForEvent/Response/Request` awaited right after the action, `force: true`.
6. **Tokens, cost, turns:** from the agent's result event.

**Scorer validation:** a hand-written reference test per task (`reference/`) scores compiles, passes and catches on all 12. Both seeded flaky specs are flagged by lint and the anti-pattern count, and the T10 seed fails the 10× pass check. Rescoring all 36 runs gave identical results.

## Results

| Config | Compiles | Passes (10×) | Catches the bug | Lint issues | Anti-patterns | Opened the skill | Input tokens | Output tokens | Cost USD | Turns (mean) |
|---|---|---|---|---|---|---|---|---|---|---|
| A | 12/12 | 12/12 | 12/12 | 4 | 1 | – | 1,140,052 | 14,550 | 0.82 | 5.6 |
| B | 12/12 | 12/12 | 12/12 | 4 | 1 | 2/12 | 1,325,518 | 15,320 | 0.91 | 6.3 |
| C | 12/12 | 12/12 | 12/12 | 1 | 1 | 1/12 | 1,212,805 | 14,975 | 0.85 | 6.0 |

Per task, every run compiled, passed and caught the bug. The only differences:

| Task | A | B | C |
|---|---|---|---|
| T02 (two-role auth) | – | opened the skill, read `core/authentication.md` | opened the skill, read `core/authentication.md` |
| T05 (loading state) | – | opened the skill (`SKILL.md` only) | – |
| T08 (XSS comment) | 1 `waitForTimeout` | 1 `waitForTimeout` | 1 `waitForTimeout` |
| T10 (fix flaky login) | 3 `prefer-locator` | 3 `prefer-locator` | 0 |

Per-run data is in `eval/results.json`.

## What this does and does not show

- **Ceiling effect.** Sonnet 5.5 solved every task correctly without the skill, so correctness cannot show a benefit. With every cell at 12/12, three runs per cell would not change that, so the planned expansion to 3 runs would not help.
- **The skill rarely loads.** It was opened in 3 of 24 runs where it was installed, and a guide was read in 2 (`core/authentication.md`, both on the two-role auth task). Differences between B and C on the other 21 runs are noise between runs, not the skill. For example, C's lint win on T10 comes from a run that never opened the skill.
- **Cost.** Having the skill installed added 6–16% input tokens. The increase is mostly the skill's description in the prompt and the 3 runs that loaded it.
- **Leak in the fixture.** The app source names its broken variants, and 12 of 36 runs (A 4, B 5, C 3) ran their test against one before finishing. That makes "catches the bug" easier than in a real project, though equally for all configurations.
- **Not measured:** weaker models, harder or multi-file tasks, CI or config work, and runs where the skill is invoked explicitly.

## If a sharper answer is wanted

A follow-up would need, in order of value: (1) a version of the fixture that doesn't name its broken variants (served from outside the project); (2) tasks where current models are known to go wrong (for example route ordering, `page.route` missing popup requests, fixture scoping, WebKit redirect fulfillment, clock `fastForward` semantics), since this audit found the guides fix exactly those; (3) a configuration that invokes the skill explicitly, to separate "the skill's content helps" from "the skill gets loaded". Each needs a new budget decision.
