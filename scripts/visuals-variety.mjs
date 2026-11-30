// Provides visuals variety tooling.
import {readFileSync,readdirSync,writeFileSync,mkdirSync} from 'node:fs';
import {prepareDirector,GESTURES,directorAt,createDirectorFrame} from '../src/components/stage/director.ts';
const reports=[];
for(const file of readdirSync('public/data/storyboards').filter(f=>f.endsWith('.json'))) {
  const story=JSON.parse(readFileSync('public/data/storyboards/'+file,'utf8')),plan=prepareDirector(story),duration=story.sections.at(-1).end;
  const intervals=[...plan.windows.map(w=>[w.start,w.end]),...story.sections.slice(1).map((s,i)=>[s.start-plan.leads[i+1],s.start+(plan.leads[i+1]?0:plan.fades[i+1])])].sort((a,b)=>a[0]-b[0]);
  let cursor=0,gap=0;
  for(const [start,end] of intervals){gap=Math.max(gap,Math.max(0,Math.min(duration,start))-cursor);cursor=Math.max(cursor,Math.min(duration,end));}
  gap=Math.max(gap,duration-cursor);
  const mix=Object.fromEntries(GESTURES.map((g,i)=>[g,plan.windows.filter(w=>w.kind===i).length]));
  const heroSeconds=Object.fromEntries(GESTURES.map(g=>[g,0])),frame=createDirectorFrame();
  for(let t=0;t<duration;t+=.25){directorAt(plan,t,false,frame);if(frame.hero>=0)heroSeconds[GESTURES[frame.hero]]+=.25;}
  const characters=new Set(story.sections.map(s=>s.character??'legacy')).size;
  const row={file,title:story.title,characters,gesturesPerMinute:+(plan.windows.filter(w=>w.kind!==6).length/(duration/60)).toFixed(2),longestQuietSeconds:+gap.toFixed(1),mix,heroSeconds,flags:[...(characters<2?['<2 characters']:[]),...(gap>45?['gap >45s; review static evidence']:[])]};
  reports.push(row);console.log(`${row.title}: ${characters} characters · ${row.gesturesPerMinute}/min · gap ${row.longestQuietSeconds}s · ${row.flags.join(', ')||'OK'}`);
}
const summary={tracks:reports.length,lowVariety:reports.filter(r=>r.characters<2).length,longGaps:reports.filter(r=>r.longestQuietSeconds>45).length};
console.log(JSON.stringify(summary));
if(process.argv.includes('--save')){mkdirSync('artifacts/director',{recursive:true});writeFileSync('artifacts/director/variety.json',JSON.stringify({summary,tracks:reports},null,2)+'\n');}
