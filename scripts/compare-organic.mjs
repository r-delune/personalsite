// Provides compare organic tooling.
import {readFile,writeFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
const out='artifacts/organic';
const before=JSON.parse(await readFile(`${out}/before-recordings.json`,'utf8'));
const after=JSON.parse(await readFile(`${out}/after-recordings.json`,'utf8'));
for(const recording of [...before.results,...after.results])assert.deepEqual(recording.errors,[]);
const quality=after.results.find(r=>r.scenario==='quality');
assert(quality.stats.some(s=>s.t>2&&s.t<3.5&&s.draw===1&&s.fade[2]>.01&&s.fade[2]<.99));
assert(quality.stats.some(s=>s.t>3.6&&s.t<6&&s.draw===.5));
assert(quality.stats.some(s=>s.t>6&&s.t<7.5&&s.draw===1&&s.fade[2]>.01&&s.fade[2]<.99));
for(const scenario of ['quality','arrival']) {
 const r=spawnSync('/usr/local/bin/ffmpeg',['-y','-loglevel','error','-i',`${out}/before-${scenario}.mp4`,'-i',`${out}/after-${scenario}.mp4`,'-filter_complex','[0:v]scale=720:450[left];[1:v]scale=720:450[right];[left][right]hstack=inputs=2[v]','-map','[v]','-an','-c:v','libx264','-crf','20','-pix_fmt','yuv420p','-movflags','+faststart',`${out}/${scenario}-comparison.mp4`],{encoding:'utf8'});
 if(r.status)throw new Error(r.stderr);
}
await writeFile(`${out}/index.html`,`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Organic particles — before and after</title><style>body{margin:32px auto;padding:0 24px;max-width:1440px;background:#0b0c0e;color:#d9d6cf;font:15px/1.6 system-ui}h1{font-size:26px;font-weight:500}h2{font-size:18px;margin-top:32px}video{display:block;width:100%;background:#000;border-radius:8px}a{color:#a9c5e5}.sources{display:flex;gap:24px;margin:12px 0}</style><h1>Organic particles</h1><p>Before on the left; after on the right. Identical particle seeds, camera, palette sources and control requests. The controlled scene clock isolates the visual changes; these comparisons do not require audio.</p><h2>Quality step</h2><p>Quality drops from full to half at 2s, then returns at 6s. The after version fades the affected random cohort for 1.5s, cutting only at zero; returning particles extend the range at zero and fade in.</p><video controls loop muted playsinline preload="metadata" src="quality-comparison.mp4"></video><div class="sources"><a href="before-quality.mp4">Full-size before</a><a href="after-quality.mp4">Full-size after</a></div><h2>Colour arrival</h2><p>The colour request advances from 2–5s. The after version carries colour from the limb out through the dust, with seeded offsets, individual easing and stable light/dark cover tones plus neutral grains.</p><video controls loop muted playsinline preload="metadata" src="arrival-comparison.mp4"></video><div class="sources"><a href="before-arrival.mp4">Full-size before</a><a href="after-arrival.mp4">Full-size after</a></div></html>\n`);
console.log('Organic comparisons and recorded quality-fade assertions pass.');
