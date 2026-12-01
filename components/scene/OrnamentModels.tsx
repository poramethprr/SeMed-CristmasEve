"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { parseOrn } from "@/lib/items";
import { makeSpriteTexture } from "@/lib/sprites";
import type { DbDeco, OrnFinish } from "@/lib/types";

export function makeStarGeometry(outer: number, inner: number, depth: number) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) s.moveTo(x, y);
    else s.lineTo(x, y);
  }
  s.closePath();
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: depth * 0.3, bevelSize: depth * 0.3, bevelSegments: 2 });
  g.translate(0, 0, -depth / 2);
  return g;
}

function makeHeartGeometry() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.14);
  s.bezierCurveTo(-0.2, 0.0, -0.17, 0.15, -0.07, 0.15);
  s.bezierCurveTo(-0.03, 0.15, 0, 0.12, 0, 0.09);
  s.bezierCurveTo(0, 0.12, 0.03, 0.15, 0.07, 0.15);
  s.bezierCurveTo(0.17, 0.15, 0.2, 0.0, 0, -0.14);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 3 });
  g.translate(0, 0, -0.025);
  return g;
}

/** glossy / matte / glitter material parameters */
let _glow: THREE.Texture | null = null;
const glowTex = () => (_glow ??= makeSpriteTexture("glow"));

function finishProps(finish: OrnFinish, color: string) {
  if (finish === "m") return { metalness: 0, roughness: 0.85 };
  if (finish === "t")
    return { metalness: 0.9, roughness: 0.3, emissive: color, emissiveIntensity: 0.22, flatShading: true };
  return { metalness: 0.6, roughness: 0.2 };
}

