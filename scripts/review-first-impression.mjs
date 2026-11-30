// Reviews first impression.
import {mkdir,writeFile} from 'node:fs/promises';
import {execFileSync,spawnSync} from 'node:child_process';
import {launchVisualBrowser} from './visual-browser.mjs';
import {openReference} from './look-support.mjs';
import {loadAlbumBoard} from './album-storyboard.mjs';
const out=`artifacts/first-impression/review-${new Date().toISOString().replace(/[:.]/g,'-')}`;await mkdir(out,{recursive:true});
const row=(await loadAlbumBoard()).rows.find(r=>r.title==='Outhere'),ref={id:row.selected.localId,title:row.title,duration:row.duration,story:row.story,score:row.score};
const report={sourceSha256:row.selected.sha256,method:'Native-clock frames; 3fps clips muxed with the selected master at matching source times. Before-A stills reconstruct the old SVG overlay and CSS from ce30ba5 parent; shader rings explicit, life disabled. Current/opener clips share life-on/rings-off. Not continuity evidence.',files:[],errors:[]};
const browser=await launchVisualBrowser();
try{
 for(const view of [{name:'desktop',width:1280,height:720},{name:'phone',width:390,height:844}]){
  for(const before of [true,false]){
   const h=await openReference(browser,ref,{...view,look:1,life:before?0:1,rings:before?'a':'off'});
   for(const at of [0,20,60]){
    await h.seek(at);
    if(before){
     const css=execFileSync('git',['show','ce30ba5^:src/components/player/player.css'],{encoding:'utf8'}),start=css.indexOf('.orbit {'),end=css.indexOf('@media (prefers-reduced-motion',start);
     const ringCss=css.slice(start,end)+'\n'+css.split('\n').filter(line=>line.startsWith(':root[data-look="1"] .orbit')).join('\n');
     await h.page.evaluate(({css,at,duration,sections})=>{
      document.querySelector('#before-orbit')?.remove();const host=document.createElement('div');host.id='before-orbit';host.className='play-hud is-on is-awake';
      const fraction=at/duration,R=49,angle=fraction*Math.PI*2,ticks=sections.slice(1).map(s=>{const a=s.start/duration*Math.PI*2,x=Math.cos(a),y=Math.sin(a);return `<line class="orbit-hit" x1="${x*46.4}" y1="${y*46.4}" x2="${x*51.6}" y2="${y*51.6}" vector-effect="non-scaling-stroke"/>`;}).join('');
      host.innerHTML=`<style>${css}.orbit,.orbit *{animation:none!important;transition:none!important}.focus-progress{visibility:hidden!important}</style><div class="orbit"><svg viewBox="-50 -50 100 100"><circle class="orbit-track" r="49" pathLength="1"/><circle class="orbit-fill" r="49" pathLength="1" style="stroke-dasharray:${fraction} 1"/>${ticks}<circle class="orbit-dot" cx="${Math.cos(angle)*R}" cy="${Math.sin(angle)*R}" r=".7"/></svg></div>`;document.body.append(host);
     },{css:ringCss,at,duration:ref.duration,sections:ref.story.sections});
    }
    const file=`${view.name}-${before?'before-A':'after-A'}-${at}.png`;await h.page.screenshot({path:`${out}/${file}`});report.files.push(file);
   }report.errors.push(...h.errors);await h.context.close();
  }
  if(process.argv.includes('--clips'))for(const opener of [0,1]){
   const h=await openReference(browser,ref,{...view,look:1,opener,rings:'off'});
   for(const [start,end] of [[0,30],[50,Math.min(104.02,ref.duration)]]){
    const name=`${view.name}-${opener?'opener':'current'}-${start}-${Math.round(end)}`,dir=`${out}/${name}`;await mkdir(dir,{recursive:true});await h.seek(start);
    const length=end-start,frames=Math.ceil(length*3);
    for(let frame=0;frame<frames;frame++){
     if(frame)await h.advance(1/3);
     await h.page.screenshot({path:`${dir}/${String(frame).padStart(4,'0')}.png`});
    }
    const file=`${name}.mp4`,encoded=spawnSync('/usr/local/bin/ffmpeg',['-y','-loglevel','error','-framerate','3','-i',`${dir}/%04d.png`,'-ss',String(start),'-i',row.selected.sourcePath,'-t',String(length),'-map','0:v','-map','1:a','-c:v','libx264','-pix_fmt','yuv420p','-c:a','aac','-movflags','+faststart',`${out}/${file}`]);
    if(encoded.status!==0)throw Error(encoded.stderr.toString());report.files.push(file);console.log(file);await writeFile(`${out}/summary.json`,JSON.stringify(report,null,2));
   }report.errors.push(...h.errors);await h.context.close();
  }
 }
}finally{await browser.close();await writeFile(`${out}/summary.json`,JSON.stringify(report,null,2));console.log(out);}
if(report.errors.length)process.exitCode=1;
