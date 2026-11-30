// Provides music cues tooling.
export const BEHAVIOURS=['flow','rising','breath','wall of noise','ash','long exposure','suggested shapes'];
export const SCENES=['planet','deep field','inside the cloud','horizon','distant planet'];
export function planMusicCues(row,index){let rises=0,away=0;return row.story.sections.map((s,i)=>{const flags=row.deviceAudit?.flags[i]??{},hint=row.particlePlan?.hints[i]??[],progress=i/Math.max(1,row.story.sections.length-1);let behaviour=flags.build?2:flags.beauty&&rises<2?1:s.act==='outro'?4:i%3===0?5:i%4===0?6:0;
 if(behaviour===1)rises++;if(hint.some(h=>h.word==='noise')&&/sa pa|aimb/i.test(row.title))behaviour=3;
 let scene=0;if(index>=5&&flags.break&&away<1){scene=1+(index-5)%4;away++;}if(index===8&&progress>.6&&i<row.story.sections.length-1)scene=1+i%4;
 let depth=flags.break?.3:flags.peak||flags.drop?.9:flags.beauty?.35:.55;if(hint.some(h=>h.state==='pulse'))depth=Math.min(1,depth+.2);if(hint.some(h=>h.state==='still'))depth=Math.min(depth,.25);if(behaviour===3)depth=Math.max(depth,.8);return [behaviour,depth,scene];});}
