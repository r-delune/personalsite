// Data and pure selection shared by the real scene and tests.
export interface Storyboard {
  version: 1;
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
    && Array.isArray(s.shots) && s.shots.length===s.sections.length && s.shots.every(x=>Number.isFinite(x.at)&&Number.isInteger(x.pose)&&x.pose>=0&&x.pose<5);
}
export function storyboardAt(s: Storyboard, position: number) {
  let section=0, shot=0;
  for(let i=1;i<s.sections.length;i++)if(position>=s.sections[i].start)section=i;
  for(let i=1;i<s.shots.length;i++)if(position>=s.shots[i].at)shot=i;
  return {section,pose:s.shots[shot].pose,energy:s.sections[section].energy};
}
export const storyboardTint = (mode: string, energy: number) => mode==='storyboard'?Math.min(.6,Math.max(0,energy)*.6):0;
