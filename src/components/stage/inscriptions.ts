import type { Storyboard } from './storyboard.ts';
import type { MediaItem } from '../../lib/player.ts';

export interface InscriptionCue {
  at: number; text: string; hold: number; kind: 'title'|'chapter'|'line';
  anchor?: { screen: [number,number] } | { lat: number; lon: number };
}
export type InscriptionItem = Pick<MediaItem,'id'|'kind'|'title'|'artist'|'tracklist'|'album'|'year'>;
export interface SkyRect { x:number; y:number; width:number; height:number }
/** At most two lines; no truncation or inferred chapter names. */
export function inscriptionLines(text:string):string[] | null {
  const paragraphs=text.trim().split(/\n/);
  if(!paragraphs.length||paragraphs.length>2||!paragraphs[0])return null;
  if(paragraphs.length===2)return paragraphs.every(s=>s.length>0&&s.length<=28)?paragraphs:null;
  if(text.trim().length<=28)return [text.trim()];
  const words=text.trim().split(/\s+/);let best:string[]|null=null,balance=Infinity;
  for(let i=1;i<words.length;i++) {
    const a=words.slice(0,i).join(' '),b=words.slice(i).join(' ');
    if(a.length<=28&&b.length<=28&&Math.abs(a.length-b.length)<balance) {best=[a,b];balance=Math.abs(a.length-b.length);}
  }
  return best;
}
export function inscriptionCues(story:Storyboard,item:InscriptionItem):InscriptionCue[] {
  const cues:InscriptionCue[]=[];
  // Only the title is written in particles. Artist, album and year stay in the controls.
  if(item.kind==='track')cues.push({at:2,text:item.title||story.title,hold:3,kind:'title'});
  else for(const chapter of item.tracklist||[]) {
    if(chapter.suggested||/TODO/i.test(`${chapter.artist} ${chapter.title}`)||!chapter.artist?.trim()||!chapter.title?.trim())continue;
    // chapterStarts contains confirmed chapter boundaries only.
    if(story.chapterStarts?.some(at=>Math.abs(at-chapter.at)<.01))cues.push({at:chapter.at,text:`${chapter.artist} – ${chapter.title}`,hold:3,kind:'chapter'});
  }
  // A mix with no confirmed opening chapter can still introduce its own title.
  if(item.kind==='mix'&&!cues.some(c=>c.at<3))cues.push({at:2,text:item.title||story.title,hold:3,kind:'title'});
  if(story.inscription&&story.peakAt!==undefined)cues.push({at:story.peakAt,text:story.inscription,hold:3,kind:'line'});
  return cues.sort((a,b)=>a.at-b.at);
}
const intersects=(a:SkyRect,b:SkyRect)=>a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y;
/** Enumerate obstacle edges to find an actual free rectangle, without a grid approximation. */
export function inscriptionPlacement(view:SkyRect,obstacles:readonly SkyRect[],minWidth:number,minHeight:number,preferLeft=true):SkyRect|null {
  const xs=[view.x,view.x+view.width],ys=[view.y,view.y+view.height];
  for(const r of obstacles) {xs.push(Math.max(view.x,Math.min(view.x+view.width,r.x)),Math.max(view.x,Math.min(view.x+view.width,r.x+r.width)));ys.push(Math.max(view.y,Math.min(view.y+view.height,r.y)),Math.max(view.y,Math.min(view.y+view.height,r.y+r.height)));}
  xs.sort((a,b)=>a-b);ys.sort((a,b)=>a-b);let best:SkyRect|null=null,score=-1;
  for(let a=0;a<xs.length;a++)for(let b=a+1;b<xs.length;b++)for(let c=0;c<ys.length;c++)for(let d=c+1;d<ys.length;d++) {
    const rect={x:xs[a],y:ys[c],width:xs[b]-xs[a],height:ys[d]-ys[c]};
    if(rect.width<minWidth||rect.height<minHeight||obstacles.some(r=>intersects(rect,r)))continue;
    const preferred=preferLeft?rect.x+rect.width/2<view.x+view.width/2:rect.x+rect.width/2>=view.x+view.width/2;
    const value=rect.width*rect.height+(preferred?view.width*view.height*2:0);
    if(value>score) {score=value;best=rect;}
  }
  return best;
}
/** Seeded stratified alpha-mask sampling; edge-weighted candidates retain thin strokes. */
export function sampleInscriptionTargets(mask:Uint8ClampedArray,width:number,height:number,count:number,seed:number):Float32Array|null {
  const candidates:number[]=[];const edges:number[]=[];
  for(let y=1;y<height-1;y++)for(let x=1;x<width-1;x++) {
    const p=y*width+x;if(mask[p*4+3]<100)continue;
    candidates.push(p);
    if(mask[(p-1)*4+3]<100||mask[(p+1)*4+3]<100||mask[(p-width)*4+3]<100||mask[(p+width)*4+3]<100)edges.push(p);
  }
  if(!candidates.length)return null;
  let state=seed>>>0;const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
  const out=new Float32Array(count*4);
  // Edge-biased dart throwing on a spatial grid gives blue-noise spacing
  // without an O(N²) scan. Jitter is continuous inside opaque mask pixels.
  let radius=Math.max(.35,Math.sqrt(candidates.length/count)*.6);
  const cell=radius,cols=Math.ceil(width/cell),rows=Math.ceil(height/cell);
  const grid:Array<number[]|undefined>=new Array(cols*rows);
  let filled=0,attempts=0;
  while(filled<count) {
    if(attempts++>count*20) {radius*=.85;attempts=0;}
    const pool=filled%3===0&&edges.length?edges:candidates;
    const p=pool[Math.floor(random()*pool.length)],x=p%width+random(),y=Math.floor(p/width)+random();
    const gx=Math.floor(x/cell),gy=Math.floor(y/cell);let clear=true;
    for(let yy=Math.max(0,gy-2);yy<=Math.min(rows-1,gy+2)&&clear;yy++)for(let xx=Math.max(0,gx-2);xx<=Math.min(cols-1,gx+2)&&clear;xx++) {
      for(const j of grid[yy*cols+xx]||[]) {
        const dx=x-out[j*4]*width,dy=y-out[j*4+1]*height;
        if(dx*dx+dy*dy<radius*radius) {clear=false;break;}
      }
    }
    if(!clear)continue;
    out.set([x/width,y/height,Math.min(1,x/width*.8+random()*.2),pool===edges?1:.6],filled*4);
    const at=gy*cols+gx;(grid[at]??=[]).push(filled++);
  }
  return out;
}
/** Lifetime title consumption survives controller teardown and shuffle-back. */
const sessionTitles=new Set<string>();
export class InscriptionSession {
  private consumed:boolean[];
  private previous=-1;
  readonly id:string;readonly cues:readonly InscriptionCue[];private titles:Set<string>;
  constructor(id:string,cues:readonly InscriptionCue[],titles=sessionTitles) {this.id=id;this.cues=cues;this.titles=titles;this.consumed=cues.map(()=>false);}
  get titleAllowed() {return !this.titles.has(this.id);}
  consumeTitle() {this.titles.add(this.id);this.cues.forEach((cue,i)=>{if(cue.kind==='title')this.consumed[i]=true;});}
  seek(t:number) { this.previous=t; for(let i=0;i<this.cues.length;i++)if(this.cues[i].at<=t)this.consumed[i]=true;this.titles.add(this.id); }
  next(t:number,playing:boolean):InscriptionCue|null {
    if(!playing)return null;
    const before=this.previous;this.previous=t;
    if(before>=0&&(t<before||t-before>1.5)) {this.seek(t);return null;}
    for(let i=0;i<this.cues.length;i++) {
      const cue=this.cues[i];
      if(this.consumed[i]||cue.at>t)continue;
      this.consumed[i]=true;
      if(cue.kind==='title') {if(this.titles.has(this.id))continue;this.titles.add(this.id);}
      if(t-cue.at<=.75)return cue;
    }
    return null;
  }
}
