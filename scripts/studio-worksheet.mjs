// Provides studio worksheet tooling.
import {locatorHygiene} from './locator-hygiene.mjs';
import { withStoryboardWrite } from './album-storyboard.mjs';
import { basename } from 'node:path';
import { stat, readFile, realpath } from 'node:fs/promises';
import { readLibrary, saveLibrary, editAlbum, renderName } from './studio-library.mjs';
import { studioStore, StudioError } from './studio-versions.mjs';
import { albumSlug } from './showcase.mjs';
import { createHash } from 'node:crypto';
import { QUALITY_STEPS, qualityFor, verificationFor, SONG_STAGES, VISUAL_STAGES, worksheetVisual } from './studio-quality.mjs';

export function updateWorksheet(library, input) {
  if (input.revision !== library.revision) throw new StudioError('This worksheet changed elsewhere. Reload before saving.', 409);
  const track = library.tracks.find(track => track.id === input.id);
  if (!track) throw new StudioError('Tune no longer exists.');
  if (input.action === 'move') {
    const album = input.album && library.albums[input.album];
    if (input.album && !album) throw new StudioError('Unknown album.');
    const ids = album ? [...album.trackIds] : library.tracks.map(track => track.id);
    if (!ids.includes(input.id) || (input.beforeId && !ids.includes(input.beforeId))) throw new StudioError('Invalid move target.');
    const next = ids.filter(id => id !== input.id);
    next.splice(input.beforeId ? next.indexOf(input.beforeId) : next.length, 0, input.id);
    if (album) editAlbum(library, input.album, 'reorder', next, 'Worksheet move');
    else {
      library.tracks = next.map(id => library.tracks.find(track => track.id === id));
      library.history.push({ at: new Date().toISOString(), action: 'session:move', id: input.id, beforeId: input.beforeId || null });
    }
  } else if (input.action === 'edit') {
    const allowed = new Set(['notes', 'nextAction', 'title', 'status', 'locatorsDone', 'projectName', 'qualityChecks', 'projectVerified', 'skipped', 'parkedAt', 'visualNotes', 'songStage', 'visualStage', 'skipReason', 'gigStageAsked', 'siteStatus', 'agentLog']);
    if (!input.patch || Object.keys(input.patch).some(key => !allowed.has(key))) throw new StudioError('Unsupported worksheet field.');
    const previous = {};
    for (const [key, value] of Object.entries(input.patch)) {
      if (key === 'qualityChecks') {
        if (!value || typeof value !== 'object' || Array.isArray(value) || Object.entries(value).some(([id, checked]) => !QUALITY_STEPS.some(step => step.id === id) || typeof checked !== 'boolean')) throw new StudioError('Invalid quality checklist.');
        continue;
      }
      if (['locatorsDone', 'projectVerified', 'skipped', 'gigStageAsked'].includes(key) ? typeof value !== 'boolean' : typeof value !== 'string' || value.length > 8000) throw new StudioError('Invalid field value.');
      if (key === 'siteStatus' && !['', 'site', 'name', 'hold', 'private'].includes(value)) throw new StudioError('Invalid site status.');
      if (key === 'songStage' && !SONG_STAGES.includes(value)) throw new StudioError('Invalid song stage.');
      if (key === 'visualStage' && !VISUAL_STAGES.slice(0, 2).includes(value)) throw new StudioError('Invalid manual visual stage.');
      if (['title', 'projectName'].includes(key) && !value.trim()) throw new StudioError('Names cannot be blank.');
    }
    if ('projectName' in input.patch && !track.project) throw new StudioError('No project association yet.');
    if (input.patch.projectVerified && (!track.project?.sha256 || input.expectedProjectSha256 !== track.project.sha256)) throw new StudioError('Project revision changed; refresh its association before confirming.', 409);
    for (const [key, value] of Object.entries(input.patch)) {
      previous[key] = key === 'projectName' ? track.project.name : key === 'projectVerified' ? track.projectVerification || null : track[key];
      if (key === 'title') track.aliases = [...new Set([...(track.aliases || []), track.title])];
      if (key === 'qualityChecks') {
        track.qualityChecks = { ...track.qualityChecks, ...value };
        if ('locators' in value) track.locatorsDone = value.locators;
      } else if (key === 'projectVerified') {
        track.projectVerification = value ? { sha256: track.project.sha256, confirmedAt: new Date().toISOString(), assertion: 'User confirmed the working set after review' } : null;
      } else if (key === 'projectName') {
        track.project.aliases = [...new Set([...(track.project.aliases || []), track.project.name])];
        track.project.name = value.trim();
        track.project.customName = true;
      } else track[key] = value;
    }
    if ('skipped' in input.patch) {
      if (track.skipped) track.skippedAt ||= new Date().toISOString();
      else {
        delete track.skippedAt;
        delete track.skipReason;
      }
    }
    library.history.push({ at: new Date().toISOString(), action: 'worksheet:edit', id: track.id, previous, next: input.patch });
  } else throw new StudioError('Unknown worksheet action.');
}
export function worksheetStore(root = process.cwd()) {
  let writes = Promise.resolve();
  async function update(input) {
    const operation = writes.then(() => withStoryboardWrite(root, async () => {
      const library = await readLibrary(root);
      if (input.action === 'acceptProject') {
        if (input.revision !== library.revision) throw new StudioError('The worksheet changed. Reload and review the proposal again.', 409);
        const track = library.tracks.find(track => track.id === input.id);
        const proposal = track?.projectProposal;
        if (!proposal || proposal.path !== input.path) throw new StudioError('This proposal is no longer available.', 409);
        const path = await realpath(proposal.path).catch(() => null);
        if (path !== proposal.path || !path.toLowerCase().endsWith('.als')) throw new StudioError('The proposed Ableton set is unavailable.', 404);
        const before = await stat(path);
        if (!before.isFile()) throw new StudioError('The proposed Ableton set is unavailable.', 404);
        const sha256 = createHash('sha256').update(await readFile(path)).digest('hex');
        const after = await stat(path);
        if (sha256 !== proposal.sha256 || before.ino !== after.ino || before.dev !== after.dev || before.size !== after.size || before.mtimeMs !== after.mtimeMs) {
          throw new StudioError('The proposed set changed. Refresh the proposal before linking it.', 409);
        }
        const previous = track.project;
        const name = basename(path, '.als');
        track.project = {
          path, name, identity: `${after.dev}:${after.ino}`, bytes: after.size, mtimeMs: after.mtimeMs,
          sha256, confidence: 'User accepted proposal', reason: proposal.reason, locators: null, review: false,
          aliases: [...new Set([...(previous?.aliases || []), ...(previous ? [previous.name] : []), name])],
        };
        track.projectVerification = null;
        track.projectCandidates = [];
        delete track.projectProposal;
        library.history.push({ at: new Date().toISOString(), action: 'project:acceptProposal', id: track.id, previous: previous || null, next: track.project });
      } else {
        if (input.patch?.projectVerified) {
          const project = library.tracks.find(track => track.id === input.id)?.project;
          if (!project) throw new StudioError('No project to confirm.');
          const before = await stat(project.path);
          const sha = createHash('sha256').update(await readFile(project.path)).digest('hex');
          const after = await stat(project.path);
          if (sha !== project.sha256 || before.size !== after.size || before.mtimeMs !== after.mtimeMs) throw new StudioError('The Ableton set changed since scanning. Refresh project links before confirming.', 409);
        }
        updateWorksheet(library, input);
      }
      await saveLibrary(library, root);
      return { revision: library.revision };
    }));
    writes = operation.catch(() => {}); return operation;
  }
  async function view() {
    const library = await readLibrary(root);
    const versions = (await studioStore(root).read()).selections;
    const feed = JSON.parse(await readFile(`${root}/src/content/showcase.json`, 'utf8'));
    const published = new Map(feed.albums.flatMap(album => album.tracks.map(track => [String(track.id), { ...track, album: album.name }])));
    const tracks = await Promise.all(library.tracks.map(async track => {
      const selected = track.id.startsWith('site:') ? versions[track.id.slice(5)] : track.selectedVersion;
      const original = published.get(track.id.slice(5));
      let local = null;
      if (selected) try {
        const info = await stat(selected.sourcePath);
        if (info.size === selected.bytes && info.mtimeMs === selected.mtimeMs) local = selected;
      } catch {}
      let project = track.project;
      let unchanged = false;
      if (project) { try {
        const info = await stat(project.path);
        unchanged = info.size === project.bytes && Math.abs(info.mtimeMs - project.mtimeMs) < .01;
        project = { ...project, changedSinceScan: !unchanged };
      } catch { project = { ...project, missing: true }; } }
      const selectedEntry = track.versions?.find(version => version.localId === selected?.localId);
      const newestRenderAt = Math.max(0, ...(track.versions || []).filter(version => !version.missing).map(version => version.mtimeMs || 0));
      // A newest render under two minutes when the version in use is longer is almost
      // always a partial export (loop brace on or a time selection when rendering).
      const present = (track.versions || []).filter(version => !version.missing && version.duration > 0);
      const newestVersion = present.reduce((a, b) => ((b.mtimeMs || 0) > (a?.mtimeMs || 0) ? b : a), null);
      const inUse = present.find(version => version.localId === track.selectedVersion?.localId && version !== newestVersion)
        || present.filter(version => version !== newestVersion).reduce((a, b) => ((b.mtimeMs || 0) > (a?.mtimeMs || 0) ? b : a), null);
      const longestVersion = inUse;
      const shortRender = newestVersion && inUse && newestVersion.duration < 120 && inUse.duration >= 120
        ? { title: newestVersion.title, duration: newestVersion.duration, fullTitle: longestVersion.title, fullDuration: longestVersion.duration } : null;
      const lastVersionChange = library.history.findLast(entry => entry.id === track.id && entry.action === 'version:auto');
      const src = local ? `/__local-tracks/audio/${local.localId.slice(6)}` : original?.r2_url || '';
      const demo = local ? `/?weather-song=${encodeURIComponent(track.id)}&demo=1&returnTo=%2Fworksheet` : original ? `/music/${albumSlug(original.album)}?track=${original.id}&demo=1&returnTo=%2Fworksheet` : '';
      return { locatorHygiene:locatorHygiene(project?.locators??[],local?.duration||original?.duration_seconds||Infinity,project?.bpm??120),weatherCount:(track.shotCards||[]).filter(card=>card.weather).length, id: track.id, title: track.title, aliases: track.aliases || [], status: track.status || '', nextAction: track.nextAction || '', notes: track.notes || '', locatorsDone: !!track.locatorsDone, skipped: !!track.skipped, parkedAt: track.parkedAt || '', visualNotes: track.visualNotes || '', agentLog: track.agentLog || '',
        songStage: track.songStage || 'Sketch', visualStage: worksheetVisual(track), manualVisualStage: track.visualStage || 'None',
        skipReason: track.skipReason || '', skippedAt: track.skippedAt || '', gigStageAsked: !!track.gigStageAsked,
        siteStatus: track.siteStatus || '', publicId: track.id.startsWith('site:') ? Number(track.id.slice(5)) : null,
        localIds: (track.versions || []).map(version => version.localId?.slice(6)).filter(Boolean), selectedLocalId: selected?.localId?.slice(6) || '',
        albums: Object.entries(library.albums).filter(([, album]) => album.trackIds.includes(track.id)).map(([name]) => name),
        project, projectProposal: track.projectProposal, projectVerification: verificationFor(track, unchanged), qualityChecks: qualityFor(track), projectCandidates: track.projectCandidates || [], src, demo, local: !!local, version: local?.localTitle || local?.title || original?.title || 'No playable recording',
        duration: local?.duration || original?.duration_seconds || 0,
        versionTags: selectedEntry?.tags || (selected ? renderName(selected.localTitle || selected.title || '').tags : []),
        versionClip: !!selectedEntry?.clip, versionMissing: !!selected && !local,
        newestRenderAt, newRenderAt: lastVersionChange?.at || '', shortRender,
        setSavedAfterRender: !!project && !project.missing && newestRenderAt > 0 && project.mtimeMs > newestRenderAt };
    }));
    return { revision: library.revision, tracks, albums: library.albums };
  }
  return { view, update };
}
