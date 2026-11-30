// Provides studio quality tooling.
export const SONG_STAGES = ['Sketch', 'Shaped', 'Nearly there', 'Done'];
export const VISUAL_STAGES = ['None', 'Default visuals', 'Locators in', 'Looks right'];
export function worksheetVisual(track) {
  const cards = track.shotCards || [];
  if (cards.length && cards.every(card => card.status === 'looks-right')) return 'Looks right';
  if (cards.length && cards.every(card => card.source === 'locators' && card.anchor?.locator)) return 'Locators in';
  return track.visualStage || 'None';
}

// Manual production gates: no musical quality is inferred from file metadata.
// pass: 'headphones' (first pass), 'speakers' (studio pass), 'finish'. hidden steps keep stored values but are not shown or counted.
export const QUALITY_STEPS = [
  { id: 'health', pass: 'headphones', label: 'Project opens cleanly', detail: 'No missing files or plugins. In Live: File → Manage Files → Locate missing files, then File → Collect All and Save (with a new set name) so everything lives in the project folder.' },
  { id: 'locators', pass: 'headphones', label: 'Locators in', detail: 'Section locators added with the == / ~ / PEAK convention. These drive the visuals on the site.' },
  { id: 'arrangement', pass: 'headphones', label: 'Arrangement satisfactory', detail: 'The song goes somewhere: each section earns its length and nothing repeats so long you would skip it.' },
  { id: 'timing', pass: 'headphones', label: 'Timing issues fixed', detail: 'Kick and bass land together, no flams between layered drums, warped samples sit on the grid (check Warp markers), nothing drifts unless you meant it.' },
  { id: 'groove', pass: 'headphones', label: 'Drums, rhythm and groove', detail: 'It makes you move. Try one groove from the Groove Pool on hats/perc at 30–60%, vary velocities, nudge ghost notes. Do not quantize everything.' },
  { id: 'edits', pass: 'headphones', label: 'Random noises removed', detail: 'Clicks at clip edges (select clips → Create Fades, or 1–5 ms fades), stray notes, pops, reverb/delay tails cut off abruptly, noise at the start or end.' },
  { id: 'fullRender', pass: 'headphones', label: 'Full song rendered', detail: 'Before exporting: loop brace off (Cmd+L), click empty space in the Arrangement so no time is selected, Render Start 1.1.1 and Length covering the whole song. Check the length in the export dialog matches the song. Save the set in PROJECTS2026 with the same name as the render. The desk warns when a new render is much shorter than the last one.' },
  { id: 'freshListen', pass: 'headphones', label: 'Fresh full-length listen', detail: 'After a break, listen start to end without touching anything. Write one note.' },
  { id: 'balance', pass: 'speakers', label: 'Main sound is clear', detail: 'Turn the volume very low. Can you still hear the hook/lead and the kick? If something else is louder than the hook, pull that fader down 1–2 dB rather than pushing the hook up.' },
  { id: 'lowEnd', pass: 'speakers', label: 'Low end solid in mono', detail: 'Utility on Master, Width 0% for a moment: kick and bass should stay solid. Spectrum on Master: one clear owner below ~60 Hz. Utility Bass Mono at ~120 Hz on Master is a safe default.' },
  { id: 'dynamics', pass: 'speakers', label: 'Loud parts hit, nothing clips', detail: 'Limiter last on Master, Ceiling −1 dB. If its gain reduction sits above ~3 dB most of the time the mix is squashed: turn the loudest element (usually kick or bass) down instead of limiting harder. Drops should feel bigger than breakdowns.' },
  { id: 'levelMatch', pass: 'speakers', label: 'Compared with a reference at equal loudness', detail: 'Put a track you love on an audio track, set Audio To → Ext. Out so it skips your Master chain, add Utility and lower its gain until it sounds as loud as yours (a free LUFS meter such as Youlean makes this exact). Then switch between them. Louder always sounds better, so match first, then judge.' },
  { id: 'translation', pass: 'speakers', label: 'Checked on phone and earbuds', detail: 'Play the render on a phone speaker, cheap earbuds and a laptop. Is the bass still felt (if not, add some saturation to it)? Is the lead still clear? Write one note.' },
  { id: 'safeExport', pass: 'speakers', label: 'Rendered and listened back', detail: 'Rendered from bar 1 with the loop brace off and nothing selected, same name as the set, into TRACKS I WILL RELEASE, and heard start to end.' },
  { id: 'gigReady', pass: 'finish', label: "I'd play this in a club or in front of people", detail: 'The real finish line. Tick it when you would happily play it out.' },
  { id: 'releasePrep', pass: 'finish', hidden: true, label: 'Release details', detail: 'Not used.' },
];
export const SHOWN_STEPS = QUALITY_STEPS.filter(step => !step.hidden);
export const PASSES = [
  { id: 'headphones', label: 'Headphones pass' },
  { id: 'speakers', label: 'Speakers pass' },
  { id: 'all', label: 'All checks' },
];
export function stepsForPass(pass) {
  return SHOWN_STEPS.filter(step => pass === 'all' || step.pass === pass || step.pass === 'finish');
}
export function doneCount(track, steps = SHOWN_STEPS) {
  return steps.filter(step => track.qualityChecks?.[step.id]).length;
}
export function qualityFor(track) {
  return Object.fromEntries(QUALITY_STEPS.map(step => [step.id, step.id === 'locators' ? !!track.locatorsDone : !!track.qualityChecks?.[step.id]]));
}
export function verificationFor(track, unchanged = true) {
  const verified = !!track.projectVerification && unchanged && track.projectVerification.sha256 === track.project?.sha256;
  return { verified, confirmedAt: verified ? track.projectVerification.confirmedAt : null, reason: verified ? 'User verified this working set' : 'Working set not verified for this file revision' };
}
