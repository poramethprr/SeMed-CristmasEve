"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { makeFlameTexture, makeSpriteTexture, softenPoints } from "@/lib/sprites";
import { Glitter } from "./Glitter";
import { makeBarkTexture, makeRockGeometry, makeKnitTexture, makeBoughGeometry, makeNeedleTexture, makeSnowTexture, makeStockingShape, makeTerrainGeometry } from "@/lib/treeKit";
import { GiftBox, Interactive } from "./Interactive";
import { DROP_SLOTS, Elf, Reindeer, RoamingDog, drops, walkers } from "./Characters";
import { PINE_SPOTS, ROCK_SPOTS, pushOut } from "@/lib/obstacles";
import { emitPuff, puffs } from "@/lib/fx";
import { Building } from "./Building";
import { Cabin, CandyCanes, MiniTrees, Pond, StringLights } from "./Scenery";
import { PROP_MESSAGES } from "@/lib/items";

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const DOG_LINES = [
  "🐶 โฮ่ง! หมาถังแก๊สประจำบริษัทมาแล้ว อย่าเพิ่งให้ขนมนะ… เอ้ย ให้ก็ได้!",
  "🐶 ตัวกลมๆ แบบนี้คือกำลังสะสมพลังงานไว้ใช้ตอนคริสต์มาส!",
  "🐶 หมาถังแก๊ส: บรรจุความน่ารักเต็มถัง พร้อมส่งความสุขทุกห้องทำงาน",
  "🐶 โฮ่งๆ! ขอไก่ย่างสักไม้ได้ไหม วันนี้ใส่หมวกซานต้าแล้วนะ",
]; 

// ---- Ground & background ----------------------------------------------
const PINES = PINE_SPOTS;
const ROCKS = ROCK_SPOTS;

