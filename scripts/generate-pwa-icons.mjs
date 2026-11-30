// Generates pwa icons.
import { createRequire } from "node:module";
import { mkdir } from "node:fs/promises";
const require = createRequire(import.meta.url);
const sharp = createRequire(require.resolve("astro/package.json"))("sharp");
await mkdir("public/icons", { recursive: true });
const svg = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><rect width="512" height="512" fill="#0b0c0e"/><text x="256" y="320" text-anchor="middle" fill="#eae9e5" font-family="sans-serif" font-size="190" letter-spacing="-16">b∕d</text></svg>`,
);
for (const size of [180, 192, 512])
  await sharp(svg)
    .resize(size, size)
    .png({ compressionLevel: 9 })
    .toFile(`public/icons/icon-${size}.png`);
await sharp(svg).png({ compressionLevel: 9 }).toFile("public/icons/maskable-512.png");
// Release artwork is fetched and optimized by catalogue:sync. Do not overwrite
// current covers with the original three-album prototype artwork here.
