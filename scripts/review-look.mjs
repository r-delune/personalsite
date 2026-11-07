// Eight-second native-clock review clips and controlled photometry.
import {mkdir,writeFile,mkdtemp,rm,readFile}from'node:fs/promises';
import{tmpdir}from'node:os';import{join}from'node:path';import{execFile}from'node:child_process';import{promisify}from'node:util';
import{loadEnv}from'vite';
import{lookReferences,openReference}from'./look-support.mjs';import{lookMetrics,contactSheet}from'./look-metrics.mjs';import{launchVisualBrowser}from'./visual-browser.mjs';
const exec=promisify(execFile),arg=(k,d)=>process.argv.find(x=>x.startsWith(`--${k}=`))?.slice(k.length+3)??d,label=arg('label','review');if(!/^[\w-]+$/.test(label))throw Error('Invalid label');
const out=`artifacts/look/review/${label}-${new Date().toISOString().replace(/[:.]/g,'-')}`;await mkdir(out+'/clips',{recursive:true});
const b=await launchVisualBrowser(),refs=await lookReferences(),report={method:'8s matched native-clock clips at 6fps; visual evidence for artistic review, not a 30/60Hz continuity certification. Real track identities, seed 26. Metrics on final canvas. Forced-rung diagnostic adds an in-memory arc only when source lacks one; no source changes.',stills:[],clips:[],rungs:[],errors:[]};
const directory=loadEnv('development',process.cwd(),'LOCAL_TRACKS_DIR').LOCAL_TRACKS_DIR;
const captured=new Map();
const save=()=>writeFile(`${out}/summary.json`,JSON.stringify(report,null,2)+'\n');
try{for(const ref of refs){
 if(arg('track','')&&!arg('track','').split(',').includes(ref.slug))continue;
 if(process.argv.includes('--measure')){
  for(const look of [0,1]){
   const h=await openReference(b,ref,{width:640,height:480,look,fixed:true});
   for(const rung of [1,2,3,4,5]){await h.forceRung(rung);await h.seek(Math.min(ref.duration-12,ref.duration*.25));const values=[];for(let n=0;n<8;n++){await h.advance(1);const state=await h.frame();values.push(await lookMetrics(await h.page.locator('#stage canvas').screenshot(),state.disc,ref.story.palette));}
    report.rungs.push({track:ref.slug,look,rung,mean:values.reduce((s,x)=>s+x.mean,0)/8,p995:values.reduce((s,x)=>s+x.p995,0)/8,shareAbove085:values.reduce((s,x)=>s+x.shareAbove085,0)/8,figureGround:values.reduce((s,x)=>s+x.figureGround,0)/8,samples:values});console.log(ref.slug,look,rung);await save();}
   await h.context.close();
  }
 }
 if(process.argv.includes('--clips')&&['ehten','rathmore-lawn','outhere','roundy-dn'].includes(ref.slug)){
  for(const part of [1,3,6]){
   const variants=[{name:'baseline',look:0},{name:'default',look:1},...(part===1?[{name:'one-ring',look:1,rings:'b'},{name:'rung-gated',look:1,rings:'c'}]:part===3?[{name:'alternate-roles',look:1,colour:'alternate'}]:[{name:'centred',look:1,composition:'centre'}])],cells=[];
   for(const v of variants){
    const h=await openReference(b,ref,{width:1280,height:720,...v}),cdp=await h.context.newCDPSession(h.page),windows=[{name:'major',at:ref.story.sections[1]?.start??0},{name:'peak',at:ref.story.peakAt??ref.story.arc?.peak??ref.duration*.7}];
    for(const window of windows){
     const cacheKey=`${ref.slug}:${window.name}:${v.name}`;
     if(captured.has(cacheKey)){const c=captured.get(cacheKey);report.clips.push({...c,part});cells.push({path:`${out}/${c.still}`,label:`${ref.slug} part ${part} ${window.name} ${v.name}`});continue;}
     const start=Math.max(0,Math.min(ref.duration-8,window.at-3)),folder=await mkdtemp(join(tmpdir(),'look-frames-'));
     try{
      await h.seek(start);
      const fps=Number(arg('fps','6'));
      for(let i=0;i<8*fps;i++){await h.advance(1/fps);const shot=await cdp.send('Page.captureScreenshot',{format:'jpeg',quality:93,fromSurface:true});await writeFile(join(folder,`${String(i).padStart(3,'0')}.jpg`),Buffer.from(shot.data,'base64'));}
      const file=`clips/${ref.slug}-part${part}-${window.name}-${v.name}.mp4`,audio=ref.id.startsWith('local:')?(directory&&ref.audioRelativePath?join(directory,ref.audioRelativePath):null):ref.src;
      const common=['-v','error','-y','-framerate',String(fps),'-i',join(folder,'%03d.jpg')];let status=audio?'matched audio':'silent: source unavailable';
      try{await exec('ffmpeg',[...common,...(audio?['-ss',String(start),'-i',audio]:[]),'-t','8','-map','0:v:0',...(audio?['-map','1:a:0']:[]),'-c:v','libx264','-preset','veryfast','-crf','22','-pix_fmt','yuv420p',...(audio?['-c:a','aac','-b:a','128k']:[]),'-movflags','+faststart',`${out}/${file}`],{timeout:60000});}catch(e){status='silent: audio mux unavailable';report.errors.push(`audio ${ref.slug}: ${String(e).slice(0,160)}`);await exec('ffmpeg',[...common,'-t','8','-an','-c:v','libx264','-preset','veryfast','-crf','22','-pix_fmt','yuv420p',`${out}/${file}`],{timeout:60000});}
      const still=`${ref.slug}-part${part}-${window.name}-${v.name}.png`;await h.page.screenshot({path:`${out}/${still}`});cells.push({path:`${out}/${still}`,label:`${ref.slug} part ${part} ${window.name} ${v.name}`});const clip={track:ref.slug,part,window:window.name,start,variant:v.name,file,still,status,fps};report.clips.push(clip);captured.set(cacheKey,clip);
      console.log('clip',ref.slug,part,window.name,v.name);await save();
     }finally{await rm(folder,{recursive:true,force:true});}
    }
    report.errors.push(...h.errors);await h.context.close();
   }
   await contactSheet(cells,`${out}/${ref.slug}-part${part}-sheet.png`,{columns:variants.length,tileWidth:400});
  }
 }
}}finally{await b.close();await save();await writeFile(`${out}/review.md`,'# Look review — Brian\n\nAll new looks remain opt-in. Clips are eight seconds at their native musical duration. Low capture FPS is not motion certification.\n\n| Track / part / entry | Variant | Clip | Better? | Worse? | Why? |\n|---|---|---|---|---|---|\n'+report.clips.map(c=>`| ${c.track} / ${c.part} / ${c.window} | ${c.variant} | [play](${c.file}) | | | |`).join('\n')+'\n');console.log(out);}
