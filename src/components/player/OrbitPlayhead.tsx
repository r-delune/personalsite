import {time} from '../../lib/format';
import {sectionStarts,snapToSection} from '../../lib/section-navigation';
import { useEffect, useRef, useState } from "preact/hooks";

/** D-086 superseded in part by Plan 24: keep the seeking contract, draw a
 * bottom-edge hairline. Keyboard and screen-reader seeking use the HUD range. */
export default function FocusProgress(props: {
  id: string; storyboardUrl?: string | null; value: number; max: number;
  onWake?: () => void;
  onPreview: (t: number | null) => void; onCommit: (t: number) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const [preview, setPreview] = useState<number | null>(null);
  const [marks, setMarks] = useState<number[]>([]);
  useEffect(() => {
    let live = true;
    setMarks([]);
    fetch(props.storyboardUrl || `/data/storyboards/${props.id.replace(/[^a-zA-Z0-9_-]/g, "-")}.json`)
      .then(r => r.ok ? r.json() : null)
      .then(s => { if (live && s) setMarks(sectionStarts(s).slice(1)); })
      .catch(() => {});
    return () => { live = false; };
  }, [props.id, props.storyboardUrl]);
  const fraction = (event: PointerEvent) => {
    const bounds = box.current!.getBoundingClientRect();
    return Math.max(0, Math.min(1, (event.clientX - bounds.left) / Math.max(1, bounds.width)));
  };
  const cancel = () => { dragging.current = false; setPreview(null); props.onPreview(null); };
  return <div ref={box} class="focus-progress"
    onPointerEnter={() => props.onWake?.()}
    onPointerDown={event => {
      if (!props.max || event.button !== 0) return;
      event.currentTarget.setPointerCapture(event.pointerId);
      dragging.current = true; props.onWake?.();
      const t = fraction(event) * props.max; setPreview(t); props.onPreview(t);
    }}
    onPointerMove={event => {
      props.onWake?.(); if (!dragging.current) return;
      const t = fraction(event) * props.max; setPreview(t); props.onPreview(t);
    }}
    onPointerUp={event => { if (!dragging.current) return; const t = snapToSection(fraction(event)*props.max,props.max,marks); cancel(); props.onCommit(t); }}
    onPointerCancel={cancel} onLostPointerCapture={cancel}>
      <input class="focus-progress-input" type="range" aria-label="Playback position" aria-valuetext={`${time(props.value)} of ${time(props.max)}`} min="0" max={props.max||0} step="1" value={preview??props.value} disabled={!props.max} onFocus={()=>props.onWake?.()} onInput={event=>{const value=Number(event.currentTarget.value);setPreview(value);props.onPreview(value);}} onChange={event=>{props.onCommit(Number(event.currentTarget.value));cancel();}} />
      <span class="focus-progress-time">{time(preview??props.value)} <span>/ {time(props.max)}</span></span>
      <span class="focus-progress-track"><span class="focus-progress-fill" style={{width:`${props.max > 0 ? Math.max(0, Math.min(100, (preview ?? props.value) / props.max * 100)) : 0}%`}} /></span>
      {props.max > 0 && marks.map(at => <i key={at} class="focus-progress-mark" style={{left:`${100 * at / props.max}%`}} />)}
  </div>;
}
