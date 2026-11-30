// Provides handovers tooling.
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {loadAlbumBoard,atomicStoryboardWrite} from './album-storyboard.mjs';
import {privateWeatherStory} from './weather-workbench.mjs';
import {launchVisualBrowser} from './visual-browser.mjs';
import {openReference} from './look-support.mjs';
import {contactSheet,sharp} from './look-metrics.mjs';
const out='artifacts/handovers';await mkdir(out,{recursive:true});const board=await loadAlbumBoard(),browser=await launchVisualBrowser(),frames=[],report={pairs:[],errors:[],calibration:null};
const linear=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
try{for(const [i,row] of board.rows.entries()){
 const story=privateWeatherStory(row),h=await openReference(browser,{id:row.selected.localId,title:row.title,duration:row.duration,story,score:row.score},{width:1280,height:800,look:1,privatePayload:story,rings:''});const states={};
 try{for(const [name,at] of [['first',0],['last',row.duration-.001]]){
  await h.seek(at);const png=Buffer.from(await h.page.evaluate(()=>document.querySelector('#stage canvas').toDataURL('image/png').split(',')[1]),'base64'),path=join(out,`${i+1}-${name}.png`);await writeFile(path,png);const pixels=await sharp(png).removeAlpha().raw().toBuffer();let sum=0;for(let j=0;j<pixels.length;j+=3)sum+=.2126*linear(pixels[j]/255)+.7152*linear(pixels[j+1]/255)+.0722*linear(pixels[j+2]/255);const frame=await h.frame();states[name]={path,luminance:sum/(pixels.length/3),palette:frame.inspect.palette,camera:frame.inspect.camera};
 }report.errors.push(...h.errors);}finally{await h.context.close();}frames.push({row,states});console.log(`Handover frames: ${row.title}`);
 }
 const colour=(a,b)=>{let sum=0;for(let i=0;i<2;i++){const aa=a[i].replace('#',''),bb=b[i].replace('#','');for(let j=0;j<3;j++)sum+=Math.abs(parseInt(aa.slice(j*2,j*2+2),16)-parseInt(bb.slice(j*2,j*2+2),16))/255;}return sum/6;};
 for(let i=0;i+1<frames.length;i++){
  const a=frames[i],b=frames[i+1],left=a.states.last,right=b.states.first,sheet=join(out,`${i+1}-${i+2}.png`);await contactSheet([{path:left.path,label:`${a.row.title} · last`},{path:right.path,label:`${b.row.title} · first`}],sheet,{columns:2,tileWidth:640});
  const luminanceDifference=Math.abs(left.luminance-right.luminance),paletteDifference=colour(left.palette,right.palette),score=luminanceDifference+paletteDifference*.15;
  report.pairs.push({from:a.row.title,to:b.row.title,sheet,left,right,luminanceDifference,paletteDifference,score});
 }
 const smoothest=report.pairs.reduce((a,b)=>a.score<b.score?a:b),threshold=Math.max(.02,smoothest.score*2.5+.005);report.calibration={pair:`${smoothest.from} → ${smoothest.to}`,score:smoothest.score,threshold,rule:'mean linear Rec.709 delta + .15 × mean normalized RGB palette delta; threshold max(.02, 2.5 × smoothest + .005)'};for(const pair of report.pairs)pair.flagged=pair.score>threshold;
 await atomicStoryboardWrite(join(out,'index.json'),report);console.table(report.pairs.map(p=>({pair:`${p.from} → ${p.to}`,luminance:p.luminanceDifference.toFixed(5),palette:p.paletteDifference.toFixed(5),flag:p.flagged?'REVIEW':''})));
}finally{await browser.close();}
if(report.errors.length)throw Error(report.errors.join('\n'));
