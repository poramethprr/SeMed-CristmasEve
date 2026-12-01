"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Billboard } from "@react-three/drei";
import { Glitter } from "./Glitter";
import * as THREE from "three";
import { makeSpriteTexture } from "@/lib/sprites";
import { makeFurTexture, makeKnitTexture } from "@/lib/treeKit";
import { GiftBox, Interactive } from "./Interactive";
import { Dog } from "./Dog";
import { CABIN, OBSTACLES, POIS, pushOut, setSantaZone, type Act } from "@/lib/obstacles";
import { emitPuff } from "@/lib/fx";

// walkers keep apart so they never pass through each other
export const walkers = new Map<string, [number, number]>();
/** elf id -> time (s) until which it is running from the dog */
export const scare = new Map<string, number>();

// ---- gifts the elves set down (shown by <DroppedGifts/>) ---------------
export interface Drop {
  x: number;
  z: number;
  born: number;
  y: number;
  vy: number;
  vx: number;
  vz: number;
}
export const DROP_SLOTS = 6;
export const drops: (Drop | null)[] = Array.from({ length: DROP_SLOTS }, () => null);
let dropCursor = 0;
export function dropGift(x: number, z: number) {
  drops[dropCursor % DROP_SLOTS] = { x, z, born: performance.now() / 1000, y: 0.9, vy: 0.5, vx: 0, vz: 0 };
  dropCursor++;
}

// ---- elf brain ----------------------------------------------------------
type ActName = Act | "dance" | "wave";
interface Task {
  act: ActName;
  tx: number;
  tz: number;
  fx: number | null;
  fz: number | null;
  dur: number;
  skip?: [number, number];
  carry?: "pickup" | "place";
  /** picking up one of the gifts already set down */
  take?: number;
}
interface Brain {
  x: number;
  z: number;
  head: number;
  task: Task | null;
  phase: "go" | "act";
  t: number;
  chkT: number;
  chkD: number;
  done: boolean;
  carrying: boolean;
  last: number;
  playful: number;
  scareSeen: number;
  v: number;
  /** ragdoll-ish launch after being hit by the dog */
  knock: { t: number; vx: number; vz: number; vy: number; y: number; spin: number } | null;
}
const newBrain = (x: number, z: number, playful: number): Brain => ({ x, z, head: 0, task: null, phase: "go", t: 0, chkT: 0, chkD: 99, done: false, carrying: false, last: -1, playful, scareSeen: 0, v: 0, knock: null });
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const DUR: Record<ActName, [number, number]> = {
  admire: [3, 5], peek: [2, 3.2], chat: [3, 4.5], warm: [4, 6.5], hang: [3, 4.5], look: [3, 4.5], pet: [3, 4],
  pickup: [2, 2.4], place: [2.2, 2.6], dance: [4, 6], wave: [2.5, 3.5],
};

/** boxed in? head for open snow somewhere else, then think again */
function detour(b: Brain): Task {
  for (let k = 0; k < 16; k++) {
    const a = Math.random() * Math.PI * 2;
    const d = rand(2.5, 4.5);
    const x = b.x + Math.cos(a) * d;
    const z = b.z + Math.sin(a) * d;
    if (Math.abs(x) > 11 || z > 8 || z < -7) continue;
    const [qx, qz] = pushOut(x, z, 0.7);
    if (Math.hypot(qx - x, qz - z) < 0.01) return { act: "look", tx: x, tz: z, fx: null, fz: null, dur: 0.6 };
  }
  return { act: "look", tx: 0, tz: 5, fx: null, fz: null, dur: 0.6 };
}

function pickTask(b: Brain): Task {
  const here = (act: ActName): Task => ({ act, tx: b.x, tz: b.z, fx: null, fz: null, dur: rand(...DUR[act]) });
  if (b.carrying) {
    // set the gift down somewhere in front of the tree
    for (let k = 0; k < 14; k++) {
      const a = rand(0.15, Math.PI - 0.15);
      const rad = rand(3.5, 4.8);
      const x = Math.cos(a) * rad;
      const z = Math.sin(a) * rad;
      const [qx, qz] = pushOut(x, z, 0.9);
      if (Math.hypot(qx - x, qz - z) < 0.01) return { act: "place", tx: x, tz: z, fx: x, fz: z + 1, dur: rand(...DUR.place), carry: "place" };
    }
    return { act: "place", tx: 0, tz: 4.2, fx: 0, fz: 5, dur: 2.4, carry: "place" };
  }
  const r = Math.random();
  if (r < 0.04 + b.playful * 0.14) return here("dance");
  if (r < 0.1 + b.playful * 0.26) return here("wave");
  // tidy up: carry a gift somebody left on the snow to a new spot
  const left = drops.map((d, i) => (d ? i : -1)).filter((i) => i >= 0);
  if (left.length && Math.random() < 0.4) {
    const i = left[Math.floor(Math.random() * left.length)];
    const d = drops[i]!;
    return { act: "pickup", tx: d.x, tz: d.z + 0.7, fx: d.x, fz: d.z, dur: rand(...DUR.pickup), carry: "pickup", take: i };
  }
  if (r < 0.4) {
    const dx = b.x - CABIN.x;
    const dz = b.z - CABIN.z;
    const d = Math.hypot(dx, dz) || 1;
    const s = CABIN.r + 0.6;
    return { act: "pickup", tx: CABIN.x + (dx / d) * s, tz: CABIN.z + (dz / d) * s, fx: CABIN.x, fz: CABIN.z, dur: rand(...DUR.pickup), skip: [CABIN.x, CABIN.z], carry: "pickup" };
  }
  const total = POIS.reduce((s, p, i) => s + (i === b.last ? 0 : p.weight), 0);
  let pick = Math.random() * total;
  let idx = 0;
  for (let i = 0; i < POIS.length; i++) {
    if (i === b.last) continue;
    pick -= POIS[i].weight;
    if (pick <= 0) {
      idx = i;
      break;
    }
  }
  b.last = idx;
  const p = POIS[idx];
  let sx: number;
  let sz: number;
  if (p.stand) [sx, sz] = p.stand;
  else {
    const dx = b.x - p.x;
    const dz = b.z - p.z;
    const d = Math.hypot(dx, dz) || 1;
    sx = p.x + (dx / d) * (p.r + 0.85);
    sz = p.z + (dz / d) * (p.r + 0.85);
  }
  // never aim at a spot that is inside some other object
  [sx, sz] = pushOut(sx, sz, 0.55) as unknown as [number, number];
  return { act: p.act, tx: sx, tz: sz, fx: p.x, fz: p.z, dur: rand(...DUR[p.act]), skip: p.r > 0 ? [p.x, p.z] : undefined };
}

const SKIN = "#ffd7b5";

// ---- Elf ---------------------------------------------------------------
export type ElfMode = "walk" | "dance" | "wave";

