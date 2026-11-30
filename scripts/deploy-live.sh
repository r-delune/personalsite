#!/bin/bash
# Push main and deploy the last commit to me.rdelune.dev from this Mac (Wrangler login).
# Run: bash ~/Desktop/Code/rdelune/personalsite/scripts/deploy-live.sh   Log: .cache/deploy-live.log
# Same steps as scripts/site-publish.mjs: build HEAD in a clean folder, upload with the Mac's Wrangler login.
set -euo pipefail
ROOT="$HOME/Desktop/Code/rdelune/personalsite"
mkdir -p "$ROOT/.cache"; LOG="$ROOT/.cache/deploy-live.log"
exec > >(tee "$LOG") 2>&1
cd "$ROOT"
COMMIT=$(git rev-parse HEAD)
echo "Pushing $COMMIT"
git push origin main
WORK=$(mktemp -d /tmp/rdelune-fix49-XXXX)
git archive --format=tar HEAD | tar -x -C "$WORK"
for p in src/content/posts; do rm -rf "$WORK/$p"; [ -e "$ROOT/$p" ] && cp -R "$ROOT/$p" "$WORK/$p"; done
# Album edits as last published, not the unpublished drafts.
node -e 'const fs=require("fs");fs.writeFileSync(process.argv[2],JSON.stringify(JSON.parse(fs.readFileSync(process.argv[1],"utf8")).edits,null,2)+"\n")' "$ROOT/.local-tracks/catalogue-edits-live.json" "$WORK/inputs/catalogue-edits.json"
# A real copy (APFS clone, instant): a symlinked node_modules breaks Astro's compile cache.
cp -Rc "$ROOT/node_modules" "$WORK/node_modules"
[ -e "$ROOT/.photo-pipeline" ] && ln -s "$ROOT/.photo-pipeline" "$WORK/.photo-pipeline"
[ -d "$ROOT/public/photos" ] && cp -R "$ROOT/public/photos" "$WORK/public/photos"
cd "$WORK"
export NODE_ENV=production PUBLIC_SITE_URL=https://me.rdelune.dev PUBLIC_MIX_MEDIA_BASE=https://audio.rdelune.dev/mixes PUBLIC_PWA_ENABLED=1
node scripts/check-media.mjs --remote
node scripts/build.mjs
grep -l SKIP_WAITING dist/sw.js >/dev/null && echo "sw ok"
npx --yes wrangler@4.81.0 pages deploy dist --project-name rdelune-personalsite --branch main --commit-hash "$COMMIT" --commit-message "$(git -C "$ROOT" log -1 --format=%s)" --commit-dirty=true
echo "DEPLOY DONE"
