// Captures transition review.
import {readFile,mkdir,writeFile,access} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),sharp=createRequire(require.resolve('astro/package.json'))('sharp');
import {launchVisualBrowser,labUrl} from './visual-browser.mjs';
import {openReference} from './look-support.mjs';
import {loadAlbumBoard} from './album-storyboard.mjs';
import {privateWeatherStory} from './weather-workbench.mjs';
import {unpackPrivateStory} from '../src/components/stage/orchestration.ts';
const read=async p=>JSON.parse(await readFile(p,'utf8'));
const tracks=await read('src/fixtures/playable-tracks.json'),board=await loadAlbumBoard();
async function reference(title){
 const row=board.rows.find(r=>r.title===title);
 if(row){const story=unpackPrivateStory(privateWeatherStory(row));return{id:row.selected.localId,title,duration:row.duration,story,score:row.score,private:true};}
 const t=tracks.find(t=>t.title===title);return{...t,story:await read('public'+(t.storyboardUrl??`/data/storyboards/${t.id}.json`)),score:await read('public'+(t.scoreUrl??`/data/tracks/${t.id}.score.json`))};
}
const cases=[];
for(const [a,b]of [['Tet','Wevan'],['Eve','Atlya'],['Ehten','Enrose']])cases.push({name:`${a}-to-${b}`.toLowerCase(),from:await reference(a),to:await reference(b),at:0,kind:'track'});
for(const title of ['Kohnut Charm','Cloud Again','Eve']){
 const ref=await reference(title),cues=ref.story.surfaceCues;
 const index=ref.story.sections.findIndex((s,i)=>i>0&&cues&&cues[i]&&cues[i-1]&&(cues[i][0]!==cues[i-1][0]||cues[i][1]!==cues[i-1][1]));
 if(index<0)throw Error(`No real surface swap in ${title}`);
 cases.push({name:title.toLowerCase().replaceAll(' ','-')+'-section',from:ref,to:ref,at:Math.max(0,ref.story.sections[index].start-3),boundary:ref.story.sections[index].start,kind:'section'});
}
const fps=Number(process.env.TRANSITION_FPS??24),step=fps/4;
const phone=process.env.TRANSITION_PROFILE==='phone',browse=process.env.TRANSITION_VIEW==='browse';
const version=process.env.TRANSITION_VERSION??'final',browser=await launchVisualBrowser(),report=[];
try{for(const c of cases){
 if(process.env.TRANSITION_CASE&&!c.name.includes(process.env.TRANSITION_CASE))continue;
 const dir=`.cache/transitions-review/${version}/${c.name}`;
 if(process.env.TRANSITION_RESUME){try{await access(dir+'/metrics.json');report.push({name:c.name,kind:c.kind,from:c.from.title,to:c.to.title,at:c.at,boundary:c.boundary,frames:12*fps,fps,phone,browse});continue;}catch{}}
 await mkdir(dir+'/frames',{recursive:true});
 const h=await openReference(browser,c.from,{width:phone?390:960,height:phone?844:600,baseUrl:labUrl,look:1,rings:'',inscriptions:0,privatePayload:c.from.private?c.from.story:null});
 try{
  if(browse)await h.page.evaluate(()=>{const l=window.__lab;l.writer.ui('browse');l.writer.route('music');document.documentElement.dataset.ui='browse';});
  await h.seek(c.kind==='track'?20:c.at);await h.advance(8);
  if(c.kind==='section')await h.seek(c.at);
  // Settle pre-roll without advancing the native boundary position.
  await h.page.locator('#stage canvas').screenshot({path:dir+'/before.jpg',type:'jpeg',quality:85});
  if(c.kind==='track'){
   await h.setStory(c.to.story);
   await h.page.evaluate(({ref})=>{const l=window.__lab;l.state.pos=0;l.state.duration=ref.duration;l.writer.item(ref.id,'track',ref.duration,{releaseKey:ref.artwork??ref.title,itemId:ref.id,itemKind:'track',durationSec:ref.duration,scoreUrl:null,storyboardUrl:'/data/storyboards/mix-roam-mix-2026.json',boundariesSec:[],inscriptionItem:{id:ref.id,kind:'track',title:ref.title,artist:ref.story.artist??'',tracklist:[]}});l.writer.transport('playing',0,ref.duration);},{ref:c.to});
   await h.page.evaluate(()=>window.__lab.controller.refreshMusicData());
  }
  const metrics=[],encoder=spawn('ffmpeg',['-v','error','-y','-f','image2pipe','-framerate',String(fps),'-i','pipe:0','-c:v','libvpx-vp9','-crf','34','-b:v','0','-threads','2','-deadline','realtime','-cpu-used','8',dir+'/clip.webm'],{stdio:['pipe','ignore','pipe']});let encodingError='';encoder.stderr.on('data',b=>encodingError+=b);const encoded=once(encoder,'close');
  for(let i=0;i<12*fps;i++){
   const sample=await h.page.evaluate(({at,i,fps,step})=>{
    const l=window.__lab,c=l.controller,frames=Math.floor((i+1)*60/fps)-Math.floor(i*60/fps);
    for(let j=0;j<frames;j++){l.state.pos=at+(i/fps)+(j+1)/frames/fps;l.writer.transport('playing',l.state.pos,l.state.duration);c.continuityFrame({dt:1/60,readback:false,cameraOnly:j!==frames-1});}
    return{image:document.querySelector('#stage canvas').toDataURL(),camera:c.inspect().camera,uniforms:i%step===0?c.inspect().uniforms:undefined};
   },{at:c.at,i,fps,step});
   const png=Buffer.from(sample.image.split(',')[1],'base64');if(!encoder.stdin.write(png))await once(encoder.stdin,'drain');
   if(i%step===0)await sharp(png).jpeg({quality:85}).toFile(`${dir}/frames/${String(i).padStart(4,'0')}.jpg`);
   if(i%step===0)metrics.push({file:`frames/${String(i).padStart(4,'0')}.jpg`,at:i/fps,camera:sample.camera,uniforms:sample.uniforms});
  }
  encoder.stdin.end();const [code]=await encoded;if(code!==0)throw Error(encodingError);
  await writeFile(dir+'/metrics.json',JSON.stringify(metrics,null,2));
  if(h.errors.length)throw Error(h.errors.join('\n'));report.push({name:c.name,kind:c.kind,from:c.from.title,to:c.to.title,at:c.at,boundary:c.boundary,frames:12*fps,fps,phone,browse});console.log(version,c.name,'captured');
 }finally{await h.context.close();}
}}finally{await browser.close();await mkdir(`.cache/transitions-review/${version}`,{recursive:true});let old=[];try{old=JSON.parse(await readFile(`.cache/transitions-review/${version}/cases.json`,'utf8'));}catch{}await writeFile(`.cache/transitions-review/${version}/cases.json`,JSON.stringify([...old.filter(r=>!report.some(n=>n.name===r.name)),...report],null,2));}
