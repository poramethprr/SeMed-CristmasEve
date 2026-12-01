"use client";

import { useMemo } from "react";
import * as THREE from "three";
import {
  makeBlueGlassTexture,
  makeNameTexture,
  makePlainWallTexture,
  makeSignTexture,
  makeSlatTexture,
} from "@/lib/buildingKit";

const YELLOW = "#f2c200";
const OLIVE = "#6f6a48";
const CREAM = "#e8e1cc";

// facade artwork frame (1024x650 px) -> metres on the 7.4 x 4.8 louvred wall
const SX = 7.4 / 1024;
const SY = 4.8 / 650;
const fx = (x: number) => (x - 512) * SX;
const fy = (y: number) => (325 - y) * SY;

function bigLeaf() {
  const s = new THREE.Shape();
  s.moveTo(fx(34), fy(70));
  s.bezierCurveTo(fx(190), fy(30), fx(360), fy(170), fx(600), fy(110));
  s.bezierCurveTo(fx(700), fy(330), fx(520), fy(430), fx(610), fy(560));
  s.bezierCurveTo(fx(430), fy(470), fx(200), fy(590), fx(34), fy(500));
  s.closePath();
  return s;
}
function smallLeaf() {
  const s = new THREE.Shape();
  s.moveTo(fx(690), fy(430));
  s.bezierCurveTo(fx(680), fy(290), fx(790), fy(250), fx(880), fy(200));
  s.bezierCurveTo(fx(905), fy(330), fx(880), fy(430), fx(700), fy(440));
  s.closePath();
  return s;
}

function Hedge({ w, d, x, y, z, flowers = false }: { w: number; d: number; x: number; y: number; z: number; flowers?: boolean }) {
  const bushes = useMemo(() => {
    const n = Math.max(3, Math.round(w / 0.4));
    return Array.from({ length: n }, (_, i) => ({ x: (i / (n - 1) - 0.5) * (w - 0.3), s: 0.24 + ((i * 37) % 7) * 0.025 }));
  }, [w]);
  return (
    <group position={[x, y, z]}>
      <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, 0.2, d]} />
        <meshStandardMaterial color="#8a8870" roughness={1} />
      </mesh>
      {bushes.map((b, i) => (
        <group key={i} position={[b.x, 0.3, ((i % 3) - 1) * d * 0.16]}>
          <mesh scale={[1, 0.85, 1]} castShadow>
            <icosahedronGeometry args={[b.s, 2]} />
            <meshStandardMaterial color={i % 2 ? "#2f7a3a" : "#43934b"} roughness={1} />
          </mesh>
          <mesh position={[b.s * 0.5, b.s * 0.3, 0.05]} scale={[1, 0.8, 1]}>
            <icosahedronGeometry args={[b.s * 0.65, 1]} />
            <meshStandardMaterial color="#58a95c" roughness={1} />
          </mesh>
        </group>
      ))}
      {flowers &&
        bushes.flatMap((b, i) =>
          [0, 1, 2].map((k) => (
            <mesh key={`f${i}${k}`} position={[b.x + (k - 1) * 0.12, 0.45 + k * 0.03, d * 0.3]}>
              <sphereGeometry args={[0.05, 10, 8]} />
              <meshStandardMaterial color={(i + k) % 2 ? "#ffd23f" : "#fff2a8"} emissive="#ffb703" emissiveIntensity={0.35} />
            </mesh>
          )),
        )}
    </group>
  );
}

function Person({ p, color, s = 1, skirt = false }: { p: [number, number, number]; color: string; s?: number; skirt?: boolean }) {
  return (
    <group position={p} scale={s}>
      <mesh position={[0, 0.42, 0]} castShadow>
        <capsuleGeometry args={[0.045, 0.34, 4, 8]} />
        <meshStandardMaterial color={skirt ? "#262a33" : "#2b3140"} roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.78, 0]} castShadow>
        <capsuleGeometry args={[0.1, 0.3, 4, 10]} />
        <meshStandardMaterial color={color} roughness={0.7} />
      </mesh>
      <mesh position={[0, 1.08, 0]} castShadow>
        <sphereGeometry args={[0.085, 14, 12]} />
        <meshStandardMaterial color="#e8c3a0" roughness={0.7} />
      </mesh>
      <mesh position={[0, 1.12, -0.01]} scale={[1, 0.7, 1]}>
        <sphereGeometry args={[0.09, 12, 10]} />
        <meshStandardMaterial color="#1c1612" roughness={0.9} />
      </mesh>
    </group>
  );
}

