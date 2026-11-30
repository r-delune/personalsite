// Provides storyboard draft tooling.
import {stripStoryboardNotes} from './storyboard-privacy.mjs';
import { pathToFileURL } from "node:url";
import { join } from "node:path";
import { readFile } from "node:fs/promises";
import {
  loadAlbumBoard,
  proposeCards,
  enforceAlbumRules,
  validateCard,
  atomicStoryboardWrite,
  cardPlacements,
  storyboardDigest,
  applyShotCards,
  withStoryboardWrite,
} from "./album-storyboard.mjs";
import { writeAnalysisBundle, prepareAnalysisStory } from "./track-authoring.mjs";
import { validStoryboard } from "../src/components/stage/storyboard.ts";
import { saveLibrary } from "./studio-library.mjs";

export async function draftAlbum(options = {}) {
  if((options.slug??'vu')==='vu'&&options.regenerate!==false){const {rebuildProgressions}=await import('./progressions.mjs');return rebuildProgressions({root:options.root,write:options.apply===true});}
  const root = options.root || process.cwd();
  return options.apply
    ? withStoryboardWrite(root, () => generateAlbum(options))
    : generateAlbum(options);
}
async function generateAlbum({
  root = process.cwd(),
  slug = "vu",
  apply = false,
  regenerate = true,
} = {}) {
  const board = await loadAlbumBoard(root, slug);
  const reanchoring = [];
  for (const row of board.rows) {
    reanchoring.push({
      id: row.id,
      previousSha: row.doc.source.masterSha256,
      selectedSha: row.selected.sha256,
      cards: cardPlacements(row.cards, row.majors, row.duration).map(
        ({ card, state, t }) => ({ anchor: card.anchor, state, t }),
      ),
    });
    if (regenerate)
      row.cards = proposeCards({ ...row, now: new Date().toISOString() });
  }
  const ruleRows = regenerate ? board.rows : structuredClone(board.rows);
  const rules = enforceAlbumRules(board.album, ruleRows);
  const result = { album: slug, apply, rules, reanchoring, tracks: [] };
  const manifestFile = join(board.cache, "manifest.json");
  const manifest = JSON.parse(await readFile(manifestFile, "utf8"));
  // Preflight the whole album before any authoring document changes.
  for(const row of board.rows){
    row.cards.forEach(validateCard);
    const story=stripStoryboardNotes(applyShotCards(structuredClone(row.story),row.cards,row.majors,row.settings));
    if(!validStoryboard(story))throw Error(`${row.title}: invalid card storyboard`);
    prepareAnalysisStory(story);
  }
  for (const row of board.rows) {
    row.cards.forEach(validateCard);
    const nextDoc = {
      ...row.doc,
      track: {
        ...row.doc.track,
        id: row.selected.localId,
        stableId: row.id,
        albumSlug: slug,
        duration: row.duration,
      },
      source: { ...row.doc.source, masterSha256: row.selected.sha256 },
      shotCards: row.cards,
      ...(row.sectionPlan?{sectionPlan:row.sectionPlan}:{}),
      visualNotes: row.visualNotes,
      ...(row.structure ? { structure: row.structure } : {}),
    };
    // Existing reviewed Plan E sources remain tied to their verified masters.
    if (
      !nextDoc.cardsOnly &&
      row.doc.source.masterSha256 !== row.selected.sha256
    )
      throw Error(
        `${row.title}: reviewed Plan E source needs explicit re-import`,
      );
    const story = stripStoryboardNotes(applyShotCards(
      structuredClone(row.story),
      row.cards,
      row.majors,
      row.settings,
    ));
    const rainEnabled = board.rainVerified;
    if (rainEnabled) story.rainTexture = true;
    if (
      !validStoryboard(story) ||
      Buffer.byteLength(JSON.stringify(prepareAnalysisStory(story))) + 1 > 6144
    )
      throw Error(`${row.title}: invalid or oversized card storyboard`);
    const key = storyboardDigest({ sha: row.selected.sha256, story });
    const previous = manifest.entries[row.selected.localId.slice(6)];
    result.tracks.push({
      id: row.id,
      title: row.title,
      cardCount: row.cards.length,
      cards: row.cards,
      visualNotes: row.visualNotes,
      moments: row.moments,
      key,
      locatorErrors: row.locatorReport.errors,
      locatorWarnings: row.locatorReport.warnings,
    });
    if (!apply) continue;
    // Publish each immutable bundle before switching its serving manifest entry.
    const peaks = JSON.parse(
      await readFile(
        join(board.cache, "data", previous.key, "peaks.json"),
        "utf8",
      ),
    );
    await writeAnalysisBundle(board.cache, key, {
      score: row.score,
      storyboard: story,
      peaks,
    });
    await atomicStoryboardWrite(row.file, nextDoc);
    manifest.entries[row.selected.localId.slice(6)] = {
      ...previous,
      key,
      authoringDigest: storyboardDigest(nextDoc),
      storyboardDigest: storyboardDigest({
        album: board.album,
        cards: row.cards,
      }),
      storyboardStale: false,
    };
    const tune = board.library.tracks.find((track) => track.id === row.id);
    tune.shotCards = row.cards;
    tune.storyboardStale = false;
  }
  if (apply) {
    await atomicStoryboardWrite(manifestFile, manifest);
    board.library.history.push({
      at: new Date().toISOString(),
      action: "storyboard:draft",
      album: slug,
      rules,
    });
    await saveLibrary(board.library, root);
    await atomicStoryboardWrite(
      join(board.cache, `storyboard-${slug}-report.json`),
      result,
    );
  }
  return result;
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const args = process.argv.slice(2),
    slug = args[args.indexOf("--album") + 1] || "vu";
  console.log(
    JSON.stringify(
      await draftAlbum({ slug, apply: args.includes("--apply") }),
      null,
      2,
    ),
  );
}
