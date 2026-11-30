// Measures first impression safety.
import {firstImpressionReferences} from './first-impression-references.mjs';
import {mkdir,readFile,writeFile} from 'node:fs/promises';import {launchVisualBrowser} from './visual-browser.mjs';import {openReference} from './look-support.mjs';import {loadAlbumBoard} from './album-storyboard.mjs';
const out=`artifacts/first-impression/safety-${new Date().toISOString().replace(/[:.]/g,'-')}`;await mkdir(out,{recursive:true});const report={method:'12s native playback at 30Hz around Outhere peak; final canvas linear Rec.709, compare each frame to the previous ten frames; report fraction of disc pixels changing by >.10. Sampled screen, not an exhaustive photosensitivity certificate.',rows:[],ambient:[],errors:[]},browser=await launchVisualBrowser();
const canvasSample=async(page)=>page.evaluate(()=>{const stage=document.querySelector('#stage canvas'),canvas=document.createElement('canvas');canvas.width=stage.width;canvas.height=stage.height;const ctx=canvas.getContext('2d');ctx.drawImage(stage,0,0);const d=ctx.getImageData(0,0,canvas.width,canvas.height).data,linear=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4;let sum=0;for(let i=0;i<d.length;i+=4)sum+=.2126*linear(d[i]/255)+.7152*linear(d[i+1]/255)+.0722*linear(d[i+2]/255);return sum/(d.length/4);});
try{
 const row=(await loadAlbumBoard()).rows.find(r=>r.title==='Outhere');
 for(const opener of [0,1]){
  const h=await openReference(browser,{id:row.selected.localId,title:row.title,duration:row.duration,story:row.story,score:row.score},{look:1,opener,rings:'off',fixed:true});await h.seek(60);
  const result=await h.page.evaluate(async()=>{
   const l=window.__lab,c=l.controller,stage=document.querySelector('#stage canvas'),canvas=document.createElement('canvas');canvas.width=stage.width;canvas.height=stage.height;const ctx=canvas.getContext('2d',{willReadFrequently:true}),lut=Float32Array.from({length:256},(_,i)=>i/255<=.04045?i/255/12.92:((i/255+.055)/1.055)**2.4);const history=[];let maxDiscArea=0,maxFrameArea=0;
   for(let frame=0;frame<360;frame++){
    l.state.pos+=1/30;l.writer.transport('playing',l.state.pos,l.state.duration);c.continuityFrame({dt:1/30,readback:false});ctx.drawImage(stage,0,0);const bytes=ctx.getImageData(0,0,canvas.width,canvas.height).data,Y=new Float32Array(bytes.length/4),s=getComputedStyle(document.documentElement),cx=parseFloat(s.getPropertyValue('--moon-x')),cy=parseFloat(s.getPropertyValue('--moon-y')),r=parseFloat(s.getPropertyValue('--moon-r'));
    if(!Number.isFinite(cx+cy+r)||r<=0)throw Error('Missing disc geometry');
    if(!Number.isFinite(cx+cy+r)||r<=0)throw Error('Missing disc geometry');
    let discCount=0;const mask=new Uint8Array(Y.length);for(let i=0;i<Y.length;i++){Y[i]=.2126*lut[bytes[4*i]]+.7152*lut[bytes[4*i+1]]+.0722*lut[bytes[4*i+2]];const x=i%canvas.width,y=Math.floor(i/canvas.width);if((x-cx)**2+(y-cy)**2<=r*r){mask[i]=1;discCount++;}}
    for(const previous of history){let changed=0,disc=0;for(let i=0;i<Y.length;i++)if(Math.abs(Y[i]-previous[i])>.1){changed++;disc+=mask[i];}maxDiscArea=Math.max(maxDiscArea,disc/Math.max(1,discCount));maxFrameArea=Math.max(maxFrameArea,changed/Y.length);}
    history.push(Y);if(history.length>10)history.shift();if(frame%30===0)await new Promise(resolve=>setTimeout(resolve,0));
   }return{maxDiscArea,maxFrameArea,frames:360};
  });report.rows.push({opener,...result,pass:result.maxDiscArea<=.25});report.errors.push(...h.errors);await h.context.close();
 }
 for(const ref of (await firstImpressionReferences()).filter(r=>r.role==='ambient')){
 const story=ref.story,h=await openReference(browser,ref,{look:1,rings:'off',fixed:true});
 const off=structuredClone(story);delete off.arc;off.signature='none';await h.setStory(off);const baseline=[];for(const at of [8,24,40,56]){await h.seek(at);baseline.push(await canvasSample(h.page));}
 for(const rung of [1,2,3]){await h.forceRung(rung);const samples=[];for(const at of [8,24,40,56]){await h.seek(at);samples.push(await canvasSample(h.page));}report.ambient.push({track:story.title,rung,baseline,samples,pass:samples.every((y,i)=>y<=baseline[i])});}
 report.errors.push(...h.errors);await h.context.close();
 }

}finally{await browser.close();await writeFile(`${out}/summary.json`,JSON.stringify(report,null,2));console.log(out);}
if(report.errors.length||report.rows.some(r=>!r.pass)||report.ambient.some(r=>!r.pass))process.exitCode=1;
