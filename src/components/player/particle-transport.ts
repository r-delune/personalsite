export type TransportGlyph = 'play' | 'pause' | 'previous' | 'next';
export interface Grain { x: number; y: number; dx: number; dy: number; size: number; alpha: number }

/** Filled transport silhouettes, sampled as grains rather than solid UI icons. */
export function transportMask(kind: TransportGlyph, x: number, y: number): boolean {
  if (kind === 'play') return x >= -8 && x <= 10 && Math.abs(y) <= (10 - x) * 11 / 18;
  if (kind === 'pause') return Math.abs(y) <= 11 && ((x >= -8 && x <= -3) || (x >= 3 && x <= 8));
  if (kind === 'next') return transportMask('previous', -x, y);
  return (x >= -11 && x <= -8 && Math.abs(y) <= 10) || (x >= -6 && x <= 8 && Math.abs(y) <= (x + 6) * 10 / 14);
}
export function transportGrains(kind: TransportGlyph, count = 240): Grain[] {
  const mask: {x:number;y:number}[] = [];
  for (let y = -11; y <= 11; y += .75)
    for (let x = -11; x <= 11; x += .75)
      if (transportMask(kind, x, y)) mask.push({x,y});
  let seed = 48271;
  const random = () => { seed = seed * 16807 % 2147483647; return seed / 2147483647; };
  return Array.from({length:count}, () => {
    const p = mask[Math.floor(random() * mask.length)], angle = random() * Math.PI * 2, distance = 16 + random() * 30;
    return {x:p.x + (random()-.5)*.65,y:p.y + (random()-.5)*.65,dx:Math.cos(angle)*distance,dy:Math.sin(angle)*distance,size:.45+random()*.5,alpha:.45+random()*.5};
  });
}
