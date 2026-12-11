import { test, expect, _electron as electron } from '@playwright/test';
import path from 'node:path';

// F-66: run with the app in ./app (main.js listens for IPC in its preload via ipcRenderer.on).
test('OLD: a DOM CustomEvent does not reach an ipcRenderer listener', async () => {
  const app = await electron.launch({ args: [path.join(__dirname, '..', 'app')] });
  const window = await app.firstWindow();
  await window.evaluate(() => {
    window.dispatchEvent(new CustomEvent('app:notification', { detail: { message: 'Update available', version: '2.0.0' } }));
  });
  await expect(window.locator('#note')).toHaveText('', { timeout: 1000 });
  await app.close();
});

test('NEW: webContents.send from the main process reaches the renderer', async () => {
  const app = await electron.launch({ args: [path.join(__dirname, '..', 'app')] });
  const window = await app.firstWindow();
  await window.waitForLoadState('domcontentloaded');
  await app.evaluate(({ BrowserWindow }) => {
    BrowserWindow.getAllWindows()[0].webContents.send('app:notification', { message: 'Update available', version: '2.0.0' });
  });
  await expect(window.locator('#note')).toHaveText('Update available Version 2.0.0');
  await app.close();
});

test('OLD: require() inside electronApp.evaluate', async () => {
  const app = await electron.launch({ args: [path.join(__dirname, '..', 'app')] });
  await app.firstWindow();
  const result = await app.evaluate(() => {
    try { return { ok: true, value: typeof require('./main') }; }
    catch (e) { return { ok: false, error: String(e) }; }
  });
  console.log('require in evaluate:', JSON.stringify(result));
  await app.close();
});

test('NEW: read app state from a global the app sets', async () => {
  const app = await electron.launch({ args: [path.join(__dirname, '..', 'app')] });
  await app.firstWindow();
  const tooltip = await app.evaluate(() => (globalThis as any).trayRef?.getToolTip());
  expect(tooltip).toBe('3 unread messages');
  await app.close();
});
