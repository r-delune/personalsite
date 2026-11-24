// Locator convention v2 proposal: plain working names are major boundaries.
export const ARCS=['rise-fall','slow-build','two-peak','plateau','fade'];
export const SIGS=['storm','rain','river','corona','none'];
export function parseLocator(raw) {
  const name=String(raw.name??'').split('#')[0].trim(),item={t:raw.t??raw.seconds,beats:raw.beats??raw.quarterNotes,kind:'ignored',name};
  const errors=[];
  if(/^==(?:\s|$)/.test(name)) {
    item.kind='major';const tokens=name.slice(2).trim().split(/\s+/).filter(Boolean),words=[];
    for(const token of tokens) {
      if(/^break$/i.test(token))item.break=true;
      else if(/^peak$/i.test(token))item.peak=true;
      else words.push(token);
    }
    if(words.length&&/^[+-]?\d+$/.test(words.at(-1))) {
      item.intensity=Number(words.pop());
      if(item.intensity<1||item.intensity>5)errors.push('Intensity must be 1–5');
    }
    item.name=words.join(' ');
  } else if(/^~(?:\s|$)/.test(name)){item.kind='minor';item.name=name.slice(1).trim();}
  else if(/^peak$/i.test(name))item.kind='peak';
  else if(/^break$/i.test(name)){item.kind='major';item.break=true;}
  else if(/^@(arc|sig)(?:\s|$)/i.test(name)) {
    const [,kind,value='']=name.match(/^@(arc|sig)\s*(.*)$/i);item.kind=kind.toLowerCase();item.name=value.toLowerCase();
    if(!(item.kind==='arc'?ARCS:SIGS).includes(item.name))errors.push(`Unknown @${item.kind}: ${value}`);
  }
  else if(name&&!/^[@~]/.test(name)){item.kind='major';item.plain=true;}
  return {item,errors};
}
export function parseLocators(raw,duration=Infinity) {
  const items=[],errors=[],warnings=[],ignored=[];
  for(const row of raw){const parsed=parseLocator(row);items.push(parsed.item);errors.push(...parsed.errors);if(parsed.item.kind==='ignored')ignored.push(row.name);}
  items.sort((a,b)=>a.t-b.t);
  // Only unprefixed working labels are coalesced. Explicit grammar retains
  // its existing validation and never loses a deliberately authored boundary.
  const discarded=new Set();
  for(let i=0;i<items.length;i++){
    const item=items[i];if(!item.plain)continue;
    if((/^\d+$/.test(item.name)||items.some((other,j)=>j<i&&other.plain&&other.name.toLowerCase()===item.name.toLowerCase()))&&items.some(other=>other!==item&&other.kind==='major'&&Math.abs(other.t-item.t)<4))discarded.add(item);
  }
  let previous;
  for(const item of items.filter(x=>x.plain&&!discarded.has(x))){
    if(previous&&item.t-previous.t<8){discarded.add(previous);warnings.push(`Merged plain locator: ${previous.name} → ${item.name}`);}
    previous=item;
  }
  const active=items.filter(x=>x.kind!=='ignored'&&!discarded.has(x));
  if(active.some(x=>!Number.isFinite(x.t)||x.t<0||x.t>=duration))errors.push('Locator outside render');
  const majors=active.filter(x=>x.kind==='major'),peaks=active.filter(x=>x.kind==='peak'||x.peak);
  if(peaks.length>1)errors.push('More than one PEAK');
  if(!peaks.length)warnings.push('No PEAK; inferred from score');
  for(let i=1;i<majors.length;i++){const d=majors[i].t-majors[i-1].t;if(d<4)errors.push('Majors within 4 s');else if(d<15)warnings.push('Majors closer than 15 s');}
  if(majors.length<2)warnings.push('Fewer than 2 majors');
  if(majors[0]?.break)warnings.push('BREAK on first section');
  const minors=active.filter(x=>x.kind==='minor'&&!majors.some(m=>Math.abs(m.t-x.t)<2));
  if(minors.length!==active.filter(x=>x.kind==='minor').length)warnings.push('Minor within 2 s merged into major');
  const structure=active.length?{version:1,majors:majors.map(({t,name,intensity,break:b})=>({t,name,...(intensity!==undefined?{intensity}:{}),...(b?{break:true}:{})})),minors:minors.map(({t,name})=>({t,name})),peak:peaks[0]?.t??null,arc:active.findLast(x=>x.kind==='arc')?.name??null,sig:active.findLast(x=>x.kind==='sig')?.name??null,source:'locators'}:null;
  return {items,errors,warnings,ignored,structure};
}
export function validateStructure(s,duration=Infinity) {
  if(s?.version!==1||s.source!=='locators'||!Array.isArray(s.majors)||!Array.isArray(s.minors)||s.majors.length>200||s.minors.length>200)throw Error('Invalid locator structure');
  if(s.majors.some(m=>typeof m.name!=='string'||m.intensity!==undefined&&(!Number.isInteger(m.intensity)||m.intensity<1||m.intensity>5)||m.break!==undefined&&typeof m.break!=='boolean')||s.minors.some(m=>typeof m.name!=='string'))throw Error('Invalid locator fields');
  const rows=[...s.majors.map(m=>({t:m.t,name:`== Section ${m.intensity??''} ${m.break?'BREAK':''}`})),...s.minors.map(m=>({t:m.t,name:`~ ${m.name}`}))];
  if(s.peak!==null&&s.peak!==undefined)rows.push({t:s.peak,name:'PEAK'});
  if(s.arc!=null)rows.push({t:0,name:`@arc ${s.arc}`});
  if(s.sig!=null)rows.push({t:0,name:`@sig ${s.sig}`});
  const report=parseLocators(rows,duration);if(report.errors.length)throw Error(report.errors.join('; '));return {...report,structure:{version:1,majors:s.majors.map(({t,name,intensity,break:b})=>({t,name,...(intensity!==undefined?{intensity}:{}),...(b!==undefined?{break:b}:{})})),minors:s.minors.map(({t,name})=>({t,name})),peak:s.peak??null,arc:s.arc??null,sig:s.sig??null,source:"locators"}};
}
