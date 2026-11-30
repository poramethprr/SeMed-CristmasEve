"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Billboard, Environment, Lightformer, Sparkles, Stars } from "@react-three/drei";
import * as THREE from "three";
import type { Atmosphere } from "@/lib/types";
import { makeSpriteTexture } from "@/lib/sprites";

export type Quality = "high" | "low";

// ---- Aurora (shader curtains) -----------------------------------------
const AURORA_VERT = /* glsl */ `
varying vec2 vUv;
uniform float uTime;
void main() {
  vUv = uv;
  vec3 p = position;
  p.y += sin(p.x * 0.25 + uTime * 0.6) * 1.2 + sin(p.x * 0.11 - uTime * 0.35) * 0.9;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`;
const AURORA_FRAG = /* glsl */ `
varying vec2 vUv;
uniform float uTime;
uniform vec3 uA;
uniform vec3 uB;
void main() {
  float curtain = 0.5 + 0.5 * sin(vUv.x * 22.0 + uTime * 0.8 + sin(vUv.x * 7.0 + uTime * 0.3) * 2.2);
  float curtain2 = 0.5 + 0.5 * sin(vUv.x * 9.0 - uTime * 0.5);
  float fade = smoothstep(0.0, 0.22, vUv.y) * (1.0 - smoothstep(0.5, 1.0, vUv.y));
  float a = (curtain * 0.7 + curtain2 * 0.3) * fade;
  vec3 col = mix(uA, uB, vUv.y);
  gl_FragColor = vec4(col * a * 2.2, a * 0.85);
}`;

function AuroraCurtain({
  a,
  b,
  y,
  z,
  speed,
}: {
  a: string;
  b: string;
  y: number;
  z: number;
  speed: number;
}) {
  const mat = useRef<THREE.ShaderMaterial>(null);
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uA: { value: new THREE.Color(a) },
      uB: { value: new THREE.Color(b) },
    }),
    [a, b],
  );
  useFrame(({ clock }) => {
    if (mat.current) mat.current.uniforms.uTime.value = clock.elapsedTime * speed;
  });
  return (
    <mesh position={[0, y, z]}>
      <planeGeometry args={[90, 16, 80, 1]} />
      <shaderMaterial
        ref={mat}
        vertexShader={AURORA_VERT}
        fragmentShader={AURORA_FRAG}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        side={THREE.DoubleSide}
        blending={THREE.AdditiveBlending}
        fog={false}
        toneMapped={false}
      />
    </mesh>
  );
}

function Aurora() {
  return (
    <group>
      <AuroraCurtain a="#2bff9a" b="#7a5cff" y={16} z={-34} speed={1} />
      <AuroraCurtain a="#35d6ff" b="#ff5de0" y={19} z={-40} speed={0.7} />
      <AuroraCurtain a="#7dffb0" b="#2d6bff" y={14} z={-30} speed={1.3} />
    </group>
  );
}

// ---- Moon --------------------------------------------------------------
function Moon() {
  const glow = useMemo(() => makeSpriteTexture("glow"), []);
  return (
    <group position={[-22, 26, -40]}>
      <mesh>
        <sphereGeometry args={[3, 32, 24]} />
        <meshBasicMaterial color={[2.6, 2.5, 2.1]} toneMapped={false} fog={false} />
      </mesh>
      <Billboard>
        <mesh>
          <planeGeometry args={[26, 26]} />
          <meshBasicMaterial
            map={glow}
            color={[0.5, 0.65, 1.3]}
            transparent
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
            fog={false}
          />
        </mesh>
      </Billboard>
    </group>
  );
}

// ---- Glowing lantern posts --------------------------------------------
const LANTERNS: [number, number][] = [
  [-8, 6], [8, 6], [-10.5, -1], [10.5, -1], [-5.5, 9.5], [5.5, 9.5],
];
export function Lanterns({ night }: { night: boolean }) {
  const glow = useMemo(() => makeSpriteTexture("glow"), []);
  const k = night ? 3.2 : 1.2;
  return (
    <group>
      {LANTERNS.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, 0.9, 0]}>
            <cylinderGeometry args={[0.05, 0.07, 1.8, 6]} />
            <meshStandardMaterial color="#2b2d3a" metalness={0.6} roughness={0.5} />
          </mesh>
          <mesh position={[0, 1.95, 0]}>
            <sphereGeometry args={[0.2, 14, 10]} />
            <meshBasicMaterial color={[k, k * 0.72, k * 0.28]} toneMapped={false} />
          </mesh>
          <Billboard position={[0, 1.95, 0]}>
            <mesh>
              <planeGeometry args={[night ? 2.6 : 1.4, night ? 2.6 : 1.4]} />
              <meshBasicMaterial
                map={glow}
                color={[1.4, 0.85, 0.3]}
                transparent
                opacity={night ? 0.9 : 0.4}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
          </Billboard>
        </group>
      ))}
    </group>
  );
}

export function GroundSparkles() {
  return (
    <Sparkles
      count={260}
      scale={[28, 1.4, 28]}
      position={[0, 0.5, 0]}
      size={2.6}
      speed={0.15}
      opacity={0.9}
      color="#dff0ff"
    />
  );
}

