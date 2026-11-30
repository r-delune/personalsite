import { CONTROL_OWNERS } from '../compositor.ts';
import { JumpJournal,uniformReaders } from '../jump-journal.ts';
import type { RuntimeContext } from '../runtime-context.ts';

/** Development-only frame ownership and jump-capture diagnostics. */
export function createJumpDiagnostics(context:RuntimeContext){
  const winnerNames=['defaults/route','inferred analysis/layers','native plan/journey','reviewed section look','fixed preview','authored hit','inscription','renderer lifecycle','signature','surface world','outgoing plan handoff','interruption camera glide','opt-in look framing'];
  function winnerCode(channel:string){
    if(context.handoff.holdOld&&channel!=='camera'&&channel!=='visibility'&&channel!=='material')return 10;
    if(context.handoff.active&&channel==='camera'&&!context.fixedCamera)return 11;
    switch(channel){
      case 'palette':return context.composition.persistent.authoredPalette?3:context.story?1:0;
      case 'displacement':return context.sectionLooks?3:context.directorEnabled&&context.directorPlan?1:0;
      case 'camera':return context.composition.persistent.lookCamera?12:context.fixedCamera?4:context.cameraMode?2:0;
      case 'light':return context.hitFrame.strike>0||context.hitFrame.settle>0?5:context.directorFrame.surface[0]>0?9:1;
      case 'background':return context.sectionLooks?3:0;
      case 'text':return context.inscriptions.active?6:0;
      case 'phases':return context.bridge.getSnapshot().itemId?2:0;
      case 'surface':return context.renderU.uSurfaceMood.value.x+context.renderU.uSurfaceMood.value.y+context.renderU.uSurfaceMood.value.z>0?9:0;
      case 'visibility':return 7;
      case 'events':return context.hitFrame.strike>0||context.hitFrame.settle>0?5:1;
      case 'signature':return context.signatureFrame.amount>0?8:0;
      default:return 0;
    }
  }
  const debugReaders=import.meta.env.DEV?uniformReaders(context.built.composite.uniforms):null;
  const winnerReaders=Object.fromEntries(Object.keys(CONTROL_OWNERS).map(channel=>[`winner.${channel}`,()=>winnerCode(channel)]));
  const diagnostic=import.meta.env.DEV&&(context.query.get('debug')==='1'||location.pathname==='/sky');
  context.journal=diagnostic?new JumpJournal({nativeTime:()=>context.bridge.getSnapshot().positionSec,frameDelta:()=>context.journalDelta,planVersion:()=>context.planVersion,
    renderedPlanVersion:()=>context.handoff.holdOld?context.stageHandoff.outgoingPlanVersion:context.planVersion,handoffAlpha:()=>context.handoff.alpha,handoffHeldOld:()=>context.handoff.holdOld?1:0,
    requestedSection:()=>context.sectionLookFrame.index,requestedBuild:()=>context.sectionLookFrame.build,renderedTime:()=>context.stageHandoff.renderedTime,pausedHold:()=>context.env.hold?1:0,
    section:()=>context.directorFrame.section,quality:()=>context.built.drawQuality(),phase:()=>['idle','loading','playing','buffering','paused','ended','error'].indexOf(context.bridge.getSnapshot().phase),
    cue:()=>context.hitFrame.index,hitInhale:()=>context.hitFrame.inhale,hitStrike:()=>context.hitFrame.strike,hitSettle:()=>context.hitFrame.settle,signatureAge:()=>context.signatureFrame.age,
    ...winnerReaders,
    ...uniformReaders(context.built.composite.uniforms)}):null;
  context.screenshots=diagnostic?[document.createElement('canvas'),document.createElement('canvas')]:null;
  context.screenshotIndex=0;
  context.capturePending=false;
  context.captureBefore='';
  context.captureJournal=null;
  context.captureNativeTime=0;
  context.captureItem=null;
  const captureButton=diagnostic?document.createElement('button'):null;
  function jumpCapture(){
    if(!context.journal||!context.screenshots||context.capturePending)return;
    context.captureJournal={...context.journal.snapshot(),owners:CONTROL_OWNERS,sourceCodes:winnerNames};context.captureBefore=context.screenshots[1-context.screenshotIndex].toDataURL('image/png');context.capturePending=true;
    context.captureNativeTime=context.bridge.getSnapshot().positionSec;context.captureItem=context.bridge.getSnapshot().itemId;
    if(context.frozen()||context.reduced())requestAnimationFrame(()=>context.draw());else context.schedule();
  }
  const onMarkJump=(event:KeyboardEvent)=>{
    if(event.code!=='KeyJ'||event.repeat||event.metaKey||event.ctrlKey||event.altKey||(event.target as HTMLElement)?.closest('input,textarea,select,[contenteditable]'))return;
    jumpCapture();
  };
  if(captureButton){captureButton.type='button';captureButton.textContent='Mark jump (J)';captureButton.setAttribute('data-stage-exclude','');captureButton.style.cssText='position:fixed;right:12px;bottom:90px;z-index:10000;min-height:44px;padding:8px 12px;background:#0b0c0eee;color:#a9c5e5;border:1px solid #2d3947;border-radius:6px;font:12px monospace';captureButton.onclick=jumpCapture;document.body.append(captureButton);addEventListener('keydown',onMarkJump);}
  const ownersOverlay=diagnostic&&location.pathname==='/sky'?document.createElement('pre'):null;
  if(ownersOverlay){ownersOverlay.style.cssText='position:fixed;left:12px;bottom:110px;max-width:560px;white-space:pre-wrap;font:10px monospace;background:#0b0c0edd;color:#a9c5e5;z-index:9999;pointer-events:none';document.body.append(ownersOverlay);}
  context.arcStrip=diagnostic&&location.pathname==='/sky'?document.createElement('div'):null;
  if(context.arcStrip){context.arcStrip.style.cssText='position:fixed;left:12px;right:12px;bottom:80px;z-index:9998;display:flex;height:20px;font:11px monospace;color:white;pointer-events:none';document.body.append(context.arcStrip);}
  const ownersTimer=ownersOverlay?window.setInterval(()=>{ownersOverlay.textContent=`Ladder ${context.ladderEnabled?'on':'off'} · rung ${context.arcFrame.rung} · ${context.story?.arc?.source??'legacy'} ${context.story?.arc?.shape??''}\nControl owners (plan ${context.planVersion})\n`+Object.entries(CONTROL_OWNERS).map(([k,v])=>`${k}: ${winnerNames[winnerCode(k)]}\n  ${v}`).join('\n');},500):null;

  return {jumpCapture,captureButton,onMarkJump,ownersOverlay,ownersTimer,debugReaders};
}
