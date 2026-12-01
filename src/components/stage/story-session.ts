import { inferMinors } from '../../../scripts/infer-minors.mjs';
import type { StageSnapshot } from "../../lib/stage-bridge";
import { prepareAlbumCurve } from './album-weather.ts';
import {
activeBoundaries,
hashString,
macroEnvelope,
scoreMatchesDuration,
tempoProfile
} from "./coupling.ts";
import { prepareDevices } from './devices.ts';
import { prepareDirector } from './director.ts';
import { prepareEclipse } from './eclipse.ts';
import { prepareEmber } from './ember.ts';
import { openerStory,prepareLife } from './first-impression.ts';
import { prepareFlares,type FlareStory } from './flares.ts';
import { prepareFlow } from './flow.ts';
import { journeyAt,prepareJourney } from "./journey.ts";
import { JUMP_EVENTS } from './jump-journal.ts';
import { validLayers,type InstrumentLayers } from "./layers.ts";
import { prepareLookRoles } from './look-pass.ts';
import { prepareModulation } from './modulation.ts';
import { prepareMotionTimeline } from './motion-timeline.ts';
import { unpackPrivateStory } from './orchestration.ts';
import { prepareEvolution } from './particle-evolution.ts';
import { prepareHits } from './section-hits.ts';
import { prepareSectionLooks } from './section-look.ts';
import { prepareSignature } from './signatures.ts';
import { isListeningSurface,markerState,storyboardAt,validStoryboard } from "./storyboard.ts";
import { companions,earthTones } from './surface-colour.ts';
import { unpackWeather } from './weather-cards.ts';
import { prepareWeatherTimeline } from './weather-timeline.ts';

import type { RuntimeContext } from './runtime-context.ts';
import {improvFor} from './improv-selection.ts';
import {cachePreparedStory,storyCacheKey} from './story-cache.ts';
import type {PreparedAlbumStory} from '../../lib/album-story-preload.ts';