/** the elf's floppy hat: a smooth bent cone made of overlapping segments, ending in a fur bobble */
const FUR_WHITE = "#fbfbf6";
const HAT_PTS = Array.from({ length: 7 }, (_, i) => {
  const t = i / 6;
  return { x: 0.012 + 0.3 * t * t, y: 0.12 + 0.46 * t - 0.12 * t * t, r: 0.152 * (1 - t) + 0.012 };
});
function ElfHatTip({ hat }: { hat: string }) {
  return (
    <group>
      {HAT_PTS.slice(0, -1).map((p, i) => {
        const q = HAT_PTS[i + 1];
        const dx = q.x - p.x;
        const dy = q.y - p.y;
        const len = Math.hypot(dx, dy);
        return (
          <mesh key={i} position={[(p.x + q.x) / 2, (p.y + q.y) / 2, 0]} rotation={[0, 0, -Math.atan2(dx, dy)]} castShadow>
            <cylinderGeometry args={[q.r, p.r, len * 1.04, 20]} />
            <meshStandardMaterial color={hat} roughness={0.85} />
          </mesh>
        );
      })}
      {HAT_PTS.slice(1, -1).map((p, i) => (
        <mesh key={`j${i}`} position={[p.x, p.y, 0]}>
          <sphereGeometry args={[p.r, 16, 12]} />
          <meshStandardMaterial color={hat} roughness={0.85} />
        </mesh>
      ))}
      <mesh position={[HAT_PTS[6].x + 0.01, HAT_PTS[6].y - 0.02, 0]}>
        <sphereGeometry args={[0.058, 18, 14]} />
        <meshStandardMaterial color={FUR_WHITE} roughness={1} />
      </mesh>
    </group>
  );
}

