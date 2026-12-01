"use client";

import { useRef, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox, Sparkles } from "@react-three/drei";
import * as THREE from "three";

export function Interactive({
  position,
  sparkle = "#ffd166",
  onActivate,
  children,
}: {
  position: [number, number, number];
  sparkle?: string;
  onActivate: () => void;
  children: ReactNode;
}) {
  const bounce = useRef<THREE.Group>(null);
  const spark = useRef<THREE.Group>(null);
  const t = useRef(0);
  useFrame((_, dt) => {
    t.current = Math.max(0, t.current - dt * 1.3);
    const k = t.current;
    if (bounce.current) {
      bounce.current.position.y = Math.abs(Math.sin((1 - k) * Math.PI * 3)) * 0.45 * k;
      const sq = 1 + Math.sin((1 - k) * Math.PI * 6) * 0.1 * k;
      bounce.current.scale.set(sq, 2 - sq, sq);
    }
    if (spark.current) spark.current.visible = k > 0.05;
  });
  return (
    <group position={position}>
      <group
        ref={bounce}
        onClick={(e) => {
          e.stopPropagation();
          t.current = 1;
          onActivate();
        }}
        onPointerOver={() => (document.body.style.cursor = "pointer")}
        onPointerOut={() => (document.body.style.cursor = "")}
      >
        {children}
      </group>
      <group ref={spark} visible={false} position={[0, 0.8, 0]}>
        <Sparkles count={24} scale={[1.8, 1.8, 1.8]} size={7} speed={1.8} color={sparkle} />
      </group>
    </group>
  );
}

export function GiftBox({ color, ribbon, s = 1 }: { color: string; ribbon: string; s?: number }) {
  const rib = <meshStandardMaterial color={ribbon} roughness={0.3} metalness={0.35} />;
  return (
    <group scale={s}>
      <RoundedBox args={[0.6, 0.56, 0.6]} radius={0.035} smoothness={4} position={[0, 0.28, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={color} roughness={0.42} metalness={0.08} />
      </RoundedBox>
      <RoundedBox args={[0.65, 0.12, 0.65]} radius={0.03} smoothness={4} position={[0, 0.58, 0]} castShadow>
        <meshStandardMaterial color={color} roughness={0.4} metalness={0.08} />
      </RoundedBox>
      <mesh position={[0, 0.28, 0]}>
        <boxGeometry args={[0.1, 0.57, 0.62]} />
        {rib}
      </mesh>
      <mesh position={[0, 0.28, 0]}>
        <boxGeometry args={[0.62, 0.57, 0.1]} />
        {rib}
      </mesh>
      <mesh position={[0, 0.58, 0]}>
        <boxGeometry args={[0.1, 0.13, 0.66]} />
        {rib}
      </mesh>
      <mesh position={[0, 0.58, 0]}>
        <boxGeometry args={[0.66, 0.13, 0.1]} />
        {rib}
      </mesh>
      {[-1, 1].map((d) => (
        <mesh key={d} position={[d * 0.1, 0.72, 0]} rotation={[0, 0, d * 0.5]} castShadow>
          <torusGeometry args={[0.1, 0.028, 10, 22]} />
          {rib}
        </mesh>
      ))}
      <mesh position={[0, 0.68, 0]}>
        <sphereGeometry args={[0.05, 14, 10]} />
        {rib}
      </mesh>
    </group>
  );
}
