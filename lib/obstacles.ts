/** Solid things on the ground (x, z, radius) that walkers must go around. */
export const OBSTACLES: [number, number, number][] = [
  [0, 0, 2.5], // tree + skirt
  [1.9, 2.2, 0.6], [1.2, 2.9, 0.5], [-1.8, 2.5, 0.6], [0.4, 3.3, 0.45], [-0.6, 3.0, 0.5], // gifts by the tree
  [4.6, 0.5, 0.75], [5.8, 1.4, 0.55], // snowmen
  [-3, 3.4, 0.95], // campfire
  [-7, 2.5, 3.0], // mantel
  [-5.2, 3.8, 0.5], [-7.8, 3.6, 0.6], // gifts by the mantel
  [9, -7, 3.6], [-8.5, -6, 3.2], // cabin, pond
  [6.5, -3.4, 1.0], [-6, -4, 0.9], // reindeer
  [-4.4, 5.2, 0.45], [-2.6, 5.4, 0.45], // standing elves
];

/** push (x,z) out of every obstacle (except the one the walker itself is) */
export function pushOut(x: number, z: number, pad: number, skip?: [number, number]) {
  let px = x;
  let pz = z;
  for (let pass = 0; pass < 2; pass++) {
    for (const [ox, oz, r] of OBSTACLES) {
      if (skip && skip[0] === ox && skip[1] === oz) continue;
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
