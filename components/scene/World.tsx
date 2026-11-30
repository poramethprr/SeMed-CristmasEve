"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { makeSpriteTexture } from "@/lib/sprites";
import { makeStockingShape } from "@/lib/treeKit";
import { GiftBox, Interactive } from "./Interactive";
import { Elf, Reindeer } from "./Characters";
import { Cabin, CandyCanes, MiniTrees, Pond, StringLights } from "./Scenery";
import { PROP_MESSAGES } from "@/lib/items";

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

// ---- Ground & background ----------------------------------------------
const PINES: [number, number, number][] = [
  [-10, -9, 1.3], [-6, -12, 1.6], [0, -13, 1.4], [7, -11, 1.7], [11, -7, 1.2],
  [13, 1, 1.5], [-13, -2, 1.5], [-12, 6, 1.1], [10, 8, 1.2], [-3, -10, 1.0],
];

export function Ground() {
  return (
    <group>
      <mesh position={[0, -0.2, 0]} receiveShadow>
        <cylinderGeometry args={[16, 16, 0.4, 28]} />
        <meshStandardMaterial color="#dbe6f5" flatShading roughness={1} />
      </mesh>
      {[[2.5, 0.0, -2, 1.4], [-3, 0, -3, 1.8], [5, 0, 3, 1.1], [-5, 0, 4, 1.3]].map(
        ([x, , z, s], i) => (
          <mesh key={i} position={[x, 0, z]} scale={[s, 0.35, s]}>
            <sphereGeometry args={[1, 8, 6]} />
            <meshStandardMaterial color="#ffffff" flatShading />
          </mesh>
        ),
      )}
      {PINES.map(([x, z, s], i) => (
        <group key={i} position={[x, 0, z]} scale={s}>
          <mesh position={[0, 0.4, 0]}>
            <cylinderGeometry args={[0.15, 0.2, 0.8, 6]} />
            <meshStandardMaterial color="#5a3a1e" flatShading />
          </mesh>
          {[0, 1, 2].map((k) => (
            <mesh key={k} position={[0, 1.1 + k * 0.7, 0]}>
              <coneGeometry args={[1.1 - k * 0.3, 1.2, 7]} />
              <meshStandardMaterial color="#1b5e3b" flatShading />
            </mesh>
          ))}
          <mesh position={[0, 2.2, 0]}>
            <coneGeometry args={[0.45, 0.4, 7]} />
            <meshStandardMaterial color="#ffffff" flatShading />
          </mesh>
        </group>
      ))}
    </group>
  );
}

// ---- Falling snow / confetti ------------------------------------------
export function Falling({
  count,
  size,
  speed,
  colored = false,
}: {
  count: number;
  size: number;
  speed: number;
  colored?: boolean;
}) {
  const geo = useRef<THREE.BufferGeometry>(null);
  const sprite = useMemo(() => (colored ? null : makeSpriteTexture("snow")), [colored]);
  const positions = useMemo(() => new Float32Array(count * 3), [count]);
  const colors = useMemo(() => new Float32Array(count * 3), [count]);
  const phase = useMemo(() => new Float32Array(count), [count]);

  useEffect(() => {
    const g = geo.current;
    if (!g) return;
    const pos = g.attributes.position.array as Float32Array;
    const col = g.attributes.color?.array as Float32Array | undefined;
    const ph = g.userData.phase as Float32Array;
    const c = new THREE.Color();
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 30;
      pos[i * 3 + 1] = Math.random() * 16;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 30;
      ph[i] = Math.random() * Math.PI * 2;
      if (col) {
        c.setHSL(Math.random(), 0.85, 0.6);
        col[i * 3] = c.r;
        col[i * 3 + 1] = c.g;
        col[i * 3 + 2] = c.b;
      }
    }
    g.attributes.position.needsUpdate = true;
    if (g.attributes.color) g.attributes.color.needsUpdate = true;
  }, [count]);

  useFrame(({ clock }, dt) => {
    const g = geo.current;
    if (!g) return;
    const pos = g.attributes.position.array as Float32Array;
    const ph = g.userData.phase as Float32Array;
    const t = clock.elapsedTime;
    for (let i = 0; i < count; i++) {
      pos[i * 3 + 1] -= speed * dt * (0.6 + (i % 5) * 0.12);
      pos[i * 3] += Math.sin(t + ph[i]) * dt * 0.35;
      if (pos[i * 3 + 1] < 0) pos[i * 3 + 1] = 16;
    }
    g.attributes.position.needsUpdate = true;
  });

  return (
    <points frustumCulled={false}>
      <bufferGeometry ref={geo} userData={{ phase }}>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        {colored && <bufferAttribute attach="attributes-color" args={[colors, 3]} />}
      </bufferGeometry>
      <pointsMaterial
        size={sprite ? size * 2.2 : size}
        map={sprite ?? undefined}
        sizeAttenuation
        color="#ffffff"
        vertexColors={colored}
        transparent
        opacity={0.9}
        depthWrite={false}
      />
    </points>
  );
}

