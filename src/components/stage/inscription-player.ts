import {inscriptionPlacement} from './inscriptions.ts';
import {titleTravel} from './title-travel.ts';
import type { StageBridge, StageSnapshot } from '../../lib/stage-bridge';
import type { Storyboard } from './storyboard.ts';
import type { StageUniforms } from './scene.ts';
import { InscriptionSession, inscriptionCues, type InscriptionCue, type SkyRect } from './inscriptions.ts';
import { prepareInscription, type PreparedInscription } from './inscription-targets.ts';

/** Owns cue lifetimes, not a second transport clock: age advances only with playback. */
export function createInscriptionPlayer(bridge:StageBridge,u:StageUniforms,mobile:boolean,host?:HTMLElement) {
  let session:InscriptionSession|null=null,prepared:PreparedInscription|null=null,nextPrepared:PreparedInscription|null=null;
  let cues:InscriptionCue[]=[],index=0,generation=0,activeCue:InscriptionCue|null=null,age=-1,fade=1,cancelling=false;
  let activeResult:PreparedInscription|null=null;
  let classActive=false;
  let quality=1,assembly=2.2,cohort:number|undefined,debug=false,debugBox:HTMLDivElement|null=null;
  let fallbackText='',fallbackUntil=-1,seekedId:string|null=null;
  let queuedTitle=false,titleDelay=0;
  let titleHud:HTMLElement|null=null;
  let wasFocused=false,returnDocked=false,focusAlpha=0;
  let titleShownFor='';
  let titleDocked=false,titlePersistent=false,titleProgress=0;
  const titleCorner={x:24,y:24,width:200,height:40};
  function measureCorner(){
    if(!activeResult)return;
    const w=u.uViewport.value.x,h=u.uViewport.value.y;titleHud=document.querySelector<HTMLElement>('.play-hud.is-on');
    const size=mobile?15:Math.min(20,Math.max(15,w*.015)),scale=Math.min(size/(activeResult.fontSize??42),(w-48)/activeResult.rect.width);
    titleCorner.width=activeResult.rect.width*scale;titleCorner.height=activeResult.rect.height*scale;
    const planetX=(u.uCenter.value.x/u.uAspect.value+1)*w/2;
    titleCorner.x=!mobile&&planetX<w*.45?w-Math.max(240,titleCorner.width)-24:24;
    titleCorner.y=h-(mobile?208:96)-titleCorner.height;
    const blocks=obstacles();
    if(blocks.some(b=>titleCorner.x<b.x+b.width&&titleCorner.x+titleCorner.width>b.x&&titleCorner.y<b.y+b.height&&titleCorner.y+titleCorner.height>b.y)){
      const clear=inscriptionPlacement({x:16,y:40,width:w-32,height:h-40-(mobile?208:96)},blocks,titleCorner.width,titleCorner.height);
      if(clear){titleCorner.x=clear.x;titleCorner.y=clear.y+clear.height-titleCorner.height;}
    }
    const root=document.documentElement.style;root.setProperty('--title-left',`${titleCorner.x}px`);root.setProperty('--title-top',`${titleCorner.y}px`);root.setProperty('--title-height',`${titleCorner.height}px`);root.setProperty('--title-width',`${Math.max(160,Math.min(240,titleCorner.width))}px`);
  }
  addEventListener('resize',measureCorner);
  let displayPhase='';
  let startedAt=0,zeroDrawn=false;
  let queued:{cue:InscriptionCue;result:PreparedInscription}|null=null;
  function reportPhase(phase:string) {
    if(displayPhase===phase)return;
    displayPhase=phase;
    document.documentElement.dataset.inscriptionPhase=phase;
  }
  const fallback=(cue:InscriptionCue)=>{fallbackText=cue.text;fallbackUntil=bridge.getSnapshot().positionSec+4;};
  function obstacles() {
    const origin=host?.getBoundingClientRect();
    const list:SkyRect[]=[];
    // Include live menus/HUD even in storyboard mode, where bridge exclusions are empty.
    for(const element of document.querySelectorAll<HTMLElement>('[data-stage-exclude], .play-hud-caption, .play-hud-controls, .play-hud-exit, .play-hud-sky-title, .play-hud-time, .progress-hud, .sky-panel, dialog[open]')) {
      const style=getComputedStyle(element);if(style.display==='none'||style.visibility==='hidden'||(Number(style.opacity)<.1&&!(element instanceof HTMLDialogElement&&element.open)&&!element.closest('.play-hud.is-on'))||element.closest('[inert]'))continue;
      const r=element.getBoundingClientRect();if(r.width>0&&r.height>0)list.push({x:r.x-(origin?.left??0)-12,y:r.y-(origin?.top??0)-12,width:r.width+24,height:r.height+24});
    }
    const w=u.uViewport.value.x,h=u.uViewport.value.y,r=u.uRadius.value*h/2+20;
    list.push({x:(u.uCenter.value.x/u.uAspect.value+1)*w/2-r,y:(1-u.uCenter.value.y)*h/2-r,width:r*2,height:r*2});
    return list;
  }
  // Menus and fullscreen HUDs can appear after targets were rasterized.
  // Recheck on UI mutations, never query or allocate DOM geometry per frame.
  const menuObserver=new MutationObserver(records=>{
    if(!activeCue||!activeResult)return;
    if(!records.some(record=>record.target===document.documentElement||record.target instanceof HTMLElement&&(record.target.matches('dialog,header,.play-hud,[data-stage-exclude]')||record.target.closest('dialog,header,.play-hud,[data-stage-exclude]'))))return;
    const r=activeResult.rect;
    for(const block of obstacles())if(r.x<block.x+block.width&&r.x+r.width>block.x&&r.y<block.y+block.height&&r.y+r.height>block.y) {
      // Open menus take precedence immediately, including their fade-in.
      if(!titlePersistent){fade=0;cancelling=true;}fallback(activeCue);break;
    }
  });
  menuObserver.observe(document.documentElement,{subtree:true,attributes:true,attributeFilter:['class','inert','aria-hidden','open','hidden','data-ui','data-expanded']});
  async function prepare(cue:InscriptionCue,next=false) {
    const current=generation,w=u.uViewport.value.x,h=u.uViewport.value.y;
    try {
      const trackTitle=cue.kind==='title'&&bridge.getSnapshot().itemKind==='track',subtitle='';
      const result=await prepareInscription(cue.text,{x:16,y:40,width:w-32,height:h-120},obstacles(),mobile,quality,Math.round(cue.at*1000)+cue.text.length,cohort,trackTitle?{centred:true}:undefined);
      if(current!==generation) {result?.texture.dispose();return;}
      if(next) {nextPrepared?.texture.dispose();nextPrepared=result;}else {if(prepared!==activeResult)prepared?.texture.dispose();prepared=result;}
    } catch { /* Fonts, canvas and vertex textures can fail: caption remains. */ }
  }
  function cancel() { queuedTitle=false;queued=null; if(activeCue)cancelling=true;else u.uInscription.value.x=-1; }
  function load(story:Storyboard|null,position:number,presentTitle=false) {
    generation++;cancel();if(prepared!==activeResult)prepared?.texture.dispose();nextPrepared?.texture.dispose();prepared=nextPrepared=null;
    const item=bridge.getItemMeta()?.inscriptionItem;
    cues=story?inscriptionCues(story,item??{id:bridge.getSnapshot().itemId||'',kind:bridge.getSnapshot().itemKind||'track',title:story.title,artist:story.artist}):[];
    session=item||story?new InscriptionSession(bridge.getSnapshot().itemId||'',cues):null;
    index=cues.findIndex(c=>c.at>=position-.5);if(index<0)index=cues.length;
    if(position>2.75||seekedId===bridge.getSnapshot().itemId)session?.seek(position);
    // Let playback begin and the focus camera settle before choosing free sky.
    // Loading audio must not silently discard the one-time title request.
    if(presentTitle) {session?.consumeTitle();queuedTitle=true;titleDelay=0;}
    else if(cues[index])void prepare(cues[index]);
  }
  async function showTitle() {
    const snap=bridge.getSnapshot(),item=bridge.getItemMeta()?.inscriptionItem;
    if(!item||snap.phase!=='playing'||snap.ui!=='storyboard'||activeCue)return;
    const cue:InscriptionCue={at:snap.positionSec,text:item.title,hold:3,kind:'title'};
    session?.consumeTitle();titleShownFor=snap.itemId||'';
    if(snap.reducedMotion||snap.userPausedAnimation||quality<=.25) {fallback(cue);return;}
    const request=++generation,id=snap.itemId;
    await prepare(cue);
    // Preparing fonts/targets is asynchronous; navigation or a new recording
    // must not reveal the previous track's title in the new scene.
    const current=bridge.getSnapshot();
    if(request!==generation||current.itemId!==id||current.ui!=='storyboard'||current.phase!=='playing')return;
    start(cue,prepared?.text===cue.text?prepared:null);
  }
  function start(cue:InscriptionCue,result:PreparedInscription|null) {
    if(!result||quality<=.25) {fallback(cue);return;}
    if(activeCue){queued={cue,result};cancelling=true;return;}
    if(activeResult&&activeResult!==result)activeResult.texture.dispose();
    if(prepared!==result) {if(prepared!==activeResult)prepared?.texture.dispose();prepared=result;}
    activeResult=result;returnDocked=false;titleDocked=false;titleProgress=0;titlePersistent=false; // The name forms, holds and dissolves. The DOM caption carries it after that.
    if(titlePersistent)measureCorner();
    // Release only the initial one-texel placeholder; prepared textures own subsequent disposal.
    if(u.uInscriptionTargets.value.image.width===1)u.uInscriptionTargets.value.dispose();
    u.uInscriptionTargets.value=result.texture;
    u.uInscriptionRect.value.set(result.rect.x,result.rect.y,result.rect.width,result.rect.height);
    activeCue=cue;age=0;fade=1;cancelling=false;if(cue.kind==='title')titleShownFor=bridge.getSnapshot().itemId||'';
    startedAt=bridge.getSnapshot().positionSec;zeroDrawn=false;
    u.uInscription.value.set(age,assembly,cue.hold,result.count);
  }
  function frame(snap:StageSnapshot,dt:number,tier:number,listening:boolean,reduced:boolean) {
    quality=tier;
    let blocked=false;
    const focused=snap.ui==='storyboard';
    if(wasFocused&&!focused){queuedTitle=false;returnDocked=true;}
    // Opening the visuals on a track whose title hasn't formed yet writes it now,
    // so the name always assembles once per track, wherever playback started.
    if(focused&&!activeCue&&!queuedTitle&&snap.itemId&&titleShownFor!==snap.itemId&&snap.phase==='playing'&&listening){queuedTitle=true;titleDelay=.8;}
    if(!wasFocused&&focused&&returnDocked&&titlePersistent&&activeCue){titleDocked=true;titleProgress=1;age=assembly+activeCue.hold;startedAt=snap.positionSec-age;measureCorner();}
    wasFocused=focused;
    // Read the actual CSS page fade, including the 3 s idle entry and .6 s return.
    const page=document.querySelector<HTMLElement>('body > main#main');
    focusAlpha=page?1-Number(getComputedStyle(page).opacity):Math.max(0,Math.min(1,focusAlpha+(focused?dt/1.1:-dt/.6)));
    if(focused&&page&&getComputedStyle(page).transitionDuration==='0s')focusAlpha=1;

    if(queuedTitle&&snap.phase==='playing'&&listening&&snap.ui==='storyboard') {
      titleDelay+=dt;
      if(titleDelay>=1.8) {queuedTitle=false;void showTitle();}
    }
    if(!listening||reduced||tier<=.25) {
      if(activeCue&&(!titlePersistent||reduced||tier<=.25)) {fallback(activeCue);cancel();}
      if(reduced) {age=-1;activeCue=null;u.uInscription.value.x=-1;}
    }
    const cue=session?.next(snap.positionSec,snap.phase==='playing'&&listening&&focused);
    if(cue&&titlePersistent&&activeCue&&!cancelling){fallback(cue);}
    else if(cue) {
      const result=prepared?.text===cue.text?prepared:nextPrepared?.text===cue.text?nextPrepared:null;
      if(result===nextPrepared)nextPrepared=null;
      if(!reduced&&listening&&tier>.25)start(cue,result);else fallback(cue);
      index=cues.indexOf(cue)+1;
      if(cues[index])void prepare(cues[index],true);
    }
    if(activeCue) {
      if(cancelling)fade=Math.max(0,fade-dt/.6);
      else if(focused)age=Math.max(0,snap.positionSec-startedAt);
      // Recheck obstacles as the camera/menu moves. No new rectangles or arrays per frame.
      const r=activeResult?.rect;
      if(r&&!titlePersistent) {
        const w=u.uViewport.value.x,h=u.uViewport.value.y,mr=u.uRadius.value*h/2+12;
        const mx=(u.uCenter.value.x/u.uAspect.value+1)*w/2,my=(1-u.uCenter.value.y)*h/2;
        const nx=Math.max(r.x,Math.min(mx,r.x+r.width)),ny=Math.max(r.y,Math.min(my,r.y+r.height));
        if((mx-nx)*(mx-nx)+(my-ny)*(my-ny)<mr*mr) {cancelling=true;fallback(activeCue);}
      }
      if(r&&!titlePersistent)for(const rect of bridge.getExclusionRects())if(r.x<rect.right+12&&r.x+r.width>rect.left-12&&r.y<rect.bottom+12&&r.y+r.height>rect.top-12)cancelling=true;
      if(titlePersistent&&r){if(!cancelling&&focused){titleProgress=titleDocked?1:titleTravel(age,assembly,activeCue.hold,reduced);if(titleProgress>=1)titleDocked=true;}const q=titleProgress;u.uInscriptionRect.value.set(r.x+(titleCorner.x-r.x)*q,r.y+(titleCorner.y-r.y)*q,r.width+(titleCorner.width-r.width)*q,r.height+(titleCorner.height-r.height)*q);u.uInscriptionTravel.value.set(q,titleHud&&!titleHud.classList.contains('is-awake')?.62:1);}
      else u.uInscriptionTravel.value.set(0,1);
      u.uInscription.value.x=titlePersistent?Math.min(age,assembly+activeCue.hold-.001):age;u.uInscriptionFade.value=fade*focusAlpha;
      // Hide the whole inscription if its live/travelling rectangle is obstructed.
      // Never punch a per-glyph hole that could cut a letter in half.
      const live=u.uInscriptionRect.value;
      if(obstacles().some(b=>live.x<b.x+b.width&&live.x+live.z>b.x&&live.y<b.y+b.height&&live.y+live.w>b.y)){
        blocked=true;u.uInscriptionFade.value=0;fallback(activeCue);
      }
      if(!titlePersistent&&age>assembly+activeCue.hold+2.5||fade===0&&zeroDrawn) {activeCue=null;age=-1;u.uInscription.value.x=-1;if(activeResult!==prepared&&activeResult!==queued?.result)activeResult?.texture.dispose();activeResult=null;
        if(queued){const next=queued;queued=null;start(next.cue,next.result);}
      }
      zeroDrawn=fade===0;
    }
    if(debug&&activeResult&&activeCue) {
      if(!debugBox) {debugBox=document.createElement('div');debugBox.setAttribute('aria-hidden','true');debugBox.style.cssText='position:fixed;pointer-events:none;border:1px solid #88eecc;z-index:10000';document.body.append(debugBox);}
      const r=activeResult.rect;debugBox.style.left=`${r.x}px`;debugBox.style.top=`${r.y}px`;debugBox.style.width=`${r.width}px`;debugBox.style.height=`${r.height}px`;
    }else {debugBox?.remove();debugBox=null;}
    const visible=!!activeCue&&u.uInscriptionFade.value>.0001;
    if(classActive!==visible) {
      classActive=visible;document.documentElement.classList.toggle('sky-inscription-active',classActive);
    }
    reportPhase(blocked ? 'caption' : activeCue ? cancelling ? 'dissolving' : titlePersistent&&titleDocked ? 'corner' : titlePersistent&&titleProgress>0 ? 'travelling' : age<assembly ? 'forming' : age<assembly+activeCue.hold ? 'holding' : 'dissolving' : queuedTitle ? 'queued' : snap.positionSec<fallbackUntil ? 'caption' : 'idle');
    return !!activeCue&&(!titlePersistent||!titleDocked);
  }
  return {load,frame,cancel,showTitle,seek(t:number){seekedId=bridge.getSnapshot().itemId;session?.seek(t);if(titlePersistent&&activeCue&&!cancelling){titleDocked=true;titleProgress=1;startedAt=t-assembly-(activeCue?.hold??3)-2.7;}else cancel();},
    get active(){return !!activeCue;},
    get assembling(){return !!activeCue&&age<assembly;},
    get titleReady(){return !!session?.titleAllowed&&prepared!==null&&(prepared.text===cues[0]?.text)&&cues[0]?.kind==='title';},
    caption(position:number){return position<fallbackUntil?fallbackText:'';},
    async test(text:string,options?:{cohort?:number;assembly?:number;debug?:boolean}) {
      cohort=options?.cohort;assembly=Math.max(1.6,Math.min(2.4,options?.assembly??2.2));debug=options?.debug??false;
      const cue:InscriptionCue={at:bridge.getSnapshot().positionSec,text,hold:3,kind:'line'};
      if(bridge.getSnapshot().reducedMotion||quality<=.25) {fallback(cue);return;}
      await prepare(cue);start(cue,prepared);
    },
    destroy(){removeEventListener('resize',measureCorner);menuObserver.disconnect();document.documentElement.classList.remove('sky-inscription-active');delete document.documentElement.dataset.inscriptionPhase;generation++;if(activeResult!==prepared)activeResult?.texture.dispose();prepared?.texture.dispose();nextPrepared?.texture.dispose();debugBox?.remove();}
  };
}
