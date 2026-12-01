"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Billboard, Sparkles } from "@react-three/drei";
import { makeSpriteTexture } from "@/lib/sprites";
import * as THREE from "three";
import { Ornament, makeStarGeometry } from "./OrnamentModels";
import { makeBarkTexture, makeBoughGeometry, makeNeedleTexture } from "@/lib/treeKit";
import type { DbDeco, Fx, GarlandMode, LightMode } from "@/lib/types";

// ---- Tree profile (local units, before growth scaling) -----------------
const MAX_TIERS = 7;
const TIER_H = 1.3;
const tierY = (i: number) => 0.9 + i * 0.62;
const tierR = (i: number) => 1.5 - i * 0.2;
export const topYFor = (tiers: number) => tierY(tiers - 1) + TIER_H;

function surfaceRadius(y: number, tiers: number) {
  let r = 0;
  for (let i = 0; i < tiers; i++) {
    const t = (y - tierY(i)) / TIER_H;
    if (t >= 0 && t <= 1) r = Math.max(r, tierR(i) * (1 - t));
  }
  return r;
}

// ---- Fairy lights ------------------------------------------------------
const BULBS = 56;
function FairyLights({ tiers, mode }: { tiers: number; mode: LightMode }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const color = useMemo(() => new THREE.Color(), []);
  const positions = useMemo(() => {
    const top = topYFor(tiers) - 0.25;
    const out: THREE.Vector3[] = [];
    for (let i = 0; i < BULBS; i++) {
      const y = 1.0 + (i / BULBS) * (top - 1.0);
      const r = surfaceRadius(y, tiers) * 1.17 + 0.03;
      const a = i * 0.95;
      out.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r));
    }
    return out;
  }, [tiers]);

  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const mat = new THREE.Matrix4();
    positions.forEach((p, i) => m.setMatrixAt(i, mat.setPosition(p)));
    m.instanceMatrix.needsUpdate = true;
  }, [positions]);

  useFrame(({ clock }) => {
    const m = ref.current;
    if (!m) return;
    m.visible = mode !== "off";
    if (mode === "off") return;
    const t = clock.elapsedTime;
    for (let i = 0; i < BULBS; i++) {
      if (mode === "warm") {
        color.set("#ffd27a").multiplyScalar(0.85 + Math.sin(t * 2 + i) * 0.15);
      } else if (mode === "blink") {
        const on = Math.floor(t * 1.6 + (i % 3)) % 3 === 0;
        color.set(on ? "#fff4c2" : "#4a3a18");
      } else {
        color.setHSL((t * 0.15 + i / BULBS) % 1, 0.9, 0.6);
      }
      color.multiplyScalar(2.6);
      m.setColorAt(i, color);
    }
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, BULBS]}>
      <sphereGeometry args={[0.05, 10, 8]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  );
}

// ---- Garland (spiral of tinsel) ----------------------------------------
const GARLAND_STYLE: Record<Exclude<GarlandMode, "off">, { color: string; metalness: number; roughness: number; emissive: string }> = {
  gold: { color: "#e9b824", metalness: 0.9, roughness: 0.25, emissive: "#6b4a00" },
  silver: { color: "#e6ebf2", metalness: 0.95, roughness: 0.22, emissive: "#3a4350" },
  red: { color: "#c1121f", metalness: 0.2, roughness: 0.55, emissive: "#3a0508" },
};
function Garland({ tiers, mode }: { tiers: number; mode: Exclude<GarlandMode, "off"> }) {
  const geo = useMemo(() => {
    const top = topYFor(tiers) - 0.45;
    const pts: THREE.Vector3[] = [];
    const N = 150;
    for (let k = 0; k <= N; k++) {
      const y = 1.05 + (k / N) * (top - 1.05);
      const r = surfaceRadius(y, tiers) * 1.2 + 0.05;
      const a = k * 0.29;
      pts.push(new THREE.Vector3(Math.cos(a) * r, y - Math.sin(a * 0.5) * 0.05, Math.sin(a) * r));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 420, 0.04, 6, false);
  }, [tiers]);
  const s = GARLAND_STYLE[mode];
  return (
    <mesh geometry={geo} castShadow>
      <meshStandardMaterial color={s.color} metalness={s.metalness} roughness={s.roughness} emissive={s.emissive} emissiveIntensity={0.4} />
    </mesh>
  );
}

// ---- Tree --------------------------------------------------------------
export interface TreeProps {
  growth: number; // 0..1
  christmas: boolean;
  decos: DbDeco[];
  lightMode: LightMode;
  garland: GarlandMode;
  shakeNonce: number;
  fx: Fx;
  placing: boolean; // a tool is armed or an ornament is being moved
  selectedId: string | null;
  onTreeClick: (localPoint: [number, number, number]) => void;
  onSelectDeco: (id: string) => void;
  canDragDeco: (id: string) => boolean;
  onDragMove: (id: string, localPoint: [number, number, number]) => void;
}

