// Provides album storyboard tooling.
import {planSurfaces} from './surface-synth.mjs';
import {planMusicCues} from './music-cues.mjs';
import {PARTICLE_STATES} from '../src/components/stage/particle-states.ts';
import {planParticleStates} from './particle-states.mjs';
import {DEVICE_NAMES,COLOUR_MODES} from '../src/components/stage/devices.ts';
import {locatorTiming} from './tempo-map.mjs';
import {validParticleLight} from '../src/components/stage/particle-light.ts';
import {validScoreLook,unpackPrivateStory} from '../src/components/stage/orchestration.ts';
import {validPalette} from './section-visuals.mjs';
import {selectWorlds,validSurface} from './surface-worlds.mjs';
import {planSections,actLabels} from './section-plan.mjs';
import {validWeatherCard} from '../src/components/stage/weather-cards.ts';
import {validParticleTuning} from '../src/components/stage/particle-tuning.ts';
import {validParticleRain} from '../src/components/stage/particle-weather.ts';
import {quietSkyCards} from './quiet-skies.mjs';
import {
  readFile,
  writeFile,
  rename,
  mkdir,
  readdir,
  stat,
  rm,
} from "node:fs/promises";
import { join } from "node:path";
import { createHash, randomUUID } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { ARCS, SIGS, parseLocators } from "./locators.mjs";
import { normalizeAnchor, locatorAnchorName, reanchorCards, reconcileCards } from "./shot-cards.mjs";

const run = promisify(execFile);
const readJSON = async (file) => JSON.parse(await readFile(file, "utf8"));
export const storyboardDigest = (value) =>
  createHash("sha256")
    .update(
      typeof value === "string" || Buffer.isBuffer(value)
        ? value
        : JSON.stringify(value),
    )
    .digest("hex");