export function Elf({
  suit,
  hat,
  mode,
  center,
  phase = 0,
  gift = false,
  playful = 0,
  onTalk,
}: {
  suit: string;
  hat: string;
  mode: ElfMode;
  center: [number, number, number];
  phase?: number;
  gift?: boolean;
  playful?: number;
  onTalk: () => void;
}) {
  const mover = useRef<THREE.Group>(null);
  const fig = useRef<THREE.Group>(null);
  const armL = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);
  const id = useRef(useId());
  const brain = useRef<Brain | null>(null);
  const giftRef = useRef<THREE.Group>(null);

  useEffect(() => {
    const key = id.current;
    return () => void walkers.delete(key);
  }, []);

  useFrame(({ clock }, dt) => {
    const m = mover.current;
    const f = fig.current;
    const L = armL.current;
    const R = armR.current;
    if (!m || !f || !L || !R) return;
    const t = clock.elapsedTime + phase * 10;
    if (mode === "walk") {
      // a little life of its own: wander to places, fetch gifts, warm up, wave, dance…
      const dts = Math.min(dt, 0.05);
      const b = (brain.current ??= newBrain(center[0], center[2], playful));
      // the dog got us: bolt away from it
      const scareTs = scare.get(id.current) ?? 0;
      const scared = scareTs > performance.now() / 1000;
      if (scared && scareTs !== b.scareSeen) {
        b.scareSeen = scareTs;
        const dg = walkers.get("dog") ?? [b.x - 1, b.z];
        const away = Math.atan2(b.x - dg[0], b.z - dg[1]);
        // thrown clear of the dog, tumbling
        b.knock = { t: 0, vx: Math.sin(away) * 4.6, vz: Math.cos(away) * 4.6, vy: 3.0, y: 0, spin: Math.random() > 0.5 ? 1 : -1 };
        b.carrying = false;
        for (let k = 0; k < 10; k++) {
          const a = away + (Math.random() - 0.5) * 1.4;
          const x = Math.max(-11, Math.min(11, b.x + Math.sin(a) * 5));
          const z = Math.max(-7, Math.min(7.5, b.z + Math.cos(a) * 5));
          const [qx, qz] = pushOut(x, z, 0.7);
          if (Math.hypot(qx - x, qz - z) < 0.01 || k === 9) {
            b.task = { act: "look", tx: x, tz: z, fx: null, fz: null, dur: 0.3 };
            break;
          }
        }
        b.phase = "go";
        b.t = 0;
        b.chkT = 0;
        b.chkD = 99;
        b.done = false;
      }
      if (b.knock) {
        const k = b.knock;
        k.t += dts;
        if (k.t < 0.9) {
          const wasAir = k.y > 0;
          k.vy -= 14 * dts;
          k.y = Math.max(0, k.y + k.vy * dts);
          if (wasAir && k.y === 0) emitPuff(b.x, b.z, 9, 1.2); // thump into the snow
          const fr = k.y > 0 ? 1 : Math.exp(-dts * 5);
          k.vx *= fr;
          k.vz *= fr;
          b.x += k.vx * dts;
          b.z += k.vz * dts;
          [b.x, b.z] = pushOut(b.x, b.z, 0.3);
          f.rotation.x = -(k.t / 0.9) * Math.PI * 1.5 * k.spin;
          f.rotation.z = Math.sin(k.t * 12) * 0.5;
          L.rotation.z = -2.2 + Math.sin(k.t * 22) * 0.7;
          R.rotation.z = 2.2 - Math.sin(k.t * 22) * 0.7;
        } else if (k.t < 1.7) {
          // flat on the snow, dazed
          k.y = 0;
          f.rotation.x = -Math.PI / 2 * k.spin;
          f.position.y = 0.12;
          L.rotation.z = -1.2;
          R.rotation.z = 1.2;
        } else if (k.t < 2.1) {
          const u = (k.t - 1.7) / 0.4;
          f.rotation.x = -Math.PI / 2 * k.spin * (1 - u);
          f.position.y = 0.12 * (1 - u);
        } else {
          b.knock = null;
        }
        walkers.set(id.current, [b.x, b.z]);
        m.position.set(b.x, k.y, b.z);
        return;
      }
      if (!b.task) {
        b.task = pickTask(b);
        b.phase = "go";
        b.t = 0;
        b.chkT = 0;
        b.chkD = 99;
        b.done = false;
      }
      const task = b.task;
      b.t += dts;
      f.rotation.set(0, 0, 0);
      f.position.set(0, 0, 0);
      L.rotation.set(0, 0, 0);
      R.rotation.set(0, 0, 0);

      const turnTo = (want: number, rate: number) => {
        const d = Math.atan2(Math.sin(want - b.head), Math.cos(want - b.head));
        b.head += Math.max(-rate * dts, Math.min(rate * dts, d));
      };

      if (b.phase === "go") {
        const dx = task.tx - b.x;
        const dz = task.tz - b.z;
        const dist = Math.hypot(dx, dz) || 0.001;
        if (dist < 0.3) {
          b.phase = "act";
          b.t = 0;
        } else {
          b.chkT += dts;
          if (b.chkT > 1.6) {
            if (b.chkD - dist < 0.3) {
              // not getting anywhere → slip out to open snow, then rethink
              b.task = detour(b);
              b.phase = "go";
              b.t = 0;
              b.chkT = 0;
              b.chkD = 99;
              b.done = false;
              return;
            }
            b.chkD = dist;
            b.chkT = 0;
          }
          if (b.t > 22) b.task = null;
          const ux = dx / dist;
          const uz = dz / dist;
          let ax = 0;
          let az = 0;
          const avoid = (ox: number, oz: number, r: number) => {
            const vx = b.x - ox;
            const vz = b.z - oz;
            const d = Math.hypot(vx, vz) || 0.001;
            const reach = r + 1.2;
            if (d >= reach) return;
            const w = (reach - d) / 0.9;
            const nx = vx / d;
            const nz = vz / d;
            const side = -nz * ux + nx * uz >= 0 ? 1 : -1;
            ax += (nx * 0.9 + -nz * side) * w;
            az += (nz * 0.9 + nx * side) * w;
          };
          for (const [ox, oz, r] of OBSTACLES) {
            if (task.skip && task.skip[0] === ox && task.skip[1] === oz) continue;
            avoid(ox, oz, r);
          }
          walkers.forEach((o, k) => {
            if (k !== id.current) avoid(o[0], o[1], k === "dog" ? 0.5 : 0.35);
          });
          turnTo(Math.atan2(ux + ax, uz + az), 4.5);
          const vt = scared ? 2.2 : b.carrying ? 0.85 : 1.05;
          b.v += (vt - b.v) * Math.min(1, dts * 5); // speed builds up and eases off — no instant starts
          b.x += Math.sin(b.head) * b.v * dts;
          b.z += Math.cos(b.head) * b.v * dts;
          [b.x, b.z] = pushOut(b.x, b.z, 0.3);
          // solid bodies: nudge out of anyone we overlap
          walkers.forEach((o, k) => {
            if (k === id.current) return;
            const dx = b.x - o[0];
            const dz = b.z - o[1];
            const d = Math.hypot(dx, dz) || 0.001;
            const min = k === "dog" ? 0.85 : 0.6;
            if (d < min) {
              b.x = o[0] + (dx / d) * min;
              b.z = o[1] + (dz / d) * min;
            }
          });
          if (scared && Math.random() < dts * 7) emitPuff(b.x, b.z, 1, 0.6);
          f.rotation.x = 0.14 * (b.v / 1.05); // lean into the stride
          f.position.y = Math.abs(Math.sin(t * 9)) * 0.07;
          L.rotation.x = Math.sin(t * 9) * 0.7;
          R.rotation.x = -Math.sin(t * 9) * 0.7;
        }
      }

      if (b.phase !== "go") b.v *= Math.exp(-dts * 8);
      if (b.phase === "act") {
        const tt = b.t;
        const k = Math.min(1, tt / task.dur);
        if (task.fx !== null) turnTo(Math.atan2(task.fx - b.x, (task.fz ?? 0) - b.z), 6);
        else turnTo(0.35, 3);
        const lean = Math.sin(k * Math.PI);
        switch (task.act) {
          case "admire":
            L.rotation.z = -0.5;
            R.rotation.z = 0.5;
            f.rotation.x = -0.08;
            break;
          case "peek":
            f.rotation.x = 0.25 + Math.sin(tt * 5) * 0.05;
            L.rotation.x = R.rotation.x = -0.4;
            break;
          case "chat":
            R.rotation.z = 2.6 + Math.sin(tt * 9) * 0.45;
            f.rotation.y = Math.sin(tt * 2) * 0.15;
            break;
          case "warm":
            L.rotation.x = R.rotation.x = -1.25 + Math.sin(tt * 6) * 0.08;
            f.position.x = Math.sin(tt * 40) * 0.008;
            break;
          case "hang":
            R.rotation.z = 2.7 + Math.sin(tt * 5) * 0.2;
            L.rotation.z = -2.7 - Math.cos(tt * 5) * 0.2;
            f.position.y = Math.abs(Math.sin(tt * 4)) * 0.08;
            break;
          case "look":
            L.rotation.z = -0.3;
            f.rotation.x = -0.05;
            f.rotation.y = Math.sin(tt * 0.9) * 0.3;
            break;
          case "pet":
            R.rotation.x = -1.0 + Math.sin(tt * 5) * 0.25;
            f.rotation.x = 0.25;
            break;
          case "pickup":
          case "place":
            f.rotation.x = 0.7 * lean;
            L.rotation.x = R.rotation.x = -1.3;
            break;
          case "dance":
            f.position.y = Math.abs(Math.sin(tt * 6)) * 0.28;
            f.rotation.y = Math.sin(tt * 3) * 0.9;
            L.rotation.z = -(2.3 + Math.sin(tt * 6) * 0.5);
            R.rotation.z = 2.3 + Math.cos(tt * 6) * 0.5;
            break;
          case "wave":
            R.rotation.z = 2.6 + Math.sin(tt * 9) * 0.45;
            break;
        }
        if (!b.done && k > 0.5) {
          b.done = true;
          if (task.carry === "pickup") {
            b.carrying = true;
            if (task.take !== undefined) drops[task.take] = null;
          }
          if (task.carry === "place") {
            b.carrying = false;
            dropGift(b.x + Math.sin(b.head) * 0.55, b.z + Math.cos(b.head) * 0.55);
          }
        }
        if (tt > task.dur) b.task = null;
      }

      if (b.carrying && b.phase === "go") L.rotation.x = R.rotation.x = -1.1;
      if (scared) {
        L.rotation.set(0, 0, -2.5);
        R.rotation.set(0, 0, 2.5);
        f.position.y = Math.abs(Math.sin(t * 16)) * 0.1;
      }
      if (giftRef.current) giftRef.current.visible = b.carrying;
      walkers.set(id.current, [b.x, b.z]);
      m.position.set(b.x, 0, b.z);
      m.rotation.y = b.head;
    } else if (mode === "dance") {
      m.position.set(center[0], 0, center[2]);
      f.position.y = Math.abs(Math.sin(t * 6)) * 0.28;
      f.rotation.y = Math.sin(t * 3) * 0.9;
      L.rotation.z = -(2.3 + Math.sin(t * 6) * 0.5);
      R.rotation.z = 2.3 + Math.cos(t * 6) * 0.5;
    } else {
      m.position.set(center[0], 0, center[2]);
      m.rotation.y = 0.25;
      R.rotation.z = 2.6 + Math.sin(t * 9) * 0.45;
      L.rotation.z = -0.15;
      f.rotation.y = Math.sin(t * 1.5) * 0.1;
    }
  });

  const FUR = "#fbfbf6";
  const arm = (ref: React.RefObject<THREE.Group | null>, x: number) => (
    <group ref={ref} position={[x, 0.86, 0]}>
      <mesh position={[0, -0.15, 0]} castShadow>
        <capsuleGeometry args={[0.045, 0.22, 6, 14]} />
        <meshStandardMaterial color={suit} roughness={0.8} />
      </mesh>
      <mesh position={[0, -0.3, 0]}>
        <torusGeometry args={[0.05, 0.02, 8, 16]} />
        <meshStandardMaterial color={FUR} roughness={1} />
      </mesh>
      <mesh position={[0, -0.36, 0]} castShadow>
        <sphereGeometry args={[0.055, 18, 14]} />
        <meshStandardMaterial color={hat} roughness={0.8} />
      </mesh>
    </group>
  );

  return (
    <group ref={mover} scale={1.15}>
      <Interactive position={[0, 0, 0]} sparkle="#7dff9a" onActivate={onTalk}>
        <group ref={fig}>
          {/* candy-striped legs + curled elf shoes */}
          {[-0.085, 0.085].map((x) => (
            <group key={x} position={[x, 0, 0]}>
              {[0, 1, 2, 3].map((k) => (
                <mesh key={k} position={[0, 0.1 + k * 0.1, 0]} castShadow>
                  <cylinderGeometry args={[0.05, 0.05, 0.1, 14]} />
                  <meshStandardMaterial color={k % 2 ? "#ffffff" : "#d62828"} roughness={0.8} />
                </mesh>
              ))}
              <mesh position={[0, 0.045, 0.05]} scale={[1, 0.7, 1.7]} castShadow>
                <sphereGeometry args={[0.065, 16, 12]} />
                <meshStandardMaterial color="#3b2a1a" roughness={0.6} />
              </mesh>
              <mesh position={[0, 0.1, 0.17]} rotation={[-0.9, 0, 0]}>
                <coneGeometry args={[0.03, 0.14, 12]} />
                <meshStandardMaterial color="#3b2a1a" roughness={0.6} />
              </mesh>
              <mesh position={[0, 0.17, 0.22]}>
                <sphereGeometry args={[0.018, 10, 8]} />
                <meshStandardMaterial color="#ffd23f" metalness={0.7} roughness={0.3} />
              </mesh>
            </group>
          ))}
          {/* tunic with flared hem, fur trim, belt, collar */}
          <mesh position={[0, 0.66, 0]} castShadow>
            <cylinderGeometry args={[0.15, 0.24, 0.46, 24]} />
            <meshStandardMaterial color={suit} roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.43, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.24, 0.035, 10, 28]} />
            <meshStandardMaterial color={FUR} roughness={1} />
          </mesh>
          <mesh position={[0, 0.6, 0]}>
            <cylinderGeometry args={[0.185, 0.19, 0.06, 24]} />
            <meshStandardMaterial color="#2b1a0d" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.6, 0.185]}>
            <boxGeometry args={[0.07, 0.07, 0.02]} />
            <meshStandardMaterial color="#ffd23f" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.89, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.105, 0.035, 10, 24]} />
            <meshStandardMaterial color={FUR} roughness={1} />
          </mesh>
          {arm(armL, -0.2)}
          {arm(armR, 0.2)}
          <group ref={giftRef} visible={false} position={[0, 0.72, 0.34]} scale={0.34}>
            <mesh position={[0, 0.3, 0]}>
              <boxGeometry args={[0.7, 0.6, 0.7]} />
              <meshStandardMaterial color="#d62828" roughness={0.45} />
            </mesh>
            <mesh position={[0, 0.3, 0]}>
              <boxGeometry args={[0.14, 0.62, 0.72]} />
              <meshStandardMaterial color="#ffd166" metalness={0.3} roughness={0.35} />
            </mesh>
            <mesh position={[0, 0.3, 0]}>
              <boxGeometry args={[0.72, 0.62, 0.14]} />
              <meshStandardMaterial color="#ffd166" metalness={0.3} roughness={0.35} />
            </mesh>
          </group>
          {/* neck + head */}
          <mesh position={[0, 0.93, 0]}>
            <cylinderGeometry args={[0.05, 0.06, 0.1, 14]} />
            <meshStandardMaterial color={SKIN} roughness={0.7} />
          </mesh>
          <group position={[0, 1.07, 0]}>
            <mesh scale={[1.05, 1, 1]} castShadow>
              <sphereGeometry args={[0.16, 28, 22]} />
              <meshStandardMaterial color={SKIN} roughness={0.7} />
            </mesh>
            {/* eyes: white, pupil, glint */}
            {[-0.06, 0.06].map((x) => (
              <group key={`e${x}`} position={[x, 0.015, 0.135]}>
                <mesh scale={[1, 1.15, 0.6]}>
                  <sphereGeometry args={[0.032, 16, 12]} />
                  <meshStandardMaterial color="#ffffff" roughness={0.3} />
                </mesh>
                <mesh position={[0, 0, 0.012]}>
                  <sphereGeometry args={[0.019, 12, 10]} />
                  <meshStandardMaterial color="#1d3a2b" roughness={0.2} />
                </mesh>
                <mesh position={[0.006, 0.008, 0.026]}>
                  <sphereGeometry args={[0.006, 8, 6]} />
                  <meshBasicMaterial color="#ffffff" />
                </mesh>
                <mesh position={[0, 0.05, 0.005]} rotation={[0, 0, x > 0 ? -0.15 : 0.15]}>
                  <boxGeometry args={[0.05, 0.01, 0.01]} />
                  <meshStandardMaterial color="#8a4b1d" />
                </mesh>
              </group>
            ))}
            <mesh position={[0, -0.02, 0.155]}>
              <sphereGeometry args={[0.024, 14, 10]} />
              <meshStandardMaterial color="#ffb08a" roughness={0.6} />
            </mesh>
            {/* smile */}
            <mesh position={[0, -0.055, 0.14]} rotation={[0, 0, Math.PI]}>
              <torusGeometry args={[0.032, 0.006, 8, 16, Math.PI]} />
              <meshBasicMaterial color="#8a2d3b" />
            </mesh>
            {[-0.1, 0.1].map((x) => (
              <mesh key={`c${x}`} position={[x, -0.035, 0.115]} scale={[1, 0.7, 0.4]}>
                <sphereGeometry args={[0.032, 14, 10]} />
                <meshStandardMaterial color="#ff9eb5" roughness={0.9} transparent opacity={0.8} />
              </mesh>
            ))}
            {/* long pointy ears */}
            {[-1, 1].map((s) => (
              <mesh key={`ear${s}`} position={[s * 0.17, 0.02, 0]} rotation={[0, 0, -s * 1.25]}>
                <coneGeometry args={[0.045, 0.24, 14]} />
                <meshStandardMaterial color={SKIN} roughness={0.7} />
              </mesh>
            ))}
            {/* hair tufts under the hat */}
            {[-1, 1].map((s) => (
              <mesh key={`h${s}`} position={[s * 0.12, 0.07, 0.07]}>
                <sphereGeometry args={[0.05, 12, 10]} />
                <meshStandardMaterial color="#b8561c" roughness={1} />
              </mesh>
            ))}
            {/* floppy hat: fur band, tilted body, bobble */}
            <mesh position={[0, 0.115, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.15, 0.045, 12, 28]} />
              <meshStandardMaterial color={FUR} roughness={1} />
            </mesh>
            <ElfHatTip hat={hat} />
          </group>
          {gift && (
            <group position={[0, 0.72, 0.33]}>
              <mesh>
                <boxGeometry args={[0.28, 0.24, 0.28]} />
                <meshStandardMaterial color="#d62828" />
              </mesh>
              <mesh>
                <boxGeometry args={[0.3, 0.05, 0.3]} />
                <meshStandardMaterial color="#ffd23f" />
              </mesh>
            </group>
          )}
        </group>
      </Interactive>
    </group>
  );
}

