"use client";

import { useEffect, useId, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Billboard, Sparkles } from "@react-three/drei";
import * as THREE from "three";
import { Interactive } from "./Interactive";
import { makeSpriteTexture } from "@/lib/sprites";
import { OBSTACLES, pushOut } from "@/lib/obstacles";

// walkers keep apart so they never pass through each other
const walkers = new Map<string, [number, number]>();

const SKIN = "#ffd7b5";

// ---- Elf ---------------------------------------------------------------
export type ElfMode = "walk" | "dance" | "wave";

export function Elf({
  suit,
  hat,
  mode,
  center,
  radius = 0,
  speed = 0.5,
  phase = 0,
  gift = false,
  onTalk,
}: {
  suit: string;
  hat: string;
  mode: ElfMode;
  center: [number, number, number];
  radius?: number;
  speed?: number;
  phase?: number;
  gift?: boolean;
  onTalk: () => void;
}) {
  const mover = useRef<THREE.Group>(null);
  const fig = useRef<THREE.Group>(null);
  const armL = useRef<THREE.Group>(null);
  const armR = useRef<THREE.Group>(null);
  const id = useRef(useId());
  const pos = useRef<[number, number] | null>(null);
  const head = useRef(0);
  const carrot = useRef(0);

  useEffect(() => {
    const key = id.current;
    return () => void walkers.delete(key);
  }, []);

  useFrame(({ clock }, dt) => {
    const m = mover.current;
    const f = fig.current;
    const L = armL.current;
    const R = armR.current;
    if (!m || !f || !L || !R) return;
    const t = clock.elapsedTime + phase * 10;
    if (mode === "walk") {
      // steer a smooth agent round its loop: chase a "carrot" on the circle, bend around obstacles
      const dts = Math.min(dt, 0.05);
      const sgn = speed < 0 ? -1 : 1;
      if (!pos.current) {
        carrot.current = phase * 10 * speed;
        pos.current = [center[0] + Math.cos(carrot.current) * radius, center[2] + Math.sin(carrot.current) * radius];
      }
      let [px, pz] = pos.current;
      const cx = center[0] + Math.cos(carrot.current) * radius;
      const cz = center[2] + Math.sin(carrot.current) * radius;
      const dx = cx - px;
      const dz = cz - pz;
      const dist = Math.hypot(dx, dz) || 0.001;
      if (dist < 1.1) carrot.current += sgn * Math.abs(speed) * dts;
      const ux = dx / dist;
      const uz = dz / dist;
      let ax = 0;
      let az = 0;
      const avoid = (ox: number, oz: number, r: number) => {
        const vx = px - ox;
        const vz = pz - oz;
        const d = Math.hypot(vx, vz) || 0.001;
        const reach = r + 1.3;
        if (d >= reach) return;
        const w = (reach - d) / 0.9;
        const nx = vx / d;
        const nz = vz / d;
        const side = -nz * ux + nx * uz >= 0 ? 1 : -1; // slide round on the side we are heading
        ax += (nx * 0.9 + -nz * side) * w;
        az += (nz * 0.9 + nx * side) * w;
      };
      for (const [ox, oz, r] of OBSTACLES) avoid(ox, oz, r);
      walkers.forEach((o, k) => {
        if (k !== id.current) avoid(o[0], o[1], 0.35);
      });
      const want = Math.atan2(ux + ax, uz + az);
      let diff = want - head.current;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      const maxTurn = 5 * dts;
      head.current += Math.max(-maxTurn, Math.min(maxTurn, diff));
      const v = Math.max(0.8, Math.abs(speed) * radius);
      px += Math.sin(head.current) * v * dts;
      pz += Math.cos(head.current) * v * dts;
      [px, pz] = pushOut(px, pz, 0.3);
      pos.current = [px, pz];
      walkers.set(id.current, [px, pz]);
      m.position.set(px, 0, pz);
      m.rotation.y = head.current;
      f.position.y = Math.abs(Math.sin(t * 9)) * 0.07;
      L.rotation.x = gift ? -1.1 : Math.sin(t * 9) * 0.7;
      R.rotation.x = gift ? -1.1 : -Math.sin(t * 9) * 0.7;
    } else if (mode === "dance") {
      m.position.set(center[0], 0, center[2]);
      f.position.y = Math.abs(Math.sin(t * 6)) * 0.28;
      f.rotation.y = Math.sin(t * 3) * 0.9;
      L.rotation.z = -(2.3 + Math.sin(t * 6) * 0.5);
      R.rotation.z = 2.3 + Math.cos(t * 6) * 0.5;
    } else {
      m.position.set(center[0], 0, center[2]);
      m.rotation.y = 0.25;
      R.rotation.z = 2.6 + Math.sin(t * 9) * 0.45;
      L.rotation.z = -0.15;
      f.rotation.y = Math.sin(t * 1.5) * 0.1;
    }
  });

  const arm = (ref: React.RefObject<THREE.Group | null>, x: number) => (
    <group ref={ref} position={[x, 0.82, 0]}>
      <mesh position={[0, -0.17, 0]}>
        <cylinderGeometry args={[0.055, 0.05, 0.34, 20]} />
        <meshStandardMaterial color={suit} />
      </mesh>
      <mesh position={[0, -0.37, 0]}>
        <sphereGeometry args={[0.065, 22, 16]} />
        <meshStandardMaterial color={SKIN} />
      </mesh>
    </group>
  );

  return (
    <group ref={mover} scale={1.05}>
      <Interactive position={[0, 0, 0]} sparkle="#7dff9a" onActivate={onTalk}>
        <group ref={fig}>
          {/* striped candy legs */}
          {[-0.09, 0.09].map((x, i) => (
            <mesh key={x} position={[x, 0.2, 0]}>
              <cylinderGeometry args={[0.07, 0.07, 0.4, 20]} />
              <meshStandardMaterial color={i ? "#ffffff" : "#d62828"} />
            </mesh>
          ))}
          {[-0.09, 0.09].map((x) => (
            <mesh key={`s${x}`} position={[x, 0.03, 0.05]}>
              <boxGeometry args={[0.12, 0.07, 0.2]} />
              <meshStandardMaterial color="#3b2a1a" />
            </mesh>
          ))}
          {/* tunic */}
          <mesh position={[0, 0.62, 0]}>
            <cylinderGeometry args={[0.2, 0.28, 0.5, 20]} />
            <meshStandardMaterial color={suit} />
          </mesh>
          <mesh position={[0, 0.46, 0]}>
            <cylinderGeometry args={[0.285, 0.285, 0.06, 20]} />
            <meshStandardMaterial color="#2b1a0d" />
          </mesh>
          <mesh position={[0, 0.46, 0.28]}>
            <boxGeometry args={[0.1, 0.08, 0.03]} />
            <meshStandardMaterial color="#ffd23f" metalness={0.8} roughness={0.3} />
          </mesh>
          {arm(armL, -0.27)}
          {arm(armR, 0.27)}
          {/* head */}
          <mesh position={[0, 1.0, 0]}>
            <sphereGeometry args={[0.2, 22, 16]} />
            <meshStandardMaterial color={SKIN} />
          </mesh>
          {[-0.07, 0.07].map((x) => (
            <mesh key={`e${x}`} position={[x, 1.03, 0.17]}>
              <sphereGeometry args={[0.025, 22, 16]} />
              <meshBasicMaterial color="#1b1b1b" />
            </mesh>
          ))}
          {[-0.12, 0.12].map((x) => (
            <mesh key={`c${x}`} position={[x, 0.97, 0.16]}>
              <sphereGeometry args={[0.035, 22, 16]} />
              <meshBasicMaterial color="#ff9eb5" />
            </mesh>
          ))}
          <mesh position={[0, 0.98, 0.2]}>
            <sphereGeometry args={[0.03, 22, 16]} />
            <meshStandardMaterial color="#ffb08a" />
          </mesh>
          {/* pointy ears */}
          {[-1, 1].map((s) => (
            <mesh key={`ear${s}`} position={[s * 0.21, 1.03, 0]} rotation={[0, 0, -s * 1.2]}>
              <coneGeometry args={[0.06, 0.2, 20]} />
              <meshStandardMaterial color={SKIN} />
            </mesh>
          ))}
          {/* hat */}
          <mesh position={[0, 1.2, 0]}>
            <cylinderGeometry args={[0.215, 0.215, 0.05, 20]} />
            <meshStandardMaterial color="#ffffff" />
          </mesh>
          <mesh position={[0.04, 1.45, 0]} rotation={[0, 0, -0.3]}>
            <coneGeometry args={[0.2, 0.5, 20]} />
            <meshStandardMaterial color={hat} />
          </mesh>
          <mesh position={[0.17, 1.7, 0]}>
            <sphereGeometry args={[0.065, 22, 16]} />
            <meshStandardMaterial color="#ffd23f" emissive="#ffb703" emissiveIntensity={0.6} />
          </mesh>
          {gift && (
            <group position={[0, 0.72, 0.33]}>
              <mesh>
                <boxGeometry args={[0.28, 0.24, 0.28]} />
                <meshStandardMaterial color="#d62828" />
              </mesh>
              <mesh>
                <boxGeometry args={[0.3, 0.05, 0.3]} />
                <meshStandardMaterial color="#ffd23f" />
              </mesh>
            </group>
          )}
        </group>
      </Interactive>
    </group>
  );
}

