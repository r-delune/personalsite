// Provides section visuals tooling.
import {Color,SRGBColorSpace} from 'three';
import {normalizeAnchor} from './shot-cards.mjs';
export const validPalette=p=>Array.isArray(p)&&p.length===2&&p.every(c=>typeof c==='string'&&/^#[a-f0-9]{6}$/i.test(c));
const TEXTURES={terrain:[.3,.15,.65,.25,.25],veins:[.45,.6,.3,.1,.35],bands:[.22,.8,.55,.3,.22],vortex:[.78,.35,.18,.55,.45],contours:[.2,.3,.9,.2,.3],ripples:[.4,.25,.4,.85,.35],cells:[.35,.65,.3,.5,.75],'night-lights':[.1,.15,.2,.65,.95],iridescence:[.6,.25,.55,.9,.45],'x-ray':[.2,.8,.65,.15,.7]};
const WORLDS={terrain:1,veins:3,bands:1,vortex:2,contours:1,ripples:1,cells:3,'night-lights':3,iridescence:2,'x-ray':2};
/** Draft authoring proposal only; the compiler never invents track palettes. */
export function draftSectionVisuals(row,palette){
 if(!validPalette(palette))throw Error('Invalid draft track palette');
 const substitutions=[];let previousWorld=0,earthUsed=false,previousTexture;
 const cards=structuredClone(row.cards);
 for(const [index,section] of row.story.sections.entries()){
  const card=cards.find(c=>Math.abs(c.anchor.fallbackT-section.start)<.01);
  if(!card)throw Error(`Missing section card ${row.title}:${index}`);
  if(card.status!=='draft'){previousWorld=card.surface?.[0]??0;previousTexture=card.texture;earthUsed||=previousWorld===3;continue;}
  if(card.anchor.locator&&row.majors.filter(m=>normalizeAnchor(m.name)===normalizeAnchor(card.anchor.locator)).length>1){
   substitutions.push({section:index,at:section.start,locator:card.anchor.locator,reason:'duplicate locator name; use exact selected-render section time'});
   delete card.anchor.locator;if(card.source==='locators')card.source='score';
  }
  const peak=!!card.signature,minor=section.source==='inferred-split';
  const shift=minor?8:([0,22,-14,34,-26,12,-8][index%7])+(peak?28:0);
  card.palette=palette.map((hex,j)=>{
   const c=new Color(hex),hsl=c.getHSL({h:0,s:0,l:0},SRGBColorSpace);
   c.setHSL((hsl.h+shift/360+(j?-.018:.018)+1)%1,Math.min(.72,Math.max(.22,hsl.s*(peak?1.12:1))),Math.min(.78,Math.max(.38,hsl.l+(peak?.05:index%2?.025:-.015))),SRGBColorSpace);
   return '#'+c.getHexString(SRGBColorSpace);
  });
  // A split still needs an observable step if two adjacent splits share a row.
  if(index&&JSON.stringify(card.palette)===JSON.stringify(cards.find(c=>Math.abs(c.anchor.fallbackT-row.story.sections[index-1].start)<.01)?.palette))card.palette.reverse();
  const face=card.orchestration?.face??'terrain';
  let world=WORLDS[face]??1;
  if(world===3&&earthUsed||world===previousWorld){const replacement=previousWorld===1?2:1;substitutions.push({section:index,at:section.start,face,from:world,to:replacement,reason:world===3&&earthUsed?'one Earth passage per track':'adjacent world repeated'});world=replacement;}
  earthUsed||=world===3;previousWorld=world;
  // Preserve selectWorlds' 35% maximum coverage and entrance/exit limits.
  const span=Math.max(.04,(section.end-section.start)*.28),edge=Math.min(.5,span*.2),round=v=>Math.round(v*100)/100;
  card.surface=[world,peak?.68:.55,round(edge),round(Math.max(0,span-edge*2)),round(edge)];
  card.texture=[...(TEXTURES[face]??TEXTURES.terrain)];
  if(JSON.stringify(card.texture)===JSON.stringify(previousTexture))card.texture[index%5]=Math.min(1,Math.round((card.texture[index%5]+.2)*100)/100);
  previousTexture=card.texture;
 }
 return {doc:{...row.doc,palette:[...palette],paletteStatus:'draft',shotCards:cards,weatherStale:true},substitutions};
}
