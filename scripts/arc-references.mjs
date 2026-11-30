// Provides arc references tooling.
import {readFile} from 'node:fs/promises';
const read=async path=>JSON.parse(await readFile(path,'utf8'));
export async function arcReferences(){
  const tracks=await read('src/fixtures/playable-tracks.json'),refs=[];
  const manifest=await read('.local-tracks/manifest.json');
  for(const slug of ['electrocratloe10_cm26','monica3']){
    const a=await read(`.local-tracks/authoring/${slug}.json`),e=manifest.entries[a.track.id.slice(6)];
    refs.push({slug,id:a.track.id,title:slug,duration:a.track.duration,story:await read(`.local-tracks/data/${e.key}/storyboard.json`),score:await read(`.local-tracks/data/${e.key}/score.json`)});
  }
  for(const id of ['188598993','188470585','188754097','188648375','188470557']){
    const t=tracks.find(t=>t.id===id);refs.push({...t,slug:t.title.toLowerCase().replace(/[^a-z0-9]+/g,'-'),story:await read(`public/data/storyboards/${id}.json`),score:await read('public'+t.scoreUrl)});
  }
  return refs;
}
