"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Line } from "@react-three/drei";
import { Glitter } from "./Glitter";
import * as THREE from "three";
import { makeCandyTexture } from "@/lib/sprites";
import { makeBoughGeometry, makeNeedleTexture } from "@/lib/treeKit";

// ---- Log cabin with smoking chimney ------------------------------------
const PUFFS = 6;
export function Cabin({ onActivate }: { onActivate: () => void }) {
  const puffs = useRef<(THREE.Mesh | null)[]>([]);
  const gable = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-1.35, 0);
    s.lineTo(1.35, 0);
    s.lineTo(0, 0.95);
    s.closePath();
    return new THREE.ShapeGeometry(s);
  }, []);

  useFrame(({ clock }) => {
    puffs.current.forEach((m, i) => {
      if (!m) return;
      const t = (clock.elapsedTime * 0.22 + i / PUFFS) % 1;
      m.position.set(-0.9 + t * 1.0 + Math.sin(i * 2.3 + t * 4) * 0.1, 3.9 + t * 2.6, -0.4);
      m.scale.setScalar(0.12 + t * 0.4);
      (m.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.4;
    });
  });

  const glowWin = new THREE.Color("#ffb347").multiplyScalar(3.2);
  return (
    <group
      onClick={(e) => {
        e.stopPropagation();
        onActivate();
      }}
      onPointerOver={() => (document.body.style.cursor = "pointer")}
      onPointerOut={() => (document.body.style.cursor = "")}
    >
      {/* walls + log lines */}
      <mesh position={[0, 1, 0]} castShadow receiveShadow>
        <boxGeometry args={[3.2, 2, 2.6]} />
        <meshStandardMaterial color="#8b5e3c" />
      </mesh>
      {[0.35, 0.75, 1.15, 1.55, 1.9].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <boxGeometry args={[3.26, 0.07, 2.66]} />
          <meshStandardMaterial color="#6b4423" />
        </mesh>
      ))}
      {/* gable ends */}
      {[1.6, -1.6].map((x) => (
        <mesh key={x} geometry={gable} position={[x, 2, 0]} rotation={[0, x > 0 ? Math.PI / 2 : -Math.PI / 2, 0]} scale={[0.96, 1, 1]}>
          <meshStandardMaterial color="#7a5232" side={THREE.DoubleSide} />
        </mesh>
      ))}
      {/* snowy roof */}
      {[1, -1].map((s) => (
        <group key={s}>
          <mesh position={[0, 2.62, s * 0.78]} rotation={[s * 0.62, 0, 0]} castShadow>
            <boxGeometry args={[3.9, 0.16, 1.95]} />
            <meshStandardMaterial color="#6e2b2b" />
          </mesh>
          <mesh position={[0, 2.74, s * 0.78]} rotation={[s * 0.62, 0, 0]}>
            <boxGeometry args={[3.95, 0.16, 1.97]} />
            <meshStandardMaterial color="#f4f9ff" roughness={1} />
          </mesh>
        </group>
      ))}
      {/* chimney */}
      <mesh position={[-0.9, 3.1, -0.4]} castShadow>
        <boxGeometry args={[0.5, 1.4, 0.5]} />
        <meshStandardMaterial color="#7d7f86" />
      </mesh>
      <mesh position={[-0.9, 3.85, -0.4]}>
        <boxGeometry args={[0.6, 0.14, 0.6]} />
        <meshStandardMaterial color="#f4f9ff" />
      </mesh>
      {Array.from({ length: PUFFS }, (_, i) => (
        <mesh
          key={i}
          ref={(el) => {
            puffs.current[i] = el;
          }}
        >
          <sphereGeometry args={[1, 22, 16]} />
          <meshBasicMaterial color="#e9eef7" transparent opacity={0.5} depthWrite={false} fog={false} />
        </mesh>
      ))}
      {/* door + wreath */}
      <mesh position={[0.7, 0.65, 1.32]}>
        <boxGeometry args={[0.75, 1.3, 0.08]} />
        <meshStandardMaterial color="#4b2e17" />
      </mesh>
      <mesh position={[0.7, 1.05, 1.39]}>
        <torusGeometry args={[0.2, 0.06, 6, 14]} />
        <meshStandardMaterial color="#1f7a4d" />
      </mesh>
      <mesh position={[0.7, 0.85, 1.4]}>
        <sphereGeometry args={[0.07, 22, 16]} />
        <meshStandardMaterial color="#d62828" />
      </mesh>
      {/* glowing windows */}
      {[-0.85, 1.35].map((x, i) => (
        <group key={x} position={[i === 0 ? x : -1.2, 1.15, 1.31]}>
          {i === 1 ? null : (
            <>
              <mesh position={[0, 0, -0.01]}>
                <boxGeometry args={[0.95, 0.85, 0.05]} />
                <meshStandardMaterial color="#f4f9ff" />
              </mesh>
              <mesh>
                <planeGeometry args={[0.8, 0.7]} />
                <meshBasicMaterial color={glowWin} toneMapped={false} />
              </mesh>
              <mesh position={[0, 0, 0.01]}>
                <boxGeometry args={[0.04, 0.7, 0.02]} />
                <meshStandardMaterial color="#5a3a1e" />
              </mesh>
              <mesh position={[0, 0, 0.01]}>
                <boxGeometry args={[0.8, 0.04, 0.02]} />
                <meshStandardMaterial color="#5a3a1e" />
              </mesh>
            </>
          )}
        </group>
      ))}
      {/* side window glow */}
      <mesh position={[1.61, 1.1, 0]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[0.9, 0.7]} />
        <meshBasicMaterial color={glowWin} toneMapped={false} />
      </mesh>
      {/* eave fairy lights */}
      {Array.from({ length: 11 }, (_, i) => (
        <mesh key={i} position={[-1.8 + i * 0.36, 2.02, 1.52]}>
          <sphereGeometry args={[0.05, 10, 8]} />
          <meshBasicMaterial
            color={["#ff4d4d", "#ffd84d", "#4dd2ff", "#7dff6b", "#ff7ee0"][i % 5]}
            toneMapped={false}
          />
        </mesh>
      ))}
      {/* warm spill light on the snow */}
      <pointLight position={[0.5, 1.2, 2.6]} color="#ffb060" intensity={9} distance={7} />
    </group>
  );
}