export function ChristmasTree({
  growth,
  christmas,
  decos,
  lightMode,
  garland,
  shakeNonce,
  fx,
  placing,
  selectedId,
  onTreeClick,
  onSelectDeco,
  canDragDeco,
  onDragMove,
}: TreeProps) {
  const group = useRef<THREE.Group>(null);
  const shakeSparks = useRef<THREE.Group>(null);
  const waterSparks = useRef<THREE.Group>(null);
  const feedSparks = useRef<THREE.Group>(null);
  const starRef = useRef<THREE.Mesh>(null);
  const shakeT = useRef(0);
  const fxT = useRef(0);

  const tiers = growth >= 1 ? MAX_TIERS : Math.min(6, Math.max(3, 3 + Math.floor(growth * 4.99)));
  const topY = topYFor(tiers);
  const scale = 0.45 + 0.55 * growth;
  const halo = useMemo(() => makeSpriteTexture("glow"), []);
  const bigStar = useMemo(() => makeStarGeometry(0.42, 0.18, 0.12), []);
  const boughs = useMemo(
    () => Array.from({ length: MAX_TIERS }, (_, i) => makeBoughGeometry(tierR(i), TIER_H, i * 1.7 + 1, 9 + (i % 3))),
    [],
  );
  const needle = useMemo(() => {
    const tx = makeNeedleTexture();
    tx.repeat.set(5, 2);
    return tx;
  }, []);
  const bark = useMemo(() => {
    const tx = makeBarkTexture();
    tx.repeat.set(2, 3);
    return tx;
  }, []);

  useEffect(() => {
    if (shakeNonce > 0) shakeT.current = 1;
  }, [shakeNonce]);
  useEffect(() => {
    if (fx.nonce > 0) fxT.current = 1;
  }, [fx.nonce]);

  useFrame(({ clock }, dt) => {
    const g = group.current;
    if (!g) return;
    g.scale.setScalar(THREE.MathUtils.damp(g.scale.x, scale, 2.5, dt));
    shakeT.current = Math.max(0, shakeT.current - dt * 0.7);
    fxT.current = Math.max(0, fxT.current - dt * 0.6);
    const s = shakeT.current;
    g.rotation.z = Math.sin(clock.elapsedTime * 30) * 0.07 * s * s;
    g.rotation.x = Math.cos(clock.elapsedTime * 26) * 0.04 * s * s;
    if (shakeSparks.current) shakeSparks.current.visible = s > 0.05;
    if (waterSparks.current)
      waterSparks.current.visible = fxT.current > 0.05 && fx.kind === "water";
    if (feedSparks.current)
      feedSparks.current.visible = fxT.current > 0.05 && fx.kind === "fertilize";
    if (starRef.current) {
      const p = 1 + Math.sin(clock.elapsedTime * 3) * 0.08;
      starRef.current.scale.setScalar(p);
      starRef.current.rotation.y += dt * 0.8;
    }
  });

  const getState = useThree((s) => s.get);
  const setOrbit = (on: boolean) => {
    const c = getState().controls as unknown as { enabled: boolean } | null;
    if (c) c.enabled = on;
  };
  const dragId = useRef<string | null>(null);

  // release the drag wherever the pointer is let go
  useEffect(() => {
    const end = () => {
      if (!dragId.current) return;
      dragId.current = null;
      document.body.style.cursor = "";
      const c = getState().controls as unknown as { enabled: boolean } | null;
      if (c) c.enabled = true;
    };
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
    return () => {
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
    };
  }, [getState]);

  const surfacePoint = (e: ThreeEvent<PointerEvent | MouseEvent>): [number, number, number] | null => {
    if (!group.current) return null;
    const p = group.current.worldToLocal(e.point.clone());
    // nudge slightly outward so the ornament sits on the needles
    p.x *= 1.04;
    p.z *= 1.04;
    return [p.x, p.y, p.z];
  };

  const grab = (id: string) => {
    if (!canDragDeco(id)) return;
    dragId.current = id;
    lastLocal.current = null;
    onSurface.current = false;
    document.body.style.cursor = "grabbing";
    setOrbit(false); // stop the camera orbiting while dragging
  };

  const lastLocal = useRef<THREE.Vector3 | null>(null);
  const onSurface = useRef(false);
  const handleMove = (e: ThreeEvent<PointerEvent>) => {
    if (!dragId.current) return;
    const p = surfacePoint(e);
    if (p) {
      onSurface.current = true;
      lastLocal.current = new THREE.Vector3(...p);
      onDragMove(dragId.current, p);
    }
  };

  // off the foliage the ornament floats freely on a plane facing the camera
  useEffect(() => {
    const move = (ev: PointerEvent) => {
      if (!dragId.current || !group.current) return;
      if (onSurface.current) {
        onSurface.current = false;
        return;
      }
      const { camera, gl, raycaster } = getState();
      const rect = gl.domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2(((ev.clientX - rect.left) / rect.width) * 2 - 1, -((ev.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      const anchor = group.current.localToWorld((lastLocal.current ?? new THREE.Vector3(0, 2, 1.5)).clone());
      const normal = camera.getWorldDirection(new THREE.Vector3());
      const hit = new THREE.Vector3();
      if (!raycaster.ray.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(normal, anchor), hit)) return;
      const l = group.current.worldToLocal(hit);
      l.y = Math.min(7, Math.max(0.3, l.y));
      const r = Math.hypot(l.x, l.z);
      if (r > 5) {
        l.x *= 5 / r;
        l.z *= 5 / r;
      }
      lastLocal.current = l.clone();
      onDragMove(dragId.current, [l.x, l.y, l.z]);
    };
    window.addEventListener("pointermove", move);
    return () => window.removeEventListener("pointermove", move);
  }, [getState, onDragMove]);

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (!placing) return;
    e.stopPropagation();
    const p = surfacePoint(e);
    if (p) onTreeClick(p);
  };

  return (
    <group ref={group} scale={0.45}>
      {/* tree skirt */}
      <mesh position={[0, 0.05, 0]} receiveShadow>
        <cylinderGeometry args={[2.1, 2.15, 0.1, 44]} />
        <meshStandardMaterial color="#a31621" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.1, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.1, 0.06, 8, 56]} />
        <meshStandardMaterial color="#ffffff" roughness={0.95} />
      </mesh>
      <mesh position={[0, 0.11, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.2, 0.04, 6, 44]} />
        <meshStandardMaterial color="#ffd23f" metalness={0.6} roughness={0.4} />
      </mesh>

      {/* trunk with bark */}
      <mesh position={[0, 0.6, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.32, 1.2, 14]} />
        <meshStandardMaterial map={bark} roughness={1} />
      </mesh>
      <mesh position={[0, 0.12, 0]}>
        <cylinderGeometry args={[0.34, 0.5, 0.24, 14]} />
        <meshStandardMaterial map={bark} roughness={1} />
      </mesh>

      {/* drooping fir boughs: needle texture, scalloped tips, snow dusting */}
      {Array.from({ length: tiers }, (_, i) => (
        <group key={i} rotation={[0, i * 0.5, 0]}>
          <mesh position={[0, tierY(i) + TIER_H / 2, 0]} raycast={() => null}>
            <coneGeometry args={[tierR(i) * 0.8, TIER_H * 0.98, 22]} />
            <meshStandardMaterial color="#082b1b" roughness={1} />
          </mesh>
          <mesh
            geometry={boughs[i]}
            castShadow
            receiveShadow
            position={[0, tierY(i) + TIER_H / 2, 0]}
            onClick={handleClick}
            onPointerMove={handleMove}
            onPointerOver={() => placing && (document.body.style.cursor = "crosshair")}
            onPointerOut={() => (document.body.style.cursor = "")}
          >
            <meshStandardMaterial map={needle} vertexColors roughness={0.88} />
          </mesh>
        </group>
      ))}

      {garland !== "off" && <Garland tiers={tiers} mode={garland} />}

      <FairyLights tiers={tiers} mode={lightMode} />

      {decos
        .filter((d) => d.pos_y < topY)
        .map((d) => (
          <Ornament
            key={d.id}
            deco={d}
            selected={d.id === selectedId}
            onSelect={onSelectDeco}
            onGrab={grab}
          />
        ))}

      {/* golden star — Christmas Day only */}
      {christmas && (
        <group position={[0, topY + 0.3, 0]}>
          <mesh ref={starRef} geometry={bigStar}>
            <meshStandardMaterial
              color="#ffd23f"
              emissive="#ffb703"
              emissiveIntensity={3.2}
              metalness={0.5}
              roughness={0.25}
            />
          </mesh>
          <pointLight color="#ffd23f" intensity={8} distance={8} />
          <Billboard>
            <mesh>
              <planeGeometry args={[2.2, 2.2]} />
              <meshBasicMaterial
                map={halo}
                color={[2, 1.5, 0.4]}
                transparent
                blending={THREE.AdditiveBlending}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
          </Billboard>
          <Sparkles count={25} scale={1.8} size={6} speed={0.6} color="#ffe27a" />
        </group>
      )}

      {/* effects */}
      <group ref={shakeSparks} visible={false} position={[0, 3, 0]}>
        <Sparkles count={70} scale={[3.2, 5, 3.2]} size={7} speed={2.5} color="#ffffff" />
      </group>
      <group ref={waterSparks} visible={false} position={[0, 2.5, 0]}>
        <Sparkles count={50} scale={[3, 5, 3]} size={6} speed={2} color="#6fc3ff" />
      </group>
      <group ref={feedSparks} visible={false} position={[0, 2.5, 0]}>
        <Sparkles count={50} scale={[3, 5, 3]} size={6} speed={1.2} color="#b6ff6a" />
      </group>
    </group>
  );
}
