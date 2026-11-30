import {WebGLRenderer,SRGBColorSpace,ACESFilmicToneMapping} from 'three';

/** Lazily creates the renderer; scene orchestration does not import its implementation. */
export function createStageRenderer(canvas:HTMLCanvasElement,preserveDrawingBuffer:boolean){
  const renderer=new WebGLRenderer({canvas,alpha:false,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer});
  renderer.outputColorSpace=SRGBColorSpace;
  renderer.toneMapping=ACESFilmicToneMapping;
  renderer.autoClear=false;
  return renderer;
}
