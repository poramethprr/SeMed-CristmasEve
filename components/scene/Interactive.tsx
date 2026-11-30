"use client";

import { useRef, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import { Sparkles } from "@react-three/drei";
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
  return (
    <group scale={s}>
      <mesh position={[0, 0.3, 0]}>
        <boxGeometry args={[0.6, 0.6, 0.6]} />
        <meshStandardMaterial color={color} flatShading />
      </mesh>
      <mesh position={[0, 0.3, 0]}>
        <boxGeometry args={[0.64, 0.1, 0.64]} />
        <meshStandardMaterial color={ribbon} />
      </mesh>
      <mesh position={[0, 0.3, 0]}>
        <boxGeometry args={[0.1, 0.64, 0.64]} />
        <meshStandardMaterial color={ribbon} />
      </mesh>
      <mesh position={[0, 0.68, 0]}>
        <octahedronGeometry args={[0.12]} />
        <meshStandardMaterial color={ribbon} />
      </mesh>
    </group>
  );
}