// ---- Reindeer ----------------------------------------------------------
function Antler({ s }: { s: number }) {
  const bone = <meshStandardMaterial color="#d8c59a" roughness={0.8} />;
  return (
    <group position={[-0.03, 0.17, s * 0.09]} rotation={[s * -0.3, 0, 0.25]}>
      <mesh position={[0, 0.16, 0]} castShadow>
        <cylinderGeometry args={[0.014, 0.024, 0.34, 10]} />
        {bone}
      </mesh>
      {[0.08, 0.17, 0.27].map((y, i) => (
        <mesh key={y} position={[0.05 - i * 0.012, y + 0.04, s * 0.03]} rotation={[s * -0.55, 0, -0.9 + i * 0.1]}>
          <cylinderGeometry args={[0.008, 0.014, 0.17 - i * 0.025, 8]} />
          {bone}
        </mesh>
      ))}
      <mesh position={[0.02, 0.36, 0]} rotation={[0, 0, 0.5]}>
        <cylinderGeometry args={[0.006, 0.012, 0.14, 8]} />
        {bone}
      </mesh>
    </group>
  );
}

export function Reindeer({
  nose = false,
  gallop = false,
  phase = 0,
}: {
  nose?: boolean;
  gallop?: boolean;
  phase?: number;
}) {
  const legs = useRef<(THREE.Group | null)[]>([]);
  const head = useRef<THREE.Group>(null);
  const bob = useRef<THREE.Group>(null);
  const tail = useRef<THREE.Mesh>(null);
  const glow = useMemo(() => makeSpriteTexture("glow"), []);
  const furTex = useMemo(() => {
    const t = makeFurTexture().clone();
    t.repeat.set(2, 1);
    t.needsUpdate = true;
    return t;
  }, []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime * (gallop ? 9 : 2) + phase;
    legs.current.forEach((l, i) => {
      if (l) l.rotation.z = gallop ? Math.sin(t + (i % 2 ? Math.PI : 0) + (i > 1 ? 0.9 : 0)) * 0.75 : 0;
    });
    if (head.current) head.current.rotation.z = Math.sin(t * 0.6) * (gallop ? 0.06 : 0.16);
    if (bob.current) bob.current.position.y = gallop ? Math.sin(t * 2) * 0.12 : 0;
    if (tail.current) tail.current.rotation.z = 0.5 + Math.sin(t * 1.7) * 0.15;
  });

  const fur = (c: string) => <meshStandardMaterial color={c} map={furTex} roughness={1} />;
  return (
    <group ref={bob}>
      {/* barrel body, chest, belly, rump */}
      <mesh position={[0, 0.8, 0]} scale={[1.1, 0.56, 0.56]} castShadow>
        <sphereGeometry args={[0.5, 28, 20]} />
        {fur("#8f5f33")}
      </mesh>
      <mesh position={[0.3, 0.82, 0]} scale={[0.6, 0.6, 0.6]} castShadow>
        <sphereGeometry args={[0.45, 24, 18]} />
        {fur("#8f5f33")}
      </mesh>
      <mesh position={[-0.35, 0.8, 0]} scale={[0.6, 0.6, 0.62]} castShadow>
        <sphereGeometry args={[0.45, 24, 18]} />
        {fur("#8a5a30")}
      </mesh>
      <mesh position={[0.05, 0.66, 0]} scale={[0.95, 0.36, 0.5]}>
        <sphereGeometry args={[0.5, 24, 16]} />
        {fur("#e3cba2")}
      </mesh>
      {/* fluffy white chest */}
      <mesh position={[0.5, 0.88, 0]} scale={[0.6, 0.9, 0.75]}>
        <sphereGeometry args={[0.24, 20, 16]} />
        {fur("#f1e4c8")}
      </mesh>
      {/* tail */}
      <mesh ref={tail} position={[-0.58, 0.9, 0]} rotation={[0, 0, 0.5]} scale={[0.7, 1, 0.7]}>
        <sphereGeometry args={[0.085, 16, 12]} />
        {fur("#fff7ea")}
      </mesh>
      {/* legs with knees and hooves */}
      {[
        [0.4, 0.17],
        [0.4, -0.17],
        [-0.4, 0.17],
        [-0.4, -0.17],
      ].map(([x, z], i) => (
        <group
          key={i}
          position={[x, 0.65, z]}
          ref={(el) => {
            legs.current[i] = el;
          }}
        >
          <mesh position={[0, -0.12, 0]} castShadow>
            <cylinderGeometry args={[0.07, 0.05, 0.28, 14]} />
            {fur("#7a4f2a")}
          </mesh>
          <mesh position={[0, -0.4, 0]} castShadow>
            <cylinderGeometry args={[0.04, 0.032, 0.38, 14]} />
            {fur("#6e4a26")}
          </mesh>
          <mesh position={[0, -0.62, 0.01]} scale={[1, 0.8, 1.3]} castShadow>
            <sphereGeometry args={[0.05, 14, 10]} />
            <meshStandardMaterial color="#241710" roughness={0.5} />
          </mesh>
        </group>
      ))}
      {/* neck */}
      <mesh position={[0.52, 1.0, 0]} rotation={[0, 0, -0.8]} castShadow>
        <cylinderGeometry args={[0.1, 0.16, 0.52, 18]} />
        {fur("#8f5f33")}
      </mesh>
      <mesh position={[0.45, 0.98, 0]} rotation={[0, 0, -0.8]} scale={[1, 1, 1.05]}>
        <cylinderGeometry args={[0.085, 0.13, 0.46, 14]} />
        {fur("#f1e4c8")}
      </mesh>
      <group ref={head} position={[0.7, 1.22, 0]}>
        <mesh scale={[1.15, 1, 0.9]} castShadow>
          <sphereGeometry args={[0.17, 24, 18]} />
          {fur("#8f5f33")}
        </mesh>
        {/* muzzle */}
        <mesh position={[0.2, -0.07, 0]} scale={[1.3, 0.75, 0.8]}>
          <sphereGeometry args={[0.11, 20, 14]} />
          {fur("#cfa56c")}
        </mesh>
        <mesh position={[0.33, -0.05, 0]}>
          <sphereGeometry args={[0.06, 18, 14]} />
          {nose ? <meshBasicMaterial color={[4, 0.25, 0.25]} toneMapped={false} /> : <meshStandardMaterial color="#1c1210" roughness={0.3} />}
        </mesh>
        {nose && (
          <Billboard position={[0.33, -0.05, 0]}>
            <mesh>
              <planeGeometry args={[0.9, 0.9]} />
              <meshBasicMaterial map={glow} color={[2.5, 0.2, 0.2]} transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
            </mesh>
          </Billboard>
        )}
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh position={[0.1, 0.04, s * 0.135]} scale={[1, 1, 0.5]}>
              <sphereGeometry args={[0.03, 14, 10]} />
              <meshStandardMaterial color="#17110d" roughness={0.15} />
            </mesh>
            <mesh position={[0.118, 0.052, s * 0.15]}>
              <sphereGeometry args={[0.008, 8, 6]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
            {/* big leaf ears */}
            <mesh position={[-0.06, 0.12, s * 0.17]} rotation={[s * 1.0, 0, 0.3]} scale={[1, 1.6, 0.35]}>
              <sphereGeometry args={[0.06, 14, 10]} />
              {fur("#a37040")}
            </mesh>
            <Antler s={s} />
          </group>
        ))}
      </group>
      {/* red harness + bells */}
      <mesh position={[0.32, 0.85, 0]} rotation={[0, 0, 0.1]}>
        <torusGeometry args={[0.3, 0.022, 8, 24]} />
        <meshStandardMaterial color="#c1121f" roughness={0.5} />
      </mesh>
      <mesh position={[0.5, 0.67, 0]}>
        <sphereGeometry args={[0.04, 12, 10]} />
        <meshStandardMaterial color="#ffd23f" metalness={0.9} roughness={0.25} />
      </mesh>
    </group>
  );
}

