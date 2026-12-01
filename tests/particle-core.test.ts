import { test } from "node:test";
import assert from "node:assert/strict";
import { Vector4, WebGLRenderTarget, type WebGLRenderer } from "three";
import type {Points,BufferGeometry,ShaderMaterial} from 'three';
import {
  createParticleCore,
  detectParticleSupport,
  withRendererState,
  validateTuning,
  validateRamp,
  musicInputs,
  seekWindow,
  PRESETS,
  type Frame,
} from "../src/components/stage/particles/index.ts";

// A renderer double verifies orchestration and ownership, NOT shader compilation or GPU pixels.
function fakeRenderer(supported = true) {
  let target: WebGLRenderTarget | null = new WebGLRenderTarget(4, 4),
    viewport = new Vector4(2, 3, 7, 9),
    scissor = new Vector4(1, 2, 3, 4),
    clip = true;
  const passes: {
    time: number;
    dt: number;
    init: number;
    music: number[];
    position: unknown;
    output: unknown;
    density: number;
  }[] = [];
  const renderer = {
    capabilities: { maxVertexTextures: 16 },
    extensions: { has: () => supported },
    xr: { enabled: true },
    autoClear: true,
    state: {
      viewport: (_v: Vector4) => {},
      scissor: (_v: Vector4) => {},
      setScissorTest: (_v: boolean) => {},
    },
    getCurrentViewport: (v: Vector4) => v.copy(viewport),
    getContext: () => ({
      drawBuffers() {},
      MAX_DRAW_BUFFERS: 1,
      FRAMEBUFFER: 2,
      FRAMEBUFFER_COMPLETE: 3,
      SCISSOR_BOX: 5,
      SCISSOR_TEST: 6,
      isEnabled: () => clip,
      getParameter: (key: number) => (key === 5 ? scissor.toArray() : 4),
      checkFramebufferStatus: () => 3,
    }),
    getRenderTarget: () => target,
    getActiveCubeFace: () => 2,
    getActiveMipmapLevel: () => 1,
    setRenderTarget: (t: WebGLRenderTarget | null) => {
      target = t;
      viewport = new Vector4(0, 0, 4, 4);
    },
    getViewport: (v: Vector4) => v.copy(viewport),
    setViewport: (...v: unknown[]) => {
      viewport =
        v[0] instanceof Vector4
          ? v[0].clone()
          : new Vector4(...(v as [number, number, number, number]));
    },
    getScissor: (v: Vector4) => v.copy(scissor),
    setScissor: (v: Vector4) => {
      scissor = v.clone();
    },
    getScissorTest: () => clip,
    setScissorTest: (v: boolean) => {
      clip = v;
    },
    render: (scene: any) => {
      const u = scene.children[0].material.uniforms;
      if (u.uInit)
        passes.push({
          time: u.uTime.value,
          dt: u.uDt.value,
          init: u.uInit.value,
          music: u.uMusic.value.toArray(),
          position: u.uPosition.value,
          output: target?.textures[0],
          density: u.uDensity.value,
        });
    },
  };
  return { renderer: renderer as unknown as WebGLRenderer, passes };
}
const frame = (time: number): Frame => ({
  time,
  audiovisual: true,
  music: { kick: time / 10, bass: 0.2 },
  planet: { x: 0, y: 0, radius: 0.4 },
});
test('paused tuning preview updates draw uniforms without advancing simulation and restores authored values',()=>{
  const {renderer,passes}=fakeRenderer();
  const core=createParticleCore(renderer,{width:800,height:600})!;
  core.seek(frame(12),frame);const count=passes.length;
  const uniforms=(core.front.children[0] as Points<BufferGeometry,ShaderMaterial>).material.uniforms;
  core.preview({density:2.5,size:2,spread:.8});core.update(frame(12));
  assert.equal(passes.length,count);assert.equal(uniforms.uDensity.value,2.5);assert.equal(uniforms.uSize.value,2);
  core.preview(null);core.update(frame(12));assert.equal(uniforms.uDensity.value,1);assert.equal(uniforms.uSize.value,1);core.dispose();
});
test("tuning ranges, ramp validation and burst alias", () => {
  assert.deepEqual(
    validateTuning({
      density: 99,
      size: -8,
      spread: NaN,
      flowSpeed: Infinity,
      curlScale: 0,
    }),
    { density: 2.5, size: 0.4, spread: 0.6, flowSpeed: 1, curlScale: 0.2 },
  );
  assert.deepEqual(PRESETS.burst, PRESETS.swarm);
  assert.equal(PRESETS.rain.behind, 0.7);
  assert.throws(
    () =>
      validateRamp([
        [0, 0, 0],
        [1, 1, 1],
        [2, 0, 0],
      ]),
    RangeError,
  );
});
test("ordinary audio cannot modulate the core", () => {
  assert.deepEqual(
    musicInputs({
      ...frame(1),
      audiovisual: false,
      music: { kick: 1, bass: 1, pads: 1, hats: 1 },
    }),
    { kick: 0, bass: 0, pads: 0, hats: 0 },
  );
});
test("bounded seek windows including early audio and invalid time", () => {
  assert.deepEqual(seekWindow(90), { start: 88, end: 90, steps: 120 });
  assert.equal(seekWindow(0.01).steps, 1);
  assert.equal(seekWindow(0).steps, 0);
  assert.throws(() => seekWindow(NaN));
  assert.throws(() => seekWindow(-1));
});
test("unsupported float leaves stateless path available", () => {
  const { renderer } = fakeRenderer(false);
  assert.equal(detectParticleSupport(renderer).supported, false);
  assert.equal(createParticleCore(renderer, { width: 800, height: 600 }), null);
});
test("caller renderer state is restored on successful passes and exceptions", () => {
  const { renderer } = fakeRenderer(),
    target = renderer.getRenderTarget();
  assert.throws(() =>
    withRendererState(renderer, () => {
      renderer.setRenderTarget(null);
      renderer.setScissorTest(false);
      throw Error("pass failed");
    }),
  );
  assert.equal(renderer.getRenderTarget(), target);
  assert.equal(renderer.autoClear, true);
  assert.equal(renderer.xr.enabled, true);
  assert.deepEqual(renderer.getViewport(new Vector4()).toArray(), [2, 3, 7, 9]);
  assert.equal(renderer.getScissorTest(), true);
});
test("native-time pause, ping-pong and bounded historical reconstruction", () => {
  const { renderer, passes } = fakeRenderer();
  const core = createParticleCore(renderer, { width: 800, height: 600 })!;
  core.update(frame(0));
  core.update(frame(1 / 60));
  assert.equal(passes.length, 2);
  assert.notEqual(passes[0]!.output, passes[1]!.output);
  assert.equal(passes[1]!.position, passes[0]!.output);
  core.update(frame(1 / 60));
  assert.equal(passes.length, 2);
  assert.throws(() => core.update(frame(4)), /seek/);
  const sampled: number[] = [];
  core.seek(frame(90), (t) => {
    sampled.push(t);
    return frame(t);
  });
  assert.equal(sampled.length, 121);
  assert.equal(sampled[0], 88);
  assert.equal(sampled.at(-1), 90);
  assert.equal(passes.at(-121)!.init, 1);
  assert.equal(passes.at(-1)!.time, 90);
  const count = passes.length;
  core.update(frame(90));
  assert.equal(passes.length, count);
  core.dispose();
  assert.throws(() => core.outputs(), /disposed/);
  core.dispose();
});
test("quality replacement disposes old resources and reconstructs; tuning preserves positions", () => {
  const { renderer, passes } = fakeRenderer();
  const core = createParticleCore(renderer, {
    width: 800,
    height: 600,
    quality: "phone",
  })!;
  core.update(frame(0));
  assert.equal(core.outputs().capacity, 16384);
  const before = core.outputs();
  let disposed = 0;
  before.static.addEventListener("dispose", () => disposed++);
  core.setTuning({ density: 2.5, size: 3 }, 0);
  core.setPreset("rain", 0);
  core.update(frame(0.1));
  assert.equal(passes.filter((p) => p.init === 1).length, 1);
  assert.equal(passes.at(-1)!.density, 2.5);
  core.setQuality("desktop", frame(2), frame);
  assert.equal(core.outputs().capacity, 65536);
  assert.equal(disposed, 1);
  core.dispose();
});
test("seek requires matching historical timestamps and startup requires history", () => {
  const { renderer } = fakeRenderer();
  const core = createParticleCore(renderer, { width: 300, height: 500 })!;
  assert.throws(() => core.update(frame(30)), /seek/);
  assert.throws(
    () => core.seek(frame(2), () => frame(5)),
    /requested native time/,
  );
  core.dispose();
});

test('album carry retains GPU textures and velocities without an initialization or reconstruction pass',()=>{
  const {renderer,passes}=fakeRenderer(),core=createParticleCore(renderer,{width:800,height:600})!;
  core.seek(frame(100),frame);const before=core.outputs(),count=passes.length;
  core.carry(0);assert.equal(core.outputs().position,before.position);assert.equal(core.outputs().velocity,before.velocity);assert.equal(passes.length,count);
  core.setPreset('rain',0,18);core.setTuning({density:1.5},0,18);core.update(frame(.05));
  assert(passes.length>count);assert(passes.slice(count).every(p=>p.init===0));assert.equal(core.outputs().capacity,before.capacity);core.dispose();
});
