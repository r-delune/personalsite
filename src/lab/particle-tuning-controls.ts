import {PARTICLE_TUNING_DEFAULTS,PARTICLE_TUNING_RANGES,type ParticleTuning} from '../components/stage/particle-tuning.ts';

/** Per-section controls mounted only in the existing storyboard review. Preview never saves. */
export function particleTuningControls(options:{value?:ParticleTuning;disabled:boolean;preview:(value:ParticleTuning)=>void;save:(value:ParticleTuning)=>Promise<unknown>;fail:(error:unknown)=>void}){
  const fieldset=document.createElement('fieldset');fieldset.id='particle-tuning';fieldset.className='particle-tuning';fieldset.disabled=options.disabled;
  const legend=document.createElement('legend');legend.textContent='Particle motion and colour';fieldset.append(legend);
  let value:ParticleTuning={...options.value},timer=0;
  const preview=()=>{clearTimeout(timer);timer=window.setTimeout(()=>{if(fieldset.isConnected)options.preview({...value});},80);};
  const names={density:'Density',size:'Size',spread:'Colour spread',flowSpeed:'Flow speed',curlScale:'Curl scale'};
  for(const key of Object.keys(names) as (keyof typeof names)[]){
    const label=document.createElement('label'),text=document.createElement('span'),output=document.createElement('output'),input=document.createElement('input');
    text.textContent=names[key];input.type='range';input.min=String(PARTICLE_TUNING_RANGES[key][0]);input.max=String(PARTICLE_TUNING_RANGES[key][1]);input.step='.05';input.value=String(value[key]??PARTICLE_TUNING_DEFAULTS[key]);input.setAttribute('aria-label',names[key]);output.value=Number(input.value).toFixed(2);
    input.oninput=()=>{value={...value,[key]:Number(input.value)};output.value=Number(input.value).toFixed(2);preview();};
    label.append(text,output,input);fieldset.append(label);
  }
  const ramps:Record<string,[string,string,string]>={Blue:['#111b36','#586f92','#b8c5e1'],Ember:['#24141b','#b46d48','#e0c3a0'],Rose:['#20162e','#8b668a','#cfb8cd']};
  const label=document.createElement('label'),picker=document.createElement('select');label.textContent='Particle ramp';picker.setAttribute('aria-label','Particle ramp');picker.add(new Option('World palette','world'));for(const name of Object.keys(ramps))picker.add(new Option(name,name));
  if(value.ramp){picker.add(new Option('Saved ramp','saved'));picker.value='saved';}
  picker.onchange=()=>{value={...value};if(picker.value==='world')delete value.ramp;else if(ramps[picker.value])value.ramp=[...ramps[picker.value]];preview();};label.append(picker);fieldset.append(label);
  const hint=document.createElement('small');hint.textContent='Preview at this playhead. Save keeps these settings for this section.';
  const save=document.createElement('button');save.type='button';save.textContent='Save particle tuning';save.onclick=()=>{clearTimeout(timer);save.disabled=true;void options.save({...value}).catch(options.fail).finally(()=>{save.disabled=false;});};fieldset.append(hint,save);
  return fieldset;
}