export function Ground() {
  const rocks = useMemo(() => [0, 1, 2, 3, 4, 5].map((i) => makeRockGeometry(i + 1)), []);
  const terrain = useMemo(() => makeTerrainGeometry(), []);
  const snow = useMemo(() => {
    const t = makeSnowTexture();
    t.repeat.set(9, 9);
    return t;
  }, []);
  const needle = useMemo(() => {
    const t = makeNeedleTexture();
    t.repeat.set(4, 2);
    return t;
  }, []);
  const boughs = useMemo(
    () => [makeBoughGeometry(1.2, 1.3, 2.3, 9), makeBoughGeometry(1.0, 1.2, 4.1, 10), makeBoughGeometry(0.78, 1.1, 6.7, 8), makeBoughGeometry(0.52, 1.0, 8.9, 7)],
    [],
  );
  return (
    <group>
      <mesh geometry={terrain} receiveShadow>
        <meshStandardMaterial map={snow} vertexColors roughness={0.9} metalness={0.02} />
      </mesh>
      <mesh position={[0, -0.62, 0]}>
        <cylinderGeometry args={[16.5, 16.5, 1.2, 48]} />
        <meshStandardMaterial color="#c9d6ec" roughness={1} />
      </mesh>
      {[[2.5, -2, 1.4], [-3, -3, 1.8], [5, 3, 1.1], [-5, 4, 1.3], [8, 4, 1.5]].map(([x, z, k], i) => (
        <mesh key={i} position={[x, 0, z]} scale={[k, 0.3, k]} receiveShadow>
          <sphereGeometry args={[1, 24, 14]} />
          <meshStandardMaterial map={snow} color="#ffffff" roughness={0.9} />
        </mesh>
      ))}
      {PINES.map(([x, z, k], i) => (
        <group key={i} position={[x, 0, z]} scale={[k * (0.88 + (i % 4) * 0.07), k * (0.82 + ((i * 3) % 5) * 0.11), k * (0.88 + (i % 4) * 0.07)]} rotation={[((i % 3) - 1) * 0.025, i * 1.3, ((i % 2) - 0.5) * 0.04]}>
          <mesh position={[0, 0.45, 0]} castShadow>
            <cylinderGeometry args={[0.14, 0.22, 0.9, 10]} />
            <meshStandardMaterial color="#4b2f19" roughness={1} />
          </mesh>
          {[0.5, 1.2, 1.85, 2.45].map((y, j) => (
            <mesh key={j} geometry={boughs[j]} position={[0, y + 0.65, 0]} castShadow receiveShadow>
              <meshStandardMaterial map={needle} vertexColors roughness={0.9} />
            </mesh>
          ))}
        </group>
      ))}
      {/* snowy boulders */}
      {ROCKS.map(([x, z, k, sd], i) => (
        <mesh key={i} geometry={rocks[sd % rocks.length]} position={[x, 0.02, z]} scale={k} rotation={[0, i * 2.1, 0]} castShadow receiveShadow>
          <meshStandardMaterial vertexColors roughness={0.95} />
        </mesh>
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
        onBeforeCompile={softenPoints}
      />
    </points>
  );
}

// ---- Interactive props -------------------------------------------------
function Snowman() {
  const snow = <meshStandardMaterial color="#f7faff" roughness={0.85} />;
  const coal = <meshStandardMaterial color="#15151a" roughness={0.5} />;
  const wood = <meshStandardMaterial color="#4a2f18" roughness={1} />;
  return (
    <group>
      <mesh position={[0, 0.5, 0]} castShadow>
        <sphereGeometry args={[0.55, 32, 24]} />
        {snow}
      </mesh>
      <mesh position={[0, 1.25, 0]} castShadow>
        <sphereGeometry args={[0.4, 32, 24]} />
        {snow}
      </mesh>
      <mesh position={[0, 1.8, 0]} castShadow>
        <sphereGeometry args={[0.28, 32, 24]} />
        {snow}
      </mesh>
      {/* carrot nose */}
      <mesh position={[0, 1.78, 0.36]} rotation={[Math.PI / 2, 0, 0]}>
        <coneGeometry args={[0.05, 0.3, 14]} />
        <meshStandardMaterial color="#ff8c1a" roughness={0.6} />
      </mesh>
      {[-0.1, 0.1].map((x) => (
        <mesh key={x} position={[x, 1.88, 0.25]}>
          <sphereGeometry args={[0.032, 10, 8]} />
          {coal}
        </mesh>
      ))}
      {/* smile */}
      {[-0.12, -0.06, 0, 0.06, 0.12].map((x, i) => (
        <mesh key={x} position={[x, 1.7 + (i === 0 || i === 4 ? 0.03 : i === 2 ? -0.005 : 0.01), 0.27]}>
          <sphereGeometry args={[0.017, 8, 6]} />
          {coal}
        </mesh>
      ))}
      {/* buttons */}
      {[0.95, 1.18, 1.4].map((y, i) => (
        <mesh key={y} position={[0, y, 0.52 - i * 0.1]}>
          <sphereGeometry args={[0.04, 10, 8]} />
          {coal}
        </mesh>
      ))}
      {/* stick arms */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.36, 1.2, 0]} rotation={[0, 0, -s * 1.0]}>
          <mesh position={[0, 0.3, 0]}>
            <cylinderGeometry args={[0.018, 0.028, 0.7, 6]} />
            {wood}
          </mesh>
          <mesh position={[0.07, 0.5, 0]} rotation={[0, 0, -0.7]}>
            <cylinderGeometry args={[0.01, 0.018, 0.22, 5]} />
            {wood}
          </mesh>
        </group>
      ))}
      {/* top hat */}
      <mesh position={[0, 2.04, 0]} castShadow>
        <cylinderGeometry args={[0.19, 0.21, 0.3, 24]} />
        <meshStandardMaterial color="#1c1c22" roughness={0.45} />
      </mesh>
      <mesh position={[0, 1.93, 0]}>
        <cylinderGeometry args={[0.36, 0.36, 0.035, 28]} />
        <meshStandardMaterial color="#1c1c22" roughness={0.45} />
      </mesh>
      <mesh position={[0, 1.98, 0]}>
        <cylinderGeometry args={[0.215, 0.215, 0.07, 24]} />
        <meshStandardMaterial color="#c1121f" roughness={0.6} />
      </mesh>
      {/* knitted scarf with a tail */}
      <mesh position={[0, 1.52, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.31, 0.075, 12, 28]} />
        <meshStandardMaterial color="#d62828" roughness={0.95} />
      </mesh>
      <mesh position={[0.2, 1.3, 0.28]} rotation={[0.2, 0, 0.1]}>
        <boxGeometry args={[0.13, 0.42, 0.04]} />
        <meshStandardMaterial color="#d62828" roughness={0.95} />
      </mesh>
      <mesh position={[0.2, 1.17, 0.3]} rotation={[0.2, 0, 0.1]}>
        <boxGeometry args={[0.13, 0.04, 0.045]} />
        <meshStandardMaterial color="#ffffff" roughness={0.95} />
      </mesh>
    </group>
  );
}

