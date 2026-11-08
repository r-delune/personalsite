import type { EmberPlan } from './ember.ts';

/** Plan H / Flow. Offline native-time integral; never integrated by the render loop. */
export const FLOW_HZ = 20;
type FlowStory = { arc?: unknown; sections: { start: number; rung?: number }[] } | null;
export type FlowPlan = { clock: Float64Array; rates: Float32Array; duration: number };
export type FlowFrame = { clock: number; rate: number };
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const smooth = (v: number) => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); };

export function flowRung(story: FlowStory, t: number) {
  if (!story?.arc || !story.sections.length) return 5;
  let i = 0;
  while (i + 1 < story.sections.length && t >= story.sections[i + 1].start) i++;
  const section = story.sections[i], previous = story.sections[Math.max(0, i - 1)];
  const q = i ? smooth((t - section.start) / 3) : 1;
  return clamp((previous.rung ?? 1) * (1 - q) + (section.rung ?? 1) * q, 1, 5);
}
export function flowRate(level: number, rung: number) {
  return (.25 + 1.75 * clamp(level, 0, 1) ** 1.3) * (.6 + .1 * clamp(rung, 1, 5));
}
export function prepareFlow(ember: EmberPlan, duration: number, story: FlowStory): FlowPlan | null {
  if (!Number.isFinite(duration) || duration <= 0) return null;
  const count = Math.ceil(duration * FLOW_HZ) + 1;
  const clock = new Float64Array(count), rates = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    const t = Math.min(duration, i / FLOW_HZ);
    let level = 0; // no analysis: slow continuous drift, never invented live audio
    if (ember) {
      const x = clamp(t * ember.rateHz, 0, ember.level.length - 1), j = Math.floor(x), f = smooth(x - j);
      level = ember.level[j] * (1 - f) + ember.level[Math.min(j + 1, ember.level.length - 1)] * f;
    }
    rates[i] = flowRate(level, flowRung(story, t));
    if (i) clock[i] = clock[i - 1] + (rates[i - 1] + rates[i]) * (t - (i - 1) / FLOW_HZ) / 2;
  }
  return { clock, rates, duration };
}
/** Linear lookup into the prefix sum, with an exact final partial interval. */
export function flowAt(plan: FlowPlan | null, t: number, browse: boolean, reduced: boolean, out: FlowFrame) {
  out.clock = 0; out.rate = 0;
  if (!plan || reduced) return out;
  t = clamp(Number.isFinite(t) ? t : 0, 0, plan.duration);
  const i = Math.min(Math.floor(t * FLOW_HZ), plan.clock.length - 2), end = Math.min((i + 1) / FLOW_HZ, plan.duration);
  const f = clamp((t - i / FLOW_HZ) / (end - i / FLOW_HZ), 0, 1), scale = browse ? .5 : 1;
  out.clock = (plan.clock[i] * (1 - f) + plan.clock[i + 1] * f) * scale;
  out.rate = (plan.rates[i] * (1 - f) + plan.rates[i + 1] * f) * scale / 2.2;
  return out;
}

/** Periodic five-/three-octave volume, RG8. Baked once, not a render target.
 * Hardware trilinear sampling replaces 15 fractal loops per shaded pixel.
 * Integer Fourier frequencies keep all three texture boundaries seamless. */
export function flowVolume(size = 64) {
  const data = new Uint8Array(size * size * size * 2);
  const phase = Math.PI * 2 / size;
  let index = 0;
  for (let z = 0; z < size; z++) for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let sum = 0, low = 0, amplitude = .54;
    for (let octave = 0; octave < 5; octave++) {
      const f = 2 ** octave, px = x * phase * f, py = y * phase * f, pz = z * phase * f;
      const noise = .5 + .25 * (Math.sin(px + Math.sin(pz)) * Math.cos(py + Math.sin(px)) + .65 * Math.sin(px - py + pz + 1.7));
      sum += amplitude * noise;
      if (octave < 3) low = sum;
      amplitude *= .48;
    }
    data[index++] = Math.round(clamp(sum, 0, 1) * 255);
    data[index++] = Math.round(clamp(low, 0, 1) * 255);
  }
  const warped = new Uint8Array(data.length);
  const sample = (x: number, y: number, z: number, channel: number) => {
    x /= phase; y /= phase; z /= phase;
    const ix=Math.floor(x),iy=Math.floor(y),iz=Math.floor(z),fx=x-ix,fy=y-iy,fz=z-iz;
    let sum=0;
    for(let k=0;k<2;k++)for(let j=0;j<2;j++)for(let i=0;i<2;i++){
      const a=((ix+i)%size+size)%size,b=((iy+j)%size+size)%size,c=((iz+k)%size+size)%size;
      sum+=data[((c*size+b)*size+a)*2+channel]*(i?fx:1-fx)*(j?fy:1-fy)*(k?fz:1-fz);
    }
    return sum/255;
  };
  index=0;
  for(let z=0;z<size;z++)for(let y=0;y<size;y++)for(let x=0;x<size;x++)for(let channel=0;channel<2;channel++){
    const px=x*phase,py=y*phase,pz=z*phase;
    const q=sample(px,py,pz,channel);
    const r=sample(px+4*q,py+4*q*.81,pz+4*q*1.13,channel);
    warped[index++]=Math.round(sample(px+4*r*.87,py+4*r,pz+4*r*1.17,channel)*255);
  }
  return warped;
}

/** Shared by the real body and grain shaders. No additional pass or texture. */
export const FLOW_GLSL = /* glsl */ `
uniform float uFlowEnabled, uFlowRate, uFlowOctaves;
uniform highp sampler3D uFlowNoise;
float flowBand(float latitude) {
  return .052*(1.-.6*latitude*latitude)*(.4+.6*cos(latitude*11.));
}
vec3 flowRotate(vec3 p,float angle){
  float c=cos(angle),s=sin(angle);
  return vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);
}
float flowCloud(vec3 p,float clock){
  // The q -> r -> cloud domain warp is baked into the periodic volume.
  // Differential rotation and 3D advection evolve it without a 2D seam.
  p=flowRotate(p,-clock*flowBand(p.y))*3.4;
  vec2 weather=texture(uFlowNoise,(p+clock*vec3(.035,-.019,.028))*.1591549431).rg;
  return uFlowOctaves<4.?weather.g:weather.r;
}
`;