export const CARD_STATUSES = ["draft", "looks-right", "redo"];
export const CHARACTERS = ["still", "flowing", "driving", "bright", "deep"];
const fail = (message) => {
  throw Object.assign(Error(message), { status: 400 });
};
export function validateCard(card) {
  if(card.particleTuning!==undefined&&!validParticleTuning(card.particleTuning))fail('Invalid particle tuning');
  if(card.surfaceSeed!==undefined&&(!Number.isInteger(card.surfaceSeed)||card.surfaceSeed<0||card.surfaceSeed>4294967295))fail('Invalid surface seed');
  if(card.surfacePreset!==undefined&&(typeof card.surfacePreset!=='string'||!/^[-a-z0-9]{1,64}$/.test(card.surfacePreset)))fail('Invalid surface preset');
  if(card.particles!==undefined&&!['auto',...PARTICLE_STATES].includes(card.particles))fail('Invalid particle state');
  if(card.deviceOverride!==undefined&&!['auto',...DEVICE_NAMES].includes(card.deviceOverride)||card.colourMode!==undefined&&!['auto',...COLOUR_MODES].includes(card.colourMode))fail('Invalid device or colour mode');
  if(!validParticleLight(Object.fromEntries(['backlight','wind','rays'].filter(key=>card?.[key]!==undefined).map(key=>[key,card[key]]))))fail('Invalid particle light');
  if(card?.palette!==undefined&&!validPalette(card.palette))fail('Invalid section palette');
  if(card?.surface!==undefined&&!validSurface(card.surface))fail('Invalid section surface');
  if(card?.texture!==undefined&&(!Array.isArray(card.texture)||card.texture.length!==5||card.texture.some(v=>!Number.isFinite(v)||v<0||v>1)))fail('Invalid section texture');
  if(card?.orchestration!==undefined&&!validScoreLook(card.orchestration))fail("Invalid orchestration look");
  if(card?.weather!==undefined&&!validWeatherCard(card.weather))fail("Invalid weather look");
  if(card?.progression!==undefined){
    const p=card.progression;
    if(!p||!['A','B','C','D','E','F'].includes(p.id)||!Number.isInteger(p.stage)||p.stage<1||p.stage>6||!['stage','break','beauty','peak','coda','ending'].includes(p.role)||
      p.daylight!==undefined&&(!Number.isFinite(p.daylight)||p.daylight<0||p.daylight>1)||p.override!==undefined&&!(Number.isInteger(p.override)&&p.override>=1&&p.override<=5||['break','beauty','peak'].includes(p.override))||
      ['flip','build','rising','eye'].some(k=>p[k]!==undefined&&typeof p[k]!=='boolean')||p.hit!==undefined&&(!Number.isFinite(p.hit)||p.hit<0||p.hit>1)||p.signature!==undefined&&!SIGS.includes(p.signature)||
      Object.keys(p).some(k=>!['id','stage','role','override','flip','build','hit','signature','rising','daylight','eye'].includes(k)))fail('Invalid progression card');
  }
  if (
    !card ||
    !card.anchor ||
    !Number.isFinite(card.anchor.fallbackT) ||
    card.anchor.fallbackT < 0 ||
    (card.anchor.locator !== undefined &&
      (typeof card.anchor.locator !== "string" ||
        !card.anchor.locator.trim())) ||
    !CARD_STATUSES.includes(card.status) ||
    !["locators", "inferred", "inferred-split", "manual", "edited", "score", "progression"].includes(card.source) ||
    (card.source === "locators" && !card.anchor.locator) ||
    typeof card.signature !== "boolean" ||
    (!["auto", "off"].includes(card.rain) && !validParticleRain(card.rain)) ||
    typeof card.note !== "string" ||
    card.note.length > 8000 ||
    !Number.isFinite(Date.parse(card.updatedAt))
  )
    fail("Invalid shot card: "+JSON.stringify({anchor:card?.anchor,status:card?.status,source:card?.source,signature:card?.signature,rain:card?.rain,updatedAt:card?.updatedAt}));
  if (
    (card.rung !== undefined &&
      (!Number.isInteger(card.rung) || card.rung < 1 || card.rung > 5)) ||
    (card.pose !== undefined &&
      (!Number.isInteger(card.pose) || card.pose < 0 || card.pose > 4)) ||
    (card.character !== undefined && !CHARACTERS.includes(card.character)) ||
    (card.overrideReason !== undefined &&
      (typeof card.overrideReason !== "string" ||
        card.overrideReason.length > 8000))
  )
    fail("Invalid card controls");
  if (
    card.paletteEmphasis !== undefined &&
    (!card.paletteEmphasis ||
      typeof card.paletteEmphasis !== "object" ||
      Array.isArray(card.paletteEmphasis) ||
      Object.keys(card.paletteEmphasis).some(
        (key) => !["key", "air"].includes(key),
      ) ||
      Object.values(card.paletteEmphasis).some(
        (tone) => tone !== 0 && tone !== 1,
      ))
  )
    fail("Choose an existing cover tone");
  const allowed = [
    "deviceOverride", "colourMode", "particles", "particleTuning", "surfaceSeed", "surfacePreset",
    "palette", "surface", "texture",
    "orchestration", "progression",
    "weather", "backlight", "wind", "rays",
    "anchor",
    "rung",
    "character",
    "paletteEmphasis",
    "pose",
    "signature",
    "rain",
    "note",
    "status",
    "source",
    "updatedAt",
    "overrideReason",
  ];
  if (
    Object.keys(card).some((key) => !allowed.includes(key)) ||
    Object.keys(card.anchor).some(
      (key) => !["locator", "fallbackT", "orphaned"].includes(key),
    )
  )
    fail("Unsupported card field");
  if(card.anchor.orphaned!==undefined&&typeof card.anchor.orphaned!=='boolean')fail('Invalid orphan state');
  return card;
}
export function validateAlbum(album) {
  if (
    album?.version !== 1 ||
    !/^[a-z0-9-]+$/.test(album.slug) ||
    !Array.isArray(album.runningOrder) ||
    !album.runningOrder.length ||
    new Set(album.runningOrder).size !== album.runningOrder.length ||
    album.album?.motif !== "rain" ||
    !album.album.ruleOverrides ||
    Array.isArray(album.album.ruleOverrides)
  )
    fail("Invalid album storyboard");
  if (Object.keys(album.tracks || {}).length !== album.runningOrder.length)
    fail("Album settings must match the running order");
  for (const id of album.runningOrder) {
    const t = album.tracks[id];
    if (
      !/^(?:(?:site|roam):\d+|draft:[a-f0-9]{12})$/.test(id) ||
      !t ||
      ![...ARCS, "locators"].includes(t.arc) ||
      !["full", "soft", "none"].includes(t.peak) ||
      !SIGS.includes(t.sig) ||
      !Number.isInteger(t.cap) ||
      t.cap < 1 ||
      t.cap > 5 ||
      !CARD_STATUSES.includes(t.status) ||
      typeof t.role !== "string" ||
      !t.role ||
      typeof t.handover !== "string" ||
      typeof t.note !== "string"
    )
      fail(`Invalid album settings for ${id}`);
  }
  if (
    Object.entries(album.album.ruleOverrides).some(
      ([key, reason]) =>
        !/^(?:[1-9]|10)$/.test(key) || typeof reason !== "string" || !reason.trim(),
    )
  )
    fail("Album rule overrides need a reason");
  return album;
}
export async function atomicStoryboardWrite(file, value) {
  await mkdir(join(file, ".."), { recursive: true });
  let old;
  try {
    old = await readFile(file, "utf8");
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  const next = JSON.stringify(value, null, 2) + "\n";
  if (old === next) return false;
  if (old !== undefined) {
    const backup = `${file}.last-good.${randomUUID()}.tmp`;
    await writeFile(backup, old, { mode: 0o600 });
    await rename(backup, `${file}.last-good`);
  }
  const temp = `${file}.${randomUUID()}.tmp`;
  await writeFile(temp, next, { mode: 0o600 });
  await rename(temp, file);
  return true;
}
export function cardPlacements(cards, majors, duration) {
  return reanchorCards(cards, majors)
    .filter((row) => row.card)
    .map((row) => ({
      ...row,
      t: row.t ?? row.card.anchor.fallbackT,
      active:
        row.state !== "orphaned" &&
        (row.t ?? row.card.anchor.fallbackT) < duration,
    }));
}
export function applyShotCards(story, cards, majors = [], settings = null) {
  const placements = cardPlacements(cards, majors, story.sections.at(-1).end);
  for (const { card, t, active } of placements) {
    if (!active) continue;
    const index = story.sections.findIndex(
      (section) => Math.abs(section.start - t) < 0.01,
    );
    if (index < 0) continue;
    const section = story.sections[index];
    if (card.rung !== undefined) section.rung = card.rung;
    if (card.character !== undefined) section.character = card.character;
    if (card.pose !== undefined)
      story.shots[index] = { at: section.start, pose: card.pose };
    section.signature = card.signature;
    section.rain = card.rain;
    for(const key of ['backlight','wind','rays'])if(card[key]!==undefined)section[key]=card[key];
    if (card.paletteEmphasis) section.paletteEmphasis = card.paletteEmphasis;
    if(card.source==='progression'&&card.progression){
      delete section.surface;delete section.texture;
      section.break=card.progression.role==='break';
      section.look={...section.look,palette:card.palette??story.palette};
      section.look.stream=[0,.12,.28,.5,.7,1][card.orchestration?.stage??0];section.look.flow=card.weather?.overrides.flow??.35;section.look.glow=card.weather?.overrides.glow??.4;
      delete section.look.flip;delete section.look.build;
      section.look.daylight=card.progression.daylight??.5;if(card.progression.eye)section.look.eye=true;
      if(card.progression.flip)section.look.flip=true;if(card.progression.build)section.look.build=true;
    }
    if (card.palette) section.look = {...section.look,palette:[...card.palette]};
    if (card.texture) section.texture = [...card.texture];
  }
  const worlds={};
  for(const {card,t,active} of placements){if(!active||!card.surface)continue;const index=story.sections.findIndex(s=>Math.abs(s.start-t)<.01);if(index>=0)worlds[index]=card.surface;}
  if(Object.keys(worlds).length)selectWorlds(story,null,story.title,worlds);
  if (settings && !cards.some(c=>c.source==='progression')) {
    const peak = story.sections.find(
      (section) =>
        story.arc.peak >= section.start && story.arc.peak < section.end,
    );
    if (settings.peak === "none") {
      story.signature = "none";
      for (const section of story.sections)
        section.rung = Math.min(section.rung ?? 1, settings.cap);
    } else if (peak) peak.rung = settings.peak === "full" ? 5 : 4;
  }
  return story;
}
export function enforceAlbumRules(album, rows) {
  const warnings = [],
    changes = [];
  const report = (rule, id, message) =>
    warnings.push({
      rule,
      id,
      message,
      overrideReason: album.album.ruleOverrides[String(rule)] || "",
    });
  const change = (rule, row, card, rung, message) => {
    if (card.rung === rung) return;
    if (
      card.status !== "draft" ||
      card.overrideReason ||
      album.album.ruleOverrides[String(rule)]
    ) {
      report(rule, row.id, message);
      return;
    }
    changes.push({ rule, id: row.id, from: card.rung, to: rung, message });
    card.rung = rung;
  };
  const full = rows.filter((row) => album.tracks[row.id].peak === "full");
  if (full.length > 3) report(1, "", `${full.length} full peaks exceeds three`);
  if (rows.length && album.tracks[rows.at(-1).id].peak !== "full")
    report(1, rows.at(-1).id, "The closer must own the biggest full peak");
  const counts = new Map();
  rows.forEach((row, i) => {
    const settings = album.tracks[row.id];
    const sig =
      settings.peak === "none"
        ? "none"
        : (row.story?.signature ?? settings.sig);
    if (sig !== "none") {
      counts.set(sig, (counts.get(sig) || 0) + 1);
      if (counts.get(sig) > 2)
        report(2, row.id, `${sig} appears more than twice`);
      const before = rows[i - 1] && album.tracks[rows[i - 1].id];
      const previousSignature = rows[i - 1]?.story?.signature ?? before?.sig;
      if (before?.peak !== "none" && previousSignature === sig)
        report(2, row.id, `Adjacent ${sig} signatures`);
    }
    if (i === 0 || i === rows.length - 1) {
      const first = row.cards.find(
        (card) => cardPlacements([card], row.majors, row.duration)[0]?.active,
      );
      if (first && first.rung > 2)
        change(3, row, first, 2, "Opener and closer start at rung 2 or below");
    }
    const previous = rows[i - 1];
    if (previous) {
      const last = previous.cards
        .filter(
          (card) =>
            cardPlacements([card], previous.majors, previous.duration)[0]
              ?.active,
        )
        .at(-1);
      const first = row.cards.find(
        (card) => cardPlacements([card], row.majors, row.duration)[0]?.active,
      );
      if (last && first && Math.abs(last.rung - first.rung) > 2)
        change(
          4,
          row,
          first,
          Math.max(
            1,
            Math.min(
              settings.cap,
              last.rung + (first.rung > last.rung ? 2 : -2),
            ),
          ),
          "Smooth the handover to within two rungs",
        );
      if (last && first && Math.abs(last.rung - first.rung) > 2)
        report(4, row.id, "Handover constraints still exceed two rungs");
      const previousPalette =
        previous.story?.sections.at(-1)?.look?.palette ?? previous.palette;
      const nextPalette = row.story?.sections[0]?.look?.palette ?? row.palette;
      if (JSON.stringify(previousPalette) !== JSON.stringify(nextPalette))
        report(4, row.id, "Handover uses different authored cover tones");
    }
    for (const card of row.cards) {
      if (card.rung > settings.cap && !card.signature)
        report(
          1,
          row.id,
          `${card.anchor.locator || card.anchor.fallbackT}: authored intensity exceeds cap ${settings.cap}`,
        );
      if (card.rain !== "off" && card.rung <= 2)
        changes.push({
          rule: 5,
          id: row.id,
          message: `Rain texture eligible at ${card.anchor.fallbackT}s`,
        });
    }
  });
  return { warnings, changes };
}
export function proposeCards({
  cards = [],
  story,
  structure,
  majors: authoredMajors,
  settings,
  now = new Date().toISOString(),
}) {
  const majors = structure?.majors || authoredMajors || [];
  const placements = cardPlacements(cards, majors, story.sections.at(-1).end);
  const next = [], consumed=new Set();
  for (const [sectionIndex, section] of story.sections.entries()) {
    const major = majors.find(
      (marker) => Math.abs(marker.t - section.start) < 0.01,
    );
    const old = placements.find(
      (row) => row.active && Math.abs(row.t - section.start) < 0.01,
    );
    if(old)consumed.add(old.card);
    if (old && old.card.status !== "draft") {
      next.push(old.card);
      continue;
    }
    const peak =
      story.arc.peak >= section.start && story.arc.peak < section.end;
    next.push({
      anchor: {
        ...(major && normalizeAnchor(locatorAnchorName(major)) ? { locator: normalizeAnchor(locatorAnchorName(major)) } : {}),
        fallbackT: section.start,
      },
      rung: section.rung,
      character: section.character || "flowing",
      ...(old?.card.weather ? {weather:structuredClone(old.card.weather)} : {}),
      ...(old?.card.orchestration ? {orchestration:structuredClone(old.card.orchestration)} : {}),
      ...(old?.card.palette ? {palette:structuredClone(old.card.palette)} : {}),
      ...(old?.card.surface ? {surface:structuredClone(old.card.surface)} : {}),
      ...(old?.card.texture ? {texture:structuredClone(old.card.texture)} : {}),
      ...(old?.card.paletteEmphasis
        ? { paletteEmphasis: old.card.paletteEmphasis }
        : {}),
      pose: story.shots[sectionIndex]?.pose ?? 0,
      signature: peak && settings.peak !== "none" && settings.sig !== "none",
      rain: old?.card.rain || "auto",
      note: old?.card.note || "",
      status: "draft",
      source: major ? "locators" : "inferred",
      updatedAt: old?.card.updatedAt || now,
      ...(old?.card.overrideReason
        ? { overrideReason: old.card.overrideReason }
        : {}),
    });
  }
  for (const row of placements) if(!consumed.has(row.card)) next.push(row.card);
  return quietSkyCards({title:story.title,duration:story.sections.at(-1).end,story,majors,doc:{cardsOnly:true},cards:next}).cards;
}
export function stillCacheKey(versionSha, card, lookHash) {
  return storyboardDigest({ versionSha, card, lookHash });
}
export async function loadAlbumBoard(root = process.cwd(), slug = "vu", options = {}) {
  if (!/^[a-z0-9-]+$/.test(slug)) fail("Invalid album slug");
  const cache = join(root, ".local-tracks"),
    directory = join(cache, "authoring");
  const album = validateAlbum(
    await readJSON(join(directory, `album-${slug}.json`)),
  );
  const library = await readJSON(join(cache, "studio/library.json"));
  let manifest = { entries: {} };
  try {
    manifest = await readJSON(join(cache, "manifest.json"));
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
  const files = (await readdir(directory)).filter(
    (name) => name.endsWith(".json") && !name.startsWith("album-"),
  );
  const documents = await Promise.all(
    files.map(async (file) => ({
      file: join(directory, file),
      doc: await readJSON(join(directory, file)),
    })),
  );
  const { makeStoryboard, paletteFromArt } =
    await import("./build-storyboards.mjs");
  const palette = await paletteFromArt(
    join(root, "public/artwork/optimized/vu.webp"),
  );
  const rows = [];
  for (const id of album.runningOrder) {
    const tune = library.tracks.find((track) => track.id === id);
    if (!tune?.selectedVersion) fail(`Missing selection for ${id}`);
    const selected=tune.selectedVersion;let info;
    try{info=await stat(selected.sourcePath);}catch(error){
      if(!options.allowUnavailable||error.code!=='ENOENT')throw error;
      const found=documents.find(({doc})=>doc.track?.id===selected.localId||doc.track?.stableId===id),doc=found?.doc??{shotCards:[],track:{slug:id.replace(':','-')}};
      rows.push({id,title:tune.title,selected,project:tune.project,settings:album.tracks[id],duration:selected.duration,palette,score:null,unavailable:true,doc,cards:doc.shotCards??[],file:found?.file,majors:[],structure:null,locatorReport:{errors:[],warnings:['Selected render is missing; analysis and source authoring are retained']},story:{version:1,title:tune.title,artist:'Roam',bpm:null,palette,sections:[{start:0,end:selected.duration,energy:0,dominant:'mid'}],shots:[{at:0,pose:0}]}});continue;
    }
    if (
      selected.bytes !== info.size ||
      Math.abs(selected.mtimeMs - info.mtimeMs) > 0.01
    )
      fail(`Selected recording changed for ${tune.title}`);
    const entry = manifest.entries[selected.localId.slice(6)];
    if (!entry || entry.sourceSha256 !== selected.sha256)
      fail(`Analyse the selected recording for ${tune.title} first`);
    const bundle = join(cache, "data", entry.key);
    const score = await readJSON(join(bundle, "score.json"));
    if (
      score.sourceSha256 !== selected.sha256 ||
      Math.abs(score.duration - selected.duration) > 2
    )
      fail(`Stale selected-version analysis for ${tune.title}`);
    const automatic = unpackPrivateStory(await readJSON(join(bundle, "storyboard.json")));
    const found =
      documents.find(({ doc }) => doc.track?.id === selected.localId) ||
      documents.find(({ doc }) => doc.track?.stableId === id);
    const authoring = found?.doc;
    let inspection = { locators: [], bpm: null, errors: [] };
    if (tune.project?.path) {
      const projectInfo = await stat(tune.project.path);
      const inspectionFile = join(
        cache,
        "project-inspections",
        storyboardDigest({
          inspectionVersion: 2,
          path: tune.project.path,
          size: projectInfo.size,
          mtime: projectInfo.mtimeMs,
        }) + ".json",
      );
      try {
        inspection = await readJSON(inspectionFile);
      } catch (error) {
        if (error.code !== "ENOENT") throw error;
        const { stdout } = await run(
          "python3",
          [
            join(root, "scripts/studio-projects.py"),
            "--inspect",
            tune.project.path,
          ],
          { maxBuffer: 16 * 1024 * 1024 },
        );
        inspection = JSON.parse(stdout);
        await atomicStoryboardWrite(inspectionFile, inspection);
      }
    }
    let timing;
    try { timing=locatorTiming(inspection,authoring,selected.duration); }
    catch(error){ throw Error(`${tune.title}: ${error.message}. Last-good authoring is retained.`); }
    const locators = timing.locators;
    const inRange=locators.filter(marker=>Number.isFinite(marker.t)&&marker.t>=0&&marker.t<=selected.duration+2);
    const locatorReport = parseLocators(inRange, selected.duration);
    for(const marker of locators.filter(marker=>!inRange.includes(marker)))locatorReport.warnings.push(`Outside selected render: ${marker.name} at ${marker.t.toFixed(2)}s`);
    locatorReport.warnings.push(...timing.warnings);
    if (inspection.errors?.length)
      locatorReport.errors.push(...inspection.errors);
    const structure = locatorReport.errors.length
      ? null
      : locatorReport.structure;
    const reviewed =
      authoring &&
      !authoring.cardsOnly &&
      authoring.source.masterSha256 === selected.sha256
        ? authoring
        : null;
    const settings = album.tracks[id];
    const sectionPlan=reviewed?null:planSections(automatic.sections,score,inspection.bpm||automatic.bpm,structure?.majors||[],authoring?.sectionPlan);
    let previousMajors=authoring?.structure?.majors||[];
    if(authoring?.sectionPlan?.locatorDigest){try{previousMajors=JSON.parse(authoring.sectionPlan.locatorDigest).map(([t,name])=>({t,name}));}catch{}}
    const rawCards=authoring?.shotCards || tune.shotCards || [];
    const reconciliation=reconcileCards(rawCards,structure?.majors||[],previousMajors);
    const cards=reconciliation.cards;
    const story = makeStoryboard(
      {
        id: selected.localId,
        title: tune.title,
        artist: "Roam",
        duration: selected.duration,
        bpm: inspection.bpm || reviewed?.bpm,
        structure,
        boundariesSec: sectionPlan
          ? sectionPlan.starts.map(section=>section.at)
          : structure
          ? structure.majors.map((major) => major.t)
          : reviewed
            ? reviewed.anchors.map((anchor) => anchor.seconds)
            : automatic.sections.map((section) => section.start),
      },
      score,
      palette,
      { authoring: reviewed??(authoring?.cardsOnly?{...authoring,shotCards:cards}:null), albumTrack: settings, sectionPlan },
    );
    const labels=actLabels(story.sections.map(section=>section.start),selected.duration);
    story.sections.forEach((section,i)=>{const planned=sectionPlan?.starts.find(s=>Math.abs(s.at-section.start)<.01),major=structure?.majors.find(m=>Math.abs(m.t-section.start)<.01);section.label=major?.label||major?.name||reviewed?.anchors.find(a=>Math.abs(a.seconds-section.start)<.01)?.name||planned?.label||labels[i];section.source=planned?.source||(reviewed?'reviewed':'detected');section.note=major?.name||planned?.note||'';if(major?.break)section.break=true;});
    const doc = authoring || {
      version: 1,
      cardsOnly: true,
      track: {
        id: selected.localId,
        stableId: id,
        slug: id.replace(":", "-"),
        duration: selected.duration,
      },
      source: {
        masterSha256: selected.sha256,
        projectSha256: tune.project?.sha256,
        projectPath: tune.project?.path,
      },
      shotCards: [],
    };
    rows.push({
      id,
      title: tune.title,
      selected,
      project: tune.project,
      settings,
      orchestration:album.orchestration?.tracks?.[id],
      duration: selected.duration,
      palette,
      score,
      moments: story.markers?.filter((marker) => marker.moment) || [],
      story,
      structure,
      majors:
        structure?.majors ||
        reviewed?.anchors.map((anchor) => ({
          name: anchor.name,
          t: anchor.seconds,
        })) ||
        [],
      locatorReport,
      timing,
      reconciliation:reconciliation.placements.map(({card,anchor,state,t})=>({before:card.anchor,after:anchor??card.anchor,state,t})),
      sectionPlan,
      cards,
      doc,
      file: found?.file || join(directory, `${id.replace(":", "-")}.json`),
      visualNotes: tune.visualNotes || "",
    });
  }
  let ordered=rows;
  try{const input=await readJSON(join(root,'inputs/vu-progressions.json')),edits=await readJSON(join(root,'inputs/catalogue-edits.json'));if(input.album){const {albumContexts}=await import('./album-arc.mjs');const arc=albumContexts(rows,library,edits,input);ordered=arc.rows;for(const row of ordered)row.albumArc=arc.contexts.get(row.id);}}catch(error){if(error.code!=='ENOENT')throw error;}
  const deviceInput=await readJSON(join(root,'inputs/vu-progressions.json'));
  if(deviceInput.album){const {planAlbumDevices}=await import('./devices.mjs');const devicePlans=planAlbumDevices(ordered,deviceInput);for(const row of ordered){const p=devicePlans.find(p=>p.id===row.id);row.deviceRows=p.rows;row.deviceClock=p.clock;row.world=p.world;row.albumIntensity=p.intensity;row.deviceColours=p.colours;row.evolution=p.evolution;row.deviceAudit=p;}}
  const voidBudgets=[{used:0},{used:0}];for(const [i,row]of ordered.entries()){row.particlePlan=planParticleStates(row,i,voidBudgets[i<5?0:1]);row.musicCues=planMusicCues(row,i);}
  let surfacePresets={};try{surfacePresets=await readJSON(join(root,'inputs/surface-presets.json'));}catch(error){if(error.code!=='ENOENT')throw error;}for(const row of ordered)row.surfaceCues=planSurfaces(row,surfacePresets);
  // Plan 53: each track's world and late reveal. Brian's choices live in their own file;
  // anything unset falls back to the default spread across the album.
  {const {defaultWorld,validWorld,validReveal}=await import('../src/components/stage/worlds.ts');let chosen={};
   try{chosen=(await readJSON(join(cache,'authoring',`worlds-${slug}.json`))).tracks??{};}catch(error){if(error.code!=='ENOENT')throw error;}
   for(const row of ordered){const d=defaultWorld(row.title),c=chosen[row.id]??{};row.worldKind={world:validWorld(c.world)?c.world:d.world,reveal:validReveal(c.reveal)?c.reveal:d.reveal,chosen:validWorld(c.world)||validReveal(c.reveal)};}}
  {const {readTechniques,techniqueRows}=await import('./technique-store.mjs'),{planTechniques}=await import('../src/components/stage/technique-plan.ts'),data=await readTechniques(root);for(const row of ordered){row.techniques=techniqueRows(row,data.tracks);row.techniqueScore=planTechniques(row.id,row.duration,row.story.sections,data.policy,false,row.worldKind?.world);}}
  {const {readNarrative}=await import('./narrative-store.mjs'),{narrativeFor}=await import('./narrative-vu.mjs'),chosen=await readNarrative(root);for(const row of ordered)row.narrative=narrativeFor(row,chosen[row.id]);}
  return {
    album:{...album,runningOrder:ordered.map(r=>r.id)},
    library,
    rows:ordered,
    cache,
    rainVerified: await verifiedRain(root),
  };
}

const boardQueues = new Map();
export function withStoryboardWrite(root, work) {
  const previous = boardQueues.get(root) || Promise.resolve();
  const operation = previous
    .catch(() => {})
    .then(async () => {
      const cache = join(root, ".local-tracks");
      await mkdir(cache, { recursive: true });
      const lock = join(cache, "storyboard.lock");
      try {
        await mkdir(lock);
      } catch (error) {
        if (error.code !== "EEXIST") throw error;
        let owner;
        try {
          owner = Number(await readFile(join(lock, "pid"), "utf8"));
        } catch {}
        let dead = false;
        if (owner) {
          try {
            process.kill(owner, 0);
          } catch (error) {
            dead = error.code === "ESRCH";
          }
        }
        if (!dead)
          throw Object.assign(
            Error("Storyboard is being saved elsewhere. Retry shortly."),
            { status: 409 },
          );
        await rm(lock, { recursive: true });
        await mkdir(lock);
      }
      try {
        await writeFile(join(lock, "pid"), String(process.pid));
        return await work();
      } finally {
        await rm(lock, { recursive: true, force: true });
      }
    });
  boardQueues.set(root, operation);
  return operation;
}

export function cardEditSource(card,patch){return Object.keys(patch).some(k=>!['note','status','overrideReason','anchor','deviceOverride','colourMode'].includes(k))?'edited':card.source;}
export function updateAlbumCard(input, root = process.cwd()) {
  return withStoryboardWrite(root, async () => {
    const board = await loadAlbumBoard(root, input.album || "vu");
    const row = board.rows.find((track) => track.id === input.id);
    if (!row) fail("Unknown storyboard track");
    if (input.revision !== storyboardDigest(row.doc))
      throw Object.assign(
        Error("Storyboard changed elsewhere. Reload before saving."),
        { status: 409 },
      );
    const card = row.cards[input.index];
    if (!card) fail("Unknown shot card");
    const allowed = [
      "deviceOverride", "colourMode", "particles", "particleTuning", "surfaceSeed", "surfacePreset",
      "anchor",
      "weather", "backlight", "wind", "rays",
      "rung",
      "character",
      "paletteEmphasis",
      "pose",
      "signature",
      "rain",
      "note",
      "status",
      "overrideReason",
    ];
    if (
      !input.patch ||
      Object.keys(input.patch).some((key) => !allowed.includes(key))
    )
      fail("Unsupported card edit");
    if(input.patch.anchor){
      const marker=row.majors.find(m=>(m.name===input.patch.anchor.locator||locatorAnchorName(m)===input.patch.anchor.locator)&&m.t===input.patch.anchor.fallbackT);
      if(!marker)fail('Choose a current locator to reattach this card.');
      if(cardPlacements(row.cards,row.majors,row.duration).some((p,i)=>i!==input.index&&p.active&&Math.abs(p.t-marker.t)<.01))fail('This locator already has a card.');
    }
    const weatherEdit=Object.hasOwn(input.patch,'weather');
    if(weatherEdit&&card.status==='looks-right'&&!input.confirmReviewed)throw Object.assign(Error('This section is marked looks right. Replace?'),{status:409});
    const candidate={...card,...input.patch,updatedAt:new Date().toISOString()};
    candidate.source=cardEditSource(card,input.patch);
    if(weatherEdit){candidate.status='draft';if(input.patch.weather===null)delete candidate.weather;}
    const next=validateCard(candidate);
    const ceiling =
      card.signature && row.settings.peak !== "none"
        ? row.settings.peak === "full"
          ? 5
          : 4
        : row.settings.cap;
    if (Object.hasOwn(input.patch,'rung') && next.rung > ceiling && !next.overrideReason?.trim())
      fail(`Rungs above ${ceiling} require a reason`);
    if (Object.hasOwn(input.patch, "particleTuning")) {
      // Keep only values that differ from the defaults (an all-default tuning removes the
      // field), and never let a tuning save push the private story past its size limit.
      const { PARTICLE_TUNING_DEFAULTS } = await import("../src/components/stage/particle-tuning.ts");
      const compact = Object.fromEntries(Object.entries(next.particleTuning ?? {})
        .filter(([key, value]) => key === "ramp" || Math.abs(value - (PARTICLE_TUNING_DEFAULTS[key] ?? NaN)) > 1e-6)
        .map(([key, value]) => [key, key === "ramp" ? value : Math.round(value * 100) / 100]));
      if (Object.keys(compact).length) next.particleTuning = compact; else delete next.particleTuning;
      const { privateWeatherStory, PRIVATE_STORY_BYTES } = await import("./weather-workbench.mjs");
      const size = (cards) => Buffer.byteLength(JSON.stringify(privateWeatherStory({ ...row, cards })));
      const before = size(row.cards), after = size(row.cards.map((c, i) => (i === input.index ? next : c)));
      if (after > PRIVATE_STORY_BYTES && after > before)
        throw Object.assign(Error(`Not saved: this track's visual story would be ${after} bytes, over the ${PRIVATE_STORY_BYTES}-byte limit. Tune fewer sections, or reset one to the defaults.`), { status: 422 });
    }
    const cards = row.cards.map((existing, index) =>
      index === input.index ? next : existing,
    );
    const doc = { ...row.doc, shotCards: cards, visualNotes: row.visualNotes };
    await atomicStoryboardWrite(row.file, doc);
    const manifestFile = join(board.cache, "manifest.json"),
      manifest = await readJSON(manifestFile);
    manifest.entries[row.selected.localId.slice(6)].storyboardStale = true;
    await atomicStoryboardWrite(manifestFile, manifest);
    const tune = board.library.tracks.find((track) => track.id === row.id);
    tune.shotCards = cards;
    tune.storyboardStale = true;
    board.library.history.push({
      at: new Date().toISOString(),
      action: "storyboard:edit",
      id: row.id,
      index: input.index,
      previous: card,
      next,
    });
    const { saveLibrary } = await import("./studio-library.mjs");
    await saveLibrary(board.library, root);
    return { revision: storyboardDigest(doc), card: next, stale: true };
  });
}

export async function storyboardLookHash(root = process.cwd()) {
  const files = [
    "runtime.ts",
    "scene.ts",
    "section-look.ts",
    "signatures.ts",
    "particle-weather.ts",
    "particle-light.ts",
    "face-noise.ts",
    "arc-ladder.ts",
    "params.ts",
    "surface-colour.ts",
    "storyboard.ts",
    "look-pass.ts",
  ];
  return storyboardDigest(
    await Promise.all(
      files.map((file) =>
        readFile(join(root, "src/components/stage", file), "utf8"),
      ),
    ),
  );
}
export async function verifiedRain(root = process.cwd()) {
  try {
    const report = await readJSON(
      join(root, ".local-tracks/storyboard-rain-verification.json"),
    );
    return (
      report.passed === true &&
      report.recipe === (await storyboardLookHash(root))
    );
  } catch (error) {
    if (error.code === "ENOENT") return false;
    throw error;
  }
}