// ---- Santa's sleigh (flies across the sky) -----------------------------
function sleighShape() {
  const s = new THREE.Shape();
  s.moveTo(-1.05, 0.22);
  s.lineTo(1.0, 0.22);
  s.bezierCurveTo(1.25, 0.22, 1.45, 0.45, 1.42, 0.8);
  s.bezierCurveTo(1.4, 1.0, 1.2, 1.05, 1.12, 0.95);
  s.bezierCurveTo(1.22, 0.9, 1.25, 0.8, 1.12, 0.68);
  s.lineTo(1.0, 0.6);
  s.lineTo(-0.85, 0.6);
  s.lineTo(-1.0, 1.1);
  s.bezierCurveTo(-1.05, 1.3, -1.32, 1.3, -1.32, 1.14);
  s.bezierCurveTo(-1.27, 1.08, -1.2, 1.0, -1.2, 0.8);
  s.lineTo(-1.2, 0.4);
  s.bezierCurveTo(-1.2, 0.28, -1.15, 0.22, -1.05, 0.22);
  return s;
}

/** Santa himself: jolly, bearded, waving — with a head that turns toward whoever is watching. Faces +x. */
export function SantaFigure() {
  const head = useRef<THREE.Group>(null);
  const wave = useRef<THREE.Group>(null);
  const belly = useRef<THREE.Group>(null);
  const fur = useMemo(() => {
    const t = makeFurTexture().clone();
    t.repeat.set(2, 2);
    t.needsUpdate = true;
    return t;
  }, []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    if (head.current) {
      head.current.rotation.y = -0.85 + Math.sin(t * 0.7) * 0.25; // looks out at the village
      head.current.rotation.z = Math.sin(t * 1.3) * 0.05;
    }
    if (wave.current) wave.current.rotation.x = -2.35 + Math.sin(t * 7) * 0.38;
    if (belly.current) belly.current.scale.set(1, 1 + Math.sin(t * 2.2) * 0.02, 1 + Math.sin(t * 2.2) * 0.03);
  });
  const red = <meshStandardMaterial color="#d3122a" roughness={0.8} />;
  const white = <meshStandardMaterial color="#fbfbf7" map={fur} roughness={1} />;
  const black = <meshStandardMaterial color="#17120f" roughness={0.45} />;
  const skin = <meshStandardMaterial color={SKIN} roughness={0.7} />;

  const arm = () => (
    <>
      <mesh position={[0, -0.2, 0]} castShadow>
        <capsuleGeometry args={[0.085, 0.24, 6, 14]} />
        {red}
      </mesh>
      <mesh position={[0, -0.42, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.085, 0.04, 10, 18]} />
        {white}
      </mesh>
      <mesh position={[0, -0.5, 0]} castShadow>
        <sphereGeometry args={[0.078, 16, 12]} />
        {black}
      </mesh>
    </>
  );

  return (
    <group position={[0.2, 0.72, 0]}>
      {/* jolly round coat */}
      <group ref={belly} position={[0, 0.34, 0]}>
        <mesh scale={[1, 1.12, 1]} castShadow>
          <sphereGeometry args={[0.4, 32, 24]} />
          {red}
        </mesh>
        <mesh position={[0.14, -0.04, 0]} scale={[1, 0.95, 1.05]} castShadow>
          <sphereGeometry args={[0.34, 28, 20]} />
          {red}
        </mesh>
        {/* white fur down the front, buttons, hem */}
        <mesh position={[0.43, -0.02, 0]} scale={[0.35, 1.55, 0.5]}>
          <sphereGeometry args={[0.2, 18, 14]} />
          {white}
        </mesh>
        {[0.15, -0.02, -0.18].map((y) => (
          <mesh key={y} position={[0.5 - Math.abs(y) * 0.1, y, 0]}>
            <sphereGeometry args={[0.03, 10, 8]} />
            {black}
          </mesh>
        ))}
        <mesh position={[0, -0.3, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.38, 0.06, 12, 32]} />
          {white}
        </mesh>
        {/* belt + gold buckle */}
        <mesh position={[0, -0.02, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 1]}>
          <torusGeometry args={[0.4, 0.05, 10, 32]} />
          {black}
        </mesh>
        <mesh position={[0.46, -0.02, 0]}>
          <boxGeometry args={[0.04, 0.14, 0.14]} />
          <meshStandardMaterial color="#ffd23f" metalness={0.9} roughness={0.25} />
        </mesh>
      </group>
      {/* boots poking out front */}
      {[-0.17, 0.17].map((z) => (
        <group key={z} position={[0.5, 0.04, z]}>
          <mesh castShadow>
            <capsuleGeometry args={[0.1, 0.22, 6, 12]} />
            {black}
          </mesh>
          <mesh position={[-0.04, 0.12, 0]}>
            <cylinderGeometry args={[0.115, 0.115, 0.06, 16]} />
            {white}
          </mesh>
        </group>
      ))}
      {/* arms: one waving at the viewer, one holding the reins */}
      <group ref={wave} position={[0.02, 0.62, 0.38]} rotation={[-2.35, 0, 0]}>
        {arm()}
      </group>
      <group position={[0.1, 0.58, -0.38]} rotation={[0.4, 0, 1.25]}>
        {arm()}
      </group>
      {/* head */}
      <group ref={head} position={[0.02, 0.92, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[0.2, 28, 22]} />
          {skin}
        </mesh>
        {[-1, 1].map((z) => (
          <group key={z}>
            <mesh position={[0.165, 0.045, z * 0.078]} scale={[0.6, 1, 1]}>
              <sphereGeometry args={[0.032, 14, 12]} />
              <meshStandardMaterial color="#ffffff" roughness={0.3} />
            </mesh>
            <mesh position={[0.185, 0.045, z * 0.078]}>
              <sphereGeometry args={[0.018, 12, 10]} />
              <meshStandardMaterial color="#1a2a44" roughness={0.2} />
            </mesh>
            <mesh position={[0.19, 0.052, z * 0.083]}>
              <sphereGeometry args={[0.006, 8, 6]} />
              <meshBasicMaterial color="#ffffff" />
            </mesh>
            {/* bushy brows */}
            <mesh position={[0.17, 0.095, z * 0.082]} rotation={[0, 0, 0]} scale={[0.5, 0.45, 1.4]}>
              <sphereGeometry args={[0.04, 12, 10]} />
              {white}
            </mesh>
            {/* little round glasses */}
            <mesh position={[0.195, 0.045, z * 0.078]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.05, 0.007, 8, 22]} />
              <meshStandardMaterial color="#ffd23f" metalness={0.9} roughness={0.25} />
            </mesh>
            <mesh position={[0.17, -0.035, z * 0.14]} scale={[0.6, 0.8, 0.8]}>
              <sphereGeometry args={[0.045, 12, 10]} />
              <meshStandardMaterial color="#f08a8a" roughness={0.9} transparent opacity={0.85} />
            </mesh>
            {/* moustache */}
            <mesh position={[0.19, -0.065, z * 0.065]} rotation={[0, 0, z * 0.2]} scale={[0.8, 0.55, 1.5]}>
              <sphereGeometry args={[0.07, 14, 12]} />
              {white}
            </mesh>
            {/* curls at the sides */}
            <mesh position={[-0.02, 0.0, z * 0.19]}>
              <sphereGeometry args={[0.07, 12, 10]} />
              {white}
            </mesh>
          </group>
        ))}
        <mesh position={[0.205, -0.005, 0]}>
          <sphereGeometry args={[0.052, 16, 12]} />
          <meshStandardMaterial color="#e8767a" roughness={0.5} />
        </mesh>
        <mesh position={[0.2, -0.105, 0]}>
          <sphereGeometry args={[0.022, 10, 8]} />
          <meshStandardMaterial color="#b3212b" roughness={0.5} />
        </mesh>
        {/* long fluffy beard */}
        {[
          [0.13, -0.13, 0, 0.13],
          [0.15, -0.2, 0.08, 0.1],
          [0.15, -0.2, -0.08, 0.1],
          [0.13, -0.28, 0, 0.13],
          [0.11, -0.37, 0.05, 0.1],
          [0.11, -0.37, -0.05, 0.1],
          [0.09, -0.46, 0, 0.11],
        ].map(([x, y, z, r], i) => (
          <mesh key={i} position={[x, y, z]} castShadow>
            <sphereGeometry args={[r, 16, 12]} />
            {white}
          </mesh>
        ))}
        {/* hat with fur band and a drooping pom-pom */}
        <mesh position={[0, 0.14, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.2, 0.055, 12, 30]} />
          {white}
        </mesh>
        <mesh position={[-0.05, 0.4, 0]} rotation={[0, 0, 0.35]} castShadow>
          <coneGeometry args={[0.21, 0.52, 28]} />
          {red}
        </mesh>
        <mesh position={[-0.2, 0.62, 0]}>
          <sphereGeometry args={[0.07, 16, 12]} />
          {white}
        </mesh>
      </group>
    </group>
  );
}

