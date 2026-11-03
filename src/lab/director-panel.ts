import { CHARACTERS,GESTURES,type DirectorPlan } from '../components/stage/director';
import type { StageController } from '../components/stage/runtime';
/** Dev-only DOM: drawing and inspector allocations stay outside the scene loop. */
export function mountDirectorPanel(panel:HTMLElement,controller:()=>StageController|null,position:()=>number) {
  const box=document.createElement('details');box.className='sky-director';box.open=true;
  const summary=document.createElement('summary');summary.textContent='Visual director';box.append(summary);
  const signatures=document.createElement('div');signatures.className='sky-row';
  for(const kind of ['rain','river','storm','none'] as const){
    const b=document.createElement('button');b.textContent=kind==='none'?'Signatures off':`${kind} · 12s`;
    b.dataset.signature=kind;b.onclick=()=>controller()?.soloSignature(kind);signatures.append(b);
  }
  const signatureNote=document.createElement('div');signatureNote.className='sky-note';signatureNote.setAttribute('aria-live','polite');
  box.append(document.createTextNode('Behind the globe'),signatures,signatureNote);
  const canvas=document.createElement('canvas');canvas.width=600;canvas.height=96;canvas.style.cssText='width:100%;height:96px;cursor:crosshair';canvas.setAttribute('aria-label','Sections, gestures and build lead-ins');box.append(canvas);
  const meters=document.createElement('div');meters.className='sky-note';box.append(meters);
  const solo=document.createElement('div');solo.className='sky-row';solo.style.flexWrap='wrap';
  const descriptions=['Sparse dust glints','A pressure ring expands through the dust','A thin illuminated dust ribbon','Dust draws inward and curls before a landing','Dust fans outward','Dust slows and opens into a hush','Automatic section blend','An eight-second dust bloom'];
  GESTURES.forEach((name,i)=>{if(name==='cut')return;const b=document.createElement('button');b.textContent=name;b.title=descriptions[i];b.dataset.gesture=name;b.onclick=()=>controller()?.soloDirector(i);solo.append(b);});box.append(solo);
  const previewNote=document.createElement('div');previewNote.className='sky-note';previewNote.setAttribute('aria-live','polite');box.append(previewNote);
  const worlds=document.createElement('div');worlds.className='sky-row';worlds.style.flexWrap='wrap';
  for(const [label,kind,mask,literal] of [['complement (seed)',1,0,false],['complement (band)',1,1,false],['complement (patch)',1,2,false],['amber',2,2,false],['earth (cover)',3,2,false],['earth (literal)',3,2,true]] as const){const b=document.createElement('button');b.textContent=label;b.onclick=()=>controller()?.soloSurface(kind,mask,literal);worlds.append(b);}box.append(worlds);
  const stop=document.createElement('button');stop.textContent='Automatic / stop preview';stop.onclick=()=>{controller()?.soloDirector(-1);controller()?.soloSurface(0);};box.append(stop);
  const characters=document.createElement('div');characters.className='sky-row';characters.style.flexWrap='wrap';
  [...CHARACTERS,'automatic' as const].forEach(name=>{const b=document.createElement('button');b.textContent=name;b.onclick=()=>controller()?.soloDirector(-1,name==='automatic'?null:name);characters.append(b);});box.append(characters);
  const hits=document.createElement('div');hits.className='sky-row';hits.style.flexWrap='wrap';
  for(const [label,dir,amp] of [['hit ↑ full',1,.9],['hit ↑ medium',1,.4],['hit ↓ hush',-1,.8],['hit — flat',0,.4]] as const){const b=document.createElement('button');b.textContent=label;b.onclick=()=>controller()?.soloHit(dir,amp);hits.append(b);}
  box.append(hits);
  const q=new URLSearchParams(location.search);
  for(const [key,label,defaultValue] of [['surface','Surface worlds',true],['surface-budget','Surface burst budget (approval pending)',false],['director','Director',true],['hits','Section hits (D-085)',true],['gesture-budget','Expanded budget preview (approval pending)',false]] as const) {
    const row=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.checked=q.has(key)?q.get(key)==='1':defaultValue;
    input.onchange=()=>{const url=new URL(location.href);url.searchParams.set(key,input.checked?'1':'0');location.href=url.href;};row.append(input,document.createTextNode(label));box.append(row);
  }
  panel.insertBefore(box,panel.querySelector('.sky-list'));
  const colors=['#8b9eac','#609a99','#ba9e73','#b3b479','#727d9d'];
  const ctx=canvas.getContext('2d')!;
  let previous:DirectorPlan|null=null;
  let previousPreview:string|null|undefined;
  function draw() {
    const info=controller()?.directorInfo();if(!info)return;
    const signature=controller()?.signatureInfo();
    if(signature){
      const text=signature.preview?`Preview: ${signature.kind} · grains pass behind the globe`:`Signature: ${signature.kind}${signature.at===null?' · choose a song or preview above':` · at ${signature.at.toFixed(1)}s`}`;
      if(signatureNote.textContent!==text)signatureNote.textContent=text;
      for(const b of signatures.querySelectorAll('button'))b.setAttribute('aria-pressed',String(signature.preview&&b.dataset.signature===signature.kind));
    }
    if(previousPreview!==info.preview){
      previousPreview=info.preview;
      const i=GESTURES.indexOf(info.preview as typeof GESTURES[number]);
      previewNote.textContent=info.preview?`Preview: ${info.preview} · ${i>=0?descriptions[i]:'Section texture (held until Automatic)'}`:'Click a gesture to preview it, even while paused. Section blends run automatically.';
      for(const b of solo.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.gesture===info.preview));
    }
    if(!info.plan)return;
    const p=info.plan,duration=p.story.sections.at(-1)!.end;
    ctx.clearRect(0,0,600,96);
    for(const s of p.story.sections){ctx.fillStyle=colors[CHARACTERS.indexOf(s.character??'flowing')];ctx.fillRect(s.start/duration*600,0,(s.end-s.start)/duration*600,22);}
    ctx.font='10px monospace';
    for(const w of p.windows){const x=w.at/duration*600;ctx.fillStyle=colors[w.kind%5];if(w.kind===3){ctx.beginPath();ctx.moveTo(w.start/duration*600,45);ctx.lineTo(x,26);ctx.lineTo(x,45);ctx.fill();}else ctx.fillText(['✦','○','~','↗','↠','↓','|','★'][w.kind],x,42+(w.kind%2)*12);}
    // Section hits: height by amplitude, colour by direction, inhale ramp before up hits.
    const hp=controller()?.hitInfo().plan;
    if(hp)for(let i=0;i<hp.at.length;i++){const x=hp.at[i]/duration*600,h=8+hp.amp[i]*20;ctx.fillStyle=hp.dir[i]>0?'#e7c58a':hp.dir[i]<0?'#7f93c9':'#9aa3ab';ctx.fillRect(x-1,76-h,2+(hp.section[i]?1:0),h);if(hp.inhale[i]){ctx.globalAlpha=.4;ctx.fillRect(x-hp.inhale[i]/duration*600,70,hp.inhale[i]/duration*600,4);ctx.globalAlpha=1;}}
    for(const w of p.worlds){ctx.fillStyle=['','#a18bb6','#b79770','#809da9'][w.kind];ctx.beginPath();ctx.moveTo(w.start/duration*600,94);ctx.lineTo(w.at/duration*600,80);ctx.lineTo(w.holdEnd/duration*600,80);ctx.lineTo(w.end/duration*600,94);ctx.closePath();ctx.fill();}
    ctx.fillStyle='#fff';ctx.fillRect(position()/duration*600,0,1.5,70);
    meters.textContent=`${p.story.sections[info.frame.section]?.character??'legacy'} · hero ${GESTURES[info.frame.hero]??'—'} · ${Array.from(info.frame.channels).map((v,i)=>`${GESTURES[i]} ${v.toFixed(2)}`).join(' / ')}`;
    if(previous!==p){canvas.title=p.story.sections.map(s=>`${s.start.toFixed(1)}s ${s.character}`).join(' · ');previous=p;}
  }
  const timer=setInterval(draw,100);addEventListener('pagehide',()=>clearInterval(timer),{once:true});
}
