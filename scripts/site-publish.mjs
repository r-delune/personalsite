// One-click publishing from the local dev server (development only).
//
// The live site is built from the last commit (HEAD), never from uncommitted
// work, plus the local content that publishing is meant to ship: published
// writing in src/content/posts and album edits. The checked `dist` is then
// uploaded with the Mac's existing Wrangler login, exactly as LAUNCH.md and
// .github/workflows/deploy.yml describe.
import { spawn, execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  rmSync,
  symlinkSync,
  cpSync,
  writeFileSync,
  appendFileSync,
} from "node:fs";
import { join } from "node:path";

const SITE = "https://me.rdelune.dev";
const PROJECT = "rdelune-personalsite";
const WRANGLER = "wrangler@4.81.0";
// Local content that is published by these buttons rather than by commits.
export const PUBLISHED_CONTENT = ["src/content/posts", "inputs/catalogue-edits.json"];

const git = (root, ...args) =>
  execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();

// A clean environment: the dev server's own settings (NODE_ENV, Vite and Astro
// variables, local media paths) must never leak into the live build or uploads.
const keep = /^(PATH|HOME|USER|LOGNAME|SHELL|LANG|LC_\w+|TMPDIR|TERM|XDG_\w+|CLOUDFLARE_\w+|WRANGLER_\w+|HTTPS?_PROXY|NO_PROXY|NODE_EXTRA_CA_CERTS|SSL_CERT_FILE|PHOTO_PYTHON|SITE_PUBLISH_OFFLINE_TEST)$/i;
const cleanEnv = () => ({
  ...Object.fromEntries(Object.entries(process.env).filter(([key]) => keep.test(key))),
  NODE_ENV: "production",
});
let shared;
// One publisher per dev server, shared by the writing desk and /albums.
export const sharedPublisher = () => (shared ||= sitePublisher());
export function sitePublisher(root = process.cwd()) {
  let job = null;
  // Each recorder snapshots local content when a publish starts and writes
  // that snapshot as "live" only if the upload succeeds.
  const recorders = new Map();
  const logs = join(root, ".cache/site-publish");

  function run(command, args, options, log) {
    return new Promise((resolve, reject) => {
      appendFileSync(log, `\n$ ${command} ${args.join(" ")}\n`);
      const child = spawn(command, args, { ...options, stdio: ["ignore", "pipe", "pipe"] });
      let output = "";
      const take = (chunk) => {
        output += chunk;
        appendFileSync(log, chunk);
      };
      child.stdout.on("data", take);
      child.stderr.on("data", take);
      child.on("error", reject);
      child.on("close", (code) =>
        code === 0
          ? resolve(output)
          : reject(Object.assign(new Error(lastLines(output)), { output })),
      );
    });
  }
  // The clearest line of a failed check, e.g. "Writing \"X\": …".
  const lastLines = (text) =>
    text.match(/(?:AssertionError \[ERR_ASSERTION\]|Error): (.+)/)?.[1]?.trim() ||
    text.trim().split("\n").filter(Boolean).slice(-3).join(" ") ||
    "The command failed.";

  async function publish({ reason, expect = [], forbid = [], prepare }, pending) {
    mkdirSync(logs, { recursive: true });
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const log = join(logs, `${stamp}.log`);
    const work = join(logs, `build-${stamp}`);
    const commit = git(root, "rev-parse", "HEAD");
    const subject = git(root, "log", "-1", "--format=%s");
    const uncommitted = git(root, "status", "--porcelain", "--", ".", ...PUBLISHED_CONTENT.map((path) => `:!${path}`))
      .split("\n")
      .filter(Boolean).length;
    Object.assign(job, { commit: commit.slice(0, 7), subject, uncommitted, log });
    writeFileSync(log, `Publishing: ${reason}\nSite code: ${commit} ${subject}\nUncommitted changes left out: ${uncommitted}\n`);
    try {
      if (prepare)
        await prepare({
          step: (text) => (job.step = text),
          run: (command, args) => run(command, args, { cwd: root, env: cleanEnv() }, log),
        });
      job.step = "Preparing the last committed version of the site";
      mkdirSync(work);
      await run("sh", ["-c", `git archive --format=tar HEAD | tar -x -C "$1"`, "sh", work], { cwd: root }, log);
      for (const path of PUBLISHED_CONTENT) {
        rmSync(join(work, path), { recursive: true, force: true });
        if (existsSync(join(root, path))) cpSync(join(root, path), join(work, path), { recursive: true });
      }
      symlinkSync(join(root, "node_modules"), join(work, "node_modules"), "dir");
      // Approved travel photos are published from the private photo library,
      // as in ordinary local builds; originals and settings are never copied.
      if (existsSync(join(root, ".photo-pipeline")))
        symlinkSync(join(root, ".photo-pipeline"), join(work, ".photo-pipeline"), "dir");
      if (existsSync(join(root, "public/photos")))
        cpSync(join(root, "public/photos"), join(work, "public/photos"), { recursive: true });
      // A clean environment: the dev server's own settings (NODE_ENV, Vite and
      // Astro variables, local media paths) must never leak into the live build.
      const env = {
        ...cleanEnv(),
        PUBLIC_SITE_URL: SITE,
        PUBLIC_MIX_MEDIA_BASE: "https://audio.rdelune.dev/mixes",
        PUBLIC_PWA_ENABLED: "1",
      };
      // Tests without network can skip the hosted-audio check; publishing never does.
      if (!process.env.SITE_PUBLISH_OFFLINE_TEST) {
        job.step = "Checking hosted mix audio";
        await run(process.execPath, ["scripts/check-media.mjs", "--remote"], { cwd: work, env }, log);
      }
      job.step = "Building and checking the site";
      await run(process.execPath, ["scripts/build.mjs"], { cwd: work, env }, log);
      for (const path of expect)
        if (!existsSync(join(work, "dist", path)))
          throw new Error(`The built site is missing ${path}. Commit the latest site code, then try again.`);
      for (const path of forbid)
        if (existsSync(join(work, "dist", path)))
          throw new Error(`The built site still contains ${path}.`);
      job.step = "Uploading to me.rdelune.dev";
      const output = await run(
        "npx",
        ["--yes", WRANGLER, "pages", "deploy", "dist", "--project-name", PROJECT, "--branch", "main",
          "--commit-hash", commit, "--commit-message", reason.slice(0, 300), "--commit-dirty=true"],
        { cwd: work, env },
        log,
      );
      for (const record of pending) {
        try {
          record();
        } catch (error) {
          appendFileSync(log, `\nCould not record live state: ${error.message}\n`);
        }
      }
      Object.assign(job, {
        state: "done",
        step: "Live",
        preview: output.match(/https:\/\/[a-z0-9.-]+\.pages\.dev\S*/i)?.[0] || null,
        finishedAt: new Date().toISOString(),
      });
    } catch (error) {
      const login = /not logged in|wrangler login|authentication|CLOUDFLARE_API_TOKEN/i.test(error.output || error.message);
      Object.assign(job, {
        state: "failed",
        error: login
          ? "Cloudflare needs you to sign in. Run `npx wrangler@4.81.0 login` in Terminal once, then press Publish again."
          : error.message,
        finishedAt: new Date().toISOString(),
      });
    } finally {
      rmSync(work, { recursive: true, force: true });
    }
  }

  return {
    status: () => (job ? { ...job } : { state: "idle" }),
    recordLive: (key, snapshot) => recorders.set(key, snapshot),
    // Starts a deploy; resolves when it finishes. Only one runs at a time.
    start(options) {
      if (job?.state === "running") {
        const error = new Error("A publish is already running. Wait for it to finish.");
        error.status = 409;
        throw error;
      }
      job = { state: "running", step: "Starting", reason: options.reason, startedAt: new Date().toISOString(), urls: options.urls || [] };
      job.done = undefined;
      const pending = [...recorders.values()].map((snapshot) => snapshot());
      const done = publish(options, pending);
      return { status: { ...job }, done };
    },
  };
}
