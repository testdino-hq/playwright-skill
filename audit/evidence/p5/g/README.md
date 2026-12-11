# Phase 5, workstream G evidence (branch phase5/g-core)

Runtime: Playwright 1.65.1 harness at /tmp/p4-harness/audit/evidence (baseURL http://localhost:4321),
run with --output=/tmp/p5-out-g. Docs: microsoft/playwright 38e4388 at /tmp/pwdocs/docs/src.

| Item | Evidence | Result |
|---|---|---|
| F-56 | f56/t/a.spec.ts + config: --grep @smoke lists title and option tags; group tag applies to children; describe.configure serial | 1 passed, 1 failed, 1 did not run (serial) |
| F-58 | tests/p5-g-recaptcha.spec.ts: route handler calls 0, server siteverify calls 1 | pass |
| F-59 | tests/p5-g-sw-default-context.spec.ts; tests/p5-g-sw/ (new fixture) | pass; fixture skips in Firefox |
| F-60 | tests/p5-g-cypress-intercept.spec.ts: route matches POST; body undefined after click; waitForRequest | 25/25 (--repeat-each=5) |
| F-63 | tests/p5-g-hydration.spec.ts (9/9, --repeat-each=3); tests/p5-g-canvas.spec.ts (6/6); upstream sources via gh api (paginator-intl.ts:57, React CHANGELOG 18.0.0, angular-cli server.ts template, next.js loading.mdx) | pass |
| F-64 | tests/p5-g-oauth.spec.ts (page.route misses popups; 302 fulfill skips later routes / rejected in WebKit); tests/p5-g-popup-recipes.spec.ts (new recipes verbatim) | Chromium, Firefox, WebKit: all pass, recipes 5/5 each |
| F-66 | /tmp/p5-electron (Electron 45.7.0): tests/electron.spec.ts, tests/tray.spec.ts; tests/p5-g-ext-sw.spec.ts with ext/ (MV3) | DOM event misses ipcRenderer; require undefined in evaluate; Tray has no getToolTip; hidden window reports visibilityState 'visible'; sw.evaluate reaches functions and chrome.storage |
| F-69 | tests/p5-g-misc.spec.ts: css:light parses and is non-piercing; pickLocator still waiting after 3s headless; /accept/i misses "Aceptar" | pass |
| F-76 | tests/p5-g-crud-bulk.spec.ts: nth(0) checks a foreign row; SKU filter does not | pass |