function Campfire() {
  const flames = useRef<(THREE.Sprite | null)[]>([]);
  const light = useRef<THREE.PointLight>(null);
  const flame = useMemo(() => makeFlameTexture(), []);
  const bark = useMemo(() => {
    const t = makeBarkTexture().clone();
    t.repeat.set(1, 2);
    t.needsUpdate = true;
    return t;
  }, []);
  const rocks = useMemo(() => [makeRockGeometry(11), makeRockGeometry(12), makeRockGeometry(13)], []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    flames.current.forEach((s, i) => {
      if (!s) return;
      const w = 0.5 + i * -0.06;
      const f = 1 + Math.sin(t * (9 + i * 2.3) + i * 2) * 0.16 + Math.sin(t * 17 + i) * 0.08;
      s.scale.set(w * (1 + Math.sin(t * 7 + i) * 0.1), (0.95 - i * 0.14) * f, 1);
      s.position.x = Math.sin(t * 5 + i * 1.7) * 0.05;
      s.position.y = (0.95 - i * 0.14) * f * 0.5 + 0.16;
    });
    if (light.current) light.current.intensity = 9 + Math.sin(t * 11) * 2 + Math.sin(t * 23);
  });
  return (
    <group>
      {Array.from({ length: 9 }, (_, i) => (
        <mesh
          key={i}
          geometry={rocks[i % 3]}
          position={[Math.cos((i / 9) * Math.PI * 2) * 0.64, 0.05, Math.sin((i / 9) * Math.PI * 2) * 0.64]}
          rotation={[0, i * 1.9, 0]}
          scale={0.17 + (i % 3) * 0.025}
          castShadow
        >
          <meshStandardMaterial vertexColors roughness={1} />
        </mesh>
      ))}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.56, 28]} />
        <meshStandardMaterial color="#17110e" roughness={1} />
      </mesh>
      {/* glowing embers */}
      <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.34, 24]} />
        <meshBasicMaterial color={[3, 0.8, 0.12]} toneMapped={false} transparent opacity={0.85} />
      </mesh>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh
          key={i}
          position={[Math.cos(i * 1.26) * 0.22, 0.14, Math.sin(i * 1.26) * 0.22]}
          rotation={[Math.PI / 2 - 0.3, 0, i * 1.26 + 1.57]}
          castShadow
        >
          <cylinderGeometry args={[0.065, 0.075, 0.66, 14]} />
          <meshStandardMaterial map={bark} color="#8b6a48" roughness={1} />
        </mesh>
      ))}
      {/* flame tongues: soft additive sprites */}
      {[0, 1, 2, 3].map((i) => (
        <sprite
          key={i}
          ref={(el) => {
            flames.current[i] = el;
          }}
          renderOrder={4}
        >
          <spriteMaterial map={flame} transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} color={[2.4 - i * 0.2, 1.5 - i * 0.2, 0.5]} />
        </sprite>
      ))}
      <Glitter count={16} scale={[0.5, 1.6, 0.5]} position={[0, 1.0, 0]} size={3} speed={0.9} color="#ffb14a" />
      <pointLight ref={light} position={[0, 0.7, 0]} color="#ff9a3c" intensity={9} distance={7} />
    </group>
  );
}

function BootStocking({ x, color, patch, delay = 0 }: { x: number; color: string; patch: string; delay?: number }) {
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
  const knit = useMemo(() => {
    const k = makeKnitTexture().clone();
    k.repeat.set(5, 6);
    k.needsUpdate = true;
    return k;
  }, []);
  const sway = useRef<THREE.Group>(null);
  const pop = useRef<THREE.Group>(null);
  const age = useRef(0);
  useFrame(({ clock }, dt) => {
    if (sway.current) sway.current.rotation.z = Math.sin(clock.elapsedTime * 1.3 + x * 3) * 0.045;
    // new wishes pop onto the mantel with a little bounce
    age.current += dt;
    const k = Math.min(1, Math.max(0, (age.current - delay) / 0.8));
    const c1 = 1.70158;
    const e = k >= 1 ? 1 : 1 + (c1 + 1) * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2);
    if (pop.current) {
      pop.current.scale.setScalar(Math.max(0.001, e));
      pop.current.position.y = (1 - k) * 0.6;
    }
  });
  const fur = "#fbfbf6";
  return (
    <group ref={sway} position={[x, 2.12, 0.18]}>
      <group ref={pop}>
      <group scale={0.62}>
        {/* hook */}
        <mesh position={[-0.1, 0.1, 0.08]} rotation={[0, 0, 0]}>
          <torusGeometry args={[0.09, 0.016, 6, 14]} />
          <meshStandardMaterial color="#e9b824" metalness={0.8} roughness={0.3} />
        </mesh>
        {/* knitted body */}
        <mesh geometry={geo} position={[0, 0, -0.08]} castShadow receiveShadow>
          <meshStandardMaterial color={color} map={knit} bumpMap={knit} bumpScale={0.9} roughness={0.95} />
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
    </group>
  );
}

