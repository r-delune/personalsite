// Manual production gates: no musical quality is inferred from file metadata.
export const QUALITY_STEPS = [
  { id: 'health', label: 'Project opens cleanly', detail: 'Resolve missing samples/plugins, confirm important devices sound right, and make a recoverable backup. Collect external files needed for the studio session.' },
  { id: 'groove', label: 'Drums, rhythm and groove', detail: 'Check kick/bass timing, swing, velocity, fills and transitions in context. Keep intentional feel; do not quantize everything by default.' },
  { id: 'arrangement', label: 'A/B arrangement', detail: 'Give sections clear roles and useful contrast. Preserve promising alternates before cuts; listen for repetition and weak transitions.' },
  { id: 'balance', label: 'Balance and focus', detail: 'At a quiet listening level, identify the focal sound. Check masking, harshness and whether any part distracts from the musical idea.' },
  { id: 'lowEnd', label: 'Low end and mono', detail: 'Check kick/bass space and phase, excessive sub energy, and important parts disappearing in mono. Use speakers and headphones sensibly.' },
  { id: 'edits', label: 'Clean edits and automation', detail: 'Check clicks, abrupt fades, unwanted noise, automation jumps, transitions, and the start/end including reverb or delay tails.' },
  { id: 'dynamics', label: 'Peaks and dynamics', detail: 'Check for unwanted clipping, distortion or pumping, including the loudest section. Preserve punch; inspect true peak at final delivery.' },
  { id: 'translation', label: 'Playback translation', detail: 'Listen on headphones and another familiar system, and at low volume. Note problems that repeat rather than chasing every playback difference.' },
  { id: 'levelMatch', label: 'Matched listening levels', detail: 'Turn the louder reference/version down for A/B. Equal peaks do not mean equal loudness. Compare short-term/integrated loudness and album transitions; agree delivery targets later.' },
  { id: 'locators', label: 'Ableton locators', detail: 'Label the actual Intro/A/B/transitions/End as useful. Check them against this set; automatically detected website sections are not arrangement locators.' },
  { id: 'freshListen', label: 'Fresh full-length listen', detail: 'Take a break, listen start to finish without editing, then record only specific remaining defects. Keep the next pass focused.' },
  { id: 'safeExport', label: 'Verified export and _SAFE', detail: 'Check the rendered audio itself: correct version/range/tails, no unintended normalization or clipping, appropriate delivery format. Keep a dated _SAFE set/export and backup.' },
  { id: 'releasePrep', label: 'Release details', detail: 'Confirm title, credits and any relevant sample permissions, intended album membership and order. Keep a lossless master and a listening copy.' },
];
export function qualityFor(track) {
  return Object.fromEntries(QUALITY_STEPS.map(step => [step.id, step.id === 'locators' ? !!track.locatorsDone : !!track.qualityChecks?.[step.id]]));
}
export function verificationFor(track, unchanged = true) {
  const verified = !!track.projectVerification && unchanged && track.projectVerification.sha256 === track.project?.sha256;
  return { verified, confirmedAt: verified ? track.projectVerification.confirmedAt : null, reason: verified ? 'User verified this working set' : 'Working set not verified for this file revision' };
}
