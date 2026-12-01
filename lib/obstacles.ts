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
  { x: 6.6, z: 3.4, r: 0.7, act: "hang", weight: 1.2 }, // small lit trees: they fuss with the lights
  { x: -9.2, z: 3.2, r: 0.65, act: "hang", weight: 1.2 },
  { x: 3.8, z: -4.6, r: 0.6, act: "hang", weight: 1.2 },
];

/** cabin: where gifts get picked up */
export const CABIN = { x: 9, z: -7, r: 3.6 };

/** big pines around the field: x, z, scale */
export const PINE_SPOTS: [number, number, number][] = [
  [-10, -9, 1.3], [-12.5, -13, 1.7], [11, -7, 1.2], [12.5, -14.5, 1.8], [-6.5, -9.8, 1.1],
  [13, 1, 1.5], [-13, -2, 1.5], [-12, 6, 1.1], [10, 8, 1.2], [-13.5, -10, 1.5],
];
/** boulders: x, z, scale, geometry seed */
export const ROCK_SPOTS: [number, number, number, number][] = [
  [-4.5, 7, 0.7, 0], [-3.8, 7.4, 0.4, 1], [6.5, 6.5, 0.6, 2], [7.1, 6.1, 0.35, 3], [-9, 1, 0.95, 4], [-9.8, 1.6, 0.5, 1],
  [11, -3, 0.8, 5], [3.5, -6, 0.6, 2], [-2, -8, 0.7, 3], [-11, -3, 0.55, 0],
];
const LANTERN_SPOTS: [number, number][] = [[-8, 6], [8, 6], [-10.5, -1], [10.5, -1], [-5.5, 9.5], [5.5, 9.5]];
const CANE_SPOTS: [number, number][] = [[-9.6, 4.2], [-10.9, 1.2], [-9.2, -2.4], [9.6, 4.2], [10.9, 1.2], [11.2, -3.0]];

const EXTRA: [number, number, number][] = [
  ...PINE_SPOTS.map(([x, z, k]) => [x, z, 0.45 * k + 0.25] as [number, number, number]),
  ...ROCK_SPOTS.map(([x, z, k]) => [x, z, 0.75 * k + 0.15] as [number, number, number]),
  ...LANTERN_SPOTS.map(([x, z]) => [x, z, 0.3] as [number, number, number]),
  ...CANE_SPOTS.map(([x, z]) => [x, z, 0.3] as [number, number, number]),
  [4.6, -7.4, 0.3], [-4.6, -7.4, 0.3],
  [0.5, -11, 4.6], // the SEMed plaza and building's front edge
  [CABIN.x, CABIN.z, CABIN.r],
  [-9.7, 2.5, 0.3], [-4.3, 2.5, 0.3], // mantel posts
  [-5.2, 3.8, 0.5], [-7.8, 3.6, 0.6], // gifts by the mantel
];

/** Solid things on the ground (x, z, radius) that walkers must go around. */
export const OBSTACLES: [number, number, number][] = [
  ...POIS.filter((p) => p.r > 0).map((p) => [p.x, p.z, p.r] as [number, number, number]),
  ...EXTRA,
];

// ---- Santa's landing: the sleigh and reindeer team become solid while parked
const santaZone: [number, number, number][] = [
  [-3.2, 5, 1.3], [-0.6, 5, 1.2], [1.8, 5, 1.2], [4.2, 5, 1.2], [6.4, 5, 1.2],
];
let santaParked = false;
export function setSantaZone(on: boolean) {
  if (on === santaParked) return;
  santaParked = on;
  if (on) OBSTACLES.push(...santaZone);
  else for (const z of santaZone) {
    const i = OBSTACLES.indexOf(z);
    if (i >= 0) OBSTACLES.splice(i, 1);
  }
}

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
