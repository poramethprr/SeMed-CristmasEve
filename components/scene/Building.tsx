"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { makeBlueGlassTexture, makeFacadeTexture, makeSignTexture, makeWallTexture } from "@/lib/buildingKit";

const CREAM = "#e6dfca";
const YELLOW = "#f2c200";
const OLIVE = "#6f6a48";

function Hedge({ w, d, x, y, z, flowers = false }: { w: number; d: number; x: number; y: number; z: number; flowers?: boolean }) {
  const bushes = useMemo(() => {
    const n = Math.max(3, Math.round(w / 0.45));
    return Array.from({ length: n }, (_, i) => ({ x: (i / (n - 1) - 0.5) * (w - 0.3), s: 0.26 + ((i * 37) % 7) * 0.025 }));
  }, [w]);
  return (
    <group position={[x, y, z]}>
      <mesh position={[0, 0.1, 0]} castShadow>
        <boxGeometry args={[w, 0.2, d]} />
        <meshStandardMaterial color="#7c7a63" roughness={1} />
      </mesh>
      {bushes.map((b, i) => (
        <mesh key={i} position={[b.x, 0.32, ((i % 3) - 1) * d * 0.18]} scale={[1, 0.85, 1]} castShadow>
          <icosahedronGeometry args={[b.s, 1]} />
          <meshStandardMaterial color={i % 2 ? "#2f7a3a" : "#3d8d46"} roughness={1} flatShading />
        </mesh>
      ))}
      {flowers &&
        bushes.map((b, i) => (
          <mesh key={`f${i}`} position={[b.x + 0.1, 0.5, d * 0.28]}>
            <sphereGeometry args={[0.06, 8, 6]} />
            <meshStandardMaterial color={i % 2 ? "#ffd23f" : "#fff2a8"} emissive="#ffb703" emissiveIntensity={0.3} />
          </mesh>
        ))}
    </group>
  );
}

