/** Tiny shared effects bus: characters emit snow puffs, <SnowPuffs/> draws them. */
export interface Puff {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  age: number;
  life: number;
  s: number;
}

export const puffs: Puff[] = [];
const MAX = 60;

export function emitPuff(x: number, z: number, n = 6, power = 1) {
  for (let i = 0; i < n; i++) {
    if (puffs.length >= MAX) puffs.shift();
    const a = Math.random() * Math.PI * 2;
    const sp = (0.4 + Math.random() * 0.9) * power;
    puffs.push({
      x: x + Math.cos(a) * 0.1,
      y: 0.12,
      z: z + Math.sin(a) * 0.1,
      vx: Math.cos(a) * sp,
      vy: (0.5 + Math.random() * 0.9) * power,
      vz: Math.sin(a) * sp,
      age: 0,
      life: 0.7 + Math.random() * 0.5,
      s: 0.16 + Math.random() * 0.18,
    });
  }
}