function SleighBody() {
  const body = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(sleighShape(), { depth: 0.8, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 4, curveSegments: 20 });
    g.translate(0, 0, -0.4);
    return g;
  }, []);
  const burlap = useMemo(() => {
    const t = makeKnitTexture().clone();
    t.repeat.set(3, 3);
    t.needsUpdate = true;
    return t;
  }, []);
  const gold = <meshStandardMaterial color="#ffd23f" metalness={0.9} roughness={0.22} emissive="#ffb703" emissiveIntensity={0.25} />;
  return (
    <group>
      <mesh geometry={body} castShadow>
        <meshPhysicalMaterial color="#c1121f" clearcoat={1} clearcoatRoughness={0.18} roughness={0.4} metalness={0.15} />
      </mesh>
      {/* gold rim + scroll trim on both sides */}
      {[-0.46, 0.46].map((z) => (
        <group key={z}>
          <mesh position={[0, 0.63, z]}>
            <boxGeometry args={[1.9, 0.045, 0.045]} />
            {gold}
          </mesh>
          <mesh position={[0, 0.4, z]}>
            <boxGeometry args={[2.1, 0.035, 0.035]} />
            {gold}
          </mesh>
          <mesh position={[1.12, 0.95, z]} rotation={[0, 0, 0]}>
            <torusGeometry args={[0.09, 0.025, 8, 18]} />
            {gold}
          </mesh>
        </group>
      ))}
      {/* runners with curled tips */}
      {[-0.42, 0.42].map((z) => (
        <group key={z}>
          <mesh position={[0, 0.07, z]}>
            <boxGeometry args={[2.5, 0.06, 0.07]} />
            {gold}
          </mesh>
          <mesh position={[1.35, 0.17, z]} rotation={[0, 0, 0.7]}>
            <boxGeometry args={[0.4, 0.06, 0.07]} />
            {gold}
          </mesh>
          <mesh position={[1.55, 0.38, z]}>
            <torusGeometry args={[0.07, 0.025, 8, 16]} />
            {gold}
          </mesh>
          {[-0.7, 0.2, 0.85].map((x) => (
            <mesh key={x} position={[x, 0.15, z]}>
              <boxGeometry args={[0.05, 0.18, 0.05]} />
              {gold}
            </mesh>
          ))}
        </group>
      ))}
      {/* red velvet seat cushion */}
      <mesh position={[0.2, 0.68, 0]} castShadow>
        <boxGeometry args={[1.0, 0.1, 0.62]} />
        <meshStandardMaterial color="#8d0b17" roughness={1} />
      </mesh>
      {/* sack of gifts */}
      <mesh position={[-0.7, 0.95, 0]} scale={[1, 1.2, 1]} castShadow>
        <sphereGeometry args={[0.42, 24, 18]} />
        <meshStandardMaterial color="#d3122a" map={burlap} roughness={0.9} />
      </mesh>
      <mesh position={[-0.7, 1.4, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.14, 0.04, 8, 18]} />
        <meshStandardMaterial color="#ffd23f" metalness={0.8} roughness={0.3} />
      </mesh>
      {[
        [-0.55, 1.5, 0.15, "#3a86ff", "#ffd166"],
        [-0.85, 1.45, -0.15, "#2a9d8f", "#ffffff"],
        [-0.65, 1.62, -0.02, "#ff7eb6", "#ffd166"],
      ].map(([x, y, z, c, r], i) => (
        <group key={i} position={[Number(x), Number(y), Number(z)]} rotation={[0, i, 0.15 * i]}>
          <GiftBox color={String(c)} ribbon={String(r)} s={0.42} />
        </group>
      ))}

      <SantaFigure />
    </group>
  );
}

