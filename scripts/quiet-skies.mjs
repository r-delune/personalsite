// Provides quiet skies tooling.
import {allowsLateLines,lateLineGate} from '../src/components/stage/quiet-skies.ts';
import {cardPlacements} from './album-storyboard.mjs';
/** Draft-only migration. Reviewed/redo cards and source documents stay intact. */
export function quietSkyCards(row,cards=row.cards){
  const duration=row.duration??row.story.sections.at(-1).end;
  const placements=cardPlacements(cards,row.majors??[],duration);
  const sections=row.story.sections.map(section=>({...section,rung:placements.find(p=>p.active&&Math.abs(p.t-section.start)<.01)?.card.rung??section.rung}));
  const gate=lateLineGate(sections,duration),changes=[],conflicts=[];
  const result=cards.map(card=>{
    if(!card.weather)return card;
    const at=placements.find(p=>p.card===card)?.t??card.anchor.fallbackT,section=sections.find(s=>Math.abs(s.start-at)<.01);
    const lineBlocked=!allowsLateLines(row.title)||at<gate;
    const protectedCard=row.doc.cardsOnly!==true||card.status!=='draft';
    if(protectedCard){
      if(card.weather.lines!=='off'&&lineBlocked)conflicts.push({at,status:card.status,reason:'protected lines before gate or on excluded track'});
      if(card.weather.rain!=='off')conflicts.push({at,status:card.status,reason:'protected analytic rain; song renderer disables streaks'});
      return card;
    }
    const next=structuredClone(card),w=next.weather;
    if(lineBlocked)w.lines='off';
    if(at<duration*.85&&!section?.break){w.mist=false;delete w.overrides.mist;}
    else if(w.mist)w.overrides.mist=Math.min(.15,w.overrides.mist??.15);
    if(w.rain!=='off'){
      next.rain={amount:w.overrides.amount??.5,wind:w.overrides.gust??.25,arrive:at===0||cards.filter(c=>c.anchor.fallbackT<at).sort((a,b)=>a.anchor.fallbackT-b.anchor.fallbackT).at(-1)?.weather?.rain==='off'};
      w.rain='off';
    }
    if(JSON.stringify(next)!==JSON.stringify(card))changes.push({at,lines:[card.weather.lines,w.lines],rain:next.rain});
    return next;
  });
  return {cards:result,changes,conflicts,gate:Number.isFinite(gate)?gate:null};
}