/** a real window: frame, glass (lit or dark), mullion, sill */
function Win({ x, y, w, h, lit, tone = "#4a545c" }: { x: number; y: number; w: number; h: number; lit: boolean; tone?: string }) {
  return (
    <group position={[x, y, 0]}>
      <mesh position={[0, 0, 0.05]}>
        <boxGeometry args={[w + 0.12, h + 0.12, 0.1]} />
        <meshStandardMaterial color={tone} roughness={0.5} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0, 0.13]}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial color={lit ? "#ffe1a1" : "#6f96a6"} emissive={lit ? "#ffb84a" : "#0b1620"} emissiveIntensity={lit ? 0.9 : 0.15} metalness={0.5} roughness={0.12} />
      </mesh>
      <mesh position={[0, 0, 0.13]}>
        <boxGeometry args={[0.04, h, 0.03]} />
        <meshStandardMaterial color={tone} />
      </mesh>
      <mesh position={[0, -h / 2 - 0.09, 0.1]}>
        <boxGeometry args={[w + 0.3, 0.06, 0.2]} />
        <meshStandardMaterial color="#d9d3bf" roughness={0.8} />
      </mesh>
    </group>
  );
}

function AC({ x, y }: { x: number; y: number }) {
  return (
    <group position={[x, y, 0.2]}>
      <mesh>
        <boxGeometry args={[0.55, 0.38, 0.3]} />
        <meshStandardMaterial color="#cfd2d6" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0, 0.16]}>
        <circleGeometry args={[0.13, 16]} />
        <meshStandardMaterial color="#555b63" />
      </mesh>
    </group>
  );
}