// ---- Fireworks (Christmas Day) ----------------------------------------
const BURSTS = 7;
const PER = 150;
export function Fireworks() {
  const geo = useRef<THREE.BufferGeometry>(null);
  const tex = useMemo(() => makeSpriteTexture("glow"), []);
  const pos = useMemo(() => new Float32Array(BURSTS * PER * 3).fill(-999), []);
  const col = useMemo(() => new Float32Array(BURSTS * PER * 3), []);
  const timer = useRef(0.3);

  useEffect(() => {
    const g = geo.current;
    if (!g) return;
    g.userData.vel = new Float32Array(BURSTS * PER * 3);
    g.userData.age = new Float32Array(BURSTS).fill(-1);
    g.userData.rgb = new Float32Array(BURSTS * 3);
  }, []);

  useFrame((_, dt) => {
    const g = geo.current;
    if (!g || !g.userData.vel) return;
    const p = g.attributes.position.array as Float32Array;
    const c = g.attributes.color.array as Float32Array;
    const vel = g.userData.vel as Float32Array;
    const age = g.userData.age as Float32Array;
    const rgb = g.userData.rgb as Float32Array;

    timer.current -= dt;
    if (timer.current <= 0) {
      timer.current = 0.5 + Math.random() * 0.9;
      const b = age.findIndex((a) => a < 0);
      if (b >= 0) {
        const cx = (Math.random() - 0.5) * 22;
        const cy = 9 + Math.random() * 7;
        const cz = -4 - Math.random() * 10;
        const color = new THREE.Color().setHSL(Math.random(), 1, 0.6);
        rgb[b * 3] = color.r;
        rgb[b * 3 + 1] = color.g;
        rgb[b * 3 + 2] = color.b;
        age[b] = 0;
        for (let i = 0; i < PER; i++) {
          const k = (b * PER + i) * 3;
          const u = Math.random() * 2 - 1;
          const th = Math.random() * Math.PI * 2;
          const s = Math.sqrt(1 - u * u);
          const sp = 3 + Math.random() * 3;
          vel[k] = s * Math.cos(th) * sp;
          vel[k + 1] = u * sp;
          vel[k + 2] = s * Math.sin(th) * sp;
          p[k] = cx;
          p[k + 1] = cy;
          p[k + 2] = cz;
        }
      }
    }

    for (let b = 0; b < BURSTS; b++) {
      if (age[b] < 0) continue;
      age[b] += dt;
      const fade = Math.max(0, 1 - age[b] / 2.3);
      for (let i = 0; i < PER; i++) {
        const k = (b * PER + i) * 3;
        vel[k + 1] -= 2.4 * dt;
        vel[k] *= 0.985;
        vel[k + 1] *= 0.985;
        vel[k + 2] *= 0.985;
        p[k] += vel[k] * dt;
        p[k + 1] += vel[k + 1] * dt;
        p[k + 2] += vel[k + 2] * dt;
        const f = fade * fade * 3;
        c[k] = rgb[b * 3] * f;
        c[k + 1] = rgb[b * 3 + 1] * f;
        c[k + 2] = rgb[b * 3 + 2] * f;
      }
      if (age[b] > 2.4) {
        age[b] = -1;
        for (let i = 0; i < PER; i++) p[(b * PER + i) * 3 + 1] = -999;
      }
    }
    g.attributes.position.needsUpdate = true;
    g.attributes.color.needsUpdate = true;
  });

  return (
    <points frustumCulled={false}>
      <bufferGeometry ref={geo}>
        <bufferAttribute attach="attributes-position" args={[pos, 3]} />
        <bufferAttribute attach="attributes-color" args={[col, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={tex}
        size={0.7}
        sizeAttenuation
        vertexColors
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
        fog={false}
      />
    </points>
  );
}

// ---- Sky, lights, reflections -----------------------------------------
export function AtmosphereRig({
  mode,
  quality,
}: {
  mode: Atmosphere;
  quality: Quality;
}) {
  const cfg = {
    day: { bg: "#bfe3ff", fogFar: 38, amb: 0.9, ambC: "#ffffff", dir: 2.0, dirC: "#fff1d6", env: 0.8 },
    night: { bg: "#150f2e", fogFar: 34, amb: 0.4, ambC: "#8a8fe8", dir: 0.7, dirC: "#9bb0ff", env: 0.55 },
    aurora: { bg: "#040b1f", fogFar: 42, amb: 0.35, ambC: "#6fe0d0", dir: 0.6, dirC: "#a9c4ff", env: 0.5 },
  }[mode];
  const night = mode !== "day";
  return (
    <>
      <color attach="background" args={[cfg.bg]} />
      <fog attach="fog" args={[cfg.bg, mode === "day" ? 22 : 14, mode === "day" ? 60 : cfg.fogFar]} />
      <ambientLight intensity={cfg.amb} color={cfg.ambC} />
      <directionalLight
        position={[7, 13, 9]}
        intensity={cfg.dir}
        color={cfg.dirC}
        castShadow={quality === "high"}
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-camera-near={1}
        shadow-camera-far={40}
        shadow-bias={-0.0004}
      />
      {/* procedural reflections so baubles & bells look metallic (no HDR download) */}
      <Environment resolution={128} environmentIntensity={cfg.env}>
        <Lightformer form="rect" intensity={night ? 1.2 : 3} position={[0, 7, 0]} rotation-x={Math.PI / 2} scale={[24, 24, 1]} color={night ? "#8aa0ff" : "#ffffff"} />
        <Lightformer form="rect" intensity={night ? 4 : 2} position={[-8, 3, 4]} rotation-y={Math.PI / 2} scale={[10, 6, 1]} color="#ffb36b" />
        <Lightformer form="rect" intensity={2} position={[8, 3, -4]} rotation-y={-Math.PI / 2} scale={[10, 6, 1]} color={night ? "#5fd0ff" : "#ffe9c4"} />
        <Lightformer form="circle" intensity={3} position={[0, 2, 9]} scale={6} color="#ffd9a0" />
      </Environment>
      {night && (
        <>
          <Stars radius={80} depth={40} count={2600} factor={5} saturation={0.4} fade speed={1.2} />
          <Moon />
        </>
      )}
      {mode === "aurora" && <Aurora />}
    </>
  );
}
