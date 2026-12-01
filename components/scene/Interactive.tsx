"use client";

import { useMemo, useRef, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import { Glitter } from "./Glitter";
import * as THREE from "three";
import { makeWrapTexture } from "@/lib/treeKit";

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
        <Glitter count={24} scale={[1.8, 1.8, 1.8]} size={7} speed={1.8} color={sparkle} />
      </group>
    </group>
  );
}

export function GiftBox({ color, ribbon, s = 1 }: { color: string; ribbon: string; s?: number }) {
  const wrap = useMemo(() => makeWrapTexture(color, ribbon, color.charCodeAt(1) + color.charCodeAt(3)), [color, ribbon]);
  const rib = <meshStandardMaterial color={ribbon} roughness={0.28} metalness={0.4} emissive={ribbon} emissiveIntensity={0.08} />;
  return (
    <group scale={s}>
      <RoundedBox args={[0.6, 0.56, 0.6]} radius={0.04} smoothness={5} position={[0, 0.28, 0]} castShadow receiveShadow>
        <meshStandardMaterial map={wrap} roughness={0.5} metalness={0.05} />
      </RoundedBox>
      <RoundedBox args={[0.66, 0.13, 0.66]} radius={0.035} smoothness={5} position={[0, 0.59, 0]} castShadow receiveShadow>
        <meshStandardMaterial map={wrap} roughness={0.45} metalness={0.05} />
      </RoundedBox>
      <mesh position={[0, 0.28, 0]} castShadow>
        <boxGeometry args={[0.1, 0.575, 0.625]} />
        {rib}
      </mesh>
      <mesh position={[0, 0.28, 0]} castShadow>
        <boxGeometry args={[0.625, 0.575, 0.1]} />
        {rib}
      </mesh>
      <mesh position={[0, 0.595, 0]}>
        <boxGeometry args={[0.1, 0.14, 0.675]} />
        {rib}
      </mesh>
      <mesh position={[0, 0.595, 0]}>
        <boxGeometry args={[0.675, 0.14, 0.1]} />
        {rib}
      </mesh>
      {/* big satin bow */}
      {[-1, 1].map((d) => (
        <mesh key={d} position={[d * 0.13, 0.76, 0]} rotation={[0.25, 0, d * 0.7]} scale={[1.15, 1, 0.55]} castShadow>
          <torusGeometry args={[0.1, 0.034, 12, 24]} />
          {rib}
        </mesh>
      ))}
      {[-1, 1].map((d) => (
        <mesh key={`t${d}`} position={[d * 0.07, 0.7, 0.07]} rotation={[0.9, 0, d * 0.35]}>
          <boxGeometry args={[0.07, 0.2, 0.012]} />
          {rib}
        </mesh>
      ))}
      <mesh position={[0, 0.72, 0]} castShadow>
        <sphereGeometry args={[0.055, 16, 12]} />
        {rib}
      </mesh>
    </group>
  );
}