/** The company building, standing behind the village. Front faces +z. */
export function Building({ onActivate }: { onActivate: () => void }) {
  const facade = useMemo(() => makeFacadeTexture(), []);
  const sign = useMemo(() => makeSignTexture(), []);
  const sideMap = useMemo(() => makeWallTexture("map", 2, 4, 3), []);
  const sideGlow = useMemo(() => makeWallTexture("glow", 2, 4, 3), []);
  const towerMap = useMemo(() => makeWallTexture("map", 1, 5, 7), []);
  const towerGlow = useMemo(() => makeWallTexture("glow", 1, 5, 7), []);
  const blue = useMemo(() => {
    const t = makeBlueGlassTexture().clone();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(2, 1.2);
    t.needsUpdate = true;
    return t;
  }, []);

  const cream = <meshStandardMaterial color={CREAM} roughness={0.9} />;
  return (
    <group
      onClick={(e) => {
        e.stopPropagation();
        onActivate();
      }}
      onPointerOver={() => (document.body.style.cursor = "pointer")}
      onPointerOut={() => (document.body.style.cursor = "")}
    >
      {/* paved plaza */}
      <mesh position={[0, 0.05, 1.2]} receiveShadow>
        <boxGeometry args={[16, 0.1, 10]} />
        <meshStandardMaterial color="#d6d3cc" roughness={0.95} />
      </mesh>

      {/* ground floor (recessed under the overhang) */}
      <mesh position={[0, 1.8, 0]} castShadow>
        <boxGeometry args={[6.6, 3.6, 4.0]} />
        {cream}
      </mesh>
      {/* glass front + warm interior glow */}
      <mesh position={[0.3, 1.8, 2.03]}>
        <planeGeometry args={[5.9, 3.3]} />
        <meshStandardMaterial color="#6fb4ad" emissive="#ffc98a" emissiveIntensity={0.55} metalness={0.3} roughness={0.12} transparent opacity={0.92} />
      </mesh>
      {[-2.2, -1.1, 0.0, 1.1, 2.2, 3.1].map((x) => (
        <mesh key={x} position={[x, 1.8, 2.06]}>
          <boxGeometry args={[0.05, 3.3, 0.05]} />
          <meshStandardMaterial color="#3a4a52" />
        </mesh>
      ))}
      <mesh position={[0.3, 1.9, 2.06]}>
        <boxGeometry args={[5.9, 0.05, 0.05]} />
        <meshStandardMaterial color="#3a4a52" />
      </mesh>
      {/* yellow entrance frame */}
      {[[-1.55, 1.75, 0.2, 3.5], [0.55, 1.75, 0.2, 3.5]].map(([x, y, w, h]) => (
        <mesh key={x} position={[x, y, 2.1]}>
          <boxGeometry args={[w, h, 0.3]} />
          <meshStandardMaterial color={YELLOW} roughness={0.5} />
        </mesh>
      ))}
      <mesh position={[-0.5, 3.4, 2.1]}>
        <boxGeometry args={[2.3, 0.22, 0.3]} />
        <meshStandardMaterial color={YELLOW} roughness={0.5} />
      </mesh>
      {/* blue glass curtain wall on the left side */}
      <mesh position={[-3.32, 1.7, 0.1]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[3.8, 3.2]} />
        <meshStandardMaterial map={blue} metalness={0.5} roughness={0.15} emissive="#2a74b8" emissiveIntensity={0.25} />
      </mesh>

      {/* three round white columns carrying the overhang */}
      {[-2.9, 0.1, 3.0].map((x) => (
        <mesh key={x} position={[x, 1.85, 3.1]} castShadow>
          <cylinderGeometry args={[0.27, 0.27, 3.7, 24]} />
          <meshStandardMaterial color="#f4f1e8" roughness={0.6} />
        </mesh>
      ))}
      {/* entrance steps */}
      <mesh position={[-1.3, 0.14, 3.3]} receiveShadow>
        <boxGeometry args={[4.4, 0.18, 1.6]} />
        <meshStandardMaterial color="#e0cba2" roughness={0.9} />
      </mesh>
      <mesh position={[-1.3, 0.3, 2.9]} receiveShadow>
        <boxGeometry args={[3.8, 0.18, 1.0]} />
        <meshStandardMaterial color="#e8d6b0" roughness={0.9} />
      </mesh>
      {/* terrace ledge with hedge (right) */}
      <mesh position={[3.7, 2.2, 2.55]} castShadow>
        <boxGeometry args={[2.5, 0.45, 1.9]} />
        <meshStandardMaterial color={OLIVE} roughness={0.9} />
      </mesh>
      <Hedge w={2.4} d={0.9} x={3.7} y={2.42} z={2.75} />
      {/* water feature + flower bed */}
      <mesh position={[3.3, 0.22, 3.9]} receiveShadow>
        <boxGeometry args={[3.0, 0.4, 0.8]} />
        <meshStandardMaterial color="#6c7078" roughness={0.8} />
      </mesh>
      <mesh position={[3.3, 0.43, 3.9]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.7, 0.55]} />
        <meshStandardMaterial color="#3d8fc4" metalness={0.7} roughness={0.1} emissive="#14507e" emissiveIntensity={0.3} />
      </mesh>
      <Hedge w={3.4} d={0.7} x={0.8} y={0} z={4.7} flowers />

      {/* upper volume: louvred grey cladding, cantilevered forward */}
      <mesh position={[0, 6.15, 0.5]} castShadow>
        <boxGeometry args={[7.4, 4.8, 5.2]} />
        {cream}
      </mesh>
      <mesh position={[0, 6.15, 3.115]}>
        <planeGeometry args={[7.4, 4.8]} />
        <meshStandardMaterial map={facade} roughness={0.65} metalness={0.15} />
      </mesh>
      {/* gold edge trim */}
      {[[0, 3.78, 3.1, 7.5, 0.16, 0.3], [0, 8.52, 3.1, 7.5, 0.14, 0.3]].map(([x, y, z, w, h, d], i) => (
        <mesh key={i} position={[x, y, z]}>
          <boxGeometry args={[w, h, d]} />
          <meshStandardMaterial color="#d9c58f" roughness={0.6} />
        </mesh>
      ))}
      {/* glowing SEMed sign */}
      <mesh position={[2.35, 7.85, 3.16]}>
        <planeGeometry args={[2.1, 1.05]} />
        <meshBasicMaterial map={sign} transparent toneMapped={false} color={[1.8, 1.5, 0.9]} />
      </mesh>
      {/* left side wall with windows */}
      <mesh position={[-3.705, 6.15, 0.5]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[5.2, 4.8]} />
        <meshStandardMaterial map={sideMap} emissiveMap={sideGlow} emissive="#ffffff" emissiveIntensity={0.9} roughness={0.9} />
      </mesh>
      {/* roof slab + a set-back top floor */}
      <mesh position={[0, 8.68, 0.5]} castShadow>
        <boxGeometry args={[7.6, 0.2, 5.4]} />
        <meshStandardMaterial color="#d8d2bd" roughness={0.9} />
      </mesh>
      <mesh position={[-1.2, 9.55, -0.6]} castShadow>
        <boxGeometry args={[5, 1.6, 3.2]} />
        {cream}
      </mesh>

      {/* rear tower (olive) and lower wing */}
      <mesh position={[4.7, 5.2, -1.4]} castShadow>
        <boxGeometry args={[2.4, 10.4, 3.4]} />
        <meshStandardMaterial color={OLIVE} roughness={0.9} />
      </mesh>
      <mesh position={[3.49, 5.2, -1.4]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[3.4, 10.4]} />
        <meshStandardMaterial map={towerMap} emissiveMap={towerGlow} emissive="#ffffff" emissiveIntensity={0.9} color="#a8a37c" roughness={0.9} />
      </mesh>
      <mesh position={[6.9, 3.4, -1.6]} castShadow>
        <boxGeometry args={[2.2, 6.8, 3.0]} />
        {cream}
      </mesh>

      {/* warm light spilling from the lobby */}
      <pointLight position={[0, 1.8, 4.2]} color="#ffb870" intensity={7} distance={9} />
    </group>
  );
}
