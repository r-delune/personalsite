import { approach } from "./coupling.ts";
/** One time-based filter for final continuous controls. Clocks, event ages,
 * seeds and discrete IDs remain exact; amplitudes and framing always ease.
 * Retained buffers avoid allocations after a control's first frame. */
export class VisualSmoother {
  reset(){this.scalars.clear();this.vectors.clear();}
  private scalars = new Map<string, number>();
  private vectors = new Map<string, { current: number[]; target: number[] }>();
  scalar(key: string, target: number, dt: number, tau = .35) {
    const value = approach(this.scalars.get(key) ?? target, target, dt, tau);
    this.scalars.set(key, value);
    return value;
  }
  vector(key: string, value: { toArray(array: number[]): unknown; fromArray(array: number[]): unknown }, dt: number, tau = .35) {
    let state = this.vectors.get(key);
    if (!state) {
      state = { current: [], target: [] };
      value.toArray(state.current);
      this.vectors.set(key, state);
    }
    value.toArray(state.target);
    for (let i = 0; i < state.target.length; i++) state.current[i] = approach(state.current[i], state.target[i], dt, tau);
    value.fromArray(state.current);
  }
}
