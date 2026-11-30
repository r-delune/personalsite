// Measures look framing.
import{mkdir,writeFile}from'node:fs/promises';import{gzipSync}from'node:zlib';
import{lookReferences,openReference}from'./look-support.mjs';import{launchVisualBrowser}from'./visual-browser.mjs';import{detectMotion}from'./continuity-detector.mjs';
const out=`artifacts/look/framing-${new Date().toISOString().replace(/[:.]/g,'-')}`;await mkdir(out,{recursive:true});const b=await launchVisualBrowser(),report={method:'Production shader; real track identity; 2000 GPU IDs, 30/60Hz, first major and peak windows, actual camera plus camera-compensated reference positions. Repeated held-time canvas seeks are byte-compared separately.',scenarios:[],repeated:[],errors:[]};
try{for(const ref of(await lookReferences()).filter(t=>['ehten','rathmore-lawn','roundy-dn','outhere'].includes(t.slug))){
 const h=await openReference(b,ref,{width:1200,height:900,look:1}),reference={width:1200,height:900,cx:0,cy:-.04,radius:.74};
 for(const fps of[30,60])for(const [name,at]of[['major',ref.story.sections[1]?.start??0],['peak',ref.story.peakAt??ref.story.arc?.peak??ref.duration*.7]]){
  await h.seek(Math.max(0,at-1));const raw=await h.page.evaluate(({fps,reference})=>{const l=window.__lab,frames=[];let ids;for(let i=0;i<Math.ceil(fps*4.5);i++){l.state.pos+=1/fps;l.writer.transport('playing',l.state.pos,l.state.duration);const actual=l.controller.continuityFrame({dt:1/fps,render:false}),neutral=l.controller.continuityReference(reference);ids??=actual.ids;for(let j=0;j<neutral.length;j+=4)neutral[j+2]=actual.pixels[j+2];frames.push({dt:1/fps,time:l.state.pos,camera:actual.camera,pixels:neutral,hit:actual.hit});}return{ids,frames};},{fps,reference});
  const detected=detectMotion(raw.frames,{height:900}),file=`${ref.slug}-${name}-${fps}.json.gz`;await writeFile(`${out}/${file}`,gzipSync(JSON.stringify({reference,...raw,...detected})));
  report.scenarios.push({track:ref.slug,name,fps,frames:raw.frames.length,jumps:detected.flags.length,velocityFlags:detected.velocityFlags.length,file});console.log(ref.slug,name,fps,detected.flags.length);
 }
 const images=[];for(const from of[15,Math.max(20,ref.duration-20)]){await h.seek(from);await h.seek(Math.min(40,ref.duration*.4));await h.page.evaluate(()=>{for(let i=0;i<360;i++)window.__lab.controller.continuityFrame({dt:1/60,render:i===359,readback:false});});images.push(await h.page.locator('#stage canvas').screenshot());}
 const same=images[0].equals(images[1]);await writeFile(`${out}/${ref.slug}-repeat-a.png`,images[0]);await writeFile(`${out}/${ref.slug}-repeat-b.png`,images[1]);report.repeated.push({track:ref.slug,identicalPng:same});report.errors.push(...h.errors);await h.context.close();await writeFile(`${out}/summary.json`,JSON.stringify(report,null,2)+'\n');
}}finally{await b.close();await writeFile(`${out}/summary.json`,JSON.stringify(report,null,2)+'\n');console.log(out);}
if(report.errors.length||report.scenarios.some(s=>s.jumps))process.exitCode=1;
