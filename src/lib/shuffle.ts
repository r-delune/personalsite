// Shuffle across the whole catalogue. Pure picking logic, shared by the player
// and tests: avoid recently heard songs, and prefer leaving the current album.
export interface ShuffleCandidate { id: string; href: string }

/** `random` is injectable so tests are deterministic. */
export function pickShuffle<T extends ShuffleCandidate>(
  pool: readonly T[], current: T | undefined, recent: readonly string[], random: () => number = Math.random,
): T | undefined {
  const fresh = (avoidRecent: number, leaveAlbum: boolean) => pool.filter((t) =>
    t.id !== current?.id && !(avoidRecent ? recent.slice(-avoidRecent) : []).includes(t.id) && (!leaveAlbum || t.href !== current?.href));
  // Relax constraints gradually so a small catalogue never gets stuck.
  const options = [fresh(20, true), fresh(20, false), fresh(5, false), fresh(0, false)].find((list) => list.length) || [];
  return options[Math.floor(random() * options.length)];
}

/** Six die faces; a different face every roll. */
export const DIE = ['⚀', '⚁', '⚂', '⚃', '⚄', '⚅'] as const;
export function rollFace(previous: number, random: () => number = Math.random) {
  const face = Math.floor(random() * 5);
  return face >= previous ? face + 1 : face;
}
