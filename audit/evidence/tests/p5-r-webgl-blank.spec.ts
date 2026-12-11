import { test, expect, type Page } from '@playwright/test';

// Review of #33: comparing toDataURL() with a transparent canvas calls an opaque-black cleared
// WebGL buffer (alpha: false, three.js's default) "not blank". Comparing pixels to pixel 0 works.
async function scene(page: Page, draw: boolean) {
  await page.setContent(`<canvas id="scene" width="64" height="64"></canvas><script>
    const gl = document.getElementById('scene').getContext('webgl', { alpha: false, preserveDrawingBuffer: true });
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    if (${draw}) { gl.enable(gl.SCISSOR_TEST); gl.scissor(8, 8, 16, 16); gl.clearColor(1, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
  </script>`);
}
const oldIsBlank = (page: Page) => page.evaluate(() => {
  const canvas = document.querySelector('canvas#scene') as HTMLCanvasElement;
  const blank = document.createElement('canvas');
  blank.width = canvas.width; blank.height = canvas.height;
  return canvas.toDataURL() === blank.toDataURL();
});
const newIsBlank = (page: Page) => page.evaluate(() => {
  const canvas = document.querySelector('canvas#scene') as HTMLCanvasElement;
  const copy = document.createElement('canvas');
  copy.width = canvas.width; copy.height = canvas.height;
  const ctx = copy.getContext('2d')!;
  ctx.drawImage(canvas, 0, 0);
  const px = new Uint32Array(ctx.getImageData(0, 0, copy.width, copy.height).data.buffer);
  return px.every((p) => p === px[0]);
});

test('OLD check calls an empty opaque scene not blank', async ({ page }) => {
  await scene(page, false);
  expect(await oldIsBlank(page)).toBe(false);
});
test('NEW check calls an empty scene blank', async ({ page }) => {
  await scene(page, false);
  expect(await newIsBlank(page)).toBe(true);
});
test('NEW check calls a drawn scene not blank', async ({ page }) => {
  await scene(page, true);
  expect(await newIsBlank(page)).toBe(false);
});
