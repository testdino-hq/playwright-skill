import { test, expect, _electron as electron } from '@playwright/test';
import path from 'node:path';

test('NEW tray recipes against globals the app exposes', async () => {
  const electronApp = await electron.launch({ args: [path.join(__dirname, '..', 'app')] });
  const window = await electronApp.firstWindow();
  const hasTray = await electronApp.evaluate(() => {
    const { tray } = globalThis as any;
    return tray != null && !tray.isDestroyed();
  });
  expect(hasTray).toBe(true);
  const hiddenState = await window.evaluate(() => document.visibilityState);
  console.log('visibilityState of a hidden window:', hiddenState);
  await electronApp.evaluate(({ BrowserWindow }) => {
    const { trayMenu } = globalThis as any;
    trayMenu.items.find((item: any) => item.label === 'Show')?.click();
  });
  const isVisible = await electronApp.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].isVisible());
  expect(isVisible).toBe(true);
  await electronApp.close();
});
