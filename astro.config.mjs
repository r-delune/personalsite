import { readFileSync } from "node:fs";
import { albumExperience } from "./scripts/catalogue-apply.mjs";
import { defineConfig } from "astro/config";
import { loadEnv } from "vite";
import { siteOrigin } from "./scripts/site-config.mjs";
import { launchAssets } from "./scripts/launch-assets.mjs";
import {stageBundleReport} from "./scripts/stage-bundle-report.mjs";
import preact from "@astrojs/preact";
import mdx from '@astrojs/mdx';
import { localMixPlugin } from './scripts/local-mix-plugin.mjs';
import { photoReview } from './src/lab/photo-integration.mjs';
import { stageLab } from './src/lab/integration.mjs';
import { writingDesk } from './scripts/writing-desk.mjs';
import { albumManager } from './scripts/catalogue-edits.mjs';
import { devWatch } from './scripts/dev-watch.mjs';
import { developmentSections } from './scripts/development-sections.mjs';
import { localTracks } from './scripts/local-tracks.mjs';

// Astro takes a config object, not a function: read the mode from the CLI so
// `--mode preview` and `.env.<mode>` files keep working.
const argv = process.argv;
const modeFlag = argv.indexOf("--mode");
const mode =
  modeFlag > -1 ? argv[modeFlag + 1] : argv.includes("build") ? "production" : "development";
const env = loadEnv(mode, process.cwd(), "");
const preview = mode === "preview" || env.PREVIEW === "1";
if (argv.includes("build") && mode !== "preview" && env.PREVIEW === "1")
  throw new Error("PREVIEW=1 cannot be used with a production build. Use pnpm build:preview instead.");

// The catalogue flag also controls private AV renderer code at compile time.
const catalogueEdits = JSON.parse(readFileSync(new URL('./inputs/catalogue-edits.json', import.meta.url), 'utf8'));
const catalogueFeed = JSON.parse(readFileSync(new URL('./src/content/showcase.json', import.meta.url), 'utf8'));
const avReleaseEnabled = catalogueFeed.albums.some(album => album.active !== false && !catalogueEdits.albums[album.name]?.archived && albumExperience(album.name, catalogueEdits) === 'audiovisual');
export default defineConfig({
  site: siteOrigin(process.env.PUBLIC_SITE_URL || env.PUBLIC_SITE_URL),
  trailingSlash: "never",
  redirects: {
    "/mixes/year-22": "/mixes/year-21",
    "/mixes/year-20-sleep": "/mixes/holiday-fizzler",
  },
  security: { csp: {
    directives: ["default-src 'self'", "base-uri 'none'", "object-src 'none'", "worker-src 'self'", "manifest-src 'self'", "form-action 'none'", "img-src 'self' data: https:", `media-src 'self' https:${preview ? " http://127.0.0.1:4357 http://localhost:4357" : ""}`, "connect-src 'self' https:"],
    scriptDirective: { resources: ["'self'"] },
    styleDirective: { resources: [
      { resource: "'self'", kind: "element" },
      { resource: "'unsafe-inline'", kind: "attribute" },
    ] },
  } },
  output: "static",
  // Cloudflare serves the matching rules in public/_redirects.
  // Page CSS stays in external files: the CSP hashes only the first page's inline styles,
  // so inline <style> from a client-side navigation would be blocked.
  build: { format: "file", redirects: false, inlineStylesheets: "never" },
  integrations: [preact(), mdx(), stageLab(), photoReview(), developmentSections(), writingDesk(), albumManager(), localTracks({ directory: process.env.LOCAL_TRACKS_DIR || env.LOCAL_TRACKS_DIR }), launchAssets({ preview })],
  markdown: { shikiConfig: { theme: 'github-dark' } },
  vite: {
    define: { "import.meta.env.PUBLIC_AV_RELEASE_ENABLED": JSON.stringify(avReleaseEnabled) },
    // Keep the lazy renderer dependency cacheable independently of authored stage code.
    build: {rolldownOptions:{output:{codeSplitting:{groups:[{name:'three-vendor',test:/node_modules[\\/]three[\\/]/,priority:20}]}}}},
    plugins: [localMixPlugin(), devWatch(), ...(process.env.STAGE_BUNDLE_REPORT ? [stageBundleReport()] : [])],
    server: {
      ...(process.env.PHONE_DEV_SERVER === '1' ? { strictPort: true } : {}),
      // Accept only the explicitly configured private Tailscale hostname.
      ...(env.LOCAL_REMOTE_HOST && /^[a-z0-9-]+\.[a-z0-9-]+\.ts\.net$/.test(env.LOCAL_REMOTE_HOST)
        ? { allowedHosts: [env.LOCAL_REMOTE_HOST] } : {}),
    },
  },
  devToolbar: { enabled: false },
  prefetch: { prefetchAll: false, defaultStrategy: "hover" },
});
