# Phase 5 workstream F evidence

## F-50 (release-version wording), docs/src at microsoft/playwright 38e4388
- release-notes-js.md:227 (1.65): "A sharded run now fails with "No tests found" when no tests match across all shards ... An empty shard still passes when other shards have tests."
- release-notes-js.md ~1052 (1.59 section): "Coding agents can run `npx playwright trace`" (trace CLI introduced in 1.59).
- `npx playwright trace snapshot --help`: 1.59.0 and 1.62.0 show `--name <name>`; 1.63.0 shows `--phase <phase>` (pw-1.59.0/, pw-1.62.0/, pw-1.63.0/).
- release-notes-js.md:549 (1.63 section): experimental CT packages "will no longer be updated"; :566 (1.62): stories-and-galleries model.
- release-notes-js.md:603-614 (1.62): `.webp` snapshot names for toHaveScreenshot; `quality` applies to Page/Locator.screenshot.

## F-39: tests/p5-f-contrast.spec.ts (axe-core 4.14.1)
- axe rule metadata: color-contrast tags wcag2aa; color-contrast-enhanced tags wcag2aaa.
- OLD `.withTags(['wcag2aaa']).withRules(['color-contrast'])` reports no violation on #767676/#fff (4.54:1).
- NEW `.withRules(['color-contrast-enhanced'])` flags it; passes #595959 (7:1).

## F-65: tests/p5-f-perf.spec.ts, fid.html, inp.html (web.dev)
- web.dev/articles/fid: "FID is no longer a Core Web Vital, and has been replaced by INP ... support for FID ended on September 9, 2024."
- web.dev/articles/inp: "An INP below or at 200 milliseconds means a page has good responsiveness."
- OLD FID observer reports < 100 ms for a click handler that blocks 300 ms; INP proxy reports > 200 ms.
- NEW guide observer: fast handler INP < 200, 300 ms handler INP > 200.
- firefox: newCDPSession rejects with "CDP session is only available in Chromium".

## F-62 (CI YAML)
- Reusable workflow matrix: actionlint 1.7.12 (`/tmp/p5-evidence/f/gha`, `actionlint -shellcheck= -pyflakes=`) passes the old and new workflow (it doesn't evaluate expressions). `matrix-expr.mjs` emulates format/join/fromJson per docs.github.com expressions.md (`join` "casts values to a string"): OLD `fromJson(format('[{0}]', join(...)))` gives `[1/4,2/4,3/4,4/4]` and fails JSON parse for shard-total 1 and 4; NEW `fromJson(cond && '["1/1"]' || '[...]')` yields valid arrays.
- nyc (`nyc/`): the guide's raw V8 JSON in .nyc_output makes `nyc report` and `nyc check-coverage` exit 1 with "Invalid file coverage object, missing keys, found:0". With v8-to-istanbul conversion (`collect-new.mjs`): Statements 2/3, Functions 1/2 (the unused function), and check-coverage fails on real numbers.
- merge-reports reads only top-level `*.zip` (playwright 1.65.1 runner/index.js:8545-8546). `merge/`: blobs in `all/blob-report-N/` → "No report files found"; flattened → 4 passed.
- Azure DownloadPipelineArtifact@2 reference (azure-dpa.html): "If the multi-download option is applied (by leaving an empty artifact name), a sub-directory will be created for each download." So the guide's merge step saw nested folders. Fix copies zips into one folder; verified locally with the same layout. Not run on Azure.
- GitLab (gitlab-ci-yaml.md:4044-4045, 4276-4278): a `needs` job excluded by `rules` makes pipeline creation fail ("job needs 'job2' job, but it was not added to the pipeline") unless `optional: true`. The guide's merge-report needed `test`, which has rules, while merge-report had none. Fix gives merge-report the same rules (with `rules:when: always`). Not validated with GitLab CI Lint (no external CI calls); YAML parses.

## Sources (pages read during verification; copies not archived)
- GitHub Actions expressions (`join`, `format`, `fromJson`): https://docs.github.com/en/actions/reference/workflows-and-actions/expressions
- web.dev, FID replaced by INP: https://web.dev/articles/fid and https://web.dev/articles/inp
- Azure DownloadPipelineArtifact@2 (one sub-directory per download): https://learn.microsoft.com/en-us/azure/devops/pipelines/tasks/reference/download-pipeline-artifact-v2
- GitLab CI YAML `needs` and `rules` (`optional: true`): https://docs.gitlab.com/ci/yaml/#needs
