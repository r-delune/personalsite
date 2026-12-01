import { JUMP_EVENTS } from './jump-journal.ts';
import { isListeningSurface } from "./storyboard.ts";

import type { RuntimeContext } from './runtime-context.ts';

/** frame scheduler for one persistent stage session. */
export function createFrameScheduler(input:RuntimeContext) {
  function renderNow() {
    const generation=++input.stillGeneration;
    if (input.destroyed || input.contextLost) return;
    if (input.frozen() && input.frames > 0) return;
    if (input.reduced()) {
      input.parallax.x = input.parallax.y = input.parallax.tx = input.parallax.ty = 0;
      input.env.rest();
      input.breath = input.arc = input.high = input.low = 0;
      input.rippleAge = -1;
      if (!isListeningSurface(input.bridge.getSnapshot().ui,input.bridge.getSnapshot().route)) input.snapPose(input.bridge.getSnapshot().route);
      input.step(performance.now(), 0);
      input.stats.tier = "still";
      if(input.handoff.active){
        // Reduced motion uses two stills: an exact zero-contribution sample,
        // then the reconstructed static state. No animation loop is started.
        input.handoff.request();input.handoff.step(.25);input.draw();
        requestAnimationFrame(()=>{if(generation===input.stillGeneration&&!input.destroyed&&!input.contextLost){input.handoff.step(.25);input.draw();input.options.onFrame?.(input.stats);}});
        return;
      }
    }
    if(!input.reduced())input.step(performance.now(),0);
    input.draw();
    input.options.onFrame?.(input.stats);
  }

  function loop(now: number) {
    input.frame = 0;
    if(input.manualContinuity)return;
    if (input.destroyed || document.hidden || input.contextLost || !input.inView) {
      input.previous = 0;
      return;
    }
    if (input.frozen() || input.reduced()) {
      input.stats.tier = input.frozen() ? "frozen" : "still";
      input.previous = 0;
      return;
    }
    // Clamp dt after tab restore.
    const dt = input.previous ? Math.min((now - input.previous) / 1000, 0.1) : 0;
    input.previous = now;
    const isActive = input.step(now, dt);
    // Active: at most 60 fps (no 120 Hz burn on ProMotion; the UI shares the
    // GPU). Idle: 20 fps. Frames that skip rendering teach the governor the
    // browser's real frame cadence.
    // Idle carries ambient motion now: 30 fps on desktop keeps it fluid.
    const due = now - input.lastRender >= (isActive ? 1000 / 60 : input.mobile ? 1000 / 20 : 1000 / 30) - 2;
    if (dt > 0) input.governor.observeCadence(dt * 1000);
    if (due) {
      const frameMs = input.lastRender ? now - input.lastRender : 16.7;
      input.lastRender = now;
      if (isActive && input.bridge.getSnapshot().phase === "playing") {
        const previousQuality=input.governor.quality;
        if(input.fixedQuality===null)input.governor.sample(frameMs, Math.min(frameMs / 1000, 0.25), input.built.gpuMs());
        if(input.governor.quality!==previousQuality)input.journal?.event(JUMP_EVENTS.quality);
        input.built.setQuality(input.governor.quality);
      }
      if (input.bridge.getSnapshot().phase !== "playing") {
        const next = input.story?.particleCues&&!input.mobile?Math.min(input.baseDpr,.65):input.governor.dpr(input.baseDpr);
        if (next !== input.dpr) { input.dpr = next; input.built.setSize(input.width, input.height, input.dpr); }
      }
      input.msEma = input.msEma ? input.msEma + (frameMs - input.msEma) * 0.08 : frameMs;
      input.fpsEma = 1000 / Math.max(1, input.msEma);
      input.stats.fps = input.fpsEma;
      input.stats.frameMs = input.msEma;
      input.stats.quality = input.governor.quality;
      input.stats.dpr = input.dpr;
      input.stats.tier = isActive ? "active" : "idle";
      input.draw(frameMs/1000);
      input.options.onFrame?.(input.stats);
    }
    input.frame = requestAnimationFrame(loop);
  }

  function schedule() {
    if(input.manualContinuity)return;
    if (!input.frame && !document.hidden && !input.destroyed && !input.contextLost && input.inView && !input.frozen() && !input.reduced()) {
      input.previous = 0;
      input.lastRender = 0;
      input.frame = requestAnimationFrame(input.loop);
    }
  }

  const resize = () => {
    input.journal?.event(JUMP_EVENTS.resize);
    input.requestHandoff();
    input.width = input.weatherPhone?390:Math.max(1, input.options.contained?input.host.clientWidth:innerWidth);
    input.height = Math.max(1, input.options.contained?input.host.clientHeight:innerHeight);
    if (input.bridge.getSnapshot().phase !== "playing") input.dpr = input.story?.particleCues&&!input.mobile?Math.min(input.baseDpr,.65):input.governor.dpr(input.baseDpr);
    input.built.setSize(input.width, input.height, input.dpr);input.albumCameras();input.deviceCameras();
    if (!input.frozen()) input.glideTo(input.poseRoute, input.presentationClock());
    input.updateExclusions();
    if (input.frozen()) input.draw(); // same uniforms, resized framebuffer
    else input.renderNow();
  };

  return {renderNow,loop,schedule,resize};
}