const CYCLE = 36; // seconds between visits
const FLY = 16; // fly-by duration
const LAND = 26; // landing visit duration
const SPOT = { x: -3.4, z: 5.0, y: -0.12 }; // where the sleigh parks (reindeer team extends to +x)
const easeInOut = (u: number) => u * u * (3 - 2 * u);

export function SantaFlight({
  nonce,
  onClick,
}: {
  nonce: number;
  onClick: () => void;
}) {
  const g = useRef<THREE.Group>(null);
  const start = useRef(4); // first visit 4s after load
  const pending = useRef(false);
  const mode = useRef<"fly" | "land">("fly");
  const gifts = useRef(0);
  const [flying, setFlying] = useState(true);
  const glow = useMemo(() => makeSpriteTexture("glow"), []);

  useEffect(() => {
    if (nonce > 0) pending.current = true;
  }, [nonce]);
  useEffect(() => () => setSantaZone(false), []);

  useFrame(({ clock }) => {
    const grp = g.current;
    if (!grp) return;
    const t = clock.elapsedTime;
    if (pending.current) {
      start.current = t;
      pending.current = false;
      mode.current = Math.random() < 0.5 ? "land" : "fly";
      gifts.current = 0;
    }
    if (t - start.current > CYCLE) {
      start.current += CYCLE;
      mode.current = Math.random() < 0.5 ? "land" : "fly"; // some visits are a stop-over
      gifts.current = 0;
    }
    const dur = mode.current === "land" ? LAND : FLY;
    const p = (t - start.current) / dur;
    if (p < 0 || p > 1) {
      grp.visible = false;
      setSantaZone(false);
      return;
    }
    grp.visible = true;

    if (mode.current === "fly") {
      setSantaZone(false);
      grp.position.set(-40 + 80 * p, 7.8 + Math.sin(p * Math.PI * 3) * 0.9, -7 + Math.sin(p * Math.PI) * 2);
      grp.rotation.z = Math.cos(p * Math.PI * 3) * 0.1;
      setFlying(true);
      return;
    }

    // ---- landing visit: glide in, park on the front lawn, hand out gifts, take off again
    if (p < 0.28) {
      const u = easeInOut(p / 0.28);
      grp.position.set(-34 + (SPOT.x + 34) * u, 9.5 * (1 - u) + SPOT.y * u, -2 + (SPOT.z + 2) * u);
      grp.rotation.z = -0.28 * (1 - u);
      setSantaZone(false);
      setFlying(true);
    } else if (p < 0.72) {
      grp.position.set(SPOT.x, SPOT.y, SPOT.z);
      grp.rotation.z = 0;
      setSantaZone(true);
      setFlying(false);
      if (gifts.current === 0) {
        gifts.current = 1;
        emitPuff(SPOT.x + 1, SPOT.z, 12, 1.4);
      }
      if (gifts.current === 1 && p > 0.4) {
        gifts.current = 2;
        dropGift(SPOT.x + 0.4, SPOT.z + 1.7);
      }
      if (gifts.current === 2 && p > 0.55) {
        gifts.current = 3;
        dropGift(SPOT.x + 2.0, SPOT.z + 1.9);
      }
    } else {
      const u = (p - 0.72) / 0.28;
      const e = u * u;
      grp.position.set(SPOT.x + 52 * e, SPOT.y + 10 * Math.pow(u, 1.5), SPOT.z - 9 * e);
      grp.rotation.z = 0.3 * Math.min(1, u * 2);
      setSantaZone(false);
      setFlying(true);
      if (gifts.current === 3) {
        gifts.current = 4;
        emitPuff(SPOT.x + 1, SPOT.z, 14, 1.8); // snow whipped up by the take-off
      }
    }
  });

  return (
    <group
      ref={g}
      visible={false}
      scale={1.45}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      onPointerOver={() => (document.body.style.cursor = "pointer")}
      onPointerOut={() => (document.body.style.cursor = "")}
    >
      <SleighBody />
      {/* reins */}
      {[-0.3, 0.3].map((z) => (
        <mesh key={z} position={[2.7, 1.0, z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.012, 0.012, 3.6, 20]} />
          <meshStandardMaterial color="#ffd23f" />
        </mesh>
      ))}
      {/* the team: three pairs, Rudolph leads */}
      {[1.9, 3.2, 4.5].map((x, i) =>
        [-0.5, 0.5].map((z, k) => (
          <group key={`${i}-${k}`} position={[x, 0.2, z]} scale={0.9}>
            <Reindeer gallop={flying} nose={i === 2 && k === 0} phase={i * 1.3 + k * 0.7} />
          </group>
        )),
      )}
      <Glitter count={90} scale={[9, 2.5, 2.5]} position={[-3.5, 0.8, 0]} size={9} speed={0.5} color="#ffe27a" />
      <Billboard position={[-1.5, 0.8, 0]}>
        <mesh>
          <planeGeometry args={[7, 3]} />
          <meshBasicMaterial
            map={glow}
            color={[1, 0.8, 0.3]}
            transparent
            opacity={flying ? 0.55 : 0.3}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      </Billboard>
    </group>
  );
}

