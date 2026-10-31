// Data and pure selection shared by the real scene and tests.
export interface Marker {
  time: number; at: number;
  source: 'manual' | 'feed' | 'score' | 'chapter'; minor: boolean;
  kind: 'arrival' | 'drop' | 'shift' | 'turn'; strength: number;
  band: string; from: string;
}
export interface Storyboard {
  version: 1;
  /** Deflated 6-bit 1 Hz samples: whole item, then one array per chapter. */
  journey?: string;
  journeyHz?: 1;
  peakAt?: number;
  resolveAt?: number;
  chapterStarts?: number[];
  markers?: Marker[];
  title: string;
  artist: string;
  bpm: number | null;
  palette: [string,string];
  sections: { start: number; end: number; energy: number; dominant: string }[];
  shots: { at: number; pose: number }[];
}
export function validStoryboard(value: unknown): value is Storyboard {
  const s=value as Storyboard;
  return s?.version===1 && typeof s.title==='string' && typeof s.artist==='string'
    && Array.isArray(s.palette) && s.palette.length===2 && s.palette.every(c=>/^#[a-f0-9]{6}$/i.test(c))
    && Array.isArray(s.sections) && s.sections.length>0 && s.sections.every(x=>Number.isFinite(x.start)&&Number.isFinite(x.end)&&x.end>x.start&&x.energy>=0&&x.energy<=1)
    && (s.markers === undefined || (Array.isArray(s.markers) && s.markers.every(m=>Number.isFinite(m.time)&&Number.isFinite(m.at)&&['manual','feed','score','chapter'].includes(m.source)&&['arrival','drop','shift','turn'].includes(m.kind)&&m.strength>=0&&m.strength<=1&&typeof m.minor==='boolean'&&['low','mid','high'].includes(m.band)&&['low','mid','high'].includes(m.from))))
    && (s.journey===undefined || (typeof s.journey==='string' && s.journeyHz===1 && Number.isFinite(s.peakAt) && Number.isFinite(s.resolveAt)))
    && (s.chapterStarts===undefined || (Array.isArray(s.chapterStarts)&&s.chapterStarts.every((n,i,a)=>Number.isFinite(n)&&n>=0&&(i===0||n>a[i-1]))))
    && Array.isArray(s.shots) && s.shots.length===s.sections.length && s.shots.every(x=>Number.isFinite(x.at)&&Number.isInteger(x.pose)&&x.pose>=0&&x.pose<5);
}
export function storyboardAt(s: Storyboard, position: number) {
  let section=0, shot=0;
  for(let i=1;i<s.sections.length;i++)if(position>=s.sections[i].start)section=i;
  for(let i=1;i<s.shots.length;i++)if(position>=s.shots[i].at)shot=i;
  return {section,pose:s.shots[shot].pose,energy:s.sections[section].energy};
}
export const storyboardTint = (mode: string, energy: number) => mode==='storyboard'?Math.min(1,Math.max(0,energy)):0;

/** Persistent state is reconstructed from the clock, including on a seek. */
export function markerState(s: Storyboard, position: number) {
  let layers=0, dropped=false, band='', left='', angle=0;
  let next: Marker | null=null;
  for(const m of s.markers || []) {
    if(m.at>position) { next=m; break; }
    angle++;
    if(m.minor) continue;
    if(m.kind==='arrival') { layers=Math.min(4,layers+1); dropped=false; }
    if(m.kind==='drop') { layers=0; dropped=true; }
    if(m.kind==='shift') { band=m.band; left=m.from; }
  }
  const last=s.sections[s.sections.length-1];
  const ending=position>=last.start && s.sections.length>1
    ? Math.max(0,(last.end-position)/(last.end-last.start)) : 1;
  return {layers:layers*ending,dropped,band,left,angle,next};
}
/** Only uninterrupted forward playback can produce a transient. */
export function crossedMarker(s: Storyboard, previous: number, position: number, maxStep: number, seeking=false) {
  if(seeking || position<=previous || position-previous>maxStep) return null;
  return (s.markers || []).find(m=>m.at>previous&&m.at<=position) || null;
}
export function markerAnticipation(next: Marker | null, position: number, bpm: number | null, suppressed=false) {
  if(!next || suppressed) return 0;
  const window=bpm?480/bpm:4;
  return Math.max(0,Math.min(1,1-(next.at-position)/window));
}

/** Home listening keeps navigation while sharing the full musical scene. */
export const isListeningSurface = (ui: string, route: string) => ui==='storyboard' || (ui==='listen' && route==='home');