const PATCHES = ["#f5f5f4", "#fde047", "#ffffff", "#fcd34d"];

function Mantel({ wishes }: { wishes: { id: string; color: string }[] }) {
  const boots = wishes.slice(-8);
  const W = 2.7;
  return (
    <group>
      {[-W, W].map((x) => (
        <mesh key={x} position={[x, 1.1, 0]} castShadow>
          <boxGeometry args={[0.16, 2.2, 0.16]} />
          <meshStandardMaterial color="#7a4b25" flatShading />
        </mesh>
      ))}
      <mesh position={[0, 2.2, 0]} castShadow>
        <boxGeometry args={[W * 2 + 0.3, 0.16, 0.24]} />
        <meshStandardMaterial color="#8a5630" flatShading />
      </mesh>
      {/* evergreen garland along the beam */}
      <mesh position={[0, 2.31, 0.02]} rotation={[0, 0, Math.PI / 2]}>
        <capsuleGeometry args={[0.07, W * 2, 4, 10]} />
        <meshStandardMaterial color="#1f7a4d" roughness={1} />
      </mesh>
      {[-2.4, -1.6, -0.8, 0, 0.8, 1.6, 2.4].map((x, i) => (
        <mesh key={x} position={[x, 2.36, 0.08]}>
          <sphereGeometry args={[0.04, 8, 6]} />
          <meshBasicMaterial color={new THREE.Color(["#ff4d4d", "#ffd84d", "#4dd2ff", "#7dff6b", "#ff7ee0"][i % 5]).multiplyScalar(3)} toneMapped={false} />
        </mesh>
      ))}
      {boots.length === 0 ? (
        <>
          <BootStocking x={-0.8} color="#c1121f" patch="#f5f5f4" />
          <BootStocking x={0} color="#15803d" patch="#fde047" />
          <BootStocking x={0.8} color="#1d4ed8" patch="#f5f5f4" />
        </>
      ) : (
        boots.map((w, i) => (
          <BootStocking
            key={w.id}
            x={(i - (boots.length - 1) / 2) * 0.64}
            color={w.color}
            patch={PATCHES[w.id.charCodeAt(0) % PATCHES.length]}
            delay={i * 0.12}
          />
        ))
      )}
    </group>
  );
}

const DROP_COLORS: [string, string][] = [["#d62828", "#ffd166"], ["#2a9d8f", "#ffffff"], ["#3a86ff", "#ff7eb6"], ["#8338ec", "#ffd166"], ["#f4a261", "#d62828"], ["#ff7eb6", "#ffffff"]];

