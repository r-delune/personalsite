// Local GPU/shader smoke test and stills for the particle-led surface effects.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { launchVisualBrowser, labUrl } from './visual-browser.mjs';

const out = 'artifacts/surface-effects';
await mkdir(out, { recursive: true });
const story = JSON.parse(await readFile('public/data/storyboards/188598993.json', 'utf8'));
const browser = await launchVisualBrowser();
const report = { samples: [], errors: [] };
try {
  for (const [mode, width, quality] of [
    ['particles', 1440, 1], ['earth', 1440, 1], ['amber', 1440, 1],
    ['colour', 1440, 1], ['earth', 390, 1], ['earth', 390, .25],
  ]) {
    const page = await browser.newPage({ viewport: { width, height: width > 767 ? 900 : 844 } });
    page.on('pageerror', error => report.errors.push(error.message));
    page.on('console', message => {
      if (message.type() === 'error' && !message.text().includes('404')) report.errors.push(message.text());
    });
    await page.route('**/data/storyboards/mix-roam-mix-2026.json', route => route.fulfill({ json: story }));
    await page.goto(`${labUrl}/lab?mock=0&inscriptions=0&quality=${quality}&moon=0.5&surface-preview=${mode}`);
    await page.waitForFunction(() => window.__lab?.controller && window.__lab.writer.bridge.getSnapshot().scoreAvailable);
    await page.evaluate(() => {
      const lab = window.__lab;
      lab.writer.ui('storyboard'); lab.state.phase = 'playing'; lab.state.playing = false;
      lab.seek(15);
    });
    await page.waitForFunction(() => window.__lab.controller.inspect().faceGlow[0] > 0);
    await page.waitForTimeout(mode === 'earth' ? 8000 : 5000);
    const uniforms = await page.evaluate(() => window.__lab.controller.inspect());
    assert.ok(uniforms.faceGlow[0] > 0, 'existing overall energy drives particles');
    if (mode === 'particles') assert.equal(uniforms.surfaceMood[0], 0, 'ordinary passage has no amber wash');
    if (mode === 'earth') {
      assert.ok(quality < .5 ? uniforms.surfaceMood[1] < .01 : uniforms.surfaceMood[1] > .9, 'Earth obeys quality budget');
    }
    const gpu = await page.evaluate(async () => {
      const samples = [];
      for (let i = 0; i < 50; i++) {
        await new Promise(resolve => setTimeout(resolve, 35));
        const ms = window.__lab.stats().gpuMs;
        if (ms != null) samples.push(ms);
      }
      samples.sort((a, b) => a - b);
      return { medianMs: samples[Math.floor(samples.length / 2)] ?? null, p95Ms: samples[Math.floor(samples.length * .95)] ?? null };
    });
    await page.addStyleTag({ content: '.lab-panel,.lab-timeline,.lab-strip,.lab-mock{visibility:hidden!important}' });
    await page.locator('#stage canvas').screenshot({ path: `${out}/${mode}-${width}-${quality}.png` });
    if (mode === 'particles') {
      await page.evaluate(() => window.__lab.state.phase = 'buffering');
      await page.waitForTimeout(350);
      const held = await page.evaluate(() => window.__lab.controller.inspect().surfaceMood);
      await page.waitForTimeout(500);
      assert.deepEqual(await page.evaluate(() => window.__lab.controller.inspect().surfaceMood), held);
      await page.evaluate(() => window.__lab.writer.motion(true, false));
      await page.waitForTimeout(1500);
      const frames = await page.locator('#stage').getAttribute('data-frames');
      await page.waitForTimeout(700);
      assert.equal(await page.locator('#stage').getAttribute('data-frames'), frames);
    }
    report.samples.push({ mode, width, quality, gpu, uniforms });
    await page.close();
  }
  assert.deepEqual(report.errors, []);
} finally {
  await browser.close();
  await writeFile(`${out}/verification.json`, JSON.stringify(report, null, 2) + '\n');
}
console.log(JSON.stringify(report.samples.map(({ mode, width, quality, gpu }) => ({ mode, width, quality, gpu }))));