/** The SEMed building, standing behind the village. Front faces +z. */
export function Building({ onActivate }: { onActivate: () => void }) {
  const slat = useMemo(() => makeSlatTexture(), []);
  const name = useMemo(() => makeNameTexture(), []);
  const sign = useMemo(() => makeSignTexture(), []);
  const wall = useMemo(() => {
    const t = makePlainWallTexture().clone();
    t.repeat.set(2, 2);
    t.needsUpdate = true;
    return t;
  }, []);
  const blue = useMemo(() => {
    const t = makeBlueGlassTexture().clone();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(2, 1.2);
    t.needsUpdate = true;
    return t;
  }, []);
  const leaf1 = useMemo(
    () => new THREE.ExtrudeGeometry(bigLeaf(), { depth: 0.14, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 3, curveSegments: 28 }),
    [],
  );
  const leaf2 = useMemo(
    () => new THREE.ExtrudeGeometry(smallLeaf(), { depth: 0.14, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 3, curveSegments: 28 }),
    [],
  );

  const cream = <meshStandardMaterial color={CREAM} map={wall} roughness={0.92} />;
  return (
    <group
      onClick={(e) => {
        e.stopPropagation();
        onActivate();
      }}
      onPointerOver={() => (document.body.style.cursor = "pointer")}
      onPointerOut={() => (document.body.style.cursor = "")}
    >
      {/* paved plaza (with a thick base so it never floats over the sunken edge of the field) */}
      <mesh position={[0, -0.5, 1.0]} receiveShadow>
        <boxGeometry args={[17, 1.2, 9.4]} />
        <meshStandardMaterial color="#d6d3cc" roughness={0.95} />
      </mesh>
      {[-6, -3, 0, 3, 6].map((x) => (
        <mesh key={x} position={[x, 0.13, 4.2]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.03, 5]} />
          <meshBasicMaterial color="#b9b5ab" />
        </mesh>
      ))}

      {/* ===== ground floor: a real open lobby behind glass ===== */}
      <mesh position={[0, 0.08, 0]} receiveShadow>
        <boxGeometry args={[6.2, 0.16, 3.8]} />
        <meshStandardMaterial color="#b9a27a" roughness={0.5} />
      </mesh>
      <mesh position={[0, 3.55, 0]}>
        <boxGeometry args={[6.2, 0.2, 3.8]} />
        <meshStandardMaterial color="#f0e7d2" emissive="#ffd9a0" emissiveIntensity={0.25} />
      </mesh>
      <mesh position={[0, 1.8, -1.8]}>
        <boxGeometry args={[6.1, 3.5, 0.3]} />
        <meshStandardMaterial color="#efe2c4" emissive="#ffcf94" emissiveIntensity={0.4} roughness={0.9} />
      </mesh>
      <mesh position={[-3.15, 1.8, 0]} castShadow>
        <boxGeometry args={[0.3, 3.6, 4]} />
        {cream}
      </mesh>
      <mesh position={[3.15, 1.8, 0]} castShadow>
        <boxGeometry args={[0.3, 3.6, 4]} />
        {cream}
      </mesh>
      {/* reception desk, pendants, plants, people */}
      <mesh position={[-0.3, 0.55, -0.9]}>
        <boxGeometry args={[2.4, 0.9, 0.6]} />
        <meshStandardMaterial color="#5a3b24" roughness={0.6} />
      </mesh>
      <mesh position={[-0.3, 1.02, -0.9]}>
        <boxGeometry args={[2.5, 0.06, 0.7]} />
        <meshStandardMaterial color="#e9dfc7" roughness={0.4} />
      </mesh>
      {[-1.6, -0.3, 1.0].map((x) => (
        <group key={x} position={[x, 3.15, -0.3]}>
          <mesh>
            <cylinderGeometry args={[0.012, 0.012, 0.8, 6]} />
            <meshStandardMaterial color="#222" />
          </mesh>
          <mesh position={[0, -0.45, 0]}>
            <sphereGeometry args={[0.14, 14, 12]} />
            <meshBasicMaterial color={[3, 2.3, 1.2]} toneMapped={false} />
          </mesh>
        </group>
      ))}
      {[[1.6, 1.0], [-2.3, 1.2]].map(([x, z]) => (
        <group key={x} position={[x, 0.16, z]}>
          <mesh position={[0, 0.2, 0]}>
            <cylinderGeometry args={[0.2, 0.15, 0.4, 14]} />
            <meshStandardMaterial color="#e8e0d0" />
          </mesh>
          <mesh position={[0, 0.65, 0]}>
            <icosahedronGeometry args={[0.32, 1]} />
            <meshStandardMaterial color="#3f8f48" roughness={1} />
          </mesh>
        </group>
      ))}
      <Person p={[-1.3, 0.16, 0.2]} color="#2563eb" s={1.05} />
      <Person p={[0.6, 0.16, -0.3]} color="#f4f1e8" s={1} skirt />
      <pointLight position={[0, 2.6, 0.5]} color="#ffd9a0" intensity={6} distance={7} />

      {/* glass front (see-through) + frames */}
      <mesh position={[0.3, 1.8, 2.03]}>
        <planeGeometry args={[5.9, 3.3]} />
        <meshPhysicalMaterial color="#9fd3cc" transparent opacity={0.28} roughness={0.05} metalness={0.2} clearcoat={1} depthWrite={false} />
      </mesh>
      {[-2.2, -1.1, 0.0, 1.1, 2.2, 3.1].map((x) => (
        <mesh key={x} position={[x, 1.8, 2.06]}>
          <boxGeometry args={[0.05, 3.3, 0.05]} />
          <meshStandardMaterial color="#39474f" metalness={0.5} roughness={0.4} />
        </mesh>
      ))}
      <mesh position={[0.3, 1.9, 2.06]}>
        <boxGeometry args={[5.9, 0.05, 0.05]} />
        <meshStandardMaterial color="#39474f" metalness={0.5} roughness={0.4} />
      </mesh>
      {/* yellow entrance frame */}
      {[-1.55, 0.55].map((x) => (
        <mesh key={x} position={[x, 1.75, 2.1]} castShadow>
          <boxGeometry args={[0.2, 3.5, 0.32]} />
          <meshStandardMaterial color={YELLOW} roughness={0.45} />
        </mesh>
      ))}
      <mesh position={[-0.5, 3.4, 2.1]} castShadow>
        <boxGeometry args={[2.3, 0.22, 0.32]} />
        <meshStandardMaterial color={YELLOW} roughness={0.45} />
      </mesh>
      {/* blue glass curtain wall on the left side */}
      <mesh position={[-3.38, 1.7, 0.1]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[3.8, 3.2]} />
        <meshStandardMaterial map={blue} metalness={0.55} roughness={0.12} emissive="#2a74b8" emissiveIntensity={0.25} />
      </mesh>

      {/* columns with base + capital rings */}
      {[-2.9, 0.1, 3.0].map((x) => (
        <group key={x} position={[x, 0, 3.1]}>
          <mesh position={[0, 1.85, 0]} castShadow>
            <cylinderGeometry args={[0.27, 0.27, 3.7, 28]} />
            <meshStandardMaterial color="#f4f1e8" roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.12, 0]}>
            <cylinderGeometry args={[0.34, 0.36, 0.24, 28]} />
            <meshStandardMaterial color="#e3ddca" roughness={0.7} />
          </mesh>
          <mesh position={[0, 3.62, 0]}>
            <cylinderGeometry args={[0.33, 0.27, 0.16, 28]} />
            <meshStandardMaterial color="#e3ddca" roughness={0.7} />
          </mesh>
        </group>
      ))}
      {/* downlights under the overhang */}
      {[-3, -1.8, -0.6, 0.6, 1.8, 3].map((x) => (
        <mesh key={x} position={[x, 3.74, 2.6]} rotation={[Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.09, 14]} />
          <meshBasicMaterial color={[3, 2.4, 1.4]} toneMapped={false} />
        </mesh>
      ))}
      {/* steps + planters + water feature */}
      <mesh position={[-1.3, 0.14, 3.3]} receiveShadow castShadow>
        <boxGeometry args={[4.4, 0.18, 1.6]} />
        <meshStandardMaterial color="#e0cba2" roughness={0.9} />
      </mesh>
      <mesh position={[-1.3, 0.3, 2.9]} receiveShadow castShadow>
        <boxGeometry args={[3.8, 0.18, 1.0]} />
        <meshStandardMaterial color="#e8d6b0" roughness={0.9} />
      </mesh>
      <mesh position={[3.7, 2.2, 2.55]} castShadow>
        <boxGeometry args={[2.5, 0.45, 1.9]} />
        <meshStandardMaterial color={OLIVE} roughness={0.9} />
      </mesh>
      <Hedge w={2.4} d={0.9} x={3.7} y={2.42} z={2.75} />
      <mesh position={[3.3, 0.22, 3.9]} receiveShadow castShadow>
        <boxGeometry args={[3.0, 0.4, 0.8]} />
        <meshStandardMaterial color="#6c7078" roughness={0.8} />
      </mesh>
      <mesh position={[3.3, 0.46, 3.9]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.7, 0.55]} />
        <meshStandardMaterial color="#3d8fc4" metalness={0.75} roughness={0.08} emissive="#14507e" emissiveIntensity={0.35} />
      </mesh>
      <Hedge w={3.4} d={0.7} x={0.8} y={0} z={4.7} flowers />
      {/* little crowd */}
      <Person p={[-2.4, 0.38, 3.7]} color="#3a86ff" s={1.05} />
      <Person p={[-1.7, 0.38, 3.9]} color="#f4f1e8" s={1} skirt />
      <Person p={[-0.6, 0.0, 5.6]} color="#c1121f" s={1.02} />
      <Person p={[5.2, 0.0, 4.9]} color="#2a9d8f" s={1} />
      <Person p={[5.6, 0.0, 5.1]} color="#f4a261" s={0.95} skirt />

      {/* ===== upper volume: louvred grey cladding, cantilevered forward ===== */}
      <mesh position={[0, 6.15, 0.45]} castShadow>
        <boxGeometry args={[7.4, 4.8, 5.1]} />
        {cream}
      </mesh>
      <mesh position={[0, 6.15, 3.13]}>
        <planeGeometry args={[7.4, 4.8]} />
        <meshStandardMaterial map={slat} bumpMap={slat} bumpScale={2.2} roughness={0.55} metalness={0.2} />
      </mesh>
      {/* the two leaves, real relief */}
      <group position={[0, 6.15, 3.14]}>
        <mesh geometry={leaf1} castShadow receiveShadow>
          <meshPhysicalMaterial color="#dccb97" roughness={0.45} metalness={0.15} clearcoat={0.5} clearcoatRoughness={0.4} />
        </mesh>
        <mesh geometry={leaf2} castShadow receiveShadow>
          <meshPhysicalMaterial color="#3fae4a" roughness={0.35} metalness={0.1} clearcoat={0.8} clearcoatRoughness={0.25} />
        </mesh>
        <mesh position={[0, 0, 0.23]}>
          <planeGeometry args={[7.4, 4.8]} />
          <meshBasicMaterial map={name} transparent toneMapped={false} depthWrite={false} />
        </mesh>
      </group>
      {/* gold edge trim */}
      {[[0, 3.78], [0, 8.52]].map(([x, y], i) => (
        <mesh key={i} position={[x, y, 3.1]} castShadow>
          <boxGeometry args={[7.5, i ? 0.14 : 0.18, 0.3]} />
          <meshStandardMaterial color="#d9c58f" roughness={0.45} metalness={0.2} />
        </mesh>
      ))}
      {[-3.72, 3.72].map((x) => (
        <mesh key={x} position={[x, 6.15, 3.1]}>
          <boxGeometry args={[0.1, 4.8, 0.3]} />
          <meshStandardMaterial color="#d9c58f" roughness={0.45} metalness={0.2} />
        </mesh>
      ))}
      {/* glowing SEMed sign */}
      <mesh position={[2.35, 7.85, 3.33]}>
        <planeGeometry args={[2.1, 1.05]} />
        <meshBasicMaterial map={sign} transparent toneMapped={false} color={[1.9, 1.55, 0.9]} />
      </mesh>
      <pointLight position={[2.35, 7.6, 4.0]} color="#ffc65a" intensity={3} distance={4} />

      {/* left side wall with real windows + AC units */}
      <group position={[-3.76, 6.15, 0.45]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh>
          <planeGeometry args={[5.2, 4.8]} />
          <meshStandardMaterial map={wall} roughness={0.92} />
        </mesh>
        {[-1.7, 0.1, 1.9].flatMap((lx, i) =>
          [-1.2, 1.15].map((ly, j) => <Win key={`${i}${j}`} x={lx} y={ly} w={1.2} h={0.85} lit={(i * 3 + j * 5) % 4 !== 0} />),
        )}
        <AC x={-1.7} y={-0.15} />
        <AC x={1.9} y={2.05} />
      </group>

      {/* roof slab, parapet, set-back top floor, rooftop details */}
      <mesh position={[0, 8.68, 0.5]} castShadow>
        <boxGeometry args={[7.7, 0.2, 5.5]} />
        <meshStandardMaterial color="#d8d2bd" roughness={0.9} />
      </mesh>
      <mesh position={[-1.2, 9.55, -0.6]} castShadow>
        <boxGeometry args={[5, 1.6, 3.2]} />
        {cream}
      </mesh>
      <mesh position={[-1.2, 10.4, -0.6]}>
        <boxGeometry args={[5.2, 0.14, 3.4]} />
        <meshStandardMaterial color="#cfc8b3" roughness={0.9} />
      </mesh>
      <group position={[-3.76, 9.55, -0.6]} rotation={[0, -Math.PI / 2, 0]}>
        {[-0.9, 0.9].map((lx) => (
          <Win key={lx} x={lx} y={0} w={1.1} h={0.7} lit={lx > 0} />
        ))}
      </group>
      {[[-3.1, 3.0], [-2.4, 3.15], [2.9, 3.05]].map(([x, z], i) => (
        <group key={i} position={[x, 8.78, z]}>
          <mesh position={[0, 0.12, 0]}>
            <cylinderGeometry args={[0.17, 0.13, 0.24, 14]} />
            <meshStandardMaterial color="#cfc9b8" />
          </mesh>
          <mesh position={[0, 0.55, 0]} scale={[1, 1.3, 1]} castShadow>
            <icosahedronGeometry args={[0.28 - i * 0.02, 1]} />
            <meshStandardMaterial color="#3c8b45" roughness={1} />
          </mesh>
        </group>
      ))}
      <mesh position={[-3.4, 11.3, -1.5]}>
        <cylinderGeometry args={[0.02, 0.02, 1.8, 6]} />
        <meshStandardMaterial color="#9aa0a8" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[-3.4, 12.25, -1.5]}>
        <sphereGeometry args={[0.05, 8, 6]} />
        <meshBasicMaterial color={[3, 0.2, 0.2]} toneMapped={false} />
      </mesh>

      {/* ===== rear tower (olive) + lower wing, with windows ===== */}
      <mesh position={[4.7, 5.2, -1.4]} castShadow>
        <boxGeometry args={[2.4, 10.4, 3.4]} />
        <meshStandardMaterial color={OLIVE} map={wall} roughness={0.9} />
      </mesh>
      <group position={[4.9, 5.2, 0.34]}>
        {[-3.9, -2.2, -0.5, 1.2, 2.9, 4.5].map((y, i) => (
          <Win key={y} x={0} y={y} w={1.0} h={0.8} lit={i % 3 !== 1} tone="#3a3a30" />
        ))}
      </group>
      <mesh position={[4.7, 10.55, -1.4]}>
        <boxGeometry args={[2.6, 0.18, 3.6]} />
        <meshStandardMaterial color="#cfc8b3" roughness={0.9} />
      </mesh>
      {[4.1, 5.2].map((x) => (
        <mesh key={x} position={[x, 11.15, -2.2]} castShadow>
          <cylinderGeometry args={[0.38, 0.38, 1.0, 20]} />
          <meshStandardMaterial color="#b9c0c8" metalness={0.75} roughness={0.3} />
        </mesh>
      ))}
      <mesh position={[6.9, 3.4, -1.6]} castShadow>
        <boxGeometry args={[2.2, 6.8, 3.0]} />
        {cream}
      </mesh>
      <group position={[6.9, 3.4, -0.06]}>
        {[-2.2, -0.6, 1.0, 2.5].map((y, i) => (
          <Win key={y} x={0} y={y} w={1.0} h={0.7} lit={i % 2 === 0} />
        ))}
      </group>
    </group>
  );
}
