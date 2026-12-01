"use client";

import { memo, useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Billboard, Environment, Lightformer, Stars } from "@react-three/drei";
import { Glitter } from "./Glitter";
import * as THREE from "three";
import type { Atmosphere } from "@/lib/types";
import { makeSpriteTexture, softenPoints } from "@/lib/sprites";

/** low: plain; mid: + shadows & sparkles; high: same, rendered at a higher pixel density (sharper) */
export type Quality = "high" | "mid" | "low";

// ---- Sky dome + wrap-around aurora ------------------------------------
const SKY_VERT = /* glsl */ `
varying vec3 vPos;
void main() {
  vPos = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const SKY_FRAG = /* glsl */ `
varying vec3 vPos;
uniform vec3 uTop;
uniform vec3 uHorizon;
void main() {
  float h = clamp(normalize(vPos).y, 0.0, 1.0);
  vec3 col = mix(uHorizon, uTop, pow(h, 0.55));
  gl_FragColor = vec4(col, 1.0);
}`;

function SkyDome({ top, horizon }: { top: string; horizon: string }) {
  const uniforms = useMemo(
    () => ({ uTop: { value: new THREE.Color(top) }, uHorizon: { value: new THREE.Color(horizon) } }),
    [top, horizon],
  );
  return (
    <mesh renderOrder={-10}>
      <sphereGeometry args={[110, 32, 20]} />
      <shaderMaterial
        vertexShader={SKY_VERT}
        fragmentShader={SKY_FRAG}
        uniforms={uniforms}
        side={THREE.BackSide}
        depthWrite={false}
        fog={false}
        toneMapped={false}
      />
    </mesh>
  );
}

const AURORA_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const AURORA_FRAG = /* glsl */ `
varying vec2 vUv;
uniform float uTime;
uniform vec3 uA;
uniform vec3 uB;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
void main() {
  float u = vUv.x;
  float v = vUv.y;
  // slowly drifting lower edge of the curtain
  float wave = noise(vec2(u * 12.0 + uTime * 0.18, uTime * 0.15)) * 0.32;
  float env = smoothstep(0.06 + wave * 0.6, 0.34 + wave, v) * (1.0 - smoothstep(0.7 + wave * 0.5, 1.0, v));
  // vertical light rays
  float rays = pow(noise(vec2(u * 160.0, uTime * 0.5)), 1.4);
  float streak = 0.5 + 0.5 * sin(u * 70.0 + noise(vec2(u * 7.0, uTime * 0.3)) * 7.0);
  float pulse = 0.55 + 0.45 * noise(vec2(u * 5.0 - uTime * 0.25, 7.0));
  float edge = smoothstep(0.0, 0.07, u) * (1.0 - smoothstep(0.93, 1.0, u));
  float a = env * (0.3 + 0.7 * rays * streak) * pulse * edge;
  vec3 col = mix(uA, uB, smoothstep(0.25, 1.0, v));
  gl_FragColor = vec4(col * a * 3.2, a);
}`;

function AuroraBand({
  a,
  b,
  radius,
  height,
  speed,
  y = 0,
}: {
  a: string;
  b: string;
  radius: number;
  height: number;
  speed: number;
  y?: number;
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
  // a ~300 degree wall wrapped around the scene, opening toward the camera
  const span = 5.2;
  return (
    <mesh position={[0, height / 2 - 8 + y, 0]} renderOrder={-5}>
      <cylinderGeometry args={[radius, radius, height, 200, 1, true, Math.PI - span / 2, span]} />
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
      <AuroraBand a="#2bff9a" b="#8a5cff" radius={62} height={44} speed={1} />
      <AuroraBand a="#35e0ff" b="#ff4fd8" radius={55} height={36} speed={0.7} y={2} />
      <AuroraBand a="#9dffb0" b="#2d6bff" radius={70} height={50} speed={1.3} y={-1} />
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
    <Glitter
      count={260}
      scale={[28, 1.4, 28]}
      position={[0, 0.5, 0]}
      size={1.8}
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
        onBeforeCompile={softenPoints}
      />
    </points>
  );
}

// ---- Sky, lights, reflections -----------------------------------------
function AtmosphereRigImpl({
  mode,
  quality,
}: {
  mode: Atmosphere;
  quality: Quality;
}) {
  const cfg = {
    day: { bg: "#a9cdef", fogFar: 38, amb: 0.55, ambC: "#f2f6ff", dir: 1.3, dirC: "#ffe9c4", env: 0.5 },
    night: { bg: "#150f2e", fogFar: 62, amb: 0.4, ambC: "#8a8fe8", dir: 0.7, dirC: "#9bb0ff", env: 0.55 },
    aurora: { bg: "#040b1f", fogFar: 72, amb: 0.5, ambC: "#6fe0d0", dir: 0.6, dirC: "#a9c4ff", env: 0.5 },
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
        castShadow={quality !== "low"}
        shadow-mapSize={quality === "high" ? [2048, 2048] : [1024, 1024]}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-camera-near={1}
        shadow-camera-far={40}
        shadow-bias={-0.0008}
        shadow-normalBias={0.05}
      />
      {/* procedural reflections so baubles & bells look metallic (no HDR download) */}
      <Environment resolution={128} environmentIntensity={cfg.env}>
        <Lightformer form="rect" intensity={night ? 1.2 : 3} position={[0, 7, 0]} rotation-x={Math.PI / 2} scale={[24, 24, 1]} color={night ? "#8aa0ff" : "#ffffff"} />
        <Lightformer form="rect" intensity={night ? 4 : 2} position={[-8, 3, 4]} rotation-y={Math.PI / 2} scale={[10, 6, 1]} color="#ffb36b" />
        <Lightformer form="rect" intensity={2} position={[8, 3, -4]} rotation-y={-Math.PI / 2} scale={[10, 6, 1]} color={night ? "#5fd0ff" : "#ffe9c4"} />
        <Lightformer form="circle" intensity={3} position={[0, 2, 9]} scale={6} color="#ffd9a0" />
      </Environment>
      {mode === "night" && <SkyDome top="#07041a" horizon="#2c2266" />}
      {mode === "aurora" && <SkyDome top="#030818" horizon="#0c4a5e" />}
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

/** memoised: parent re-renders must not rebuild the environment map (caused whole-screen flashes) */
export const AtmosphereRig = memo(AtmosphereRigImpl);