/** gifts set down by elves / Santa: they drop, bounce, get kicked by passers-by, and are tidied away */
function DroppedGifts() {
  const refs = useRef<(THREE.Group | null)[]>([]);
  useFrame((_, dt) => {
    const dts = Math.min(dt, 0.05);
    const now = performance.now() / 1000;
    for (let i = 0; i < DROP_SLOTS; i++) {
      const g = refs.current[i];
      const d = drops[i];
      if (!g) continue;
      if (!d) {
        g.visible = false;
        continue;
      }
      const age = now - d.born;
      if (age > 40) {
        drops[i] = null;
        g.visible = false;
        continue;
      }
      // gravity + bounce
      d.vy -= 13 * dts;
      d.y += d.vy * dts;
      if (d.y <= 0) {
        d.y = 0;
        if (Math.abs(d.vy) > 1.2) {
          emitPuff(d.x, d.z, 4, 0.7);
          d.vy = -d.vy * 0.42;
        } else d.vy = 0;
      }
      // anyone walking into it shoves it along
      if (d.y < 0.3) {
        walkers.forEach((p) => {
          const dx = d.x - p[0];
          const dz = d.z - p[1];
          const dist = Math.hypot(dx, dz);
          if (dist < 0.75 && dist > 0.001) {
            d.vx += (dx / dist) * 5 * dts * 4;
            d.vz += (dz / dist) * 5 * dts * 4;
            if (d.vy === 0) d.vy = 1.6; // a little hop
          }
        });
      }
      const fr = d.y > 0 ? 1 : Math.exp(-dts * 4);
      d.vx *= fr;
      d.vz *= fr;
      d.x += d.vx * dts;
      d.z += d.vz * dts;
      [d.x, d.z] = pushOut(d.x, d.z, 0.35);
      const out = age > 38 ? Math.max(0, (40 - age) / 2) : 1;
      const c1 = 1.70158;
      const k = Math.min(1, age / 0.5);
      const pop = k >= 1 ? 1 : 1 + (c1 + 1) * Math.pow(k - 1, 3) + c1 * Math.pow(k - 1, 2);
      g.visible = true;
      g.position.set(d.x, d.y, d.z);
      g.rotation.set(d.vy * 0.05, age * Math.hypot(d.vx, d.vz) * 0.4, 0);
      g.scale.setScalar(Math.max(0.001, pop * out) * 0.9);
    }
  });
  return (
    <>
      {DROP_COLORS.map(([c, r], i) => (
        <group
          key={i}
          ref={(el) => {
            refs.current[i] = el;
          }}
          visible={false}
        >
          <GiftBox color={c} ribbon={r} />
        </group>
      ))}
    </>
  );
}

/** puffs of kicked-up snow (emitted by characters, bounces, landings) */
const PUFF_POOL = 48;
function SnowPuffs() {
  const refs = useRef<(THREE.Sprite | null)[]>([]);
  const tex = useMemo(() => makeSpriteTexture("snow"), []);
  useFrame((_, dt) => {
    const dts = Math.min(dt, 0.05);
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i];
      p.age += dts;
      if (p.age > p.life) {
        puffs.splice(i, 1);
        continue;
      }
      p.vy -= 2.2 * dts;
      p.x += p.vx * dts;
      p.y = Math.max(0.05, p.y + p.vy * dts);
      p.z += p.vz * dts;
    }
    for (let i = 0; i < PUFF_POOL; i++) {
      const sp = refs.current[i];
      if (!sp) continue;
      const p = puffs[i];
      if (!p) {
        sp.visible = false;
        continue;
      }
      const u = p.age / p.life;
      sp.visible = true;
      sp.position.set(p.x, p.y, p.z);
      sp.scale.setScalar(p.s * (1 + u * 2.2));
      (sp.material as THREE.SpriteMaterial).opacity = 0.75 * (1 - u);
    }
  });
  return (
    <>
      {Array.from({ length: PUFF_POOL }, (_, i) => (
        <sprite
          key={i}
          visible={false}
          ref={(el) => {
            refs.current[i] = el;
          }}
        >
          <spriteMaterial map={tex} transparent depthWrite={false} opacity={0.7} color="#ffffff" />
        </sprite>
      ))}
    </>
  );
}

/** a spring-damper "wobble": props rock back and forth when a character barges into them */
function Wobble({ x, z, r, children }: { x: number; z: number; r: number; children: React.ReactNode }) {
  const g = useRef<THREE.Group>(null);
  const st = useRef({ ax: 0, az: 0, vx: 0, vz: 0 });
  useFrame((_, dt) => {
    const o = g.current;
    if (!o) return;
    const s = st.current;
    const dts = Math.min(dt, 0.05);
    walkers.forEach((p) => {
      const dx = x - p[0];
      const dz = z - p[1];
      const d = Math.hypot(dx, dz);
      if (d < r + 0.45 && d > 0.001) {
        const push = (r + 0.45 - d) * 14 * dts;
        s.vz -= (dx / d) * push;
        s.vx += (dz / d) * push;
      }
    });
    s.vx += (-55 * s.ax - 4.5 * s.vx) * dts;
    s.vz += (-55 * s.az - 4.5 * s.vz) * dts;
    s.ax = Math.max(-0.4, Math.min(0.4, s.ax + s.vx * dts));
    s.az = Math.max(-0.4, Math.min(0.4, s.az + s.vz * dts));
    o.rotation.set(s.ax, 0, s.az);
  });
  return <group ref={g}>{children}</group>;
}