// ---- Frozen pond -------------------------------------------------------
export function Pond() {
  return (
    <group>
      <mesh position={[0, 0.04, 0]} receiveShadow>
        <cylinderGeometry args={[2.6, 2.6, 0.06, 28]} />
        <meshStandardMaterial color="#8fd0f5" metalness={0.35} roughness={0.12} emissive="#2a6fa8" emissiveIntensity={0.25} />
      </mesh>
      <mesh position={[0, 0.1, 0]} scale={[1, 0.4, 1]}>
        <torusGeometry args={[2.65, 0.3, 8, 28]} />
        <meshStandardMaterial color="#f4f9ff" roughness={1} />
      </mesh>
      <Glitter count={26} scale={[4.5, 0.6, 4.5]} position={[0, 0.3, 0]} size={4} speed={0.3} color="#bfe8ff" />
    </group>
  );
}

// ---- Candy-cane fence --------------------------------------------------
const CANES: [number, number, number][] = [
  [-9.6, 4.2, 0.4], [-10.9, 1.2, 0.2], [-9.2, -2.4, 0.1], [9.6, 4.2, -0.4],
  [10.9, 1.2, -0.2], [11.2, -3.0, -0.1], [-4.6, -7.4, 0], [4.6, -7.4, 0],
];
export function CandyCanes() {
  const tex = useMemo(() => makeCandyTexture(), []);
  return (
    <group>
      {CANES.map(([x, z, r], i) => (
        <group key={i} position={[x, 0, z]} rotation={[0, r, 0]} scale={0.85}>
          <mesh position={[0, 0.65, 0]}>
            <cylinderGeometry args={[0.07, 0.07, 1.3, 20]} />
            <meshStandardMaterial map={tex} />
          </mesh>
          <mesh position={[0.2, 1.3, 0]}>
            <torusGeometry args={[0.2, 0.07, 8, 14, Math.PI]} />
            <meshStandardMaterial map={tex} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// ---- Twinkling string lights between lanterns --------------------------
const LINKS: [[number, number], [number, number]][] = [
  [[-8, 6], [-5.5, 9.5]],
  [[8, 6], [5.5, 9.5]],
  [[-10.5, -1], [-8, 6]],
  [[10.5, -1], [8, 6]],
];
const PER_LINK = 14;
const PALETTE = ["#ff4d4d", "#ffd84d", "#4dd2ff", "#7dff6b", "#ff7ee0"];

export function StringLights() {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const color = useMemo(() => new THREE.Color(), []);
  const { points, curves } = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const cur: THREE.Vector3[][] = [];
    LINKS.forEach(([a, b]) => {
      const line: THREE.Vector3[] = [];
      for (let k = 0; k <= 24; k++) {
        const s = k / 24;
        line.push(
          new THREE.Vector3(
            a[0] + (b[0] - a[0]) * s,
            1.95 - 0.7 * 4 * s * (1 - s),
            a[1] + (b[1] - a[1]) * s,
          ),
        );
      }
      cur.push(line);
      for (let k = 1; k <= PER_LINK; k++) {
        const s = k / (PER_LINK + 1);
        pts.push(
          new THREE.Vector3(
            a[0] + (b[0] - a[0]) * s,
            1.95 - 0.7 * 4 * s * (1 - s) - 0.05,
            a[1] + (b[1] - a[1]) * s,
          ),
        );
      }
    });
    return { points: pts, curves: cur };
  }, []);

  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const mat = new THREE.Matrix4();
    points.forEach((p, i) => m.setMatrixAt(i, mat.setPosition(p)));
    m.instanceMatrix.needsUpdate = true;
  }, [points]);

  useFrame(({ clock }) => {
    const m = mesh.current;
    if (!m) return;
    const t = clock.elapsedTime;
    for (let i = 0; i < points.length; i++) {
      color.set(PALETTE[i % PALETTE.length]).multiplyScalar(1.2 + Math.sin(t * 3 + i * 1.7) * 1.1 + 1.2);
      m.setColorAt(i, color);
    }
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });

  return (
    <group>
      {curves.map((c, i) => (
        <Line key={i} points={c} color="#1c1f2b" lineWidth={1.2} />
      ))}
      <instancedMesh ref={mesh} args={[undefined, undefined, points.length]} frustumCulled={false}>
        <sphereGeometry args={[0.075, 12, 8]} />
        <meshBasicMaterial toneMapped={false} />
      </instancedMesh>
    </group>
  );
}

// ---- Small lit trees ---------------------------------------------------
const MINIS: [number, number, number][] = [
  [6.6, 3.4, 1.0], [-9.2, 3.2, 0.9], [12, -4, 1.2], [-12.5, -5, 1.1], [3.8, -4.6, 0.8],
];
export function MiniTrees() {
  const needle = useMemo(() => {
    const t = makeNeedleTexture();
    t.repeat.set(3, 2);
    return t;
  }, []);
  const boughs = useMemo(() => [makeBoughGeometry(0.85, 0.95, 1.1, 8), makeBoughGeometry(0.63, 0.95, 3.3, 9), makeBoughGeometry(0.41, 0.95, 5.2, 7)], []);
  // shared geometry + 5 shared materials for every little bulb (was a new geometry/material each)
  const bulbGeo = useMemo(() => new THREE.SphereGeometry(0.045, 10, 8), []);
  const bulbMats = useMemo(() => PALETTE.map((c) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(3), toneMapped: false })), []);
  const bulbs = useMemo(
    () =>
      Array.from({ length: 12 }, (_, i) => {
        const y = 0.5 + (i / 12) * 1.7;
        const r = (1 - (y - 0.4) / 2.3) * 0.62 + 0.04;
        return [Math.cos(i * 2.1) * r, y, Math.sin(i * 2.1) * r, PALETTE[i % 5]] as const;
      }),
    [],
  );
  return (
    <group>
      {MINIS.map(([x, z, s], k) => (
        <group key={k} position={[x, 0, z]} scale={s}>
          <mesh position={[0, 0.25, 0]}>
            <cylinderGeometry args={[0.1, 0.13, 0.5, 20]} />
            <meshStandardMaterial color="#5a3a1e" />
          </mesh>
          {boughs.map((g, i) => (
            <mesh key={i} geometry={g} position={[0, 0.8 + i * 0.5, 0]} rotation={[0, k * 0.9 + i, 0]} castShadow receiveShadow>
              <meshStandardMaterial map={needle} vertexColors roughness={0.9} />
            </mesh>
          ))}
          {bulbs.map(([bx, by, bz], i) => (
            <mesh key={i} position={[bx, by + 0.2, bz]} geometry={bulbGeo} material={bulbMats[i % 5]} />
          ))}
          <mesh position={[0, 2.3, 0]}>
            <octahedronGeometry args={[0.12]} />
            <meshBasicMaterial color={[3, 2.4, 0.5]} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}
