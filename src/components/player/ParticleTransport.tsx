import { useState } from 'preact/hooks';
import { wakeHud } from '../../lib/ui-mode';

type State = { active: boolean; awake: boolean; playing: boolean; tracks: boolean };

// Brian (1 Dec): plain and minimal. Thin line icons, no grains, fading away while he watches.
const Icon = ({ kind }: { kind: 'previous' | 'next' | 'play' | 'pause' }) => (
  <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round">
    {kind === 'play' && <path d="M8 5.5v13l10-6.5z" />}
    {kind === 'pause' && <><path d="M9 5.5v13" /><path d="M15 5.5v13" /></>}
    {kind === 'previous' && <><path d="M6.5 5.5v13" /><path d="M18 5.5v13l-9-6.5z" /></>}
    {kind === 'next' && <><path d="M17.5 5.5v13" /><path d="M6 5.5v13l9-6.5z" /></>}
  </svg>
);

/** The visuals transport: real buttons with thin line icons. */
export default function ParticleTransport(props: State & { toggle:()=>void; previous:()=>void; next:()=>void }) {
  const [focused, setFocused] = useState(false);
  const visible = props.active && (props.awake || !props.playing || focused);
  return <div class="play-hud-controls particle-transport line-transport" data-awake={visible}
    onFocusIn={() => { setFocused(true); wakeHud(); }}
    onFocusOut={e => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setFocused(false); }}>
    {props.tracks ? <button type="button" class="grain-button" aria-label="Previous track" onClick={e => { wakeHud(); props.previous(); if (e.detail) e.currentTarget.blur(); }}><Icon kind="previous" /></button> : <span />}
    <button type="button" class="grain-button grain-main" aria-label={props.playing ? 'Pause' : 'Play'} onClick={e => { wakeHud(); props.toggle(); if (e.detail) e.currentTarget.blur(); }}>
      <Icon kind={props.playing ? 'pause' : 'play'} />
    </button>
    {props.tracks ? <button type="button" class="grain-button" aria-label="Next track" onClick={e => { wakeHud(); props.next(); if (e.detail) e.currentTarget.blur(); }}><Icon kind="next" /></button> : <span />}
  </div>;
}