// ---- Reindeer ----------------------------------------------------------
export function Reindeer({
  nose = false,
  gallop = false,
  phase = 0,
}: {
  nose?: boolean;
  gallop?: boolean;
  phase?: number;
}) {
  const legs = useRef<(THREE.Group | null)[]>([]);
  const head = useRef<THREE.Group>(null);
  const bob = useRef<THREE.Group>(null);
  const glow = useMemo(() => makeSpriteTexture("glow"), []);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime * (gallop ? 9 : 2) + phase;
    legs.current.forEach((l, i) => {
      if (l) l.rotation.z = gallop ? Math.sin(t + (i % 2 ? Math.PI : 0) + (i > 1 ? 0.9 : 0)) * 0.75 : 0;
    });
    if (head.current) head.current.rotation.z = Math.sin(t * 0.6) * (gallop ? 0.06 : 0.16);
    if (bob.current) bob.current.position.y = gallop ? Math.sin(t * 2) * 0.12 : 0;
  });

  const fur = "#9a6a3a";
  return (
    <group ref={bob}>
      <mesh position={[0, 0.78, 0]} scale={[1.15, 0.58, 0.58]}>
        <sphereGeometry args={[0.5, 22, 16]} />
        <meshStandardMaterial color={fur} />
      </mesh>
      <mesh position={[0, 0.66, 0]} scale={[0.95, 0.4, 0.5]}>
        <sphereGeometry args={[0.5, 22, 16]} />
        <meshStandardMaterial color="#d9b98a" />
      </mesh>
      {/* legs */}
      {[
        [0.4, 0.17],
        [0.4, -0.17],
        [-0.4, 0.17],
        [-0.4, -0.17],
      ].map(([x, z], i) => (
        <group
          key={i}
          position={[x, 0.62, z]}
          ref={(el) => {
            legs.current[i] = el;
          }}
        >
          <mesh position={[0, -0.3, 0]}>
            <cylinderGeometry args={[0.045, 0.035, 0.6, 20]} />
            <meshStandardMaterial color="#6e4a26" />
          </mesh>
          <mesh position={[0, -0.62, 0]}>
            <cylinderGeometry args={[0.05, 0.055, 0.07, 20]} />
            <meshStandardMaterial color="#2b1a0d" />
          </mesh>
        </group>
      ))}
      <mesh position={[-0.58, 0.88, 0]}>
        <sphereGeometry args={[0.09, 22, 16]} />
        <meshStandardMaterial color="#ffffff" />
      </mesh>
      {/* neck + head */}
      <mesh position={[0.5, 1.0, 0]} rotation={[0, 0, -0.75]}>
        <cylinderGeometry args={[0.1, 0.14, 0.5, 20]} />
        <meshStandardMaterial color={fur} />
      </mesh>
      <group ref={head} position={[0.68, 1.2, 0]}>
        <mesh scale={[1.2, 1, 0.9]}>
          <sphereGeometry args={[0.19, 22, 16]} />
          <meshStandardMaterial color={fur} />
        </mesh>
        <mesh position={[0.22, -0.08, 0]} scale={[1.2, 0.8, 0.8]}>
          <sphereGeometry args={[0.12, 22, 16]} />
          <meshStandardMaterial color="#c79a62" />
        </mesh>
        <mesh position={[0.34, -0.06, 0]}>
          <sphereGeometry args={[0.07, 22, 16]} />
          {nose ? (
            <meshBasicMaterial color={[4, 0.25, 0.25]} toneMapped={false} />
          ) : (
            <meshStandardMaterial color="#2b1a0d" />
          )}
        </mesh>
        {nose && (
          <Billboard position={[0.34, -0.06, 0]}>
            <mesh>
              <planeGeometry args={[0.9, 0.9]} />
              <meshBasicMaterial
                map={glow}
                color={[2.5, 0.2, 0.2]}
                transparent
                blending={THREE.AdditiveBlending}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
          </Billboard>
        )}
        {[-0.1, 0.1].map((z) => (
          <mesh key={`eye${z}`} position={[0.13, 0.05, z * 1.3]}>
            <sphereGeometry args={[0.025, 22, 16]} />
            <meshBasicMaterial color="#111" />
          </mesh>
        ))}
        {[-1, 1].map((s) => (
          <group key={s}>
            <mesh position={[-0.05, 0.2, s * 0.16]} rotation={[s * 0.7, 0, 0.2]}>
              <coneGeometry args={[0.05, 0.18, 20]} />
              <meshStandardMaterial color="#b98652" />
            </mesh>
            {/* antlers */}
            <mesh position={[-0.02, 0.33, s * 0.1]} rotation={[s * -0.35, 0, 0.35]}>
              <cylinderGeometry args={[0.014, 0.022, 0.4, 20]} />
              <meshStandardMaterial color="#e6d3a8" />
            </mesh>
            <mesh position={[0.06, 0.45, s * 0.15]} rotation={[s * -0.8, 0, -0.5]}>
              <cylinderGeometry args={[0.01, 0.016, 0.22, 20]} />
              <meshStandardMaterial color="#e6d3a8" />
            </mesh>
            <mesh position={[-0.08, 0.5, s * 0.17]} rotation={[s * -0.8, 0, 0.7]}>
              <cylinderGeometry args={[0.01, 0.016, 0.22, 20]} />
              <meshStandardMaterial color="#e6d3a8" />
            </mesh>
          </group>
        ))}
      </group>
      {/* harness */}
      <mesh position={[0.2, 0.86, 0]} scale={[1, 1, 1]} rotation={[0, 0, 0]}>
        <torusGeometry args={[0.3, 0.025, 6, 16]} />
        <meshStandardMaterial color="#d62828" />
      </mesh>
    </group>
  );
}