type DogMode = "idle" | "wander" | "chase";

/** The office dog: waddles about, and every so often chases an elf and nips at its heels. */
export function RoamingDog({ onActivate }: { onActivate: () => void }) {
  const mover = useRef<THREE.Group>(null);
  const speedRef = useRef(0);
  const nipRef = useRef(0);
  const chk = useRef({ t: 0, x: 7.6, z: 0.8 });
  const st = useRef({ x: 7.6, z: 0.8, head: -2.2, mode: "idle" as DogMode, t: 0, dur: 2, tx: 7.6, tz: 0.8, key: "", cool: 0, v: 0, puffT: 0 });

  useEffect(() => () => void walkers.delete("dog"), []);

  useFrame((_, dt) => {
    const m = mover.current;
    if (!m) return;
    const s = st.current;
    const dts = Math.min(dt, 0.05);
    s.t += dts;
    s.cool = Math.max(0, s.cool - dts);
    const now = performance.now() / 1000;

    if (s.mode === "idle" && s.t > s.dur) {
      const elves = [...walkers.entries()].filter(([k]) => k !== "dog");
      if (elves.length && s.cool <= 0 && Math.random() < 0.55) {
        const [key] = elves[Math.floor(Math.random() * elves.length)];
        s.mode = "chase";
        s.key = key;
      } else {
        for (let k = 0; k < 12; k++) {
          const x = (Math.random() - 0.5) * 20;
          const z = -5 + Math.random() * 11;
          const [qx, qz] = pushOut(x, z, 1.1);
          if (Math.hypot(qx - x, qz - z) < 0.01) {
            s.tx = x;
            s.tz = z;
            break;
          }
        }
        s.mode = "wander";
      }
      s.t = 0;
    }

    // boxed in? (barely moved in 1.4 s) -> give up and head somewhere else
    chk.current.t += dts;
    if (chk.current.t > 1.4) {
      const moved = Math.hypot(s.x - chk.current.x, s.z - chk.current.z);
      if (s.mode !== "idle" && moved < 0.35) {
        const a = Math.random() * Math.PI * 2;
        s.tx = Math.max(-11, Math.min(11, s.x + Math.cos(a) * 4));
        s.tz = Math.max(-6, Math.min(6.5, s.z + Math.sin(a) * 4));
        s.mode = "wander";
        s.t = 0;
        s.head += (Math.random() - 0.5) * 2.5;
      }
      chk.current = { t: 0, x: s.x, z: s.z };
    }

    let speed = 0;
    if (s.mode !== "idle") {
      let gx = s.tx;
      let gz = s.tz;
      if (s.mode === "chase") {
        const e = walkers.get(s.key);
        if (!e || s.t > 9) {
          s.mode = "idle";
          s.dur = 1.5;
          s.t = 0;
        } else {
          gx = e[0];
          gz = e[1];
        }
      }
      const dx = gx - s.x;
      const dz = gz - s.z;
      const dist = Math.hypot(dx, dz) || 0.001;
      if (s.mode === "chase" && dist < 0.95) {
        // got one! a quick lunge, the elf yelps and bolts
        scare.set(s.key, now + 2.6);
        nipRef.current = 1;
        emitPuff(gx, gz, 8, 1.3);
        s.mode = "idle";
        s.dur = 2.2;
        s.t = 0;
        s.cool = 4;
      } else if (s.mode === "wander" && dist < 0.4) {
        s.mode = "idle";
        s.dur = 2.5 + Math.random() * 4;
        s.t = 0;
      } else if (s.mode !== "idle") {
        const ux = dx / dist;
        const uz = dz / dist;
        let ax = 0;
        let az = 0;
        for (const [ox, oz, r] of OBSTACLES) {
          const vx = s.x - ox;
          const vz = s.z - oz;
          const d = Math.hypot(vx, vz) || 0.001;
          const reach = r + 1.0;
          if (d >= reach) continue;
          const w = (reach - d) / 1.0;
          const nx = vx / d;
          const nz = vz / d;
          const side = -nz * ux + nx * uz >= 0 ? 1 : -1;
          ax += (nx * 0.9 + -nz * side) * w;
          az += (nz * 0.9 + nx * side) * w;
        }
        const want = Math.atan2(ux + ax, uz + az);
        const dh = Math.atan2(Math.sin(want - s.head), Math.cos(want - s.head));
        const rate = s.mode === "chase" ? 4.5 : 2.6;
        s.head += Math.max(-rate * dts, Math.min(rate * dts, dh));
        const vt = s.mode === "chase" ? 2.3 : 0.85;
        s.v += (vt - s.v) * Math.min(1, dts * 3.5); // heavy: slow to get going
        speed = s.v;
        s.x += Math.sin(s.head) * speed * dts;
        s.z += Math.cos(s.head) * speed * dts;
        s.puffT += dts;
        if (speed > 1.4 && s.puffT > 0.16) {
          s.puffT = 0;
          emitPuff(s.x - Math.sin(s.head) * 0.5, s.z - Math.cos(s.head) * 0.5, 2, 0.7);
        }
        [s.x, s.z] = pushOut(s.x, s.z, 0.6);
        if (s.t > 14 && s.mode === "wander") {
          s.mode = "idle";
          s.dur = 1;
          s.t = 0;
        }
      }
    }
    if (speed > 1.5) {
      walkers.forEach((p, key) => {
        if (key === "dog") return;
        if (Math.hypot(p[0] - s.x, p[1] - s.z) < 0.85 && (scare.get(key) ?? 0) < now) scare.set(key, now + 3);
      });
    }
    if (s.mode === "idle") s.v *= Math.exp(-dts * 6);
    speedRef.current = speed;
    nipRef.current = Math.max(0, nipRef.current - dts * 2.2);
    walkers.set("dog", [s.x, s.z]);
    m.position.set(s.x, 0, s.z);
    // the model faces +x; heading is measured from +z
    m.rotation.y = s.head - Math.PI / 2;
  });

  return (
    <group ref={mover}>
      <Interactive position={[0, 0, 0]} sparkle="#ffd166" onActivate={onActivate}>
        <group scale={1.0}>
          <Dog speedRef={speedRef} nipRef={nipRef} />
        </group>
      </Interactive>
    </group>
  );
}
