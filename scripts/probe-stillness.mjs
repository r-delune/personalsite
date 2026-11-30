// Measures stillness.
import {mkdir,writeFile,readFile} from 'node:fs/promises';
import {launchVisualBrowser} from './visual-browser.mjs';
import {openReference} from './look-support.mjs';
import {firstImpressionReferences} from './first-impression-references.mjs';
import {sharp} from './look-metrics.mjs';
const args=process.argv.slice(2),flag=(name,fallback)=>{const at=args.indexOf(name);return at<0?fallback:args[at+1];};
const seconds=Number(flag('--seconds','60')),threshold=Number(flag('--threshold','0.355'));
if(!Number.isFinite(seconds)||seconds<=2||seconds>3600||!Number.isFinite(threshold)||threshold<0)throw Error('Invalid duration or threshold');
const target=args[0]??'Outhere',out=`artifacts/first-impression/${flag('--label','stillness')}-${new Date().toISOString().replace(/[:.]/g,'-')}`;
await mkdir(out,{recursive:true});
const refs=await firstImpressionReferences();
const selected=target==='acceptance'?refs:target==='vu'?refs.filter(r=>r.role==='vu'):refs.filter(r=>r.role==='vu'&&(r.title.toLowerCase()===target.toLowerCase()||r.id===target));
if(!selected.length)throw Error(`Unknown private album track: ${target}`);
const report={method:'Native-clock 0.5s frames at 1280x720 DPR1; linear Rec.709 mean absolute difference from two seconds earlier, after 64x36 area-resampling (suppresses grain noise before structural comparison). Raw MAD is also retained. Threshold is a fixed fraction of frame mean luminance, so dark ambient tracks are not penalized merely for being dark. No audio or authored-data writes. Fixed numeric threshold must be calibrated on the baseline Outhere 16–40s interval before acceptance.',threshold,rows:[],errors:[]};
const browser=await launchVisualBrowser();
try{
 for(const ref of selected){
  const h=await openReference(browser,ref,{look:1,rings:'off',life:Number(flag('--life','1'))});await h.seek(0);
  const samples=await h.page.evaluate(async({seconds})=>{
   const l=window.__lab,c=l.controller,stage=document.querySelector('#stage canvas'),canvas=document.createElement('canvas');canvas.width=64;canvas.height=36;
   const ctx=canvas.getContext('2d',{willReadFrequently:true}),lut=Float32Array.from({length:256},(_,i)=>i/255<=.04045?i/255/12.92:((i/255+.055)/1.055)**2.4),history=[],samples=[];
   for(let tick=0;tick<=seconds*2;tick++){
    if(tick)for(let step=0;step<30;step++){l.state.pos+=1/60;l.writer.transport('playing',l.state.pos,l.state.duration);c.continuityFrame({dt:1/60,render:step===29,readback:false});}
    ctx.drawImage(stage,0,0,64,36);const bytes=ctx.getImageData(0,0,64,36).data,Y=new Float32Array(64*36);
    let mean=0;for(let i=0;i<Y.length;i++){Y[i]=.2126*lut[bytes[4*i]]+.7152*lut[bytes[4*i+1]]+.0722*lut[bytes[4*i+2]];mean+=Y[i];}mean/=Y.length;
    if(history.length===4){const old=history.shift();let delta=0;for(let i=0;i<Y.length;i++)delta+=Math.abs(Y[i]-old[i]);samples.push([tick/2,delta/Y.length,mean,delta/Y.length/Math.max(.0001,mean)]);}
    history.push(Y);if(tick%20===0)await new Promise(resolve=>setTimeout(resolve,0));
   }return samples;
  },{seconds:Math.min(seconds,ref.duration)});
  const flags=[];let start=null;
  for(let i=0;i<=samples.length;i++){
   const sample=samples[i];if(sample&&sample[3]<threshold){start??=sample[0];continue;}
   if(start!==null){const end=samples[i-1][0],limit=start<60?8:12;if(end-start>limit)flags.push({start,end,duration:end-start});start=null;}
  }
  const max=Math.max(threshold*2,...samples.map(s=>s[3])),points=samples.map(([t,raw,mean,v])=>`${40+t/seconds*900},${180-v/max*150}`).join(' '),y=180-threshold/max*150;
  const chart=`<svg xmlns="http://www.w3.org/2000/svg" width="980" height="230"><rect width="100%" height="100%" fill="#10151b"/><path d="M40 30V180H940" fill="none" stroke="#64748b"/><line x1="40" y1="${y}" x2="940" y2="${y}" stroke="#e8a45b"/><polyline points="${points}" fill="none" stroke="#a9c5e5"/><text x="40" y="210" fill="white" font-family="sans-serif">${ref.title.replace(/[<>&]/g,'')} · 2s relative luminance difference · threshold ${threshold}</text></svg>`;
  await sharp(Buffer.from(chart)).png().toFile(`${out}/${ref.slug}.png`);
  report.rows.push({id:ref.id,title:ref.title,samples,flags});report.errors.push(...h.errors);await h.context.close();await writeFile(`${out}/summary.json`,JSON.stringify(report,null,2));console.log(ref.title,flags.length);
 }
}finally{await browser.close();await writeFile(`${out}/summary.json`,JSON.stringify(report,null,2));console.log(out);}
if(report.errors.length)process.exitCode=1;
