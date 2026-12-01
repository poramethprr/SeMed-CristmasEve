"use client";

import { useMemo, useRef, type MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { makeFurTexture } from "@/lib/treeKit";

const BLACK = "#34343c";
const TAN = "#cf8a38";

/** The office dog: a black-and-tan street dog built like a gas cylinder. Faces +x. */
export function Dog({ speedRef, nipRef }: { speedRef?: MutableRefObject<number>; nipRef?: MutableRefObject<number> }) {
  const root = useRef<THREE.Group>(null);
  const legs = useRef<(THREE.Group | null)[]>([]);
  const tail = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const earR = useRef<THREE.Mesh>(null);
  const fur = useMemo(() => {
    const t = makeFurTexture().clone();
    t.repeat.set(3, 2);
    t.needsUpdate = true;
    return t;
  }, []);

  const LEG_X = [0.38, 0.38, -0.38, -0.38];
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const sp = Math.min(1.4, speedRef?.current ?? 0);
    const ph = t * (7 + sp * 4);
    // waddle: stubby legs shuffle, the barrel rolls side to side and bobs
    legs.current.forEach((l, i) => {
      if (!l) return;
      const o = ph + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI : 0);
      l.position.x = LEG_X[i] + Math.sin(o) * 0.13 * sp;
      l.position.y = Math.max(0, Math.cos(o)) * 0.07 * sp;
    });
    if (root.current) {
      root.current.rotation.x = Math.sin(ph) * 0.07 * sp;
      root.current.position.y = Math.abs(Math.sin(ph)) * 0.05 * sp;
    }
    if (tail.current) {
      tail.current.rotation.y = Math.sin(t * (9 + sp * 6)) * 0.55;
      tail.current.rotation.z = -0.9 + Math.sin(t * 2.1) * 0.1;
    }
    // heavy breathing: the big belly heaves
    if (body.current) body.current.scale.set(1, 1 + Math.sin(t * 2.4) * 0.025, 1 + Math.sin(t * 2.4) * 0.03);
    if (head.current) {
      const nip = nipRef?.current ?? 0;
      head.current.rotation.z = Math.sin(t * 0.8) * 0.06 - nip * 0.5;
      head.current.rotation.y = Math.sin(t * 0.5) * 0.25 * (1 - sp * 0.7);
      head.current.position.x = 0.86 + nip * 0.22;
    }
    if (earR.current) earR.current.rotation.x = -0.9 + Math.sin(t * 1.3) * 0.05;
  });

  const black = <meshStandardMaterial color={BLACK} map={fur} roughness={0.85} />;
  const tan = <meshStandardMaterial color={TAN} map={fur} roughness={0.9} />;
  return (
    <group ref={root}>
      {/* the barrel: a fat horizontal capsule — gas-tank shaped */}
      <group ref={body} position={[0, 0.62, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 1.02]} castShadow>
          <capsuleGeometry args={[0.5, 0.36, 12, 28]} />
          {black}
        </mesh>
        {/* tan chest / belly */}
        <mesh position={[0.34, -0.1, 0]} scale={[0.7, 0.9, 0.9]}>
          <sphereGeometry args={[0.48, 20, 16]} />
          {tan}
        </mesh>
        {/* strong, thick neck so the head reads clearly */}
        <mesh position={[0.62, 0.34, 0]} rotation={[0, 0, -0.85]} castShadow>
          <cylinderGeometry args={[0.22, 0.3, 0.55, 20]} />
          {black}
        </mesh>
        <mesh position={[0.62, 0.2, 0]} rotation={[0, 0, -0.85]} scale={[1, 1, 1.02]}>
          <cylinderGeometry args={[0.2, 0.27, 0.45, 20]} />
          {tan}
        </mesh>
        <mesh position={[0, -0.34, 0]} scale={[1.3, 0.5, 0.85]}>
          <sphereGeometry args={[0.4, 20, 14]} />
          {tan}
        </mesh>
        {/* collar with a bell */}
        <mesh position={[0.76, 0.36, 0]} rotation={[0, 0, -0.85]}>
          <torusGeometry args={[0.28, 0.04, 10, 24]} />
          <meshStandardMaterial color="#c1121f" roughness={0.5} />
        </mesh>
        <mesh position={[0.9, 0.16, 0]}>
          <sphereGeometry args={[0.05, 12, 10]} />
          <meshStandardMaterial color="#ffd23f" metalness={0.9} roughness={0.25} />
        </mesh>
      </group>

      {/* short stubby legs: black fur above, tan below, pale paws */}
      {[[0.38, 0.3], [0.38, -0.3], [-0.38, 0.3], [-0.38, -0.3]].map(([x, z], i) => (
        <group
          key={i}
          position={[x, 0, z]}
          ref={(el) => {
            legs.current[i] = el;
          }}
        >
          <mesh position={[0, 0.3, 0]} castShadow>
            <cylinderGeometry args={[0.12, 0.1, 0.2, 14]} />
            {black}
          </mesh>
          <mesh position={[0, 0.13, 0]} castShadow>
            <cylinderGeometry args={[0.095, 0.08, 0.26, 14]} />
            {tan}
          </mesh>
          <mesh position={[0.03, 0.03, 0]} scale={[1.3, 0.6, 1]}>
            <sphereGeometry args={[0.085, 12, 10]} />
            <meshStandardMaterial color="#d9d0c2" roughness={0.9} />
          </mesh>
        </group>
      ))}

      {/* tail: thick, curled up and wagging */}
      <group ref={tail} position={[-0.56, 0.74, 0]} rotation={[0, 0, -0.9]}>
        <mesh position={[-0.2, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <capsuleGeometry args={[0.065, 0.3, 6, 12]} />
          {black}
        </mesh>
      </group>

      {/* head */}
      <group ref={head} position={[0.98, 1.0, 0]}>
        <mesh scale={[1.05, 0.95, 1]} castShadow>
          <sphereGeometry args={[0.3, 28, 22]} />
          {black}
        </mesh>
        {/* long muzzle, tan cheeks, dark nose */}
        <mesh position={[0.3, -0.07, 0]} scale={[1.5, 0.78, 0.9]} castShadow>
          <sphereGeometry args={[0.18, 22, 16]} />
          {black}
        </mesh>
        {[-1, 1].map((z) => (
          <mesh key={`ch${z}`} position={[0.26, -0.11, z * 0.12]} scale={[1.3, 0.8, 0.55]}>
            <sphereGeometry args={[0.15, 14, 10]} />
            {tan}
          </mesh>
        ))}
        <mesh position={[0.55, -0.04, 0]}>
          <sphereGeometry args={[0.065, 16, 12]} />
          <meshStandardMaterial color="#0c0c0e" roughness={0.2} />
        </mesh>
        {/* eyes + tan eyebrow spots + a worried look */}
        {[-1, 1].map((z) => (
          <group key={`e${z}`} position={[0.23, 0.09, z * 0.14]}>
            <mesh scale={[0.8, 1, 0.7]}>
              <sphereGeometry args={[0.055, 14, 12]} />
              <meshStandardMaterial color="#5a2d0c" roughness={0.15} />
            </mesh>
            <mesh position={[0.03, 0.012, z * 0.01]}>
              <sphereGeometry args={[0.012, 8, 6]} />
              <meshBasicMaterial color="#fff" />
            </mesh>
            <mesh position={[0.0, 0.1, 0]} rotation={[0, 0, z * 0.25]} scale={[1.5, 0.8, 1]}>
              <sphereGeometry args={[0.04, 10, 8]} />
              {tan}
            </mesh>
          </group>
        ))}
        {/* ears: left stands up, right one is half flopped */}
        <mesh position={[-0.02, 0.33, -0.15]} rotation={[0.35, 0, -0.1]} scale={[0.7, 1, 0.35]} castShadow>
          <coneGeometry args={[0.2, 0.5, 16]} />
          {black}
        </mesh>
        <mesh position={[-0.02, 0.3, -0.15]} rotation={[0.35, 0, -0.1]} scale={[0.45, 0.8, 0.2]}>
          <coneGeometry args={[0.2, 0.5, 14]} />
          {tan}
        </mesh>
        <mesh ref={earR} position={[0.0, 0.26, 0.18]} rotation={[-0.9, 0, 0.1]} scale={[0.7, 1, 0.35]} castShadow>
          <coneGeometry args={[0.2, 0.46, 16]} />
          {black}
        </mesh>
        {/* a tiny Santa hat, because it is Christmas */}
        <group position={[0.0, 0.34, 0.0]} rotation={[0, 0, -0.35]} scale={0.9}>
          <mesh>
            <coneGeometry args={[0.16, 0.3, 20]} />
            <meshStandardMaterial color="#d90429" roughness={0.85} />
          </mesh>
          <mesh position={[0, -0.13, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.14, 0.04, 10, 22]} />
            <meshStandardMaterial color="#fafafa" roughness={1} />
          </mesh>
          <mesh position={[0, 0.16, 0]}>
            <sphereGeometry args={[0.05, 12, 10]} />
            <meshStandardMaterial color="#fafafa" roughness={1} />
          </mesh>
        </group>
      </group>
    </group>
  );
}
