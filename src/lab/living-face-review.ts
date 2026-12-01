import {$player,seek} from '../lib/player';
import type {StageController} from '../components/stage/runtime-types.ts';
/** Review exports stay on the existing storyboard and never save authoring data. */
export function bindLivingFaceExports(panel:HTMLElement,solo:()=>string|null,controller:()=>StageController|null,fail:(e:unknown)=>void){
 const clip=document.createElement('button'),sheet=document.createElement('button'),status=document.createElement('output');clip.textContent='Record living face for 20 seconds';sheet.textContent='Download terminator sheet';panel.append(clip,sheet,status);
 const ids=['face-soft-cloud','face-wet','face-living-bands','face-deep-glass','face-cracks'];
 const canvas=()=>document.querySelector<HTMLCanvasElement>('#stage canvas')!;
 const download=(blob:Blob,name:string)=>{const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download=name;link.click();setTimeout(()=>URL.revokeObjectURL(url),2000);};
 function current(){const id=solo();if(!id||!ids.includes(id))throw Error('Solo a living face in the catalogue first.');return id;}
 clip.onclick=()=>void(async()=>{
  const id=current(),start=$player.get();if(!start.playing||start.duration-start.time<20)throw Error('Play a section with at least 20 seconds remaining first.');
  if(typeof MediaRecorder==='undefined')throw Error('Video capture is unavailable in this browser.');clip.disabled=sheet.disabled=true;
  const stream=canvas().captureStream(30),type=['video/webm;codecs=vp9','video/webm','video/mp4'].find(t=>MediaRecorder.isTypeSupported(t));
  const recorder=new MediaRecorder(stream,type?{mimeType:type}:undefined),parts:Blob[]=[];let interrupted=false,timer:ReturnType<typeof setTimeout>|undefined,off=()=>{};
  try{await new Promise<void>((resolve,reject)=>{
   recorder.ondataavailable=e=>{if(e.data.size)parts.push(e.data);};recorder.onerror=()=>reject(Error('Video capture failed.'));recorder.onstop=()=>resolve();
   off=$player.subscribe(p=>{if(recorder.state==='recording'&&(!p.playing||p.id!==start.id||solo()!==id)){interrupted=true;recorder.stop();}});
   recorder.start();status.textContent='Recording the real stage…';timer=setTimeout(()=>{if(recorder.state==='recording')recorder.stop();},20000);
  });if(interrupted)throw Error('Recording stopped because playback or Solo changed.');download(new Blob(parts,{type:recorder.mimeType}),id+(recorder.mimeType.includes('mp4')?'.mp4':'.webm'));status.textContent='Twenty-second clip downloaded.';
  }finally{if(timer)clearTimeout(timer);off();for(const t of stream.getTracks())t.stop();clip.disabled=sheet.disabled=false;}
 })().catch(fail);
 sheet.onclick=()=>void(async()=>{
  const id=current(),p=$player.get(),c=controller();if(!c||p.playing||p.duration<=90)throw Error('Pause a track longer than 90 seconds first.');clip.disabled=sheet.disabled=true;
  const result=document.createElement('canvas');result.width=1280;result.height=208;const ctx=result.getContext('2d')!;
  try{for(const [i,t] of [0,30,60,90].entries()){
   seek(t);const start=performance.now();while(Math.abs(Number(document.getElementById('stage')!.dataset.renderedTime)-t)>.25){if(performance.now()-start>5000)throw Error('Native seek did not settle.');await new Promise<void>(r=>requestAnimationFrame(()=>r()));}
   if(solo()!==id||$player.get().id!==p.id)throw Error('Selection changed during capture.');c.renderNow();await new Promise<void>(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())));
   ctx.fillStyle='#08090c';ctx.fillRect(i*320,0,320,208);ctx.drawImage(canvas(),i*320,0,320,180);ctx.fillStyle='#eee';ctx.font='12px sans-serif';ctx.fillText(`${id} · ${t}s`,i*320+8,198);
  }const blob=await new Promise<Blob|null>(r=>result.toBlob(r));if(!blob)throw Error('Canvas capture failed.');download(blob,id+'-terminator.png');status.textContent='Native-time terminator sheet downloaded.';
  }finally{seek(p.time);clip.disabled=sheet.disabled=false;}
 })().catch(fail);
}
