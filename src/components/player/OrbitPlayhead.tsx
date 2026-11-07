import { useEffect, useRef, useState } from "preact/hooks";
import { time } from "../../lib/format";

/**
 * Focus-mode playhead (D-086): a hairline orbit around the moon. Progress
 * draws clockwise from the top, a single glint marks "now", and faint ticks
 * mark the track's section hits so the next one can be seen coming.
 * The runtime publishes the moon's screen disc as --moon-x/y/r.
 * Keyboard seeking stays on the (visually quiet) range input in the HUD.
 */
export default function OrbitPlayhead(props: {
  id: string;
  storyboardUrl?:string|null;
  value: number;
  max: number;
  onPreview: (t: number | null) => void;
  onCommit: (t: number) => void;
}) {
  const { id, value, max } = props;
  const [hits, setHits] = useState<number[][]>([]);
  const [drag, setDrag] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let live = true;
    setHits([]);
    fetch(props.storyboardUrl || `/data/storyboards/${id.replace(/[^a-zA-Z0-9_-]/g, "-")}.json`)
      .then((r) => (r.ok ? r.json() : null))
      .then((s) => { if (live && s) setHits(s.hits?.length?s.hits:(s.sections??[]).slice(1).map((x:{start:number})=>[x.start,0,0,1,0,1])); })
      .catch(() => {});
    return () => { live = false; };
  }, [id,props.storyboardUrl]);
  const shown = drag ?? value;
  const f = max > 0 ? Math.max(0, Math.min(1, shown / max)) : 0;
  const R = 49;
  const at = (t: number) => {
    const a = (max > 0 ? t / max : 0) * Math.PI * 2;
    return [Math.cos(a), Math.sin(a)] as const;
  };
  const [dx, dy] = at(shown);
  const fraction = (e: PointerEvent) => {
    // The browser's complete affine transform includes SVG rotation, the
    // projected ring plane, containing blocks, zoom and scrolling.
    const matrix=box.current!.querySelector('svg')!.getScreenCTM();
    if(!matrix)return 0;
    const point=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());
    return ((Math.atan2(point.y,point.x)/(Math.PI*2))+1)%1;
  };
  const move = (e: PointerEvent) => {
    if (drag === null) return;
    const t = fraction(e) * max;
    setDrag(t); props.onPreview(t);
  };
  const end = (e: PointerEvent) => {
    if (drag === null) return;
    const t = fraction(e) * max;
    setDrag(null); props.onPreview(null); props.onCommit(t);
  };
  return (
    <div class="orbit" ref={box} aria-hidden="true">
      <svg viewBox="-50 -50 100 100">
        <circle class="orbit-track" r={R} pathLength={1} />
        <circle class="orbit-fill" r={R} pathLength={1} style={{ strokeDasharray: `${f} 1` }} />
        {max > 0 &&
          hits.map(([t, , dir, , , section]) => {
            const [cx, cy] = at(t), ahead = t - shown, near = ahead > 0 && ahead < 6;
            const len = section ? 2.6 : 1.6;
            return (
              <line
                key={t}
                class={`orbit-hit${t <= shown ? " is-past" : ""}${near ? " is-near" : ""}${dir < 0 ? " is-down" : ""}`}
                x1={cx * (R - len)} y1={cy * (R - len)} x2={cx * (R + len)} y2={cy * (R + len)}
                vector-effect="non-scaling-stroke"
              />
            );
          })}
        <circle class="orbit-dot" cx={dx * R} cy={dy * R} r={0.7} />
        <circle
          class="orbit-hitarea"
          r={R}
          vector-effect="non-scaling-stroke"
          onPointerDown={(e) => {
            if (!max) return;
            (e.currentTarget as Element).setPointerCapture(e.pointerId);
            const t = fraction(e) * max;
            setDrag(t); props.onPreview(t);
          }}
          onPointerMove={move}
          onPointerUp={end}
          onPointerCancel={() => { setDrag(null); props.onPreview(null); }}
        />
      </svg>
      {drag !== null && (
        <span class="orbit-tip micro" style={{ left: `${50 + dy * 50}%`, top: `${50 - dx * 50}%` }}>{time(drag)}</span>
      )}
    </div>
  );
}
