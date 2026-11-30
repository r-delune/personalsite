// Verifies mix moods.
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url),
  sharp = createRequire(require.resolve("astro/package.json"))("sharp");
import { launchVisualBrowser, labUrl } from "./visual-browser.mjs";
const out = "artifacts/moods";
await mkdir(out, { recursive: true });
const browser = await launchVisualBrowser(),
  checks = [];
try {
  const page = await browser.newPage({
    viewport: { width: 1100, height: 760 },
  });
  await page.goto(`${labUrl}/sky?mood=dusk`);
  await page.waitForFunction(() => window.__sky);
  await page.evaluate(() => window.__sky.playTrack("mix:roam-mix-2026", 1800));
  await page.waitForFunction(
    () => window.__sky.state().time > 1700,
  );
  await page.waitForFunction(
    () => document.querySelector("#stage").dataset.mood === "dusk",
  );
  const source = await page.evaluate(
    async () => window.__sky.media(window.__sky.state().id).src,
  );
  const originals = [];
  for (const mood of ["drift", "warm-grain", "sunlit", "pulse", "dusk"]) {
    await page.getByRole("combobox", { name: "Mix mood" }).selectOption("dusk");
    await page.waitForTimeout(13000);
    const before = await page.locator("#stage canvas").screenshot();
    await page.getByRole("combobox", { name: "Mix mood" }).selectOption(mood);
    await page.waitForTimeout(18000);
    assert.equal(
      await page.evaluate(
        async () => window.__sky.media(window.__sky.state().id).src,
      ),
      source,
    );
    assert.equal(await page.locator("#stage").getAttribute("data-mood"), mood);
    const state = await page
      .locator("#stage")
      .evaluate((e) => ({ ...e.dataset }));
    assert.ok(Number(state.rim) <= 1.281, `rim cap ${state.rim}`);
    const after = await page.locator("#stage canvas").screenshot();
    await writeFile(`${out}/${mood}.png`, after);
    const pair = await sharp({
      create: { width: 1100, height: 400, channels: 3, background: "#0b0c0e" },
    })
      .composite([
        {
          input: await sharp(before).resize(550, 380).png().toBuffer(),
          left: 0,
          top: 20,
        },
        {
          input: await sharp(after).resize(550, 380).png().toBuffer(),
          left: 550,
          top: 20,
        },
        {
          input: Buffer.from(
            `<svg width="1100" height="20"><style>text{fill:#ddd;font:12px monospace}</style><text x="12" y="14">Dusk reference</text><text x="562" y="14">${mood} · same available 2026 mix</text></svg>`,
          ),
          left: 0,
          top: 0,
        },
      ])
      .png()
      .toBuffer();
    await writeFile(`${out}/${mood}-comparison.png`, pair);
    originals.push(pair);
    console.log(`Verified ${mood}`);
    checks.push({
      mood,
      nativeTime: await page.evaluate(
        async () => window.__sky.state().time,
      ),
      state,
    });
  }
  await sharp({
    create: { width: 1100, height: 2000, channels: 3, background: "#0b0c0e" },
  })
    .composite(originals.map((input, i) => ({ input, left: 0, top: i * 400 })))
    .png()
    .toFile(`${out}/contact-sheet.png`);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.waitForTimeout(1000);
  const still = await page
    .locator("#stage")
    .evaluate((e) => ({ ...e.dataset }));
  await page.waitForTimeout(1200);
  const later = await page
    .locator("#stage")
    .evaluate((e) => ({ ...e.dataset }));
  assert.equal(still.radius, later.radius);
  assert.equal(still.pose, later.pose);
  checks.push({ reducedMotion: true, stillCamera: true, state: later });
  await page.goto(`${labUrl}/cues`);
  await page.waitForFunction(() => window.__cues);
  assert.ok(await page.getByRole("button", { name: /26'/ }).count());
  await writeFile(
    `${out}/checks.json`,
    JSON.stringify(
      {
        note: "All comparisons use the single available 2026 mix. Per-mix reference evidence and real detector benchmark await missing masters.",
        checks,
      },
      null,
      2,
    ) + "\n",
  );
  console.log(
    "Five mood controls preserve native playback; rim cap checked; reduced-motion capture and A/B contact sheet saved.",
  );
} finally {
  await browser.close();
}
