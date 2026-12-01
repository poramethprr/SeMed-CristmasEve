export type Act = "admire" | "peek" | "chat" | "warm" | "hang" | "pickup" | "place" | "look" | "pet";

/** Places the elves like to visit. r > 0 means it is also solid (walkers go round it). */
export interface Poi {
  x: number;
  z: number;
  r: number;
  act: Act;
  weight: number;
  /** fixed spot to stand at (otherwise: the side facing the elf) */
  stand?: [number, number];
}

export const POIS: Poi[] = [
  { x: 0, z: 0, r: 2.5, act: "admire", weight: 3 }, // tree + skirt
  { x: 1.9, z: 2.2, r: 0.6, act: "peek", weight: 1 }, // gifts by the tree
  { x: 1.2, z: 2.9, r: 0.5, act: "peek", weight: 1 },
  { x: -1.8, z: 2.5, r: 0.6, act: "peek", weight: 1 },
  { x: 0.4, z: 3.3, r: 0.45, act: "peek", weight: 1 },
  { x: -0.6, z: 3.0, r: 0.5, act: "peek", weight: 1 },
  { x: 4.6, z: 0.5, r: 0.75, act: "chat", weight: 1.5 }, // snowmen
  { x: 5.8, z: 1.4, r: 0.55, act: "chat", weight: 1 },
  { x: -3, z: 3.4, r: 0.95, act: "warm", weight: 3 }, // campfire
  { x: -7, z: 2.5, r: 0, act: "hang", weight: 2.5, stand: [-7, 3.7] }, // mantel
  { x: -8.5, z: -6, r: 3.2, act: "look", weight: 1 }, // pond
  { x: 6.5, z: -3.4, r: 1.0, act: "pet", weight: 1.5 }, // reindeer
  { x: -6, z: -4, r: 0.9, act: "pet", weight: 1.5 },
  { x: 7.6, z: 0.8, r: 0.9, act: "pet", weight: 2 }, // the office dog
  { x: 6.6, z: 3.4, r: 0.7, act: "hang", weight: 1.2 }, // small lit trees: they fuss with the lights
  { x: -9.2, z: 3.2, r: 0.65, act: "hang", weight: 1.2 },
  { x: 3.8, z: -4.6, r: 0.6, act: "hang", weight: 1.2 },
];

/** cabin: where gifts get picked up */
export const CABIN = { x: 9, z: -7, r: 3.6 };

const EXTRA: [number, number, number][] = [
  [CABIN.x, CABIN.z, CABIN.r],
  [-9.7, 2.5, 0.3], [-4.3, 2.5, 0.3], // mantel posts
  [-5.2, 3.8, 0.5], [-7.8, 3.6, 0.6], // gifts by the mantel
];

/** Solid things on the ground (x, z, radius) that walkers must go around. */
export const OBSTACLES: [number, number, number][] = [
  ...POIS.filter((p) => p.r > 0).map((p) => [p.x, p.z, p.r] as [number, number, number]),
  ...EXTRA,
];

/** push (x,z) out of every obstacle */
export function pushOut(x: number, z: number, pad: number) {
  let px = x;
  let pz = z;
  for (let pass = 0; pass < 2; pass++) {
    for (const [ox, oz, r] of OBSTACLES) {
      const dx = px - ox;
      const dz = pz - oz;
      const d = Math.hypot(dx, dz) || 0.0001;
      const min = r + pad;
      if (d < min) {
        px = ox + (dx / d) * min;
        pz = oz + (dz / d) * min;
      }
    }
  }
  return [px, pz] as const;
}
