// `pnpm dev`: runs the Astro dev server and restarts it by itself when the
// code that runs inside the server changes (the writing desk, /albums,
// publishing, local tracks, astro.config.mjs). Node loads that code once, so
// without a restart those changes would never take effect.
//
// Page and component changes don't need a restart; scripts/dev-watch.mjs makes
// sure the dev server notices every one of them.
import { spawn } from "node:child_process";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { connect } from "node:net";

const root = process.cwd();
// --ignore-lock keeps Astro in this terminal (it would otherwise move itself
// into the background when it detects an AI coding tool) and lets a restart
// start straight away.
const args = ["scripts/astro.mjs", "dev", "--host", "127.0.0.1", "--port", "4357", "--ignore-lock", ...process.argv.slice(2)];
// Server code: changes here need a fresh process.
const SERVER = [/^astro\.config\.mjs$/, /^scripts\/[^/]+\.mjs$/, /^scripts\/mixes\/[^/]+\.mjs$/, /^src\/pwa\/[^/]+\.mjs$/, /^\.env(\.local)?$/, /^\.cache\/restart-dev$/];
// Source files the server scripts import directly (storyboard compiler, worlds, techniques...) are
// server code too: an edit there changes what the storyboard compiles (Brian, 1 Dec).
let shared = new Set();
function sharedSources() {
  const found = new Set();
  try {
    for (const name of readdirSync(join(root, "scripts"))) {
      if (!name.endsWith(".mjs")) continue;
      const text = readFileSync(join(root, "scripts", name), "utf8");
      for (const match of text.matchAll(/['"]\.\.\/(src\/[^'"]+\.(?:ts|mjs))['"]/g)) found.add(match[1]);
    }
  } catch {}
  return found;
}
shared = sharedSources();
const isServerCode = (path) => SERVER.some((pattern) => pattern.test(path)) || shared.has(path);

function snapshot() {
  const files = new Map();
  const add = (path) => {
    try {
      const info = statSync(join(root, path));
      if (info.isFile()) files.set(path, `${info.mtimeMs}:${info.size}`);
    } catch {}
  };
  // Touch .cache/restart-dev to restart the server on purpose (Claude does this after server-side edits).
  for (const name of ["astro.config.mjs", ".env", ".env.local", ".cache/restart-dev", ...shared]) add(name);
  for (const folder of ["scripts", "scripts/mixes", "src/pwa"]) {
    try {
      for (const name of readdirSync(join(root, folder))) if (name.endsWith(".mjs")) add(`${folder}/${name}`);
    } catch {}
  }
  return files;
}

let child = null;
let restarting = false;
let stopping = false;
// Astro runs as a grandchild (scripts/astro.mjs picks the Node version), so
// signals go to the whole process group.
const signalGroup = (proc, signal) => {
  try {
    process.kill(-proc.pid, signal);
  } catch {
    try { proc.kill(signal); } catch {}
  }
};
// Wait until the old server has really let go of its port.
const portFree = () =>
  new Promise((resolve) => {
    const socket = connect({ host: "127.0.0.1", port: 4357 });
    socket.once("connect", () => { socket.destroy(); resolve(false); });
    socket.once("error", () => resolve(true));
  });
async function start() {
  for (let i = 0; i < 40 && !(await portFree()); i++) await new Promise((resolve) => setTimeout(resolve, 250));
  // No stdin: the server runs in its own process group and must never wait on the terminal.
  const proc = spawn(process.execPath, args, { stdio: ["ignore", "inherit", "inherit"], env: process.env, detached: true });
  child = proc;
  proc.on("exit", (code, signal) => {
    if (child === proc) child = null;
    if (stopping) return process.exit(code ?? 0);
    if (restarting) {
      restarting = false;
      void void start();
    } else if (child === null) {
      console.log(`\nThe dev server stopped (${signal || `exit ${code}`}). Fix the problem and save, and it will start again; Ctrl+C quits.`);
    }
  });
}
function restart(reason) {
  console.log(`\n↻ Restarting the dev server: ${reason} changed.\n`);
  const old = child;
  if (!old) return void void start();
  restarting = true;
  signalGroup(old, "SIGTERM");
  // If Astro doesn't stop in time, insist (only ever the old server).
  setTimeout(() => { if (old.exitCode === null && old.signalCode === null) signalGroup(old, "SIGKILL"); }, 8000);
}

let known = snapshot();
let pending = null;
setInterval(() => {
  const now = snapshot();
  const changed = [...new Set([...now.keys(), ...known.keys()])].filter((path) => now.get(path) !== known.get(path) && isServerCode(path));
  known = now;
  if (!changed.length) return;
  if (changed.some((path) => path.startsWith("scripts/"))) shared = sharedSources();
  // Wait for a burst of saves to settle before restarting once.
  clearTimeout(pending);
  pending = setTimeout(() => restart(changed.map((path) => relative(root, join(root, path))).join(", ")), 600);
}, 1000);

for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"])
  process.on(signal, () => {
    stopping = true;
    if (child) signalGroup(child, signal === "SIGHUP" ? "SIGTERM" : signal);
    else process.exit(0);
  });
void start();
