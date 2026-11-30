// Provides shot cards tooling.
import { parseLocator, MARKERS } from './locators.mjs';

export const locatorAnchorName=m=>m.name||m.label||MARKERS.filter(k=>m[k]).join(' ').toUpperCase();

export function normalizeAnchor(name) {
  const text = name.normalize('NFKC').trim();
  const { item } = parseLocator({ name: /^==(?:\s|$)/.test(text) ? text : `== ${text}` });
  return (item.name||text).toLowerCase();
}

// Reserve name matches before considering renamed or time-only cards, so
// a deleted card cannot steal another card's locator. Never mutate input cards.
export function reanchorCards(cards, majors, previous=[]) {
  const used=new Set(), results=new Array(cards.length);
  const assign=(index,marker,state)=>{
    used.add(marker);const card=cards[index];
    const locator=locatorAnchorName(marker).trim();results[index]={state,card,t:marker.t,anchor:{...(locator?{locator}:{}),fallbackT:marker.t}};
  };
  cards.forEach((card,index)=>{if(card.anchor.orphaned)results[index]={state:'orphaned',card,anchor:{...card.anchor}};});
  // Name + occurrence order handles repeated names without losing any cards.
  cards.map((card,index)=>({card,index})).sort((a,b)=>a.card.anchor.fallbackT-b.card.anchor.fallbackT).forEach(({card,index})=>{
    if(results[index]||!card.anchor.locator)return;
    const name=normalizeAnchor(card.anchor.locator),match=majors.find(m=>!used.has(m)&&normalizeAnchor(locatorAnchorName(m))===name);
    if(match)assign(index,match,match.t===card.anchor.fallbackT?'kept':'moved');
  });
  cards.forEach((card,index)=>{
    if(results[index])return;
    // Manual splits are intentional section boundaries, not lost locators.
    if(!card.anchor.locator&&(card.source==='manual'||card.source==='progression'&&card.anchor.fallbackT===0&&majors.every(m=>m.t>0))){results[index]={state:'kept',card,t:card.anchor.fallbackT};return;}
    const old=card.anchor.locator?previous.findIndex(m=>normalizeAnchor(locatorAnchorName(m))===normalizeAnchor(card.anchor.locator)&&Math.abs(m.t-card.anchor.fallbackT)<.01):-1;
    // Order is safe only for a one-for-one rename: additions/deletions may
    // shift every later index. Fall through to the bounded time match then.
    const ordered=old>=0&&previous.length===majors.length?majors[old]:null;
    if(ordered&&!used.has(ordered)&&!previous.some(m=>normalizeAnchor(locatorAnchorName(m))===normalizeAnchor(locatorAnchorName(ordered)))){assign(index,ordered,'renamed');return;}
    const limit=card.anchor.locator?4:2;
    const nearest=majors.filter(m=>!used.has(m)&&Math.abs(m.t-card.anchor.fallbackT)<=limit).sort((a,b)=>Math.abs(a.t-card.anchor.fallbackT)-Math.abs(b.t-card.anchor.fallbackT)||a.t-b.t)[0];
    if(nearest)assign(index,nearest,card.anchor.locator?'renamed':'re-anchor');
    else {
      const orphaned=!!(card.anchor.orphaned||card.anchor.locator||majors.length||previous.length);
      results[index]={state:orphaned?'orphaned':'kept',card,...(orphaned?{anchor:{...card.anchor,orphaned:true}}:{})};
    }
  });
  return [...results,...majors.filter(m=>!used.has(m)).map(major=>({state:'new',major}))];
}
export function reconcileCards(cards,majors,previous=[]) {
  const placements=reanchorCards(cards,majors,previous).filter(row=>row.card);
  return {cards:placements.map(row=>row.anchor?{...row.card,anchor:row.anchor}:row.card),placements};
}

// The authoring generator consumes this private input. The public feed projection
// continues to read the allow-listed fields on the selected render.
export function shotAuthoringInput(track) {
  return { selectedVersion: track.selectedVersion, project: track.project, cards: track.shotCards || [], visualNotes: track.visualNotes || '' };
}