export function SceneProps({
  onMessage,
  onOpenWishes,
  wishes,
}: {
  onMessage: (m: string) => void;
  onOpenWishes: () => void;
  wishes: { id: string; color: string }[];
}) {
  const say = (k: keyof typeof PROP_MESSAGES) => () => onMessage(pick(PROP_MESSAGES[k]));
  return (
    <>
      {/* gifts around the tree */}
      <Interactive position={[1.9, 0, 2.2]} sparkle="#ff7eb6" onActivate={say("gift")}>
        <Wobble x={1.9} z={2.2} r={0.55}><GiftBox color="#d62828" ribbon="#ffd166" /></Wobble>
      </Interactive>
      <Interactive position={[1.2, 0, 2.9]} sparkle="#4cc9f0" onActivate={say("gift")}>
        <Wobble x={1.2} z={2.9} r={0.55}><GiftBox color="#2a9d8f" ribbon="#ffffff" s={0.75} /></Wobble>
      </Interactive>
      <Interactive position={[-1.8, 0, 2.5]} sparkle="#ffd166" onActivate={say("gift")}>
        <Wobble x={-1.8} z={2.5} r={0.55}><GiftBox color="#3a86ff" ribbon="#ff7eb6" s={0.9} /></Wobble>
      </Interactive>
      <Interactive position={[0.4, 0, 3.3]} sparkle="#b388eb" onActivate={say("gift")}>
        <Wobble x={0.4} z={3.3} r={0.55}><GiftBox color="#8338ec" ribbon="#ffd166" s={0.6} /></Wobble>
      </Interactive>
      <Interactive position={[-0.6, 0, 3.0]} sparkle="#ffffff" onActivate={say("gift")}>
        <Wobble x={-0.6} z={3.0} r={0.55}><GiftBox color="#f4a261" ribbon="#d62828" s={0.7} /></Wobble>
      </Interactive>

      {/* snowman family */}
      <Interactive position={[4.6, 0, 0.5]} sparkle="#ffffff" onActivate={say("snowman")}>
        <Wobble x={4.6} z={0.5} r={0.7}>
          <Snowman />
        </Wobble>
      </Interactive>
      <Interactive position={[5.8, 0, 1.4]} sparkle="#ffffff" onActivate={say("snowman")}>
        <Wobble x={5.8} z={1.4} r={0.5}>
          <group scale={0.62}>
            <Snowman />
          </group>
        </Wobble>
      </Interactive>

      <Interactive position={[-3, 0, 3.4]} sparkle="#ff9a3c" onActivate={say("fire")}>
        <Campfire />
      </Interactive>
      <group position={[-7, 0, 2.5]}>
        <Interactive position={[0, 0, 0]} sparkle="#ffffff" onActivate={onOpenWishes}>
          <Mantel wishes={wishes} />
        </Interactive>
      </group>
      <Interactive position={[-5.2, 0, 3.8]} sparkle="#ff7eb6" onActivate={say("gift")}>
        <Wobble x={-5.2} z={3.8} r={0.55}><GiftBox color="#ff7eb6" ribbon="#ffffff" s={0.65} /></Wobble>
      </Interactive>
      <Interactive position={[-7.8, 0, 3.6]} sparkle="#4cc9f0" onActivate={say("gift")}>
        <Wobble x={-7.8} z={3.6} r={0.55}><GiftBox color="#4cc9f0" ribbon="#d62828" s={0.8} /></Wobble>
      </Interactive>

      {/* the company building, set back behind the village */}
      <group position={[0.5, 0, -14.5]} rotation={[0, 0.3, 0]} scale={1.2}>
        <Building onActivate={() => onMessage("🏢 อาคาร SEMed — ศูนย์วิจัยทางการแพทย์อาชีวเวชศาสตร์ไทย สุขสันต์วันคริสต์มาสจากทุกคนที่นี่!")} />
      </group>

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
      {/* the office dog — "the gas-cylinder dog" */}
      <RoamingDog onActivate={() => onMessage(pick(DOG_LINES))} />
      <CandyCanes />
      <StringLights />
      <MiniTrees />

      <DroppedGifts />
      <SnowPuffs />
      {/* elves */}
      <Elf mode="walk" suit="#1f9d55" hat="#d62828" center={[0, 0, -0.5]} onTalk={say("elf")} />
      <Elf mode="walk" suit="#d62828" hat="#1f9d55" center={[5, 0, 3]} phase={0.4} onTalk={say("elf")} />
    </>
  );
}