// ---- Interactive props -------------------------------------------------
function Snowman() {
  return (
    <group>
      <mesh position={[0, 0.5, 0]}>
        <sphereGeometry args={[0.55, 12, 10]} />
        <meshStandardMaterial color="#ffffff" flatShading />
      </mesh>
      <mesh position={[0, 1.25, 0]}>
        <sphereGeometry args={[0.4, 12, 10]} />
        <meshStandardMaterial color="#ffffff" flatShading />
      </mesh>
      <mesh position={[0, 1.8, 0]}>
        <sphereGeometry args={[0.28, 12, 10]} />
        <meshStandardMaterial color="#ffffff" flatShading />
      </mesh>
      <mesh position={[0, 1.8, 0.27]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.05, 0.3, 6]} />
        <meshStandardMaterial color="#ff8c1a" />
      </mesh>
      {[-0.1, 0.1].map((x) => (
        <mesh key={x} position={[x, 1.88, 0.24]}>
          <sphereGeometry args={[0.03, 6, 6]} />
          <meshStandardMaterial color="#111" />
        </mesh>
      ))}
      <mesh position={[0, 2.05, 0]}>
        <cylinderGeometry args={[0.2, 0.22, 0.28, 10]} />
        <meshStandardMaterial color="#222" />
      </mesh>
      <mesh position={[0, 1.93, 0]}>
        <cylinderGeometry args={[0.34, 0.34, 0.04, 10]} />
        <meshStandardMaterial color="#222" />
      </mesh>
      <mesh position={[0, 1.55, 0]}>
        <torusGeometry args={[0.3, 0.06, 6, 14]} />
        <meshStandardMaterial color="#d62828" />
      </mesh>
    </group>
  );
}

function Campfire() {
  const flames = useRef<(THREE.Mesh | null)[]>([]);
  const light = useRef<THREE.PointLight>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    flames.current.forEach((m, i) => {
      if (!m) return;
      const s = 0.85 + Math.sin(t * 9 + i * 2) * 0.2;
      m.scale.set(s, 0.9 + Math.sin(t * 7 + i) * 0.3, s);
    });
    if (light.current) light.current.intensity = 9 + Math.sin(t * 11) * 2;
  });
  return (
    <group>
      {[0, 1, 2, 3].map((i) => (
        <mesh
          key={i}
          position={[Math.cos(i * 1.57) * 0.28, 0.1, Math.sin(i * 1.57) * 0.28]}
          rotation={[Math.PI / 2, 0, i * 1.57]}
        >
          <cylinderGeometry args={[0.07, 0.07, 0.6, 6]} />
          <meshStandardMaterial color="#5a3a1e" flatShading />
        </mesh>
      ))}
      {[["#ff7a00", 0.22, 0.6], ["#ffc300", 0.15, 0.45]].map(([c, r, h], i) => (
        <mesh
          key={i}
          ref={(el) => {
            flames.current[i] = el;
          }}
          position={[0, Number(h) / 2 + 0.1, 0]}
        >
          <coneGeometry args={[Number(r), Number(h), 7]} />
          <meshBasicMaterial color={new THREE.Color(String(c)).multiplyScalar(3)} toneMapped={false} />
        </mesh>
      ))}
      <pointLight ref={light} position={[0, 0.7, 0]} color="#ff9a3c" intensity={9} distance={7} />
    </group>
  );
}