export function Ornament({
  deco,
  selected,
  onSelect,
  onGrab,
}: {
  deco: DbDeco;
  selected: boolean;
  onSelect: (id: string) => void;
  onGrab?: (id: string) => void;
}) {
  const ref = useRef<THREE.Group>(null);
  const starGeo = useMemo(() => makeStarGeometry(0.16, 0.07, 0.05), []);
  const heartGeo = useMemo(() => makeHeartGeometry(), []);
  const { color: c, scale: k, finish, rot } = parseOrn(deco.color);
  const fp = finishProps(finish, c);
  const seg = finish === "t" ? [9, 7] : [22, 16];

  useFrame(({ clock }, dt) => {
    const g = ref.current;
    if (!g) return;
    const target = selected ? 1.3 + Math.sin(clock.elapsedTime * 6) * 0.08 : 1;
    g.scale.setScalar(THREE.MathUtils.damp(g.scale.x, target, 10, dt));
  });

  const gold = <meshStandardMaterial color="#d4af37" metalness={0.85} roughness={0.3} />;

  return (
    <group position={[deco.pos_x, deco.pos_y, deco.pos_z]} scale={k}>
      <group ref={ref} rotation={[0, 0, (rot * Math.PI) / 180]}>
        {deco.item_type === "bauble" && (
          <>
            <mesh castShadow>
              <sphereGeometry args={[0.13, seg[0], seg[1]]} />
              <meshStandardMaterial color={c} {...fp} />
            </mesh>
            <mesh position={[0, 0.135, 0]}>
              <cylinderGeometry args={[0.03, 0.04, 0.04, 8]} />
              {gold}
            </mesh>
            <mesh position={[0, 0.175, 0]}>
              <torusGeometry args={[0.022, 0.006, 6, 12]} />
              {gold}
            </mesh>
          </>
        )}
        {deco.item_type === "candy_cane" && (
          <>
            <mesh position={[0, -0.05, 0]}>
              <cylinderGeometry args={[0.03, 0.03, 0.34, 10]} />
              <meshStandardMaterial color="#ffffff" roughness={0.4} />
            </mesh>
            {[-0.17, -0.09, -0.01, 0.07].map((y) => (
              <mesh key={y} position={[0, y, 0]}>
                <cylinderGeometry args={[0.0325, 0.0325, 0.04, 10]} />
                <meshStandardMaterial color={c} roughness={0.4} />
              </mesh>
            ))}
            <mesh position={[0.07, 0.12, 0]}>
              <torusGeometry args={[0.07, 0.03, 8, 14, Math.PI]} />
              <meshStandardMaterial color={c} roughness={0.4} />
            </mesh>
          </>
        )}
        {deco.item_type === "star" && (
          <mesh geometry={starGeo} castShadow>
            <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.5} {...(finish === "m" ? { metalness: 0.1, roughness: 0.8 } : { metalness: 0.5, roughness: 0.25 })} />
          </mesh>
        )}
        {deco.item_type === "gift" && (
          <>
            <mesh castShadow>
              <boxGeometry args={[0.2, 0.2, 0.2]} />
              <meshStandardMaterial color={c} roughness={finish === "m" ? 0.9 : 0.35} metalness={finish === "t" ? 0.6 : 0.05} />
            </mesh>
            <mesh>
              <boxGeometry args={[0.215, 0.04, 0.215]} />
              <meshStandardMaterial color="#fff6d6" />
            </mesh>
            <mesh>
              <boxGeometry args={[0.04, 0.215, 0.215]} />
              <meshStandardMaterial color="#fff6d6" />
            </mesh>
            {[-1, 1].map((s) => (
              <mesh key={s} position={[s * 0.035, 0.12, 0]} rotation={[0, 0, s * 0.6]} scale={[1.3, 0.7, 0.5]}>
                <sphereGeometry args={[0.04, 8, 6]} />
                <meshStandardMaterial color="#fff6d6" />
              </mesh>
            ))}
          </>
        )}
        {deco.item_type === "bell" && (
          <>
            <mesh>
              <sphereGeometry args={[0.12, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.74]} />
              <meshStandardMaterial color={c} side={THREE.DoubleSide} {...fp} />
            </mesh>
            <mesh position={[0, -0.075, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.105, 0.012, 6, 18]} />
              {gold}
            </mesh>
            <mesh position={[0, -0.1, 0]}>
              <sphereGeometry args={[0.035, 8, 6]} />
              {gold}
            </mesh>
          </>
        )}
        {deco.item_type === "bow" && (
          <>
            {[-1, 1].map((s) => (
              <mesh key={s} position={[s * 0.075, 0.02, 0]} rotation={[0, 0, s * 0.35]} scale={[1.25, 0.8, 0.45]}>
                <sphereGeometry args={[0.07, 12, 8]} />
                <meshStandardMaterial color={c} roughness={0.55} metalness={finish === "t" ? 0.5 : 0} />
              </mesh>
            ))}
            {[-1, 1].map((s) => (
              <mesh key={`t${s}`} position={[s * 0.045, -0.09, 0]} rotation={[0, 0, s * 0.3]}>
                <boxGeometry args={[0.05, 0.14, 0.012]} />
                <meshStandardMaterial color={c} roughness={0.55} />
              </mesh>
            ))}
            <mesh position={[0, 0.02, 0.01]}>
              <sphereGeometry args={[0.04, 10, 8]} />
              <meshStandardMaterial color={c} roughness={0.5} />
            </mesh>
          </>
        )}
        {deco.item_type === "snowflake" && (
          <>
            {[0, 60, 120].map((r) => (
              <group key={r} rotation={[0, 0, (r * Math.PI) / 180]}>
                <mesh>
                  <boxGeometry args={[0.34, 0.028, 0.014]} />
                  <meshStandardMaterial color="#ffffff" emissive="#bfe8ff" emissiveIntensity={0.7} />
                </mesh>
                {[-1, 1].map((s) => (
                  <group key={s}>
                    <mesh position={[s * 0.1, 0.035, 0]} rotation={[0, 0, 0.7]}>
                      <boxGeometry args={[0.09, 0.02, 0.012]} />
                      <meshStandardMaterial color="#ffffff" emissive="#bfe8ff" emissiveIntensity={0.7} />
                    </mesh>
                    <mesh position={[s * 0.1, -0.035, 0]} rotation={[0, 0, -0.7]}>
                      <boxGeometry args={[0.09, 0.02, 0.012]} />
                      <meshStandardMaterial color="#ffffff" emissive="#bfe8ff" emissiveIntensity={0.7} />
                    </mesh>
                  </group>
                ))}
              </group>
            ))}
            <mesh>
              <sphereGeometry args={[0.03, 8, 6]} />
              <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.8} />
            </mesh>
          </>
        )}
        {deco.item_type === "pinecone" && (
          <>
            {[
              [0.075, 0.07, "#7a4b22"],
              [0.1, 0.0, "#6b4423"],
              [0.1, -0.07, "#7a4b22"],
              [0.07, -0.13, "#6b4423"],
              [0.035, -0.18, "#5a3a1e"],
            ].map(([r, y, col], i) => (
              <mesh key={i} position={[0, Number(y), 0]} rotation={[Math.PI, i, 0]}>
                <coneGeometry args={[Number(r), 0.12, 7]} />
                <meshStandardMaterial color={String(col)} flatShading roughness={0.95} />
              </mesh>
            ))}
            <mesh position={[0, 0.13, 0]}>
              <cylinderGeometry args={[0.012, 0.012, 0.06, 5]} />
              <meshStandardMaterial color="#8a6a3a" />
            </mesh>
          </>
        )}
        {deco.item_type === "gingerbread" && (
          <group scale={0.85}>
            {[
              <mesh key="h" position={[0, 0.17, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.065, 0.065, 0.035, 14]} />
                <meshStandardMaterial color="#b5651d" roughness={0.9} />
              </mesh>,
              <mesh key="b" position={[0, 0.03, 0]}>
                <boxGeometry args={[0.12, 0.16, 0.035]} />
                <meshStandardMaterial color="#b5651d" roughness={0.9} />
              </mesh>,
              <mesh key="a1" position={[-0.11, 0.07, 0]} rotation={[0, 0, 0.5]}>
                <boxGeometry args={[0.12, 0.05, 0.035]} />
                <meshStandardMaterial color="#b5651d" roughness={0.9} />
              </mesh>,
              <mesh key="a2" position={[0.11, 0.07, 0]} rotation={[0, 0, -0.5]}>
                <boxGeometry args={[0.12, 0.05, 0.035]} />
                <meshStandardMaterial color="#b5651d" roughness={0.9} />
              </mesh>,
              <mesh key="l1" position={[-0.035, -0.11, 0]}>
                <boxGeometry args={[0.05, 0.12, 0.035]} />
                <meshStandardMaterial color="#b5651d" roughness={0.9} />
              </mesh>,
              <mesh key="l2" position={[0.035, -0.11, 0]}>
                <boxGeometry args={[0.05, 0.12, 0.035]} />
                <meshStandardMaterial color="#b5651d" roughness={0.9} />
              </mesh>,
            ]}
            {[
              [-0.025, 0.18, 0.02],
              [0.025, 0.18, 0.02],
              [0, 0.05, 0.02],
              [0, 0.0, 0.02],
            ].map(([x, y, z], i) => (
              <mesh key={i} position={[x, y, z]}>
                <sphereGeometry args={[0.013, 6, 6]} />
                <meshStandardMaterial color={i > 1 ? "#d62828" : "#ffffff"} />
              </mesh>
            ))}
          </group>
        )}
        {deco.item_type === "heart" && (
          <mesh geometry={heartGeo} castShadow>
            <meshStandardMaterial color={c} {...fp} />
          </mesh>
        )}
        {deco.item_type === "icicle" && (
          <mesh rotation={[Math.PI, 0, 0]} position={[0, -0.12, 0]}>
            <coneGeometry args={[0.05, 0.42, 8]} />
            <meshStandardMaterial color="#c7ecff" transparent opacity={0.78} metalness={0.2} roughness={0.05} emissive="#7fc8ff" emissiveIntensity={0.25} />
          </mesh>
        )}
        {deco.item_type === "angel" && (
          <>
            <mesh position={[0, -0.03, 0]}>
              <coneGeometry args={[0.1, 0.22, 12]} />
              <meshStandardMaterial color="#ffffff" roughness={0.6} />
            </mesh>
            <mesh position={[0, 0.1, 0]}>
              <sphereGeometry args={[0.055, 12, 10]} />
              <meshStandardMaterial color="#ffd7b5" roughness={0.7} />
            </mesh>
            <mesh position={[0, 0.17, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.05, 0.01, 6, 16]} />
              <meshStandardMaterial color="#ffd23f" emissive="#ffb703" emissiveIntensity={0.9} />
            </mesh>
            {[-1, 1].map((s) => (
              <mesh key={s} position={[s * 0.1, 0.04, -0.04]} rotation={[0, 0, s * -0.5]} scale={[1.5, 0.8, 0.25]}>
                <sphereGeometry args={[0.07, 10, 8]} />
                <meshStandardMaterial color="#ffffff" emissive="#dbeafe" emissiveIntensity={0.3} />
              </mesh>
            ))}
          </>
        )}
        {deco.item_type === "candy" && (
          <>
            <mesh scale={[1.25, 1, 1]}>
              <sphereGeometry args={[0.08, 14, 10]} />
              <meshStandardMaterial color={c} roughness={0.35} metalness={0.1} />
            </mesh>
            {[-1, 1].map((s) => (
              <mesh key={s} position={[s * 0.13, 0, 0]} rotation={[0, 0, s * -Math.PI / 2]}>
                <coneGeometry args={[0.06, 0.1, 6]} />
                <meshStandardMaterial color="#ffffff" roughness={0.6} />
              </mesh>
            ))}
            <mesh rotation={[0, 0, 0.5]} scale={[1.27, 1.02, 1.02]}>
              <torusGeometry args={[0.055, 0.012, 6, 16]} />
              <meshStandardMaterial color="#ffffff" />
            </mesh>
          </>
        )}
        {deco.item_type === "snowman" && (
          <group scale={0.8}>
            {[
              [0, -0.07, 0.085],
              [0, 0.04, 0.065],
              [0, 0.13, 0.048],
            ].map(([x, y, r], i) => (
              <mesh key={i} position={[x, y, 0]}>
                <sphereGeometry args={[r, 12, 10]} />
                <meshStandardMaterial color="#ffffff" roughness={0.8} />
              </mesh>
            ))}
            <mesh position={[0, 0.2, 0]}>
              <cylinderGeometry args={[0.035, 0.04, 0.05, 8]} />
              <meshStandardMaterial color="#222" />
            </mesh>
            <mesh position={[0, 0.176, 0]}>
              <cylinderGeometry args={[0.06, 0.06, 0.012, 10]} />
              <meshStandardMaterial color="#222" />
            </mesh>
            <mesh position={[0, 0.13, 0.05]} rotation={[Math.PI / 2, 0, 0]}>
              <coneGeometry args={[0.01, 0.045, 6]} />
              <meshStandardMaterial color="#ff8c1a" />
            </mesh>
            <mesh position={[0, 0.085, 0]}>
              <torusGeometry args={[0.05, 0.012, 6, 14]} />
              <meshStandardMaterial color={c} />
            </mesh>
          </group>
        )}

        {selected && (
          <sprite scale={[0.9, 0.9, 0.9]} renderOrder={5}>
            <spriteMaterial map={glowTex()} color="#fff1a0" transparent opacity={0.85} depthWrite={false} depthTest={false} blending={THREE.AdditiveBlending} />
          </sprite>
        )}
        {/* generous invisible hit target */}
        <mesh
          onPointerDown={(e) => {
            e.stopPropagation();
            onSelect(deco.id);
            onGrab?.(deco.id);
          }}
          onClick={(e) => {
            e.stopPropagation();
            onSelect(deco.id);
          }}
        >
          <sphereGeometry args={[0.22, 8, 6]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
}
