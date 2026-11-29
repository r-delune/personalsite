// Renders the per-route poster stills from the real scene through the same
// lens, with the real route poses and bridge exclusion rectangles. Run with the dev server up:
//   pnpm dev   (in another terminal)
//   pnpm exec playwright install chromium   (once, if Chrome is not installed)
//   pnpm posters
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
const require = createRequire(import.meta.url);
const astroRequire = createRequire(require.resolve("astro/package.json"));
const sharp = astroRequire("sharp");
import { launchVisualBrowser, labUrl as base } from "./visual-browser.mjs";
/** @param {import('playwright').Page} page */
async function initialiseStill(page) {
  for(let attempt=0;attempt<3;attempt++) {
    try {
      await page.waitForLoadState('networkidle');
      await page.evaluate(async()=>{
        await document.fonts.ready;
        const {initStage}=await import('/src/components/stage/runtime.ts');
        await initStage({still:true});
      });
      return;
    } catch(error) {
      // A live Astro server may reload after a build updates its content cache.
      if(attempt===2 || !String(error).includes('Execution context was destroyed'))throw error;
    }
  }
}
const groups = { home: "/", listen: "/music", mixes: "/mixes", read: "/about" };
// Capture enough horizontal sky for each aspect-ratio band. Display is scaled
// by height, so extra sky can be cropped without enlarging the globe.
const sizes = { "": [2400, 1000, 1], "-tablet": [1248, 1000, 1], "-mobile": [600, 812, 2] };
mkdirSync("public/poster", { recursive: true });
const browser = await launchVisualBrowser();
const outputs=[];
try {
for (const [group, route] of Object.entries(groups).filter(([group])=>!process.argv.includes("--home-only")||group==="home")) {
  for (const [suffix, [width, height, scale]] of Object.entries(sizes)) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
    // Defer the automatic runtime so this explicitly uses the still lens.
    await page.addInitScript(() => localStorage.setItem("scene-paused", "true"));
    await page.goto(`${base}${route}`);
    await initialiseStill(page);
    await page.waitForFunction(() => window.__stageReady === true, null, { timeout: 30000 });
    await page.waitForTimeout(500);
    // Export the framebuffer, excluding CSS shades, text and controls.
    const png = Buffer.from(await page.locator("#stage canvas").evaluate(canvas => canvas.toDataURL("image/png").split(",")[1]), "base64");
    const out = `public/poster/${group}${suffix}.avif`;
    outputs.push([out,await sharp(png).avif({ quality: 50, effort: 6 }).toBuffer()]);
    await page.close();
  }
}
} finally {await browser.close();}
// Batch writes after capture so Vite does not reload the next capture page.
for(const [path,bytes] of outputs) { writeFileSync(path,bytes);console.log(path); }