function BootStocking({ x, color, patch }: { x: number; color: string; patch: string }) {
  const geo = useMemo(
    () =>
      new THREE.ExtrudeGeometry(makeStockingShape(), {
        depth: 0.16,
        bevelEnabled: true,
        bevelThickness: 0.05,
        bevelSize: 0.04,
        bevelSegments: 4,
        curveSegments: 18,
      }),
    [],
  );
  const sway = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (sway.current) sway.current.rotation.z = Math.sin(clock.elapsedTime * 1.3 + x * 3) * 0.045;
  });
  const fur = "#fbfbf6";
  return (
    <group ref={sway} position={[x, 2.12, 0.18]}>
      <group scale={0.62}>
        {/* hook */}
        <mesh position={[-0.1, 0.1, 0.08]} rotation={[0, 0, 0]}>
          <torusGeometry args={[0.09, 0.016, 6, 14]} />
          <meshStandardMaterial color="#e9b824" metalness={0.8} roughness={0.3} />
        </mesh>
        {/* knitted body */}
        <mesh geometry={geo} position={[0, 0, -0.08]} castShadow>
          <meshStandardMaterial color={color} roughness={0.95} />
        </mesh>
        {/* heel + toe patches */}
        <mesh position={[-0.17, -1.03, 0.11]} scale={[1, 1.2, 0.3]}>
          <sphereGeometry args={[0.1, 14, 10]} />
          <meshStandardMaterial color={patch} roughness={0.95} />
        </mesh>
        <mesh position={[0.43, -1.1, 0.11]} scale={[1.2, 1, 0.3]}>
          <sphereGeometry args={[0.12, 14, 10]} />
          <meshStandardMaterial color={patch} roughness={0.95} />
        </mesh>
        {/* stripe rings */}
        {[-0.45, -0.62, -0.79].map((y) => (
          <mesh key={y} position={[0, y, 0.09]}>
            <boxGeometry args={[0.49, 0.045, 0.02]} />
            <meshStandardMaterial color={patch} roughness={0.95} />
          </mesh>
        ))}
        {/* fluffy fur cuff */}
        <mesh position={[0, 0.0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <capsuleGeometry args={[0.13, 0.5, 6, 16]} />
          <meshStandardMaterial color={fur} roughness={1} />
        </mesh>
        {[-0.2, -0.07, 0.07, 0.2].map((cx, i) => (
          <mesh key={i} position={[cx, -0.09, 0.1 + (i % 2) * 0.02]}>
            <sphereGeometry args={[0.075, 10, 8]} />
            <meshStandardMaterial color={fur} roughness={1} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function Mantel() {
  return (
    <group>
      {[-1.2, 1.2].map((x) => (
        <mesh key={x} position={[x, 1.1, 0]} castShadow>
          <boxGeometry args={[0.16, 2.2, 0.16]} />
          <meshStandardMaterial color="#7a4b25" flatShading />
        </mesh>
      ))}
      <mesh position={[0, 2.2, 0]} castShadow>
        <boxGeometry args={[2.8, 0.16, 0.24]} />
        <meshStandardMaterial color="#8a5630" flatShading />
      </mesh>
      {/* evergreen garland along the beam */}
      <mesh position={[0, 2.31, 0.02]} rotation={[0, 0, Math.PI / 2]}>
        <capsuleGeometry args={[0.07, 2.5, 4, 10]} />
        <meshStandardMaterial color="#1f7a4d" roughness={1} />
      </mesh>
      {[-1, -0.5, 0, 0.5, 1].map((x, i) => (
        <mesh key={x} position={[x, 2.36, 0.08]}>
          <sphereGeometry args={[0.04, 8, 6]} />
          <meshBasicMaterial color={new THREE.Color(["#ff4d4d", "#ffd84d", "#4dd2ff", "#7dff6b", "#ff7ee0"][i]).multiplyScalar(3)} toneMapped={false} />
        </mesh>
      ))}
      <BootStocking x={-0.8} color="#c1121f" patch="#f5f5f4" />
      <BootStocking x={0} color="#15803d" patch="#fde047" />
      <BootStocking x={0.8} color="#1d4ed8" patch="#f5f5f4" />
    </group>
  );
}

export function SceneProps({
  onMessage,
  onOpenWishes,
}: {
  onMessage: (m: string) => void;
  onOpenWishes: () => void;
}) {
  const say = (k: keyof typeof PROP_MESSAGES) => () => onMessage(pick(PROP_MESSAGES[k]));
  return (
    <>
      {/* gifts around the tree */}
      <Interactive position={[1.9, 0, 2.2]} sparkle="#ff7eb6" onActivate={say("gift")}>
        <GiftBox color="#d62828" ribbon="#ffd166" />
      </Interactive>
      <Interactive position={[1.2, 0, 2.9]} sparkle="#4cc9f0" onActivate={say("gift")}>
        <GiftBox color="#2a9d8f" ribbon="#ffffff" s={0.75} />
      </Interactive>
      <Interactive position={[-1.8, 0, 2.5]} sparkle="#ffd166" onActivate={say("gift")}>
        <GiftBox color="#3a86ff" ribbon="#ff7eb6" s={0.9} />
      </Interactive>
      <Interactive position={[0.4, 0, 3.3]} sparkle="#b388eb" onActivate={say("gift")}>
        <GiftBox color="#8338ec" ribbon="#ffd166" s={0.6} />
      </Interactive>
      <Interactive position={[-0.6, 0, 3.0]} sparkle="#ffffff" onActivate={say("gift")}>
        <GiftBox color="#f4a261" ribbon="#d62828" s={0.7} />
      </Interactive>

      {/* snowman family */}
      <Interactive position={[4.6, 0, 0.5]} sparkle="#ffffff" onActivate={say("snowman")}>
        <Snowman />
      </Interactive>
      <Interactive position={[5.8, 0, 1.4]} sparkle="#ffffff" onActivate={say("snowman")}>
        <group scale={0.62}>
          <Snowman />
        </group>
      </Interactive>

      <Interactive position={[-3.6, 0, 2.6]} sparkle="#ff9a3c" onActivate={say("fire")}>
        <Campfire />
      </Interactive>
      <group position={[-6.5, 0, 2.5]}>
        <Interactive position={[0, 0, 0]} sparkle="#ffffff" onActivate={onOpenWishes}>
          <Mantel />
        </Interactive>
      </group>
      <Interactive position={[-5.2, 0, 3.8]} sparkle="#ff7eb6" onActivate={say("gift")}>
        <GiftBox color="#ff7eb6" ribbon="#ffffff" s={0.65} />
      </Interactive>
      <Interactive position={[-7.8, 0, 3.6]} sparkle="#4cc9f0" onActivate={say("gift")}>
        <GiftBox color="#4cc9f0" ribbon="#d62828" s={0.8} />
      </Interactive>

      {/* village */}
      <group position={[9, 0, -7]} rotation={[0, -0.45, 0]} scale={1.3}>
        <Cabin onActivate={say("cabin")} />
      </group>
      <group position={[-8.5, 0, -6]}>
        <Pond />
      </group>
      <Interactive position={[6.5, 0, -3.4]} sparkle="#ffd166" onActivate={say("reindeer")}>
        <group rotation={[0, -2.3, 0]}>
          <Reindeer nose phase={1} />
        </group>
      </Interactive>
      <Interactive position={[-6, 0, -4]} sparkle="#ffd166" onActivate={say("reindeer")}>
        <group rotation={[0, 0.8, 0]} scale={0.85}>
          <Reindeer phase={3} />
        </group>
      </Interactive>
      <CandyCanes />
      <StringLights />
      <MiniTrees />

      {/* elves */}
      <Elf mode="walk" suit="#1f9d55" hat="#d62828" center={[0, 0, -0.5]} radius={3.4} speed={0.38} onTalk={say("elf")} />
      <Elf mode="walk" gift suit="#d62828" hat="#1f9d55" center={[5, 0, 3]} radius={1.6} speed={-0.5} phase={0.4} onTalk={say("elf")} />
      <Elf mode="wave" suit="#2563eb" hat="#fde047" center={[-5.2, 0, 4.2]} onTalk={say("elf")} />
      <Elf mode="dance" suit="#c026d3" hat="#22c55e" center={[-2.4, 0, 3.6]} phase={0.7} onTalk={say("elf")} />
    </>
  );
}
