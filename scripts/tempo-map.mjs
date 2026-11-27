// Quarter-note-domain tempo integration. A linear BPM ramp integrates
// logarithmically, not by averaging its endpoint tempi.
export function prepareTempoMap(events = [], bpm = 120) {
  if (!Number.isFinite(bpm) || bpm <= 0) throw Error('Invalid project tempo');
  const sorted = [...events].sort((a,b)=>a.beat-b.beat);
  const map = [];
  for (const event of sorted) {
    if (!Number.isFinite(event.beat) || !Number.isFinite(event.bpm) || event.bpm <= 0) throw Error('Invalid tempo automation');
    // Curved Live envelopes need their Bezier geometry, not a silent linear
    // approximation. Collinear controls are the ordinary straight ramp.
    const c = event.curve;
    if (c && ((c.CurveControl1X ?? 0) !== (c.CurveControl1Y ?? 0) || (c.CurveControl2X ?? 1) !== (c.CurveControl2Y ?? 1)))
      throw Error('Curved tempo automation requires a verified seconds map');
    if (map.at(-1)?.beat === event.beat) map.pop();
    map.push({beat:event.beat,bpm:event.bpm});
  }
  if (!map.length) map.push({beat:0,bpm});
  return map;
}
export function beatsToSeconds(beat, origin, map) {
  if (![beat,origin].every(Number.isFinite) || !map.length) throw Error('Invalid beat/export origin');
  if (beat < origin) return -beatsToSeconds(origin,beat,map);
  let seconds = 0, cursor = origin;
  while (cursor < beat) {
    const i = map.findLastIndex(e=>e.beat<=cursor), a = map[Math.max(0,i)], b = i < 0 ? map[0] : map[i+1];
    const end = Math.min(beat,b?.beat ?? Infinity);
    const slope = i>=0 && b ? (b.bpm-a.bpm)/(b.beat-a.beat) : 0;
    const at = a.bpm + (i>=0 ? slope*(cursor-a.beat) : 0), span = end-cursor;
    seconds += Math.abs(slope)<1e-12 ? 60*span/at : 60/slope*Math.log1p(slope*span/at);
    cursor=end;
  }
  return seconds;
}
export function locatorTiming(inspection, authoring, duration) {
  const origin=authoring?.exportOriginQuarterNotes ?? 0;
  const map=prepareTempoMap(inspection.tempoMap,inspection.bpm||authoring?.bpm||120);
  const locators=inspection.locators.map(m=>({...m,t:beatsToSeconds(m.beats,origin,map)}));
  const automated=inspection.tempoMap?.some((event,i,events)=>i>0&&event.bpm!==events[i-1].bpm);
  const source=automated?'ALS tempo automation':'single BPM (no tempo changes in ALS)';
  const warnings=[];
  if (!authoring?.originStatus) warnings.push('Export origin is unconfirmed; assuming quarter note 0. Locator alignment within 50 ms cannot be certified.');
  const end=authoring?.exportEndQuarterNotes;
  const loop=inspection.loop;
  const referenceEnd=Number.isFinite(end)?end:loop?.start===origin&&loop.end>origin+1?loop.end:null;
  const reference=Number.isFinite(end)?'explicit export end':Number.isFinite(referenceEnd)?'ALS loop range (export range not proven)':'no export end in project';
  const expectedDuration=Number.isFinite(referenceEnd)?beatsToSeconds(referenceEnd,origin,map):null;
  const drift=expectedDuration===null?null:duration-expectedDuration;
  if (drift===null) warnings.push('Render length has no verified export endpoint; 50 ms alignment is unverified.');
  else if (Math.abs(drift)>.05) warnings.push(`Render/reference length differs by ${(drift*1000).toFixed(1)} ms; verify export range and tail before trusting locator alignment.`);
  // Where an authored seconds reference exists, check it independently.
  const anchorDrift=(authoring?.anchors||[]).map(a=>({name:a.name,seconds:a.seconds,drift:beatsToSeconds(a.quarterNotes,origin,map)-a.seconds}));
  for (const a of anchorDrift.filter(a=>Math.abs(a.drift)>.05)) warnings.push(`${a.name}: authored time differs from tempo map by ${(a.drift*1000).toFixed(1)} ms.`);
  return {locators,map,source,origin,reference,expectedDuration,drift,anchorDrift,warnings};
}
