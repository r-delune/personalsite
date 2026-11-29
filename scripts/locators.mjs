// Locator convention v2 proposal: plain working names are major boundaries.
export const ARCS=['rise-fall','slow-build','two-peak','plateau','fade'];
export const SIGS=['storm','rain','river','corona','none'];
export const MARKERS=['peak','break','beauty','drop','build','fadeout','shift'];
// Words that never start a section on their own: a HIT is one moment; THEME1–3 mark a recurring theme.
const SECTION_WORDS=/\b(PEAK|BREAK|BEAUTY|DROP|BUILD|FADEOUT|SHIFT)\b/;
const themeOf=name=>{const m=String(name).match(/\bTHEME([123])\b/);return m?Number(m[1]):0;};
const stripMoment=name=>name.replace(/\b(HIT|THEME[123])\b/g,' ').replace(/\s+/g,' ').trim();
const marked=item=>MARKERS.some(key=>item[key])||!!item.theme||!!item.hit;
// Brian writes marker words in lowercase at the start of a locator ("drop", "break vocals enter",
// "theme2 peak"). Leading marker words count in any case; elsewhere only CAPITALS count, so
// "return to original beauty" or "final bells before break" stay plain labels.
const LEAD=new Set([...MARKERS,'hit','theme1','theme2','theme3']);
function capitaliseLead(name){
  if(/^==/.test(name))return name; // explicit v1 grammar: capitals only
  const prefix=name.match(/^(~\s*)?/)[0],tokens=name.slice(prefix.length).split(/(\s+)/);
  for(let i=0;i<tokens.length;i+=2){const word=tokens[i].toLowerCase().replace(/[^a-z0-9]/g,'');if(!LEAD.has(word))break;tokens[i]=tokens[i].toUpperCase();}
  return prefix+tokens.join('');
}
const END_NAME=/^(the\s+)?(end|ends|song finished)$/i;
export function parseLocator(raw) {
  const written=String(raw.name??'').split('#')[0].trim(),name=capitaliseLead(written),item={t:raw.t??raw.seconds,beats:raw.beats??raw.quarterNotes,kind:'ignored',name:written};
  if(END_NAME.test(written)){item.kind='end';item.endMarker=true;return {item,errors:[]};}
  const errors=[];
  if(/^==(?:\s|$)/.test(name)) {
    item.kind='major';const tokens=name.slice(2).trim().split(/\s+/).filter(Boolean),words=[];
    words.push(...tokens);
    if(words.length&&/^[+-]?\d+$/.test(words.at(-1))) {
      item.intensity=Number(words.pop());
      if(item.intensity<1||item.intensity>5)errors.push('Intensity must be 1–5');
    }
    item.name=words.join(' ');
  } else if(/^~/.test(name)){item.kind='minor';item.name=name.slice(1).trim();}
  else if(/\bHIT\b/.test(name)&&!SECTION_WORDS.test(name)){item.kind='hit';item.name=name;}
  else if(/^peak$/i.test(name)){item.kind='major';item.plain=true;item.name=name;}
  else if(/^break$/i.test(name)){item.kind='major';item.plain=true;item.name=name;}
  else if(/^@(arc|sig)(?:\s|$)/i.test(name)) {
    const [,kind,value='']=name.match(/^@(arc|sig)\s*(.*)$/i);item.kind=kind.toLowerCase();item.name=value.toLowerCase();
    if(!(item.kind==='arc'?ARCS:SIGS).includes(item.name))errors.push(`Unknown @${item.kind}: ${value}`);
  }
  else if(name&&!/^[@~]/.test(name)){item.kind='major';item.plain=true;item.name=name;}
  // A minor carrying HIT becomes a hit; minors and hits may carry a theme.
  if(item.kind==='minor'&&/\bHIT\b/.test(item.name))item.kind='hit';
  if(['minor','hit','major'].includes(item.kind)){const theme=themeOf(item.name);if(theme)item.theme=theme;if(item.kind==='hit')item.hit=true;}
  if(item.kind==='minor'||item.kind==='hit')item.name=stripMoment(item.name);
  if(item.kind==='major'){
    item.hit=/\bHIT\b/.test(item.name);
    for(const key of MARKERS){item[key]=new RegExp('\\b'+key.toUpperCase()+'\\b').test(item.name);}
    item.name=stripMoment(item.name.replace(/\b(PEAK|BREAK|BEAUTY|DROP|BUILD|FADEOUT|SHIFT)\b/g,' ')).replace(/\s+/g,' ').trim().replace(/^[\s:;,.\-\]\[)(]+|[\s:;,.\-\]\[)(]+$/g,'');
    if(item.name!==written.replace(/^==\s*/,''))item.label=written.replace(/^==\s*/,'');
    // A PEAK written in lowercase at the start gives way to one written in capitals.
    if(item.peak&&!/\bPEAK\b/.test(written))item.softPeak=true;
    // Explicit intensities may precede a marker; parse after stripping markers.
    if(!item.plain&&/(?:^|\s)[+-]?\d+$/.test(item.name)){const words=item.name.split(' ');item.intensity=Number(words.pop());item.name=words.join(' ');if(item.intensity<1||item.intensity>5)errors.push('Intensity must be 1–5');}
  }
  return {item,errors};
}
export function parseLocators(raw,duration=Infinity) {
  const items=[],errors=[],warnings=[],ignored=[];
  for(const row of raw){const parsed=parseLocator(row);if(parsed.item.kind==='major'&&Number.isFinite(duration)&&parsed.item.t>=duration-2&&parsed.item.t<=duration+2){parsed.item.kind='end';parsed.item.endMarker=true;}items.push(parsed.item);errors.push(...parsed.errors);if(parsed.item.kind==='ignored')ignored.push(row.name);}
  items.sort((a,b)=>a.t-b.t);
  // Only unprefixed working labels are coalesced. Explicit grammar retains
  // its existing validation and never loses a deliberately authored boundary.
  const discarded=new Set();
  for(let i=0;i<items.length;i++){
    const item=items[i];if(!item.plain||marked(item))continue;
    if((/^\d+$/.test(item.name)||items.some((other,j)=>j<i&&other.plain&&other.name.toLowerCase()===item.name.toLowerCase()))&&items.some(other=>other!==item&&other.kind==='major'&&Math.abs(other.t-item.t)<4))discarded.add(item);
  }
  let previous;
  for(const item of items.filter(x=>x.plain&&!discarded.has(x))){
    if(previous&&item.t-previous.t<8){
      if(marked(previous)&&marked(item))warnings.push(`Marked locators within 8 s retained: ${previous.name} → ${item.name}`);
      else if(marked(previous)){discarded.add(item);warnings.push(`Merged plain locator into marked: ${item.name} → ${previous.name}`);continue;}
      else {discarded.add(previous);warnings.push(`Merged plain locator: ${previous.name} → ${item.name}`);}
    }
    previous=item;
  }
  // A locator after the render ends (notes past the outro, or a render shorter than the set) is ignored, not fatal.
  for(const x of items)if(!['ignored','end'].includes(x.kind)&&!discarded.has(x)&&Number.isFinite(x.t)&&Number.isFinite(duration)&&x.t>=duration){discarded.add(x);warnings.push(`Locator after the render ends ignored: ${x.label??x.name} at ${x.t.toFixed(1)} s`);}
  const active=items.filter(x=>!['ignored','end'].includes(x.kind)&&!discarded.has(x));
  if(active.some(x=>!Number.isFinite(x.t)||x.t<0))errors.push('Locator outside render');
  const majors=active.filter(x=>x.kind==='major');let peaks=active.filter(x=>x.kind==='peak'||x.peak);
  if(peaks.length>1&&peaks.some(p=>!p.softPeak)){for(const p of peaks)if(p.softPeak){p.peak=false;warnings.push(`Lowercase peak ignored (a PEAK in capitals wins): ${p.label??p.name}`);}peaks=peaks.filter(p=>p.peak||p.kind==='peak');}
  if(peaks.length>1)errors.push('More than one PEAK');
  if(!peaks.length)warnings.push('No PEAK; inferred from score');
  for(let i=1;i<majors.length;i++){const d=majors[i].t-majors[i-1].t;if(d<4&&!(marked(majors[i])&&marked(majors[i-1])))errors.push('Majors within 4 s');else if(d<15)warnings.push('Majors closer than 15 s');}
  if(majors.length<2)warnings.push('Fewer than 2 majors');
  if(majors[0]?.break)warnings.push('BREAK on first section');
  const minors=active.filter(x=>x.kind==='minor'&&!majors.some(m=>Math.abs(m.t-x.t)<2));
  // A HIT within 2 s of a section start merges into that section's entry.
  const hits=active.filter(x=>x.kind==='hit');
  for(const h of hits){const m=majors.find(m=>Math.abs(m.t-h.t)<2);if(m){m.hit=true;if(h.theme&&!m.theme)m.theme=h.theme;}}
  const freeHits=hits.filter(h=>!majors.some(m=>Math.abs(m.t-h.t)<2));
  if(minors.length!==active.filter(x=>x.kind==='minor').length)warnings.push('Minor within 2 s merged into major');
  if(majors.filter(m=>m.fadeout).length>1)warnings.push('More than one FADEOUT; use the first');
  const structure=active.length?{version:1,majors:majors.map(({t,name,intensity,...flags})=>({t,name,...(flags.label?{label:flags.label}:{}),...(intensity!==undefined?{intensity}:{}),...Object.fromEntries(MARKERS.map(k=>[k,!!flags[k]])),...(flags.hit?{hit:true}:{}),...(flags.theme?{theme:flags.theme}:{})})),minors:minors.map(({t,name,theme})=>({t,name,...(theme?{theme}:{})})),...(freeHits.length?{hits:freeHits.map(({t,name,theme})=>({t,name,...(theme?{theme}:{})}))}:{}),peak:peaks[0]?.t??null,arc:active.findLast(x=>x.kind==='arc')?.name??null,sig:active.findLast(x=>x.kind==='sig')?.name??null,source:'locators'}:null;
  return {items,errors,warnings,ignored,endMarkers:items.filter(x=>x.endMarker),structure};
}
export function validateStructure(s,duration=Infinity) {
  if(s?.version!==1||s.source!=='locators'||!Array.isArray(s.majors)||!Array.isArray(s.minors)||s.majors.length>200||s.minors.length>200)throw Error('Invalid locator structure');
  if(s.majors.some(m=>typeof m.name!=='string'||m.intensity!==undefined&&(!Number.isInteger(m.intensity)||m.intensity<1||m.intensity>5)||MARKERS.some(k=>m[k]!==undefined&&typeof m[k]!=='boolean'))||s.minors.some(m=>typeof m.name!=='string')||[...s.majors,...s.minors,...(s.hits??[])].some(m=>m.theme!==undefined&&![1,2,3].includes(m.theme))||s.hits!==undefined&&(!Array.isArray(s.hits)||s.hits.length>200||s.hits.some(h=>!Number.isFinite(h.t)||typeof h.name!=='string')))throw Error('Invalid locator fields');
  // Sections past the render end are ignored like fresh locators; a PEAK past the end is an error.
  if([...s.majors,...s.minors,...(s.hits??[])].some(m=>!Number.isFinite(m.t)||m.t<0)||s.peak!=null&&(!Number.isFinite(s.peak)||s.peak<0||s.peak>=duration))throw Error('Locator outside render');
  const rows=[...s.majors.map(m=>({t:m.t,name:`== Section ${m.intensity??''} ${MARKERS.filter(k=>m[k]&&k!=='peak').map(k=>k.toUpperCase()).join(' ')}`})),...s.minors.map(m=>({t:m.t,name:`~ ${m.name}`}))];
  if(s.majors.filter(m=>m.peak).length>1)throw Error('More than one PEAK');
  if(s.peak!==null&&s.peak!==undefined){const row=rows.find(r=>r.t===s.peak);if(row)row.name+=' PEAK';else rows.push({t:s.peak,name:'PEAK'});}else for(const [i,m] of s.majors.entries())if(m.peak)rows[i].name+=' PEAK';
  if(s.arc!=null)rows.push({t:0,name:`@arc ${s.arc}`});
  if(s.sig!=null)rows.push({t:0,name:`@sig ${s.sig}`});
  const report=parseLocators(rows,duration);if(report.errors.length)throw Error(report.errors.join('; '));return {...report,structure:{version:1,majors:s.majors.map(({t,name,intensity,...flags})=>({t,name,...(flags.label?{label:flags.label}:{}),...(intensity!==undefined?{intensity}:{}),...Object.fromEntries(MARKERS.filter(k=>flags[k]!==undefined).map(k=>[k,flags[k]])),...(flags.hit?{hit:true}:{}),...(flags.theme?{theme:flags.theme}:{})})),minors:s.minors.map(({t,name,theme})=>({t,name,...(theme?{theme}:{})})),...(s.hits?.length?{hits:s.hits.map(({t,name,theme})=>({t,name,...(theme?{theme}:{})}))}:{}),peak:s.peak??s.majors.find(m=>m.peak)?.t??null,arc:s.arc??null,sig:s.sig??null,source:"locators"}};
}
