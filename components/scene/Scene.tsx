"use client";

import { memo, useEffect, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { ChristmasTree } from "./Tree";
import { Falling, Ground, SceneProps } from "./World";
import { SantaFlight } from "./Characters";
import { AtmosphereRig, Fireworks, GroundSparkles, Lanterns, type Quality } from "./Effects";
import { getGrowth, type EventPhase } from "@/lib/eventTime";
import type {
  Atmosphere,
  GarlandMode,
  CameraPresetName,
  DbDeco,
  TopperType,
  DbTree,
  Fx,
  LightMode,
} from "@/lib/types";

const PRESETS: Record<CameraPresetName, { pos: [number, number, number]; look: [number, number, number] }> = {
  overview: { pos: [0, 4.8, 15.5], look: [0, 2.0, 0] },
  reset: { pos: [0, 4.4, 15], look: [0, 1.0, 0] },
  tree: { pos: [0, 3.6, 6], look: [0, 3, 0] },
  wishes: { pos: [-7, 2.6, 9], look: [-7, 1.5, 2.5] },
};

// ---- cinematic camera for the presentation tab ----------------------------
type V3 = [number, number, number];
interface Shot {
  pos: V3;
  look: V3;
  /** orbit around (cx,cz) instead of a fixed position */
  orbit?: { cx: number; cz: number; r: number; h: number; speed: number };
}
export const SHOTS: Shot[] = [
  { pos: [0, 5.2, 16.5], look: [0, 2.4, 0] }, // hero: the whole village
  { pos: [0, 3.6, 0], look: [0, 3.1, 0], orbit: { cx: 0, cz: 0, r: 7.5, h: 3.6, speed: 0.2 } }, // circle the tree
  { pos: [-5, 3.4, -3], look: [0.5, 6.2, -14.5] }, // the SEMed building
  { pos: [-7, 2.6, 9.5], look: [-7, 1.6, 2.5] }, // the wish stockings
  { pos: [-0.5, 2.0, 8.5], look: [-2.5, 1.0, 3.4] }, // campfire and elves
  { pos: [9.5, 2.4, 7.5], look: [7, 1.2, 0.8] }, // snowmen, dog and cabin
  { pos: [2.8, 0.9, 6.2], look: [0, 4.2, 0] }, // low and heroic up the tree
  { pos: [0, 12.5, 13.5], look: [0, 1, -3] }, // aerial
];
const tmpP = new THREE.Vector3();
const tmpL = new THREE.Vector3();
const tmpR = new THREE.Vector3();

function DirectorRig({ shot }: { shot: number }) {
  const look = useRef(new THREE.Vector3(0, 2, 0));
  useFrame(({ camera, clock }, dt) => {
    const s = SHOTS[shot % SHOTS.length];
    const t = clock.elapsedTime;
    if (s.orbit) {
      const a = t * s.orbit.speed;
      tmpP.set(s.orbit.cx + Math.sin(a) * s.orbit.r, s.orbit.h + Math.sin(t * 0.3) * 0.3, s.orbit.cz + Math.cos(a) * s.orbit.r);
    } else {
      tmpP.set(s.pos[0] + Math.sin(t * 0.2) * 0.6, s.pos[1] + Math.sin(t * 0.15) * 0.25, s.pos[2] + Math.cos(t * 0.17) * 0.6);
    }
    tmpL.set(s.look[0], s.look[1], s.look[2]);
    // keep the subject on the left, clear of the stats panel on the right
    tmpR.set(1, 0, 0).applyQuaternion(camera.quaternion);
    tmpL.addScaledVector(tmpR, 1.6);
    const k = 1 - Math.exp(-1.4 * Math.min(dt, 0.05));
    camera.position.lerp(tmpP, k);
    look.current.lerp(tmpL, k);
    camera.lookAt(look.current);
  });
  return null;
}

/** the shadow map is the costliest pass (it redraws everything that casts); the village is mostly still,
 *  so refresh it every few frames instead of every frame */
function ShadowThrottle({ every }: { every: number }) {
  const n = useRef(0);
  useFrame(({ gl }) => {
    const sm = gl.shadowMap;
    if (sm.autoUpdate) {
      sm.autoUpdate = false;
      sm.needsUpdate = true;
    }
    n.current = (n.current + 1) % every;
    if (n.current === 0) sm.needsUpdate = true;
  });
  return null;
}

function CameraRig({ preset }: { preset: { name: CameraPresetName; nonce: number } }) {
  const controls = useRef<React.ComponentRef<typeof OrbitControls>>(null);
  const goal = useRef<{ pos: THREE.Vector3; look: THREE.Vector3 } | null>(null);
  // on tall/narrow screens (phones) pull the camera back so the tree still fits
  const aspect = useThree((st) => st.size.width / st.size.height);
  const pull = aspect < 1.2 ? Math.min(1.55, 1 + (1.2 - aspect) * 0.8) : 1;

  useEffect(() => {
    const p = PRESETS[preset.name];
    const look = new THREE.Vector3(...p.look);
    const pos = new THREE.Vector3(...p.pos);
    pos.sub(look).multiplyScalar(pull).add(look);
    goal.current = { pos, look };
  }, [preset, pull]);

  useFrame(({ camera }, dt) => {
    const g = goal.current;
    const c = controls.current;
    if (!g || !c) return;
    const k = 1 - Math.exp(-4 * dt);
    camera.position.lerp(g.pos, k);
    c.target.lerp(g.look, k);
    c.update();
    if (camera.position.distanceTo(g.pos) < 0.05) goal.current = null;
  });

  return (
    <OrbitControls
      ref={controls}
      makeDefault
      enablePan={false}
      enableDamping
      dampingFactor={0.08}
      minDistance={4}
      maxDistance={34}
      maxPolarAngle={Math.PI / 2.05}
      // user input cancels a running preset animation
      onStart={() => (goal.current = null)}
    />
  );
}

export interface SceneProps {
  tree: DbTree | null;
  decos: DbDeco[];
  topper: TopperType;
  phase: EventPhase;
  atmosphere: Atmosphere;
  lightMode: LightMode;
  garland: GarlandMode;
  preset: { name: CameraPresetName; nonce: number };
  shakeNonce: number;
  fx: Fx;
  /** personal trees are always full-grown (no watering) */
  fullGrown: boolean;
  quality: Quality;
  santaNonce: number;
  onSanta: () => void;
  placing: boolean;
  selectedId: string | null;
  onTreeClick: (p: [number, number, number]) => void;
  onSelectDeco: (id: string | null) => void;
  canDragDeco: (id: string) => boolean;
  onDragMove: (id: string, p: [number, number, number]) => void;
  onPropMessage: (m: string) => void;
  onOpenWishes: () => void;
  /** presentation tab: index into SHOTS (replaces the user-controlled camera) */
  director?: number | null;
  wishes: { id: string; color: string }[];
}

// Canvas props must keep the SAME identity between renders: a fresh object/array makes R3F
// re-apply them (resize the buffer, clear the canvas) on every React update => whole-screen flashes.
const CAMERA = { position: PRESETS.overview.pos, fov: 50, near: 1, far: 130 };
const GL = { powerPreference: "high-performance" } as const;
const DPR_MID: [number, number] = [1, 1.5];
const DPR_HIGH: [number, number] = [1, 2];

function Scene(props: SceneProps) {
  const christmas = props.phase === "CHRISTMAS_DAY";
  const growth = props.tree
    ? getGrowth(props.tree)
    : 0.12;

  return (
    <Canvas
      camera={CAMERA}
      shadows={props.quality !== "low" ? "percentage" : false}
      dpr={props.quality === "high" ? DPR_HIGH : props.quality === "mid" ? DPR_MID : 1}
      gl={GL}
      onPointerMissed={() => props.onSelectDeco(null)}
    >
      <AtmosphereRig mode={props.atmosphere} quality={props.quality} />
      {props.quality !== "low" && <ShadowThrottle every={props.quality === "high" ? 2 : 3} />}
      <Ground />
      <Lanterns night={props.atmosphere !== "day"} />
      {props.quality !== "low" && <GroundSparkles />}
      {christmas && props.atmosphere !== "day" && <Fireworks />}
      <Falling count={(christmas ? 1100 : 650) * (props.quality !== "low" ? 1 : 0.5)} size={0.09} speed={christmas ? 1.1 : 0.8} />
      {christmas && <Falling count={160} size={0.16} speed={1.4} colored />}
      <ChristmasTree
        growth={christmas || props.fullGrown ? 1 : growth}
        christmas={christmas}
        decos={props.decos}
        topper={props.topper}
        lightMode={props.lightMode}
        garland={props.garland}
        shakeNonce={props.shakeNonce}
        fx={props.fx}
        placing={props.placing}
        selectedId={props.selectedId}
        onTreeClick={props.onTreeClick}
        onSelectDeco={props.onSelectDeco}
        canDragDeco={props.canDragDeco}
        onDragMove={props.onDragMove}
      />
      <SantaFlight nonce={props.santaNonce} onClick={props.onSanta} />
      <SceneProps onMessage={props.onPropMessage} onOpenWishes={props.onOpenWishes} wishes={props.wishes} />
      {props.director != null ? <DirectorRig shot={props.director} /> : <CameraRig preset={props.preset} />}
    </Canvas>
  );
}

export default memo(Scene);
