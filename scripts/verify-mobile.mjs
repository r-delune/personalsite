// Verifies mobile.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { launchVisualBrowser, labUrl } from './visual-browser.mjs';

// Run against the local dev server: node scripts/verify-mobile.mjs
const out = '/tmp/personalsite-mobile-review';
await mkdir(out, { recursive: true });
// Deterministic silent WAV avoids depending on the remote audio CDN for UI checks.
const samples = 8000 * 180;
const audioFixture = Buffer.alloc(44 + samples, 128);
audioFixture.write('RIFF', 0); audioFixture.writeUInt32LE(36 + samples, 4);
audioFixture.write('WAVEfmt ', 8); audioFixture.writeUInt32LE(16, 16);
audioFixture.writeUInt16LE(1, 20); audioFixture.writeUInt16LE(1, 22);
audioFixture.writeUInt32LE(8000, 24); audioFixture.writeUInt32LE(8000, 28);
audioFixture.writeUInt16LE(1, 32); audioFixture.writeUInt16LE(8, 34);
audioFixture.write('data', 36); audioFixture.writeUInt32LE(samples, 40);
const browser = await launchVisualBrowser();
try {
  for (const size of [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 768, height: 1024 }, { width: 844, height: 390 }]) {
    const page = await browser.newPage({ viewport: size, hasTouch: true, isMobile: true });
    page.setDefaultTimeout(15000);
    await page.route(/https:\/\/audio\.rdelune\.dev\/.*\.mp3/, route => {
      const range = /bytes=(\d+)-(\d*)/.exec(route.request().headers().range || '');
      const start = range ? Number(range[1]) : 0;
      const end = range && range[2] ? Math.min(Number(range[2]), audioFixture.length - 1) : audioFixture.length - 1;
      return route.fulfill({ status: range ? 206 : 200, contentType: 'audio/wav',
        headers: { 'accept-ranges': 'bytes', ...(range ? { 'content-range': `bytes ${start}-${end}/${audioFixture.length}` } : {}) },
        body: audioFixture.subarray(start, end + 1) });
    });
    await page.addInitScript(() => {
      const NativeAudio = window.Audio;
      window.Audio = function (...args) { const audio = new NativeAudio(...args); window.__mobileAudio = audio; return audio; };
    });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(labUrl);
    const dock = page.locator('.player-dock');
    await dock.waitFor();
    await page.screenshot({ path: `${out}/home-${size.width}.png` });
    const withinViewport = async selector => {
      for (const box of await page.locator(selector).evaluateAll(elements => elements.map(el => el.getBoundingClientRect().toJSON()))) {
        assert(box.left >= -1 && box.right <= size.width + 1 && box.top >= -1 && box.bottom <= size.height + 1, `${selector} outside ${size.width}: ${JSON.stringify(box)}`);
      }
    };
    await withinViewport('.player-dock');
    await page.locator('.dock-play').tap();
    await page.waitForFunction(() => document.querySelector('.player-dock')?.dataset.phase === 'playing').catch(async error => { console.log(await page.evaluate(() => ({ phase: document.querySelector('.player-dock')?.dataset.phase, audio: window.__mobileAudio && { ready: window.__mobileAudio.readyState, error: window.__mobileAudio.error?.message, src: window.__mobileAudio.src } }))); throw error; });
    assert.equal(await dock.getAttribute('data-expanded'), 'false', 'Play does not expand the touch player');
    await page.locator('.dock-toggle').tap();
    await page.waitForFunction(() => document.querySelector('.player-dock').dataset.expanded === 'true');
    await withinViewport('.dock-actions button,.dock-actions a,.dock-scrub');
    // Scrubbing uses a native range; keyboard input checks commit and audio time.
    const seek = page.locator('.dock-scrub input');
    await seek.focus();
    await seek.press('ArrowRight');
    await page.waitForFunction(() => window.__mobileAudio.currentTime >= 1);
    await seek.evaluate(el => { window.__seekEvents = []; for (const type of ['input', 'change', 'pointerdown', 'pointerup', 'pointercancel']) el.addEventListener(type, e => window.__seekEvents.push({ type, value: el.value })); });
    const scrubBox = await seek.boundingBox();
    await page.touchscreen.tap(scrubBox.x + scrubBox.width * .4, scrubBox.y + scrubBox.height / 2);
    await page.waitForFunction(() => window.__mobileAudio.currentTime > 50 && window.__mobileAudio.currentTime < 90).catch(async error => { console.log('seek', await page.evaluate(() => ({ events: window.__seekEvents, time: window.__mobileAudio.currentTime, value: document.querySelector('.dock-scrub input').value }))); throw error; });
    await page.screenshot({ path: `${out}/expanded-${size.width}.png` });
    await page.locator('.focus-btn').tap();
    await page.waitForFunction(() => document.documentElement.dataset.ui === 'storyboard');
    await withinViewport('.play-hud-exit,.play-hud .progress-hud,.grain-main');
    assert(await page.locator('.play-hud .progress-hud').evaluate(el => getComputedStyle(el).clipPath === 'none'));
    // Both an awake tap and an asleep tap on the sky retain focus mode.
    await page.touchscreen.tap(size.width / 2, 90);
    assert.equal(await page.getAttribute('html', 'data-ui'), 'storyboard');
    await page.waitForTimeout(3400);
    await page.touchscreen.tap(size.width / 2, 90);
    assert.equal(await page.getAttribute('html', 'data-ui'), 'storyboard');
    const focusSeek = await page.locator('.play-hud .progress-hud input').boundingBox();
    await page.touchscreen.tap(focusSeek.x + focusSeek.width * .6, focusSeek.y + focusSeek.height / 2);
    await page.waitForFunction(() => window.__mobileAudio.currentTime > 90 && window.__mobileAudio.currentTime < 130);
    await page.locator('.grain-main').tap();
    await page.waitForFunction(() => document.querySelector('.player-dock')?.dataset.phase === 'paused');
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${out}/focus-${size.width}.png` });
    await page.locator('.grain-main').tap();
    await page.waitForFunction(() => document.querySelector('.player-dock')?.dataset.phase === 'playing').catch(async error => { console.log(await page.evaluate(() => ({ phase: document.querySelector('.player-dock')?.dataset.phase, audio: window.__mobileAudio && { ready: window.__mobileAudio.readyState, error: window.__mobileAudio.error?.message, src: window.__mobileAudio.src } }))); throw error; });
    await page.locator('.play-hud-exit').tap();
    await page.waitForFunction(() => document.documentElement.dataset.ui === 'listen');
    await page.locator('.menu-trigger').tap();
    await page.locator('#mobile-menu[open]').waitFor();
    await page.getByRole('navigation', { name: 'Mobile primary' }).getByRole('link', { name: /Music/ }).tap();
    await page.waitForURL('**/music');
    await page.waitForTimeout(500);
    assert.equal(await page.evaluate(() => window.__mobileAudio.paused), false, 'Playback persists during navigation');
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'No horizontal overflow');
    if (size.width < 768) {
      assert(await page.locator('.art-play').first().evaluate(el => el.getBoundingClientRect().width >= 44));
    }
    await page.goto(`${labUrl}/mixes`);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const play = page.locator('.mix-row .row-play').first();
    assert(await play.evaluate(el => el.getBoundingClientRect().width >= 44));
    await page.screenshot({ path: `${out}/mixes-${size.width}.png` });
    assert.deepEqual(errors, []);
    console.log(`${size.width}×${size.height}: playback, expand, seek, focus, pause/resume, touch wake, navigation and overflow passed`);
    await page.close();
  }
  const desktop = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await desktop.goto(labUrl);
  await desktop.locator('.player-dock').waitFor();
  assert.equal(await desktop.locator('.player-dock').evaluate(el => getComputedStyle(el).backgroundColor), 'rgba(0, 0, 0, 0)');
  assert.equal(await desktop.locator('.dock-mobile-secondary').evaluate(el => getComputedStyle(el).display), 'none');
  await desktop.close();
  const reduced = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', hasTouch: true, isMobile: true });
  await reduced.goto(labUrl);
  await reduced.locator('.dock-toggle').tap();
  assert.equal(await reduced.locator('.dock-details').evaluate(el => getComputedStyle(el).transitionDuration), '0s');
  await reduced.close();
  console.log(`Desktop style and reduced motion passed. Screenshots: ${out}`);
} finally {
  await browser.close();
}
