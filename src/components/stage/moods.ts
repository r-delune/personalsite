/** One scene, five bounded mix presets. All weights spend existing gain budgets. */
export const MOOD_NAMES = [
  "drift",
  "warm-grain",
  "sunlit",
  "pulse",
  "dusk",
] as const;
export type MixMood = (typeof MOOD_NAMES)[number];
export interface MoodPreset {
  label: string;
  palette: number;
  pace: number;
  shotSeconds: number;
  transitionSeconds: number;
  layerProfile: "gentle" | "standard" | "driving";
  dust: number;
  aurora: number;
  orbit: number;
  warmth: number;
  grain: number;
  poses: readonly number[];
}
export const MOODS: Record<MixMood, MoodPreset> = {
  drift: {
    label: "Drift",
    palette: 0.45,
    pace: 0.7,
    shotSeconds: 26,
    transitionSeconds: 15,
    layerProfile: "gentle",
    dust: 0.5,
    aurora: 0.65,
    orbit: 0.4,
    warmth: 0,
    grain: 1,
    poses: [4, 0, 3, 2, 1],
  },
  "warm-grain": {
    label: "Warm grain",
    palette: 0.82,
    pace: 0.9,
    shotSeconds: 20,
    transitionSeconds: 12,
    layerProfile: "gentle",
    dust: 0.8,
    aurora: 0.7,
    orbit: 0.7,
    warmth: 0.18,
    grain: 1.25,
    poses: [0, 3, 4, 2, 1],
  },
  sunlit: {
    label: "Sunlit",
    palette: 1,
    pace: 1.1,
    shotSeconds: 14,
    transitionSeconds: 9,
    layerProfile: "standard",
    dust: 1,
    aurora: 0.95,
    orbit: 0.9,
    warmth: 0.08,
    grain: 1,
    poses: [3, 2, 0, 1, 4],
  },
  pulse: {
    label: "Pulse",
    palette: 0.95,
    pace: 1.15,
    shotSeconds: 11,
    transitionSeconds: 7,
    layerProfile: "driving",
    dust: 1,
    aurora: 0.75,
    orbit: 1,
    warmth: 0,
    grain: 1,
    poses: [2, 1, 3, 0, 4],
  },
  dusk: {
    label: "Dusk",
    palette: 1,
    pace: 1,
    shotSeconds: 18,
    transitionSeconds: 11,
    layerProfile: "standard",
    dust: 1,
    aurora: 1,
    orbit: 1,
    warmth: 0,
    grain: 1,
    poses: [0, 3, 2, 4, 1],
  },
};
export const isMixMood = (value: unknown): value is MixMood =>
  typeof value === "string" &&
  (MOOD_NAMES as readonly string[]).includes(value);
export function resolveMixMood(item: {
  mood?: unknown;
  tags?: readonly string[];
  series?: string;
  title?: string;
}): MixMood {
  if (item.mood !== undefined) {
    if (!isMixMood(item.mood))
      throw new Error(`Unknown mix mood: ${String(item.mood)}`);
    return item.mood;
  }
  const tags = (item.tags ?? []).join(" ").toLowerCase();
  if (
    /techno|house|running/.test(tags + " " + (item.series ?? "").toLowerCase())
  )
    return "pulse";
  if (/afrobeat|african|festival/.test(tags)) return "sunlit";
  if (/jazz|world|60s|70s|soul|folk/.test(tags)) return "warm-grain";
  if (/chillout|downtempo|electronica/.test(tags)) return "dusk";
  if (/ambient|sleep|space/.test(tags)) return "drift";
  return "dusk";
}
export function moodJourney(value: number, mood: MoodPreset) {
  return Math.pow(Math.max(0, Math.min(1, value)), 1 / mood.pace);
}
export function chapterPaletteStep(
  starts: readonly number[] | undefined,
  position: number,
) {
  if (!starts?.length) return 0;
  let chapter = 0;
  for (let i = 1; i < starts.length; i++)
    if (position >= starts[i]) chapter = i;
  return [0, 0.08, -0.06, 0.04, -0.03][chapter % 5];
}
