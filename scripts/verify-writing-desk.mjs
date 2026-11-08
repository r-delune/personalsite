import assert from "node:assert/strict";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { launchVisualBrowser } from "./visual-browser.mjs";
const base = process.env.WRITING_URL || "http://127.0.0.1:4357";
const browser = await launchVisualBrowser();
const context = await browser.newContext({
  viewport: { width: 1280, height: 1000 },
});
const page = await context.newPage();
page.setDefaultTimeout(15000);
const created = new Set();
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
await mkdir(".cache/writing-desk", { recursive: true });
try {
  await page.goto(`${base}/writing`);
  await page.getByRole("link", { name: "WRITE SOMETHING" }).click();
  await page
    .getByRole("textbox", { name: "Title", exact: true })
    .fill("A quiet place to begin");
  await page
    .getByRole("textbox", { name: "Your writing", exact: true })
    .fill("A first thought.\n\n**A little emphasis.**");
  await page
    .getByRole("status")
    .filter({ hasText: "Saved on your Mac" })
    .waitFor();
  const id = new URL(page.url()).searchParams.get("id");
  assert.ok(id);
  created.add(id);
  let saved = await (
    await context.request.get(`${base}/__writing/post?id=${id}`)
  ).json();
  assert.equal(saved.body, "A first thought.\n\n**A little emphasis.**");
  assert.equal(saved.draft, true);
  await page.getByRole("button", { name: "Preview", exact: true }).click();
  await page
    .frameLocator("iframe")
    .getByRole("heading", { name: "A quiet place to begin" })
    .waitFor();
  assert.equal(
    await page.frameLocator("iframe").locator("strong").innerText(),
    "A little emphasis.",
  );
  await page.getByRole("button", { name: "Keep writing" }).click();
  await page.getByRole("button", { name: "Focus", exact: true }).click();
  await page.waitForFunction(() =>
    document.documentElement.classList.contains("writing-focus"),
  );
  await page.screenshot({
    path: ".cache/writing-desk/desktop.png",
    fullPage: true,
  });
  await page.keyboard.press("Escape");
  const body = page.getByRole("textbox", { name: "Your writing", exact: true });
  await body.fill("A second thought.");
  await page
    .getByRole("status")
    .filter({ hasText: "Saved on your Mac" })
    .waitFor();
  await page.reload();
  await body.waitFor();
  await page.waitForFunction(
    () => document.querySelector(".desk-body")?.value === "A second thought.",
  );
  await page.getByText("Details & recovery", { exact: true }).click();
  await page
    .getByRole("button", { name: "Previous versions", exact: true })
    .click();
  await page.locator(".desk-history button").first().waitFor();
  const versions = await (
    await context.request.get(`${base}/__writing/history?id=${id}`)
  ).json();
  assert.ok(versions.length);
  const latest = await (
    await context.request.get(
      `${base}/__writing/version?id=${id}&name=${versions[0].name}`,
    )
  ).json();
  assert.match(latest.text, /A first thought/);
  await page.goto(`${base}/writing`);
  await page.getByRole("link", { name: /^A quiet place to begin/ }).click();
  await page.waitForFunction(
    () => document.querySelector(".desk-body")?.value === "A second thought.",
  );
  // An interrupted save keeps a recoverable draft even after reloading.
  await page.route("**/__writing/save", (route) => route.abort());
  await body.fill("Recovered after a failed save.");
  await page.getByRole("status").filter({ hasText: "Not saved" }).waitFor();
  page.on("dialog", (dialog) => dialog.accept());
  await page.reload();
  await page.waitForFunction(
    () =>
      document.querySelector(".desk-body")?.value ===
      "Recovered after a failed save.",
  );
  await page.unroute("**/__writing/save");
  await page.getByRole("button", { name: "Save now", exact: true }).click();
  await page
    .getByRole("status")
    .filter({ hasText: "Saved on your Mac" })
    .waitFor();
  // Stale tabs must not clobber edits on disk.
  const file = `src/content/posts/${id}`;
  const before = await readFile(file, "utf8");
  await writeFile(
    file,
    before.replace(
      "Recovered after a failed save.",
      "Changed outside this browser.",
    ),
  );
  await body.fill("My unmerged writing.");
  await page
    .getByRole("alert")
    .filter({ hasText: "changed elsewhere" })
    .waitFor();
  assert.match(await readFile(file, "utf8"), /Changed outside this browser/);
  assert.equal(await body.inputValue(), "My unmerged writing.");
  await page.setViewportSize({ width: 375, height: 812 });
  await page.screenshot({
    path: ".cache/writing-desk/mobile.png",
    fullPage: true,
  });
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
    false,
  );
  const forbidden = await context.request.post(`${base}/__writing/save`, {
    headers: {
      Origin: "https://example.org",
      "Content-Type": "application/json",
    },
    data: {},
  });
  assert.equal(forbidden.status(), 403);
  assert.deepEqual(errors, []);
  console.log(
    "Writing desk verified: creation, autosave, preview, focus, reload, draft links, recovery, history, conflicts, mobile layout, cross-origin rejection.",
  );
} catch (error) {
  await page
    .screenshot({ path: ".cache/writing-desk/failure.png", fullPage: true })
    .catch(() => {});
  console.error(
    "At failure:",
    page.url(),
    await page
      .locator(".writing-desk")
      .innerText()
      .catch(() => "no editor"),
  );
  throw error;
} finally {
  await context.close();
  await browser.close();
  for (const id of created) {
    await rm(`src/content/posts/${id}`, { force: true });
    await rm(`.writing-desk/history/${id}`, { recursive: true, force: true });
  }
}