/** story session for one persistent stage session. */
export function createStorySession(input:RuntimeContext) {
  const loadStory = async (id: string | null, refresh = false, presentTitle = false) => {
    const request = ++input.storyRequest;
    const sameItem=input.storyItem===id;
    if(!sameItem)input.particlePreview=null;
    input.storyItem = id;
    if(!sameItem){input.story=null;input.directorPlan=null;input.signaturePlan=null;input.hitPlan=null;input.seekLookSection=-1;}
    input.captionKey = ""; input.markerHit=null; input.suppressUntil=-1;
    input.instrumentLayers=null;
    if (!id) return;
    const identity=storyCacheKey(id,input.bridge.getItemMeta(),import.meta.env.DEV);
    if(refresh) {input.storyCache.delete(identity.key);input.layerCache.delete(id);}
    const itemDuration=input.bridge.getSnapshot().durationSec ?? undefined;
    const meta=input.bridge.getItemMeta(),improv=input.bridge.getSnapshot().ui==='storyboard'&&meta?.experience!=='audiovisual'&&meta?.itemKind==='track';
    const loadLayers = async () => {
      if(input.layerCache.has(id))return input.layerCache.get(id)!;
      let data: InstrumentLayers | null=null;
      try {
        const layerURL = import.meta.env.DEV && id.startsWith('local:') ? `/__local-tracks/data/${id.slice(6)}/layers.json` : `/data/layers/${id.replace(/[^a-zA-Z0-9_-]/g,'-')}.json`;
        const r=await fetch(layerURL,{cache:import.meta.env.DEV?'no-store':'default'});
        const json:unknown=r.ok?await r.json():null;
        if(validLayers(json,itemDuration))data=json;
      } catch {}
      input.layerCache.set(id,data);return data;
    };
    const pendingLayers=loadLayers();
    let data = input.storyCache.get(identity.key);
    if (data === undefined) {
      try {
        const storyURL = identity.url;
        const r = await fetch(storyURL,{cache:import.meta.env.DEV?'no-store':'default'});
        const json: unknown = r.ok ? (import.meta.env.DEV || import.meta.env.PUBLIC_AV_RELEASE_ENABLED ? unpackPrivateStory(await r.json()) : await r.json()) : null;
        data = validStoryboard(json) ? json : null;
      } catch { data = null; }
      input.storyCache.set(identity.key, data);
    }
    if(data&&itemDuration&&Math.abs(data.sections.at(-1)!.end-itemDuration)>.05)data=null;
    if(data&&input.lifeEnabled)data=structuredClone(data);
    if(import.meta.env.DEV&&input.weatherDrive&&!id.startsWith('mix:')&&(!improv||data?.albumArc)){
      try{const r=await fetch(`/__lab/weather-workbench?id=${encodeURIComponent(id)}&story=1`,{cache:'no-store'});const json=r.ok?unpackPrivateStory(await r.json()):null;if(request===input.storyRequest){const valid=validStoryboard(json)&&(!itemDuration||Math.abs(json.sections.at(-1)!.end-itemDuration)<.05);input.savedWeather=prepareWeatherTimeline(valid?(json.weatherPacked?unpackWeather(json.weatherPacked):json.weather??[]):[]);input.savedFaces=valid?json.faceScore??[]:[];if(valid)data=json;}}catch{if(request===input.storyRequest){input.savedWeather=[];input.savedFaces=[];}}
    }
    if(improv&&data&&!data.albumArc)data=await improvFor(id,meta?.releaseHref??'',data,refresh,()=>!input.destroyed&&request===input.storyRequest&&input.bridge.getSnapshot().ui==='storyboard');
    data=openerStory(data,input.query.get('opener')==='1');
    if(data) { try { await prepareJourney(data); } catch { data=null; } }
    const layers=await pendingLayers;
    if (input.destroyed || request !== input.storyRequest) return;
    input.instrumentLayers=data?.albumArc?layers:null;
    if(input.bridge.getSnapshot().positionSec>0){if(data?.albumArc)input.handoff.cut();else input.requestHandoff();}
    input.layerEnvelopes.seek(input.bridge.getSnapshot().positionSec);
    // Only authored Vũ album stories drive stage events; ordinary audio stays calm.
    input.story = data?.albumArc||data?.improv ? data : null;
    const desiredDpr=input.story?.particleCues&&!input.mobile?Math.min(input.baseDpr,.65):input.governor.dpr(input.baseDpr);if(desiredDpr!==input.dpr){input.dpr=desiredDpr;input.built.setSize(input.width,input.height,input.dpr);}
    // Saved development looks must play on the normal home URL too.
    // Keep explicit comparison overrides and production review gating intact.
    if(import.meta.env.DEV&&!input.query.has('look')){
      input.lookEnabled=!!input.story?.sections.some(section=>section.look);
      input.host.dataset.look=document.documentElement.dataset.look=input.lookEnabled?'1':'0';
    }
    if(input.story&&input.bridge.getSnapshot().positionSec>0)input.seekLookSection=storyboardAt(input.story,input.bridge.getSnapshot().positionSec).section;
    input.reconstruct=true;
    input.planVersion++;input.journal?.event(JUMP_EVENTS.load);
    if(input.arcStrip){
      input.arcStrip.replaceChildren();
      if(input.story?.arc){const duration=input.story.sections.at(-1)!.end;
        for(const section of input.story.sections){const el=document.createElement('span');el.textContent=String(section.rung);el.style.cssText=`width:${100*(section.end-section.start)/duration}%;background:${['#253140','#43556a','#647c8a','#9c8c76','#d0b38a'][(section.rung??1)-1]};border-right:1px solid #111;`;if(section.break)el.style.backgroundImage='repeating-linear-gradient(45deg,transparent,transparent 3px,#1118 3px,#1118 6px)';input.arcStrip.append(el);}
        for(const t of [input.story.arc.peak,...input.story.arc.minors]){const el=document.createElement('span');el.textContent=t===input.story.arc.peak?'◆':'│';el.style.cssText=`position:absolute;left:${100*t/duration}%;top:0`;input.arcStrip.append(el);}
      }
    }
    input.evolutionPlan=input.story?.devices?prepareEvolution(input.story.sections,input.story.evolution?.start):null;if(input.story?.evolution)for(let i=0;i<2;i++)input.evolutionExit[i].set(input.story.evolution.end[i]);
    input.devicePlan=input.story?.devices?prepareDevices(input.story.sections,input.story.devices,input.story.deviceClock):null;if(input.story?.deviceColours)for(let i=0;i<2;i++)input.beautyColours[i].set(input.story.deviceColours[i]);input.deviceCameras();
    input.applySeed(input.story?.albumArc?'album:vu':id);input.albumCameras();
    input.albumPlan=input.story?.albumArc?prepareAlbumCurve(input.story.albumArc.curve):null;
    if(input.story?.albumArc){for(let i=0;i<2;i++){input.albumEntryColours[i].set(input.story.albumArc.entry[i+5] as string);input.albumExitColours[i].set(input.story.albumArc.exit[i+5] as string);}}
    input.sectionLooks=input.story?prepareSectionLooks(input.story,input.ladderEnabled):null;
    input.lifePlan=prepareLife(input.story);
    input.rolePlan=input.story?prepareLookRoles(input.story,input.query.get('colour')==='alternate'):null;
    const releaseSeed=hashString(input.bridge.getItemMeta()?.releaseKey??input.story?.title??id??'idle')/4294967295;
    input.releaseSide=releaseSeed;
    input.releaseAzimuth=.65+releaseSeed*1.85;
    input.releaseLight=Math.cos((20+30*releaseSeed)*Math.PI/180);
    input.sectionLookColours=input.sectionLooks?.map(s=>({previous:s.previous.palette.map(c=>new input.Color(c)),current:s.look.palette.map(c=>new input.Color(c))}))??[];
    input.sectionRoles=input.story?.sections.map((section,i)=>input.story!.particleCues?.[i]?.[4]??(section.act==='peak'||input.story!.markers?.some(m=>!m.minor&&Math.abs(m.at-section.start)<.5&&(m.kind==='drop'||m.kind==='peak'))?1:0))??[];
    input.rimPlan=[];for(const [i,row]of input.sectionLookColours.entries()){const a=row.current[0].clone().lerp(row.current[1],.25),b=row.current[1].clone();a.getHSL(input.rimHSL);if(i&&!input.story?.colourMoments?.[i]){input.rimPlan[i-1][0].getHSL(input.previousRimHSL);const delta=((input.rimHSL.h-input.previousRimHSL.h+1.5)%1)-.5;if(Math.abs(delta)<25/360)a.setHSL((input.previousRimHSL.h+(i%2?1:-1)*30/360+1)%1,Math.max(.28,Math.min(.55,input.rimHSL.s)),input.rimHSL.l);}input.rimPlan.push([a,b]);}
    input.signaturePlan=input.story&&!input.story.improv?prepareSignature(input.story,input.ladderEnabled):null;
    input.signatureBuild=!!input.story&&!!input.signaturePlan&&(journeyAt(input.story,input.signaturePlan.at-input.signaturePlan.lead)?.amount??1)>=.5;
    if(!sameItem||refresh)input.inscriptions.load(input.story,input.bridge.getSnapshot().positionSec,presentTitle&&input.inscriptionsEnabled);
    else if(presentTitle&&input.inscriptionsEnabled)void input.inscriptions.showTitle();
    const directedStory=input.story?.arc&&input.ladderEnabled?{...input.story,markers:input.story.markers?.filter(m=>!m.moment&&!m.minor),hits:input.story.hits?.filter(h=>h[5]===1)}:input.story;
    input.directorPlan=directedStory&&!directedStory.improv?prepareDirector(input.hitsEnabled?directedStory:{...directedStory,hits:undefined}):null;
    const lateWorld=input.directorPlan?.worlds.find(w=>input.bridge.getSnapshot().positionSec>w.start&&input.bridge.getSnapshot().positionSec<w.end);
    const continuing=sameItem&&(lateWorld?.kind??0)===input.directorFrame.surface[0];
    if(!continuing){
      if(input.u.uSurfaceMood.value.x+input.u.uSurfaceMood.value.y+input.u.uSurfaceMood.value.z>0){input.surfaceExitMood.copy(input.u.uSurfaceMood.value);input.surfaceExitShape.copy(input.u.uSurfaceShape.value);input.surfaceExit=.8;}
      input.earthGate.reset(lateWorld?.kind===3?lateWorld.section:-1);
      input.surfaceFadeAt=input.surfaceClock+input.surfaceExit;
    }
    if(input.directorPlan?.worlds.some(w=>w.kind===3))input.built.ensureEarth(()=>{if(!input.destroyed&&!input.contextLost){if(input.reduced())input.renderNow();else input.schedule();}});
    input.hitPlan=directedStory&&input.hitsEnabled?prepareHits(directedStory):null;
    input.prepareMotion();
    input.directorSuppressedAt=input.bridge.getSnapshot().positionSec>2?input.bridge.getSnapshot().positionSec:-Infinity;
    if(refresh)input.peakFired=input.story?.peakAt!==undefined&&input.bridge.getSnapshot().positionSec>=input.story.peakAt;
    input.tempo=tempoProfile(input.story?.bpm ?? input.bridge.getItemMeta()?.bpm);
    input.u.uRipple.value.w=input.params.rippleSeconds*input.tempo.rippleScale;
    if (input.story && input.bridge.getSnapshot().positionSec>2) {
      input.suppressUntil=refresh ? -1 : markerState(input.story,input.bridge.getSnapshot().positionSec).next?.at ?? -1;
      if(!refresh)input.snapStoryPose=true;
      if(input.story.peakAt!==undefined && input.bridge.getSnapshot().positionSec>=input.story.peakAt)input.peakFired=true;
    }
    if (input.story) {
      input.story.palette.forEach((c,i)=>input.storyPalette[i].set(c));
      const hsl={h:0,s:0,l:0};
      for(let i=0;i<4;i++) {
        input.storyPalette[Math.floor(i/2)].getHSL(hsl,input.SRGBColorSpace);
        input.particlePalette[i].setHSL(hsl.h,Math.min(.55,hsl.s),Math.max(.2,Math.min(.75,hsl.l+(i%2?-.18:.08))),input.SRGBColorSpace);
      }
      input.particlePalette[4].copy(input.u.uMoon.value);
      const colours=companions(input.story.palette);
      input.complementAvailable=colours.some(Boolean)?1:0;
      input.u.uComplement.value.set(colours[0]??input.story.palette[0]);
      input.u.uComplement2.value.set(colours[1]??input.story.palette[1]);
      input.u.uComplementShare.value=input.story.paletteShares?.[0]??.5;
      const tones=earthTones(input.story.palette);input.u.uEarthOcean.value.set(tones[0]);input.u.uEarthLand.value.set(tones[1]);
    }
    if (input.reduced()) { input.updateCaption(input.bridge.getSnapshot(),performance.now()); input.renderNow(); }
    input.schedule();
  };

  function prepareMotion(){
    const s=input.bridge.getSnapshot(),candidate=input.bridge.getScoreWindow(0,s.durationSec??0);
    const score=candidate&&scoreMatchesDuration(candidate.duration,s.durationSec)?candidate:null;
    input.modulationPlan=s.durationSec?prepareModulation(s.durationSec,score?.data??null,score?.rateHz??4,input.story?.bpm??120,input.instrumentLayers as unknown as Record<string,readonly number[]>|null,input.story?.beatStartAtSec??0):null;
    input.motionTimeline=s.durationSec?prepareMotionTimeline(s.durationSec,score?.data.energy??null,score?.rateHz??4,input.params,input.directorPlan,input.hitPlan,score?.data):null;
    if(input.lifeEnabled&&input.story?.arc&&input.story.arc.source!=='reviewed'&&score){const minors=inferMinors(input.story,score);if(minors.length){input.story.arc.minors=[...input.story.arc.minors,...minors].sort((a,b)=>a-b);input.story.arc.minorSources=[...(input.story.arc.minorSources??[]),...minors.map(at=>({at,source:'inferred' as const}))].slice(0,12);}}
    input.emberPlan=prepareEmber(score?.data.energy,score?.rateHz??4,score?.data.low);
    input.flowPlan=input.flowEnabled?prepareFlow(input.emberPlan,s.durationSec??0,input.ladderEnabled?input.story:null):null;
    input.flarePlan=input.flaresEnabled?prepareFlares(input.story as FlareStory,s.durationSec??0,{level:input.emberPlan?.level??null,rateHz:input.emberPlan?.rateHz,tripMax:input.flareTripMax,tripOverride:input.flareTrip,bpm:input.story?.bpm??input.bridge.getItemMeta()?.bpm,beatStart:input.story?.beatStartAtSec??input.bridge.getItemMeta()?.beatStartAtSec}):null;
    if(input.flaresEnabled)input.host!.dataset.flareLaunches=String(input.flarePlan?.launches??0);
    input.eclipsePlan=prepareEclipse({override:input.eclipseOverride,arcPeak:input.story?.arc?.peak??null,peakAt:input.story?.peakAt??null,level:input.emberPlan?.level??null,rateHz:input.emberPlan?.rateHz,duration:s.durationSec??0,bpm:input.story?.bpm??input.bridge.getItemMeta()?.bpm});
    if(input.eclipseEnabled)input.host!.dataset.eclipsePeak=input.eclipsePlan?input.eclipsePlan.peak.toFixed(2):'none';
    input.planVersion++;
  }

  const ensureMacro = (snap: StageSnapshot) => {
    if (!snap.scoreAvailable || !snap.itemId) {
      input.macro = null;
      input.macroFor = null;
      if (input.boundaryItem !== snap.itemId) {
        input.boundaries = activeBoundaries(input.bridge.getItemMeta()?.boundariesSec, null);
        input.boundaryItem = snap.itemId;
      }
      return;
    }
    const window = input.bridge.getScoreWindow(0, 1);
    if (!window) return;
    if (!scoreMatchesDuration(window.duration, snap.durationSec)) {
      if (input.macro || input.boundaryItem !== snap.itemId) {
        input.boundaries = activeBoundaries(input.bridge.getItemMeta()?.boundariesSec, null);
        input.boundaryItem = snap.itemId;
        input.rippleAge = -1;
      }
      input.macro = null;
      input.macroFor = null;
      return;
    }
    if (input.macroFor === snap.itemId) return;
    input.macro = macroEnvelope(window.data.energy, window.rateHz);
    input.macroFor = snap.itemId;
    input.requestHandoff();input.prepareMotion();input.journal?.event(JUMP_EVENTS.load);
    input.boundaries = activeBoundaries(input.bridge.getItemMeta()?.boundariesSec, window.boundaries);
    input.boundaryItem = snap.itemId;
  };

  function updateCaption(snap: StageSnapshot, now: number) {
    const storyMode=isListeningSurface(snap.ui,snap.route);
    const currentSection=input.story?storyboardAt(input.story,snap.positionSec):null;
    if (storyMode && input.story && currentSection) {
      if (!input.caption.isConnected) document.body.append(input.caption);
      const key = `${snap.itemId}:${currentSection.section}`;
      if (input.captionKey !== key) {
        const entering = !input.captionKey || input.captionKey.split(":").slice(0,-1).join(":") !== snap.itemId;
        input.caption.replaceChildren();
        if (entering) {
          const title=document.createElement("strong"); title.textContent=input.story.title;
          input.caption.append(title, document.createTextNode(input.story.artist));
        } else input.caption.textContent = import.meta.env.DEV?`${String(currentSection.section+1).padStart(2,"0")} / ${String(input.story.sections.length).padStart(2,"0")}`:"";
        input.captionKey=key; input.captionUntil=now+4000;
        setTimeout(()=>{ if(input.captionKey===key) input.caption.classList.remove("is-visible"); }, 4000);
      }
    } else { input.captionKey=""; input.captionUntil=0; }
    const inscriptionFallback=input.inscriptions.caption(snap.positionSec);
    if(inscriptionFallback)input.caption.textContent=inscriptionFallback;
    const titleInDust=!input.reduced()&&input.governor.quality>.25&&(input.inscriptions.active||(input.inscriptions.titleReady&&snap.positionSec<2));
    input.caption.classList.toggle("is-visible", storyMode && (!!inscriptionFallback || now < input.captionUntil) && !titleInDust);
  }

  function bindPreparedStories(){
    const accept=(event:Event)=>{
      const value=(event as CustomEvent<PreparedAlbumStory>).detail;
      if(!input.destroyed&&value?.track)cachePreparedStory(input.storyCache,value,import.meta.env.DEV);
    };
    document.addEventListener('album-story:prepared',accept);
    return ()=>document.removeEventListener('album-story:prepared',accept);
  }
  return {loadStory,prepareMotion,ensureMacro,updateCaption,bindPreparedStories};
}
