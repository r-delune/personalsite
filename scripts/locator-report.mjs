// Provides locator report tooling.
import { readFile,writeFile } from 'node:fs/promises';
import { loadAlbumBoard } from './album-storyboard.mjs';
import {reconcileCards} from './shot-cards.mjs';
import { draftAlbum } from './storyboard-draft.mjs';
const args=process.argv.slice(2),arg=(name,fallback)=>args.includes(name)?args[args.indexOf(name)+1]:fallback;
const board=await loadAlbumBoard();
const before=JSON.parse(await readFile(arg('--before','.local-tracks/locator-authority-before.json'),'utf8'));
if(args.includes('--apply'))await draftAlbum({apply:true,regenerate:false});
const timingFile=arg('--timing','.local-tracks/locator-timing-vu.json');
let measurements=[];try{measurements=JSON.parse(await readFile(timingFile,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
const clean=s=>String(s).replaceAll('|','\\|').replaceAll('\n',' '),seconds=xs=>xs.map(t=>Number(t).toFixed(3)).join(', ');
const out=['# Part 1: locator authority and timing','',
  'Part 2 design choices and music reactivity are out of scope. No push or deployment.',
  '', '116 saved cards were retained, including their notes, statuses and controls. Unmatched cards are listed below and remain private. The original snapshot is retained in `.local-tracks/locator-authority-before.json`.',
  '', 'Export origins are unconfirmed in the current selected authoring documents. The timing table checks render commits against imported locators; it does not certify alignment to an unverified export origin.',
  '', '## Changes', '',
  '- Locator-backed plans retain 0, locator majors and explicit manual splits. Inferred splits are removed; gaps over 90 seconds are warnings.',
  '- Cards retain notes, statuses and controls. Reconciliation reserves name/occurrence matches, then one-for-one renames, then bounded time matches (2 seconds for time-only cards, 4 seconds for named cards). Orphans are retained at the top of the board with explicit reattachment.',
  '- Headline weather, palette, face, texture and arc light controls reach 70% at the locator, with a 0.5 second lead and 3 second settle. Reduced motion cuts at the boundary. Seeks use the same persistent blend curve.',
  '- ALS tempo target events are integrated in quarter-note space. Constant maps use single BPM; the changing map on Sometimes Rain++ is integrated, not converted with one BPM. Curved tempo envelopes are rejected rather than silently approximated.',
  '- AV cover clicks start track 1 at time 0 and enter focus; a separate Tracks link retains browsing. Audio album cover links remain unchanged.',
  '- Runtime projections strip private section/card notes. The timing diagnostic stays local at `/lab/storyboard?album=vu&timing=1`.',
  '', '## Per-track reconciliation', ''];
for(const row of board.rows){
  const old=before.rows.find(r=>r.id===row.id);
  const changes=reconcileCards(old.cards,row.majors,old.majors).placements.filter(r=>r.state!=='kept').map(r=>({before:r.card.anchor,after:r.anchor??r.card.anchor,state:r.state,t:r.t}));
  out.push(`### ${row.title}`,'',`- Before boundaries: ${seconds(old.story.sections.map(s=>s.start))}.`, `- After boundaries: ${seconds(row.story.sections.map(s=>s.start))}.`,
    `- Manual starts retained: ${seconds(row.sectionPlan?.starts.filter(s=>s.source==='manual').map(s=>s.at)||[])||'none'}.`,
    `- Tempo: ${row.timing.source}; export origin ${row.timing.origin} quarter notes.`,
    `- Render/reference drift: ${row.timing.drift===null?'unverified (no export endpoint)':`${(row.timing.drift*1000).toFixed(1)} ms against ${row.timing.reference}; this is a range mismatch flag, not a measured musical offset`}.`,
    `- Cards: ${row.cards.length} retained; ${changes.filter(r=>r.state!=='orphaned').length} re-anchored/moved/renamed; ${changes.filter(r=>r.state==='orphaned').length} orphaned.`,'');
  if(changes.length){out.push('| Previous anchor | Result | New anchor/time |','| --- | --- | --- |');for(const c of changes)out.push(`| ${clean(c.before.locator||`${c.before.fallbackT.toFixed(3)} s`)} | ${c.state} | ${c.state==='orphaned'?'Reattach on board':`${clean(c.after.locator)} · ${c.after.fallbackT.toFixed(3)} s`} |`);out.push('');}
  const repeated=row.story.sections.flatMap((s,i)=>i&&s.surface?.[0]&&s.surface[0]===row.story.sections[i-1].surface?.[0]?[`Adjacent authored surface worlds retained at ${s.start.toFixed(3)} s after inferred subdivisions were removed.`]:[]);
  const warnings=[...row.locatorReport.errors,...row.locatorReport.warnings,...row.sectionPlan?.warnings||[],...repeated];if(warnings.length){out.push('Timing/structure flags:','');for(const w of warnings)out.push(`- ${clean(w)}`);out.push('');}
}
out.push('## Render-loop timing measurements','',
  'The diagnostic observes the actual section blend after each render. It records the first actual rendered frame at or above 70%, along with the preceding frame interval. The delta includes frame cadence; no subframe precision is claimed. Audible ticks are scheduled against Web Audio shortly before each locator. Initial time-0 locators establish the opening look and have no preceding section crossing to measure (Eve has only this locator). Their initial commit is covered by the unit checks. These measurements test transition timing relative to the imported locator; they do not certify that an export origin matches the music.', '');
if(measurements.length){out.push('| Track | Locator | Locator s | Visual 70% s | Δ ms | Frame interval ms | Observed blend |','| --- | --- | ---: | ---: | ---: | ---: | ---: |');for(const m of measurements)out.push(`| ${clean(m.track)} | ${clean(m.locator)} | ${m.at.toFixed(3)} | ${m.measured.toFixed(3)} | ${m.deltaMs.toFixed(1)} | ${m.frameMs.toFixed(1)} | ${m.blend.toFixed(3)} |`);}
else out.push('Pending browser capture. No measured timing results are claimed.');
out.push('', '## Validation', '', 'See final check results added below. No deployment or push.', '');
await writeFile('CODEX-LOCATORS.md',out.join('\n'));
console.log(`Wrote CODEX-LOCATORS.md (${board.rows.length} tracks, ${measurements.length} timing measurements).${args.includes('--apply')?' Rebuilt local bundles without regenerating designs.':''}`);
