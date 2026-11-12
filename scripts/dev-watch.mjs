// Development only. Some file changes never reach the dev server's file
// watcher (edits made through other tools, network folders, some editors'
// atomic saves). This plugin checks the source folders every second and hands
// Vite any change it missed, so pages always show the current code.
import { readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

const FOLDERS = ["src", "inputs"];
const EXTENSIONS = /\.(astro|ts|tsx|js|mjs|css|json|md|mdx)$/;

function walk(folder, files) {
  let entries;
  try {
    entries = readdirSync(folder, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (entry.name.startsWith(".")) continue;
    const path = join(folder, entry.name);
    if (entry.isDirectory()) walk(path, files);
    else if (EXTENSIONS.test(entry.name)) {
      try {
        const info = statSync(path);
        files.set(path, `${info.mtimeMs}:${info.size}`);
      } catch {}
    }
  }
}

export function devWatch() {
  return {
    name: "personal-site-dev-watch",
    apply: "serve",
    configureServer(server) {
      const root = server.config.root;
      const scan = () => {
        const files = new Map();
        for (const folder of FOLDERS) walk(resolve(root, folder), files);
        return files;
      };
      let known = scan();
      const seen = new Map();
      for (const event of ["add", "change", "unlink"]) server.watcher.on(event, (file) => seen.set(resolve(file), Date.now()));
      const timer = setInterval(() => {
        const now = scan();
        const time = Date.now();
        for (const [file, stamp] of now) {
          const before = known.get(file);
          if (before === stamp) continue;
          // Vite already saw it: nothing to do.
          if ((seen.get(file) || 0) > time - 2500) continue;
          server.watcher.emit(before ? "change" : "add", file);
        }
        for (const file of known.keys()) if (!now.has(file) && (seen.get(file) || 0) < time - 2500) server.watcher.emit("unlink", file);
        known = now;
      }, 1000);
      timer.unref?.();
      server.httpServer?.once("close", () => clearInterval(timer));
    },
  };
}
