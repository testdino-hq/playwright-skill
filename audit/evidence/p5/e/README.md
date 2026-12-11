# Phase 5 workstream E evidence: playwright-cli (F-28, F-29, F-47)

Tool: @playwright/cli 0.1.25 in /tmp/p5-cli (latest is 0.1.26: help diff shows wording-only changes, help-0.1.26.txt).
Local pages: server.cjs (port 4390, file input + /api/ping), ws-server.cjs (port 4391, one WS frame per connection).

| File | Command | Observed |
|---|---|---|
| help-0.1.25.txt | `playwright-cli --help` | `upload <files...>` (no ref); `tracing-start` takes no args |
| 01-tracing-before-open.txt | `tracing-start` before `open` | "The browser 'p5e' is not open, please run open first" |
| 02-upload-ref.txt | `upload e3 file` with no chooser | "upload requires an open file chooser." |
| 03-upload.txt | `click e4` then `upload e4 file` | ENOENT /private/tmp/p5-cli/e4 (ref treated as a file) |
| 03-upload.txt | `click e4` then `upload file` | file set; page shows "doc.txt" |
| 04-run-code.txt | `require('fs')` in run-code | ReferenceError: require is not defined |
| 04-run-code.txt | console.log in listener / top level | no output anywhere; only the return value prints |
| 05-console-requests.txt | `console` after run-code logs | 0 messages |
| 07-builtins-capture.txt | `console warning`, `requests` | warnings, errors, uncaught exception with stack; failed request marked [FAILED] |
| 06-config-keys.txt | `--config` with top-level keys vs `browser.contextOptions` | top-level ignored (w 1280, dpr 1); nested applied (dpr 3, touch) |
| 13-guide-configs.txt | guide's nested iphone14 / geo-nyc / locale-de | dpr 3 + touch + iPhone UA; geolocation 40.7128; de-DE + Europe/Berlin |
| 08-route-body-file.txt | `route ... --body="$(cat file)"` | fetch returns the file's JSON |
| 09-dialog-listener.txt | run-code `page.on('dialog', d => d.dismiss())`, later alert | dismissed; no dialog left pending |
| 10-install-skills.txt | `install --skills` | writes .claude/skills/playwright-cli, name `playwright-cli` |
| 11-collision.txt | pack install, then `install --skills` | SKILL.md replaced by the official one; pack guides left beside its references/ |
| 12-tracing-order.txt | `open` → `tracing-start` → `goto` → `tracing-stop` | trace written |
| 14-ws-recipe.txt | guide's WS recipe | returns "price:42" |
| 15-sandbox-globals.txt | globals in run-code | fetch, URL, Buffer: function; process, require: undefined; dynamic import fails |
