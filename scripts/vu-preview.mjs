// Development only: the Vũ album as the storyboard sees it (running order, newest selected renders),
// so the album page can be played end to end as it will be at release. Never used by the build.
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
export function vuPreviewTracks(root=process.cwd()){
  try{
    const album=JSON.parse(readFileSync(join(root,'.local-tracks/authoring/album-vu.json'),'utf8'));
    const library=JSON.parse(readFileSync(join(root,'.local-tracks/studio/library.json'),'utf8'));
    return album.runningOrder.map(id=>{
      const tune=library.tracks.find(t=>t.id===id),v=tune?.selectedVersion;
      if(!v?.localId||v.missing)return null;
      return {id:v.localId,title:tune.title,src:`/__local-tracks/audio/${v.localId.replace(/^local:/,'')}`,duration:v.duration||0};
    }).filter(Boolean);
  }catch{return [];}
}
