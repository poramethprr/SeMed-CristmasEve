"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { makeStarGeometry } from "./OrnamentModels";
import type { TopperType } from "@/lib/types";

const GOLD = { color: "#ffd23f", emissive: "#ffb703", emissiveIntensity: 2.4, metalness: 0.55, roughness: 0.25 };

function heartGeo() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.3);
  s.bezierCurveTo(-0.42, 0.0, -0.36, 0.32, -0.15, 0.32);
  s.bezierCurveTo(-0.06, 0.32, 0, 0.26, 0, 0.2);
  s.bezierCurveTo(0, 0.26, 0.06, 0.32, 0.15, 0.32);
  s.bezierCurveTo(0.36, 0.32, 0.42, 0.0, 0, -0.3);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 4 });
  g.translate(0, 0.28, -0.06);
  return g;
}

/** The ornament on top of a tree. Origin = where it sits on the tip. */
export function Topper({ type }: { type: TopperType }) {
  const star = useMemo(() => makeStarGeometry(0.42, 0.18, 0.12), []);
  const heart = useMemo(() => heartGeo(), []);

  if (type === "angel")
    return (
      <group position={[0, 0.2, 0]}>
        <mesh position={[0, 0.05, 0]}>
          <coneGeometry args={[0.3, 0.62, 28]} />
          <meshStandardMaterial color="#ffffff" roughness={0.5} emissive="#fff4d6" emissiveIntensity={0.35} />
        </mesh>
        <mesh position={[0, 0.5, 0]}>
          <sphereGeometry args={[0.15, 24, 18]} />
          <meshStandardMaterial color="#ffd7b5" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.7, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.13, 0.018, 8, 28]} />
          <meshStandardMaterial {...GOLD} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.3, 0.32, -0.05]} rotation={[0, s * 0.35, -s * 0.6]} scale={[1, 1.7, 0.25]}>
            <sphereGeometry args={[0.17, 20, 14]} />
            <meshStandardMaterial color="#ffffff" roughness={0.45} emissive="#e8f1ff" emissiveIntensity={0.4} />
          </mesh>
        ))}
        {[-1, 1].map((s) => (
          <mesh key={`a${s}`} position={[s * 0.2, 0.18, 0.12]} rotation={[0.9, 0, -s * 0.5]}>
            <capsuleGeometry args={[0.04, 0.22, 4, 10]} />
            <meshStandardMaterial color="#ffffff" />
          </mesh>
        ))}
      </group>
    );

  if (type === "snowflake")
    return (
      <group position={[0, 0.45, 0]}>
        {[0, 1, 2].map((i) => (
          <mesh key={i} rotation={[0, 0, (i * Math.PI) / 3]}>
            <boxGeometry args={[0.07, 0.95, 0.07]} />
            <meshStandardMaterial color="#e8f6ff" emissive="#9fd8ff" emissiveIntensity={1.6} metalness={0.3} roughness={0.2} />
          </mesh>
        ))}
        {[0, 1, 2, 3, 4, 5].flatMap((i) =>
          [-1, 1].map((s) => (
            <mesh key={`${i}${s}`} position={[Math.sin((i * Math.PI) / 3) * 0.28, Math.cos((i * Math.PI) / 3) * 0.28, 0]} rotation={[0, 0, (i * Math.PI) / 3 + s * 0.9]}>
              <boxGeometry args={[0.04, 0.2, 0.04]} />
              <meshStandardMaterial color="#e8f6ff" emissive="#9fd8ff" emissiveIntensity={1.4} />
            </mesh>
          )),
        )}
        <mesh>
          <sphereGeometry args={[0.09, 16, 12]} />
          <meshStandardMaterial color="#ffffff" emissive="#bfe8ff" emissiveIntensity={2} />
        </mesh>
      </group>
    );

  if (type === "bow")
    return (
      <group position={[0, 0.3, 0]}>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.27, 0, 0]} rotation={[0, 0, s * 0.35]} scale={[1.25, 1, 0.55]}>
            <torusGeometry args={[0.2, 0.07, 14, 28]} />
            <meshStandardMaterial color="#c1121f" roughness={0.35} metalness={0.15} emissive="#5a0008" emissiveIntensity={0.4} />
          </mesh>
        ))}
        {[-1, 1].map((s) => (
          <mesh key={`t${s}`} position={[s * 0.14, -0.3, 0]} rotation={[0, 0, s * 0.35]}>
            <boxGeometry args={[0.14, 0.5, 0.04]} />
            <meshStandardMaterial color="#c1121f" roughness={0.4} />
          </mesh>
        ))}
        <mesh>
          <sphereGeometry args={[0.11, 20, 16]} />
          <meshStandardMaterial color="#e63946" roughness={0.3} emissive="#5a0008" emissiveIntensity={0.4} />
        </mesh>
      </group>
    );

  if (type === "heart")
    return (
      <mesh geometry={heart} position={[0, 0.1, 0]} scale={1.15} castShadow>
        <meshStandardMaterial color="#ff2e63" emissive="#ff2e63" emissiveIntensity={1.4} metalness={0.3} roughness={0.2} />
      </mesh>
    );

  if (type === "crown")
    return (
      <group position={[0, 0.1, 0]}>
        <mesh position={[0, 0.12, 0]}>
          <cylinderGeometry args={[0.3, 0.26, 0.24, 28, 1, true]} />
          <meshStandardMaterial {...GOLD} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.27, 0.03, 10, 28]} />
          <meshStandardMaterial {...GOLD} />
        </mesh>
        {[0, 1, 2, 3, 4].map((i) => {
          const a = (i / 5) * Math.PI * 2;
          return (
            <group key={i} position={[Math.cos(a) * 0.29, 0.24, Math.sin(a) * 0.29]}>
              <mesh position={[0, 0.12, 0]}>
                <coneGeometry args={[0.07, 0.26, 12]} />
                <meshStandardMaterial {...GOLD} />
              </mesh>
              <mesh position={[0, 0.27, 0]}>
                <sphereGeometry args={[0.05, 14, 10]} />
                <meshStandardMaterial color={["#e63946", "#3a86ff", "#2a9d8f"][i % 3]} emissive={["#e63946", "#3a86ff", "#2a9d8f"][i % 3]} emissiveIntensity={1.2} />
              </mesh>
            </group>
          );
        })}
      </group>
    );

  // star (default)
  return (
    <mesh geometry={star} position={[0, 0.3, 0]} castShadow>
      <meshStandardMaterial color="#ffd23f" emissive="#ffb703" emissiveIntensity={3.2} metalness={0.5} roughness={0.25} />
    </mesh>
  );
}
