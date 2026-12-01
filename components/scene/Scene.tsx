"use client";

import { memo, useEffect, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { ChristmasTree } from "./Tree";
import { Falling, Ground, SceneProps } from "./World";
import { SantaFlight } from "./Characters";
import { AtmosphereRig, Fireworks, GroundSparkles, Lanterns, type Quality } from "./Effects";
import { Bloom, EffectComposer, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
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
  overview: { pos: [0, 4.4, 15], look: [0, 1.0, 0] },
  reset: { pos: [0, 4.4, 15], look: [0, 1.0, 0] },
  tree: { pos: [0, 3.6, 6], look: [0, 3, 0] },
  wishes: { pos: [-7, 2.6, 9], look: [-7, 1.5, 2.5] },
};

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
  wishes: { id: string; color: string }[];
}

// Canvas props must keep the SAME identity between renders: a fresh object/array makes R3F
// re-apply them (resize the buffer, clear the canvas) on every React update => whole-screen flashes.
const CAMERA = { position: PRESETS.overview.pos, fov: 50, near: 0.4, far: 160 };
const GL = { powerPreference: "high-performance" } as const;
const DPR_HIGH: [number, number] = [1, 1.5];

/** Memoised on its own: re-building the effect chain on a React re-render blanks/flashes the frame. */
const Post = memo(function Post({ day }: { day: boolean }) {
  return (
    <EffectComposer multisampling={2}>
      <Bloom intensity={day ? 0.2 : 1.0} luminanceThreshold={day ? 1.05 : 0.85} luminanceSmoothing={0.3} mipmapBlur radius={0.75} />
      <Vignette offset={0.28} darkness={0.65} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
});

function Scene(props: SceneProps) {
  const christmas = props.phase === "CHRISTMAS_DAY";
  const growth = props.tree
    ? getGrowth(props.tree.water_count, props.tree.fertilizer_count)
    : 0.12;

  return (
    <Canvas
      camera={CAMERA}
      shadows={props.quality === "high" ? "percentage" : false}
      dpr={props.quality === "high" ? DPR_HIGH : 1}
      gl={GL}
      onPointerMissed={() => props.onSelectDeco(null)}
    >
      <AtmosphereRig mode={props.atmosphere} quality={props.quality} />
      <Ground />
      <Lanterns night={props.atmosphere !== "day"} />
      {props.quality === "high" && <GroundSparkles />}
      {christmas && props.atmosphere !== "day" && <Fireworks />}
      <Falling count={(christmas ? 1100 : 650) * (props.quality === "high" ? 1 : 0.5)} size={0.09} speed={christmas ? 1.1 : 0.8} />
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
      <CameraRig preset={props.preset} />
      {props.quality === "high" && <Post day={props.atmosphere === "day"} />}
    </Canvas>
  );
}

export default memo(Scene);
