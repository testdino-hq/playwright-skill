import { test, expect } from '@playwright/test';

// F-63 (canvas): hover({ position }) is canvas-relative, page.mouse is viewport-relative.
const drawing = `<div style="margin:120px 0 0 300px"><canvas id="c" width="400" height="300"></canvas></div>
<script>const pts=[];const c=document.getElementById('c');
['mousedown','mouseup'].forEach(t=>c.addEventListener(t,e=>{const r=c.getBoundingClientRect();pts.push([t,Math.round(e.clientX-r.left),Math.round(e.clientY-r.top)])}));
window.pts=pts;</script>`;

test('OLD: mouse.move(200,200) after hover({x:50,y:50}) ends outside the intended canvas point', async ({ page }) => {
  await page.setContent(drawing);
  const canvas = page.locator('canvas#c');
  await canvas.hover({ position: { x: 50, y: 50 } });
  await page.mouse.down();
  await page.mouse.move(200, 200, { steps: 10 });
  await page.mouse.up();
  // mouseup lands at viewport (200,200) = canvas (-100,80): off the canvas, so no canvas mouseup
  expect(await page.evaluate(() => (window as any).pts)).toEqual([['mousedown', 50, 50]]);
});

test('NEW: page coordinates computed from boundingBox land on the canvas', async ({ page }) => {
  await page.setContent(drawing);
  const box = (await page.locator('canvas#c').boundingBox())!;
  await page.mouse.move(box.x + 50, box.y + 50);
  await page.mouse.down();
  await page.mouse.move(box.x + 200, box.y + 200, { steps: 10 });
  await page.mouse.up();
  expect(await page.evaluate(() => (window as any).pts)).toEqual([['mousedown', 50, 50], ['mouseup', 200, 200]]);
});

// F-63 (WebGL): with the default preserveDrawingBuffer: false, toDataURL() after the frame is
// presented returns a blank image, so "not blank" checks fail on a scene that rendered fine.
const webgl = (preserve: boolean) => `<canvas id="scene" width="300" height="200"></canvas><p data-testid="render-status"></p>
<script>const gl=document.getElementById('scene').getContext('webgl',{preserveDrawingBuffer:${preserve}});
gl.clearColor(1,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT);
requestAnimationFrame(()=>requestAnimationFrame(()=>document.querySelector('[data-testid=render-status]').textContent='Ready'));</script>`;
const blankLength = async (page: import('@playwright/test').Page) => page.evaluate(() => {
  const c = document.createElement('canvas'); c.width = 300; c.height = 200; return c.toDataURL().length;
});
const sceneLength = async (page: import('@playwright/test').Page) =>
  page.evaluate(() => (document.querySelector('canvas#scene') as HTMLCanvasElement).toDataURL().length);

test('OLD: toDataURL on a default WebGL canvas returns the blank image after a frame', async ({ page }) => {
  await page.setContent(webgl(false));
  await expect(page.getByTestId('render-status')).toHaveText('Ready');
  expect(await sceneLength(page)).toBe(await blankLength(page));
});

test('with preserveDrawingBuffer: true the pixels are readable', async ({ page }) => {
  await page.setContent(webgl(true));
  await expect(page.getByTestId('render-status')).toHaveText('Ready');
  expect(await sceneLength(page)).not.toBe(await blankLength(page));
});

test('NEW: a screenshot of the canvas sees the rendered pixels either way', async ({ page }) => {
  await page.setContent(webgl(false));
  await expect(page.getByTestId('render-status')).toHaveText('Ready');
  const shot = await page.locator('canvas#scene').screenshot();
  const red = await page.evaluate(async (b64) => {
    const img = new Image(); img.src = 'data:image/png;base64,' + b64; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const x = c.getContext('2d')!; x.drawImage(img, 0, 0); return Array.from(x.getImageData(10, 10, 1, 1).data);
  }, shot.toString('base64'));
  expect(red).toEqual([255, 0, 0, 255]);
});

// F-63 (WebGL wait): calling getContext('webgl2') from the test before the app runs creates a
// WebGL2 context, and the app's own getContext('webgl') then returns null.
test('OLD: the waitForFunction getContext probe can steal the canvas context', async ({ page }) => {
  await page.setContent(`<canvas id="scene"></canvas>`);
  await page.waitForFunction(() => {
    const canvas = document.querySelector('canvas#scene') as HTMLCanvasElement;
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    return gl !== null;
  });
  const appContext = await page.evaluate(() => (document.querySelector('canvas#scene') as HTMLCanvasElement).getContext('webgl'));
  expect(appContext).toBeNull();
});