// ---- Santa's sleigh (flies across the sky) -----------------------------
function SleighBody() {
  return (
    <group>
      <mesh position={[0, 0.45, 0]}>
        <boxGeometry args={[2.0, 0.42, 0.95]} />
        <meshStandardMaterial color="#c1121f" metalness={0.2} roughness={0.5} />
      </mesh>
      <mesh position={[-1.0, 0.85, 0]} rotation={[0, 0, 0.25]}>
        <boxGeometry args={[0.16, 0.85, 0.95]} />
        <meshStandardMaterial color="#c1121f" />
      </mesh>
      <mesh position={[1.05, 0.62, 0]} rotation={[0, 0, -0.5]}>
        <boxGeometry args={[0.16, 0.5, 0.95]} />
        <meshStandardMaterial color="#a50f1a" />
      </mesh>
      {/* gold trim */}
      <mesh position={[0, 0.68, 0]}>
        <boxGeometry args={[2.05, 0.06, 1.0]} />
        <meshStandardMaterial color="#ffd23f" metalness={0.8} roughness={0.3} emissive="#ffb703" emissiveIntensity={0.4} />
      </mesh>
      {/* runners */}
      {[-0.42, 0.42].map((z) => (
        <group key={z}>
          <mesh position={[0, 0.1, z]}>
            <boxGeometry args={[2.3, 0.07, 0.07]} />
            <meshStandardMaterial color="#ffd23f" metalness={0.9} roughness={0.25} />
          </mesh>
          <mesh position={[1.2, 0.2, z]} rotation={[0, 0, 0.9]}>
            <boxGeometry args={[0.35, 0.07, 0.07]} />
            <meshStandardMaterial color="#ffd23f" metalness={0.9} roughness={0.25} />
          </mesh>
          {[-0.7, 0.7].map((x) => (
            <mesh key={x} position={[x, 0.26, z]}>
              <boxGeometry args={[0.06, 0.3, 0.06]} />
              <meshStandardMaterial color="#ffd23f" metalness={0.9} roughness={0.25} />
            </mesh>
          ))}
        </group>
      ))}
      {/* sack of gifts */}
      <mesh position={[-0.65, 0.95, 0]} scale={[1, 1.15, 1]}>
        <sphereGeometry args={[0.45, 22, 16]} />
        <meshStandardMaterial color="#8a5a2b" />
      </mesh>
      {[
        [-0.5, 1.45, 0.2, "#3a86ff"],
        [-0.8, 1.4, -0.2, "#2a9d8f"],
        [-0.3, 1.3, -0.25, "#ffd23f"],
      ].map(([x, y, z, c], i) => (
        <mesh key={i} position={[Number(x), Number(y), Number(z)]} rotation={[0, i, 0]}>
          <boxGeometry args={[0.3, 0.3, 0.3]} />
          <meshStandardMaterial color={String(c)} />
        </mesh>
      ))}
      {/* Santa */}
      <group position={[0.25, 0.65, 0]}>
        <mesh position={[0, 0.4, 0]} scale={[1, 1.1, 0.95]}>
          <sphereGeometry args={[0.38, 22, 16]} />
          <meshStandardMaterial color="#d90429" />
        </mesh>
        <mesh position={[0, 0.3, 0]}>
          <cylinderGeometry args={[0.385, 0.385, 0.08, 20]} />
          <meshStandardMaterial color="#1a1a1a" />
        </mesh>
        <mesh position={[0.02, 0.9, 0]}>
          <sphereGeometry args={[0.22, 22, 16]} />
          <meshStandardMaterial color={SKIN} />
        </mesh>
        <mesh position={[0.12, 0.78, 0]} scale={[0.9, 1.1, 1.2]}>
          <sphereGeometry args={[0.2, 22, 16]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>
        <mesh position={[0.2, 0.92, 0]}>
          <sphereGeometry args={[0.04, 22, 16]} />
          <meshStandardMaterial color="#ff8a8a" />
        </mesh>
        <mesh position={[0, 1.1, 0]} rotation={[0, 0, 0.15]}>
          <coneGeometry args={[0.22, 0.45, 20]} />
          <meshStandardMaterial color="#d90429" />
        </mesh>
        <mesh position={[-0.1, 1.33, 0]}>
          <sphereGeometry args={[0.07, 22, 16]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>
        <mesh position={[0, 1.02, 0]}>
          <cylinderGeometry args={[0.23, 0.23, 0.07, 20]} />
          <meshStandardMaterial color="#ffffff" />
        </mesh>
        {/* waving arm */}
        <mesh position={[0.15, 0.62, 0.34]} rotation={[0.5, 0, 0.9]}>
          <cylinderGeometry args={[0.07, 0.06, 0.4, 20]} />
          <meshStandardMaterial color="#d90429" />
        </mesh>
      </group>
    </group>
  );
}

const CYCLE = 36; // seconds between flights
const DURATION = 16; // seconds to cross the sky

export function SantaFlight({
  nonce,
  onClick,
}: {
  nonce: number;
  onClick: () => void;
}) {
  const g = useRef<THREE.Group>(null);
  const start = useRef(4); // first fly-by 4s after load
  const pending = useRef(false);
  const glow = useMemo(() => makeSpriteTexture("glow"), []);

  useEffect(() => {
    if (nonce > 0) pending.current = true;
  }, [nonce]);

  useFrame(({ clock }) => {
    const grp = g.current;
    if (!grp) return;
    const t = clock.elapsedTime;
    if (pending.current) {
      start.current = t;
      pending.current = false;
    }
    if (t - start.current > CYCLE) start.current += CYCLE;
    const p = (t - start.current) / DURATION;
    if (p < 0 || p > 1) {
      grp.visible = false;
      return;
    }
    grp.visible = true;
    grp.position.set(-40 + 80 * p, 7.6 + Math.sin(p * Math.PI * 3) * 1.4, -13 + Math.sin(p * Math.PI) * 3);
    grp.rotation.z = Math.cos(p * Math.PI * 3) * 0.1;
  });

  return (
    <group
      ref={g}
      visible={false}
      scale={1.45}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      onPointerOver={() => (document.body.style.cursor = "pointer")}
      onPointerOut={() => (document.body.style.cursor = "")}
    >
      <SleighBody />
      {/* reins */}
      {[-0.3, 0.3].map((z) => (
        <mesh key={z} position={[2.7, 1.0, z]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.012, 0.012, 3.6, 20]} />
          <meshStandardMaterial color="#ffd23f" />
        </mesh>
      ))}
      {/* the team: three pairs, Rudolph leads */}
      {[1.9, 3.2, 4.5].map((x, i) =>
        [-0.5, 0.5].map((z, k) => (
          <group key={`${i}-${k}`} position={[x, 0.2, z]} scale={0.9}>
            <Reindeer gallop nose={i === 2 && k === 0} phase={i * 1.3 + k * 0.7} />
          </group>
        )),
      )}
      <Sparkles count={90} scale={[9, 2.5, 2.5]} position={[-3.5, 0.8, 0]} size={9} speed={0.5} color="#ffe27a" />
      <Billboard position={[-1.5, 0.8, 0]}>
        <mesh>
          <planeGeometry args={[7, 3]} />
          <meshBasicMaterial
            map={glow}
            color={[1, 0.8, 0.3]}
            transparent
            opacity={0.55}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      </Billboard>
    </group>
  );
}
