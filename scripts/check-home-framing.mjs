// Run against the local dev server: node scripts/check-home-framing.mjs
import assert from 'node:assert/strict';
import { launchVisualBrowser, labUrl } from './visual-browser.mjs';

const browser = await launchVisualBrowser();
try {
  for (const [width, height] of [[1600, 1000], [1000, 1000], [735, 768], [375, 812]]) {
    const page = await browser.newPage({ viewport: { width, height } });
    // Exercise the idle first frame without a selected track or journey.
    await page.addInitScript(() => localStorage.setItem('scene-paused', 'true'));
    await page.goto(labUrl, { waitUntil: 'networkidle' });
    const { actual, expected } = await page.evaluate(async () => {
      const { initStage } = await import('/src/components/stage/runtime.ts');
      const { poseFor } = await import('/src/components/stage/coupling.ts');
      const controller = await initStage({ still: true });
      return {
        actual: controller.inspect().camera,
        expected: poseFor('home', innerWidth / innerHeight),
      };
    });
    assert.ok(Math.abs(actual.radius - expected.r) < 1e-6,
      `${width}x${height}: radius ${actual.radius}, expected ${expected.r}`);
    assert.deepEqual(actual.center, [expected.cx, expected.cy]);
    console.log(`${width}x${height}: home radius ${actual.radius}`);
    if (process.argv.includes('--screenshots')) await page.screenshot({ path: `/tmp/home-framing-${width}.png` });
    await page.close();
  }
} finally {
  await browser.close();
}
