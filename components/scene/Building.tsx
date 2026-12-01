"use client";

import { useMemo } from "react";
import * as THREE from "three";
import { makeSpriteTexture } from "@/lib/sprites";
import {
  makeBlueGlassTexture,
  makeNameTexture,
  makePlainWallTexture,
  makeSideTextTexture,
  makeSignTexture,
  makeSlatTexture,
  makeStoneTexture,
} from "@/lib/buildingKit";

const YELLOW = "#f2c200";
const OLIVE = "#6f6a48";
const CREAM = "#e8e1cc";

// facade artwork frame (1024x650 px) -> metres on the 7.4 x 4.8 louvred wall
const SX = 7.4 / 1024;
const SY = 4.8 / 650;
const fx = (x: number) => (x - 512) * SX;
const fy = (y: number) => (325 - y) * SY;

function bigLeaf() {
  const s = new THREE.Shape();
  s.moveTo(fx(34), fy(70));
  s.bezierCurveTo(fx(190), fy(30), fx(360), fy(170), fx(600), fy(110));
  s.bezierCurveTo(fx(700), fy(330), fx(520), fy(430), fx(610), fy(560));
  s.bezierCurveTo(fx(430), fy(470), fx(200), fy(590), fx(34), fy(500));
  s.closePath();
  return s;
}
function smallLeaf() {
  const s = new THREE.Shape();
  s.moveTo(fx(690), fy(430));
  s.bezierCurveTo(fx(680), fy(290), fx(790), fy(250), fx(880), fy(200));
  s.bezierCurveTo(fx(905), fy(330), fx(880), fy(430), fx(700), fy(440));
  s.closePath();
  return s;
}

function Hedge({ w, d, x, y, z, flowers = false }: { w: number; d: number; x: number; y: number; z: number; flowers?: boolean }) {
  const bushes = useMemo(() => {
    const n = Math.max(3, Math.round(w / 0.4));
    return Array.from({ length: n }, (_, i) => ({ x: (i / (n - 1) - 0.5) * (w - 0.3), s: 0.24 + ((i * 37) % 7) * 0.025 }));
  }, [w]);
  return (
    <group position={[x, y, z]}>
      <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, 0.2, d]} />
        <meshStandardMaterial color="#8a8870" roughness={1} />
      </mesh>
      {bushes.map((b, i) => (
        <group key={i} position={[b.x, 0.3, ((i % 3) - 1) * d * 0.16]}>
          <mesh scale={[1, 0.85, 1]} castShadow>
            <icosahedronGeometry args={[b.s, 2]} />
            <meshStandardMaterial color={i % 2 ? "#2f7a3a" : "#43934b"} roughness={1} />
          </mesh>
          <mesh position={[b.s * 0.5, b.s * 0.3, 0.05]} scale={[1, 0.8, 1]}>
            <icosahedronGeometry args={[b.s * 0.65, 1]} />
            <meshStandardMaterial color="#58a95c" roughness={1} />
          </mesh>
        </group>
      ))}
      {flowers &&
        bushes.flatMap((b, i) =>
          [0, 1, 2].map((k) => (
            <mesh key={`f${i}${k}`} position={[b.x + (k - 1) * 0.12, 0.45 + k * 0.03, d * 0.3]}>
              <sphereGeometry args={[0.05, 10, 8]} />
              <meshStandardMaterial color={(i + k) % 2 ? "#ffd23f" : "#fff2a8"} emissive="#ffb703" emissiveIntensity={0.35} />
            </mesh>
          )),
        )}
    </group>
  );
}

function Person({ p, color, s = 1, skirt = false }: { p: [number, number, number]; color: string; s?: number; skirt?: boolean }) {
  const pants = skirt ? "#262a33" : "#2b3140";
  return (
    <group position={p} scale={s}>
      {/* two legs + shoes */}
      {[-0.045, 0.045].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 0.3, 0]} castShadow>
            <capsuleGeometry args={[0.04, 0.3, 4, 8]} />
            <meshStandardMaterial color={pants} roughness={0.85} />
          </mesh>
          <mesh position={[0, 0.03, 0.025]} castShadow>
            <boxGeometry args={[0.075, 0.06, 0.15]} />
            <meshStandardMaterial color="#16120f" roughness={0.6} />
          </mesh>
        </group>
      ))}
      {skirt && (
        <mesh position={[0, 0.52, 0]} castShadow>
          <cylinderGeometry args={[0.09, 0.15, 0.2, 14]} />
          <meshStandardMaterial color={pants} roughness={0.9} />
        </mesh>
      )}
      {/* torso + arms */}
      <mesh position={[0, 0.74, 0]} castShadow>
        <capsuleGeometry args={[0.1, 0.26, 4, 12]} />
        <meshStandardMaterial color={color} roughness={0.7} />
      </mesh>
      {[-1, 1].map((k) => (
        <group key={k} position={[k * 0.135, 0.86, 0]} rotation={[0, 0, k * 0.1]}>
          <mesh position={[0, -0.17, 0]} castShadow>
            <capsuleGeometry args={[0.032, 0.26, 4, 8]} />
            <meshStandardMaterial color={color} roughness={0.7} />
          </mesh>
          <mesh position={[0, -0.36, 0]}>
            <sphereGeometry args={[0.035, 10, 8]} />
            <meshStandardMaterial color="#e8c3a0" roughness={0.7} />
          </mesh>
        </group>
      ))}
      {/* neck, head, hair */}
      <mesh position={[0, 0.98, 0]}>
        <cylinderGeometry args={[0.035, 0.04, 0.06, 10]} />
        <meshStandardMaterial color="#e8c3a0" roughness={0.7} />
      </mesh>
      <mesh position={[0, 1.07, 0]} castShadow>
        <sphereGeometry args={[0.085, 16, 14]} />
        <meshStandardMaterial color="#e8c3a0" roughness={0.7} />
      </mesh>
      <mesh position={[0, 1.1, -0.02]} scale={[1, 0.8, 1]}>
        <sphereGeometry args={[0.09, 14, 12]} />
        <meshStandardMaterial color="#1c1612" roughness={0.9} />
      </mesh>
      {[-0.03, 0.03].map((x) => (
        <mesh key={x} position={[x, 1.08, 0.078]}>
          <sphereGeometry args={[0.009, 6, 6]} />
          <meshBasicMaterial color="#1c1612" />
        </mesh>
      ))}
    </group>
  );
}

/** a real window: frame, glass (lit or dark), mullion, sill */
function Win({ x, y, w, h, lit, tone = "#4a545c" }: { x: number; y: number; w: number; h: number; lit: boolean; tone?: string }) {
  return (
    <group position={[x, y, 0]}>
      <mesh position={[0, 0, 0.05]}>
        <boxGeometry args={[w + 0.12, h + 0.12, 0.1]} />
        <meshStandardMaterial color={tone} roughness={0.5} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0, 0.13]}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial color={lit ? "#ffe1a1" : "#6f96a6"} emissive={lit ? "#ffb84a" : "#0b1620"} emissiveIntensity={lit ? 0.9 : 0.15} metalness={0.5} roughness={0.12} />
      </mesh>
      <mesh position={[0, 0, 0.13]}>
        <boxGeometry args={[0.04, h, 0.03]} />
        <meshStandardMaterial color={tone} />
      </mesh>
      <mesh position={[0, -h / 2 - 0.09, 0.1]}>
        <boxGeometry args={[w + 0.3, 0.06, 0.2]} />
        <meshStandardMaterial color="#d9d3bf" roughness={0.8} />
      </mesh>
    </group>
  );
}

function AC({ x, y }: { x: number; y: number }) {
  return (
    <group position={[x, y, 0.2]}>
      <mesh>
        <boxGeometry args={[0.55, 0.38, 0.3]} />
        <meshStandardMaterial color="#cfd2d6" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0, 0.16]}>
        <circleGeometry args={[0.13, 16]} />
        <meshStandardMaterial color="#555b63" />
      </mesh>
    </group>
  );
}

/** a stack of cut-out layers = embossed lettering (alphaTest keeps the edges crisp) */
function Relief({ map, w, h, layers = 6, depth = 0.012, back, front, glow = false }: { map: THREE.Texture; w: number; h: number; layers?: number; depth?: number; back: [number, number, number]; front: [number, number, number]; glow?: boolean }) {
  return (
    <>
      {Array.from({ length: layers }, (_, k) => {
        const f = layers === 1 ? 1 : k / (layers - 1);
        const col = new THREE.Color().setRGB(back[0] + (front[0] - back[0]) * f, back[1] + (front[1] - back[1]) * f, back[2] + (front[2] - back[2]) * f);
        return (
          <mesh key={k} position={[0, 0, 0.02 + k * depth]}>
            <planeGeometry args={[w, h]} />
            <meshBasicMaterial map={map} alphaTest={0.45} color={col} toneMapped={!(glow && k === layers - 1)} />
          </mesh>
        );
      })}
    </>
  );
}

const FLOOR_Y = 6.15; // centre of the louvred volume
const BODY_Z0 = 3.0; // front face
const BODY_D = 6.8; // depth of the main body
const BODY_ZC = BODY_Z0 - BODY_D / 2;

/** The SEMed building, standing behind the village. Front faces +z. */
export function Building({ onActivate }: { onActivate: () => void }) {
  const slat = useMemo(() => makeSlatTexture(), []);
  const name = useMemo(() => makeNameTexture(), []);
  const sign = useMemo(() => makeSignTexture(), []);
  const sideText = useMemo(() => makeSideTextTexture(), []);
  const halo = useMemo(() => makeSpriteTexture("glow"), []);
  const stone = useMemo(() => {
    const t = makeStoneTexture().clone();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(1.5, 2);
    t.needsUpdate = true;
    return t;
  }, []);
  const wall = useMemo(() => {
    const t = makePlainWallTexture().clone();
    t.repeat.set(2, 2);
    t.needsUpdate = true;
    return t;
  }, []);
  const blue = useMemo(() => {
    const t = makeBlueGlassTexture().clone();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(2, 1.2);
    t.needsUpdate = true;
    return t;
  }, []);
  const leaf1 = useMemo(
    () => new THREE.ExtrudeGeometry(bigLeaf(), { depth: 0.14, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 3, curveSegments: 28 }),
    [],
  );
  const leaf2 = useMemo(
    () => new THREE.ExtrudeGeometry(smallLeaf(), { depth: 0.14, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 3, curveSegments: 28 }),
    [],
  );

  const cream = <meshStandardMaterial color={CREAM} map={wall} roughness={0.92} />;
  const rail = (
    <meshStandardMaterial color="#2c3238" roughness={0.5} metalness={0.4} />
  );
  return (
    <group
      onClick={(e) => {
        e.stopPropagation();
        onActivate();
      }}
      onPointerOver={() => (document.body.style.cursor = "pointer")}
      onPointerOut={() => (document.body.style.cursor = "")}
    >
      {/* paved plaza (thick base so it never floats over the sunken edge of the field) */}
      <mesh position={[0, -0.5, -2.1]} receiveShadow>
        <boxGeometry args={[14, 1.2, 14.4]} />
        <meshStandardMaterial color="#d6d3cc" roughness={0.95} />
      </mesh>
      {[-5, -2.5, 0, 2.5, 5].map((x) => (
        <mesh key={x} position={[x, 0.13, 3.6]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.03, 2.2]} />
          <meshBasicMaterial color="#b9b5ab" />
        </mesh>
      ))}

      {/* ===== ground floor: open lobby behind glass, solid rooms behind it ===== */}
      <mesh position={[0, 0.08, 0]} receiveShadow>
        <boxGeometry args={[6.2, 0.16, 3.8]} />
        <meshStandardMaterial color="#b9a27a" roughness={0.5} />
      </mesh>
      <mesh position={[0, 3.55, 0]}>
        <boxGeometry args={[6.2, 0.2, 3.8]} />
        <meshStandardMaterial color="#f0e7d2" emissive="#ffd9a0" emissiveIntensity={0.25} />
      </mesh>
      <mesh position={[0, 1.8, -1.8]}>
        <boxGeometry args={[6.1, 3.5, 0.3]} />
        <meshStandardMaterial color="#efe2c4" emissive="#ffcf94" emissiveIntensity={0.4} roughness={0.9} />
      </mesh>
      {[-3.15, 3.15].map((x) => (
        <mesh key={x} position={[x, 1.8, 0]} castShadow>
          <boxGeometry args={[0.3, 3.6, 4]} />
          {cream}
        </mesh>
      ))}
      <mesh position={[0, 1.8, -2.95]} castShadow>
        <boxGeometry args={[6.6, 3.6, 1.9]} />
        {cream}
      </mesh>
      {/* grey stone panel + windows on the rear ground-floor side */}
      <mesh position={[-3.34, 1.7, -2.95]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[1.8, 3.0]} />
        <meshStandardMaterial map={stone} roughness={0.9} />
      </mesh>
      {/* reception desk, pendants, plants, people */}
      <mesh position={[-0.3, 0.55, -0.9]}>
        <boxGeometry args={[2.4, 0.9, 0.6]} />
        <meshStandardMaterial color="#5a3b24" roughness={0.6} />
      </mesh>
      <mesh position={[-0.3, 1.02, -0.9]}>
        <boxGeometry args={[2.5, 0.06, 0.7]} />
        <meshStandardMaterial color="#e9dfc7" roughness={0.4} />
      </mesh>
      {[-1.6, -0.3, 1.0].map((x) => (
        <group key={x} position={[x, 3.15, -0.3]}>
          <mesh>
            <cylinderGeometry args={[0.012, 0.012, 0.8, 6]} />
            <meshStandardMaterial color="#222" />
          </mesh>
          <mesh position={[0, -0.45, 0]}>
            <sphereGeometry args={[0.14, 14, 12]} />
            <meshBasicMaterial color={[3, 2.3, 1.2]} toneMapped={false} />
          </mesh>
        </group>
      ))}
      {[[1.6, 1.0], [-2.3, 1.2]].map(([x, z]) => (
        <group key={x} position={[x, 0.16, z]}>
          <mesh position={[0, 0.2, 0]}>
            <cylinderGeometry args={[0.2, 0.15, 0.4, 14]} />
            <meshStandardMaterial color="#e8e0d0" />
          </mesh>
          <mesh position={[0, 0.65, 0]}>
            <icosahedronGeometry args={[0.32, 1]} />
            <meshStandardMaterial color="#3f8f48" roughness={1} />
          </mesh>
        </group>
      ))}
      <pointLight position={[0, 2.6, 0.5]} color="#ffd9a0" intensity={6} distance={7} />

      {/* glass front (see-through) + frames */}
      <mesh position={[0.3, 1.8, 2.03]}>
        <planeGeometry args={[5.9, 3.3]} />
        <meshPhysicalMaterial color="#9fd3cc" transparent opacity={0.28} roughness={0.05} metalness={0.2} clearcoat={1} depthWrite={false} />
      </mesh>
      {[-2.2, -1.1, 0.0, 1.1, 2.2, 3.1].map((x) => (
        <mesh key={x} position={[x, 1.8, 2.06]}>
          <boxGeometry args={[0.05, 3.3, 0.05]} />
          <meshStandardMaterial color="#39474f" metalness={0.5} roughness={0.4} />
        </mesh>
      ))}
      <mesh position={[0.3, 1.9, 2.06]}>
        <boxGeometry args={[5.9, 0.05, 0.05]} />
        <meshStandardMaterial color="#39474f" metalness={0.5} roughness={0.4} />
      </mesh>
      {/* yellow entrance frame */}
      {[-1.55, 0.55].map((x) => (
        <mesh key={x} position={[x, 1.75, 2.1]} castShadow>
          <boxGeometry args={[0.2, 3.5, 0.32]} />
          <meshStandardMaterial color={YELLOW} roughness={0.45} />
        </mesh>
      ))}
      <mesh position={[-0.5, 3.4, 2.1]} castShadow>
        <boxGeometry args={[2.3, 0.22, 0.32]} />
        <meshStandardMaterial color={YELLOW} roughness={0.45} />
      </mesh>
      {/* blue glass curtain wall on the left side */}
      <mesh position={[-3.38, 1.7, 0.1]} rotation={[0, -Math.PI / 2, 0]}>
        <planeGeometry args={[3.8, 3.2]} />
        <meshStandardMaterial map={blue} metalness={0.55} roughness={0.12} emissive="#2a74b8" emissiveIntensity={0.25} />
      </mesh>

      {/* columns with base + capital rings */}
      {[-2.9, 0.1, 3.0].map((x) => (
        <group key={x} position={[x, 0, 3.1]}>
          <mesh position={[0, 1.85, 0]} castShadow>
            <cylinderGeometry args={[0.27, 0.27, 3.7, 28]} />
            <meshStandardMaterial color="#f4f1e8" roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.12, 0]}>
            <cylinderGeometry args={[0.34, 0.36, 0.24, 28]} />
            <meshStandardMaterial color="#e3ddca" roughness={0.7} />
          </mesh>
          <mesh position={[0, 3.62, 0]}>
            <cylinderGeometry args={[0.33, 0.27, 0.16, 28]} />
            <meshStandardMaterial color="#e3ddca" roughness={0.7} />
          </mesh>
        </group>
      ))}
      {[-3, -1.8, -0.6, 0.6, 1.8, 3].map((x) => (
        <mesh key={x} position={[x, 3.74, 2.6]} rotation={[Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.09, 14]} />
          <meshBasicMaterial color={[3, 2.4, 1.4]} toneMapped={false} />
        </mesh>
      ))}
      {/* steps + planters + water feature */}
      <mesh position={[-1.3, 0.14, 3.3]} receiveShadow castShadow>
        <boxGeometry args={[4.4, 0.18, 1.6]} />
        <meshStandardMaterial color="#e0cba2" roughness={0.9} />
      </mesh>
      <mesh position={[-1.3, 0.3, 2.9]} receiveShadow castShadow>
        <boxGeometry args={[3.8, 0.18, 1.0]} />
        <meshStandardMaterial color="#e8d6b0" roughness={0.9} />
      </mesh>
      <mesh position={[3.7, 2.2, 2.55]} castShadow>
        <boxGeometry args={[2.5, 0.45, 1.9]} />
        <meshStandardMaterial color={OLIVE} roughness={0.9} />
      </mesh>
      <Hedge w={2.4} d={0.9} x={3.7} y={2.42} z={2.75} />
      <mesh position={[3.3, 0.22, 3.9]} receiveShadow castShadow>
        <boxGeometry args={[3.0, 0.4, 0.8]} />
        <meshStandardMaterial color="#6c7078" roughness={0.8} />
      </mesh>
      <mesh position={[3.3, 0.46, 3.9]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.7, 0.55]} />
        <meshStandardMaterial color="#3d8fc4" metalness={0.75} roughness={0.08} emissive="#14507e" emissiveIntensity={0.35} />
      </mesh>
      <Hedge w={3.4} d={0.7} x={0.8} y={0} z={4.4} flowers />
      <Person p={[-2.4, 0.38, 3.7]} color="#3a86ff" s={1.05} />
      <Person p={[-1.7, 0.38, 3.9]} color="#f4f1e8" s={1} skirt />
      <Person p={[-0.6, 0.0, 5.1]} color="#c1121f" s={1.02} />
      <Person p={[5.0, 0.0, 4.4]} color="#2a9d8f" s={1} />
      <Person p={[5.4, 0.0, 4.6]} color="#f4a261" s={0.95} skirt />

      {/* ===== main body: 3 floors above the lobby, louvred on the front ===== */}
      <mesh position={[0, FLOOR_Y, BODY_ZC]} castShadow>
        <boxGeometry args={[7.4, 4.8, BODY_D]} />
        {cream}
      </mesh>
      <mesh position={[0, FLOOR_Y, BODY_Z0 + 0.13]}>
        <planeGeometry args={[7.4, 4.8]} />
        <meshStandardMaterial map={slat} bumpMap={slat} bumpScale={2.2} roughness={0.55} metalness={0.2} />
      </mesh>
      {/* the two leaves, real relief */}
      <group position={[0, FLOOR_Y, BODY_Z0 + 0.14]}>
        <mesh geometry={leaf1} castShadow receiveShadow>
          <meshPhysicalMaterial color="#dccb97" roughness={0.45} metalness={0.15} clearcoat={0.5} clearcoatRoughness={0.4} />
        </mesh>
        <mesh geometry={leaf2} castShadow receiveShadow>
          <meshPhysicalMaterial color="#3fae4a" roughness={0.35} metalness={0.1} clearcoat={0.8} clearcoatRoughness={0.25} />
        </mesh>
        <mesh position={[0, 0, 0.23]}>
          <planeGeometry args={[7.4, 4.8]} />
          <meshBasicMaterial map={name} transparent toneMapped={false} depthWrite={false} />
        </mesh>
      </group>
      {/* gold edge trim */}
      {[[0, 3.78], [0, 8.52]].map(([x, y], i) => (
        <mesh key={i} position={[x, y, BODY_Z0 + 0.1]} castShadow>
          <boxGeometry args={[7.5, i ? 0.14 : 0.18, 0.3]} />
          <meshStandardMaterial color="#d9c58f" roughness={0.45} metalness={0.2} />
        </mesh>
      ))}
      {[-3.72, 3.72].map((x) => (
        <mesh key={x} position={[x, FLOOR_Y, BODY_Z0 + 0.1]}>
          <boxGeometry args={[0.1, 4.8, 0.3]} />
          <meshStandardMaterial color="#d9c58f" roughness={0.45} metalness={0.2} />
        </mesh>
      ))}
      {/* glowing embossed SEMed sign with a warm halo on the wall */}
      <group position={[2.35, 7.85, BODY_Z0 + 0.32]}>
        <mesh position={[0, 0, 0.005]}>
          <planeGeometry args={[3.4, 1.9]} />
          <meshBasicMaterial map={halo} color={[1.6, 0.8, 0.15]} transparent opacity={0.7} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
        </mesh>
        <Relief map={sign} w={2.1} h={1.05} layers={9} depth={0.014} back={[0.3, 0.2, 0.02]} front={[1.9, 1.6, 0.95]} glow />
      </group>
      <pointLight position={[2.35, 7.6, 4.2]} color="#ffc65a" intensity={3} distance={4} />

      {/* left side wall: 3 floors of windows, a balcony with railing, a recessed balcony */}
      <group position={[-3.76, FLOOR_Y, BODY_ZC]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh>
          <planeGeometry args={[BODY_D, 4.8]} />
          <meshStandardMaterial map={wall} roughness={0.92} />
        </mesh>
        {/* floor 5 and 4: two wide windows each */}
        {[-1.7, 0.1].flatMap((lx, i) =>
          [1.6, 0.05].map((ly, j) => <Win key={`a${i}${j}`} x={lx + 0.4} y={ly} w={1.5} h={0.9} lit={(i + j) % 2 === 0} />),
        )}
        {/* recessed balcony at the back, floor 4 */}
        <mesh position={[-2.8, 0.05, 0.12]}>
          <boxGeometry args={[1.5, 1.5, 0.1]} />
          <meshStandardMaterial color="#6a6354" roughness={0.9} />
        </mesh>
        <mesh position={[-2.8, 0.05, 0.19]}>
          <planeGeometry args={[1.2, 1.25]} />
          <meshStandardMaterial color="#3b4a52" metalness={0.5} roughness={0.15} emissive="#ffb84a" emissiveIntensity={0.35} />
        </mesh>
        {[-3.4, -3.15, -2.9, -2.65, -2.4, -2.15].map((lx) => (
          <mesh key={lx} position={[lx + 0.35, -0.5, 0.23]}>
            <boxGeometry args={[0.02, 0.45, 0.02]} />
            {rail}
          </mesh>
        ))}
        {/* floor 3: windows + a projecting balcony near the front */}
        <Win x={-1.5} y={-1.6} w={1.5} h={0.85} lit />
        <Win x={0.1} y={-1.6} w={1.0} h={0.85} lit={false} />
        <mesh position={[2.0, -1.0, 0.45]} castShadow>
          <boxGeometry args={[1.9, 0.14, 0.8]} />
          <meshStandardMaterial color="#e6e0cd" roughness={0.9} />
        </mesh>
        {[1.15, 1.45, 1.75, 2.05, 2.35, 2.65, 2.95].map((lx) => (
          <mesh key={lx} position={[lx, -0.72, 0.8]}>
            <boxGeometry args={[0.02, 0.5, 0.02]} />
            {rail}
          </mesh>
        ))}
        <mesh position={[2.0, -0.47, 0.8]}>
          <boxGeometry args={[1.9, 0.03, 0.03]} />
          {rail}
        </mesh>
        <Win x={2.0} y={-1.7} w={1.1} h={1.3} lit tone="#3a4046" />
        <AC x={-1.5} y={-0.85} />
        <AC x={0.1} y={0.8} />
      </group>

      {/* roof slab, parapet with embossed lettering, rooftop planting */}
      <mesh position={[0, 8.68, BODY_ZC]} castShadow>
        <boxGeometry args={[7.7, 0.2, BODY_D + 0.2]} />
        <meshStandardMaterial color="#d8d2bd" roughness={0.9} />
      </mesh>
      {[-3.7, 3.7].map((x) => (
        <mesh key={x} position={[x, 9.05, BODY_ZC]} castShadow>
          <boxGeometry args={[0.18, 0.55, BODY_D]} />
          <meshStandardMaterial color="#d8d2bd" roughness={0.9} />
        </mesh>
      ))}
      <mesh position={[0, 9.05, BODY_ZC - BODY_D / 2 + 0.09]} castShadow>
        <boxGeometry args={[7.4, 0.55, 0.18]} />
        <meshStandardMaterial color="#d8d2bd" roughness={0.9} />
      </mesh>
      <group position={[-3.82, 9.05, BODY_ZC]} rotation={[0, -Math.PI / 2, 0]}>
        <Relief map={sideText} w={BODY_D - 0.4} h={0.45} layers={4} depth={0.012} back={[0.28, 0.28, 0.26]} front={[0.55, 0.55, 0.52]} />
      </group>
      {[[-3.0, 2.4], [-3.0, 1.5], [3.0, 2.2], [3.0, -2.0], [-3.0, -2.4]].map(([x, z], i) => (
        <group key={i} position={[x, 8.78, z]}>
          <mesh position={[0, 0.12, 0]}>
            <cylinderGeometry args={[0.17, 0.13, 0.24, 14]} />
            <meshStandardMaterial color="#cfc9b8" />
          </mesh>
          <mesh position={[0, 0.55, 0]} scale={[1, 1.3, 1]} castShadow>
            <icosahedronGeometry args={[0.28 - (i % 2) * 0.04, 1]} />
            <meshStandardMaterial color="#3c8b45" roughness={1} />
          </mesh>
        </group>
      ))}

      {/* ===== rear: dark stairwell, olive tower and a lower wing ===== */}
      <mesh position={[0.3, 4.4, BODY_Z0 - BODY_D - 0.55]} castShadow>
        <boxGeometry args={[6.2, 8.8, 1.1]} />
        <meshStandardMaterial color="#3d4a3f" roughness={0.9} />
      </mesh>
      <mesh position={[0.3, 4.7, BODY_Z0 - BODY_D - 1.8]} castShadow>
        <boxGeometry args={[7.0, 9.4, 1.6]} />
        <meshStandardMaterial color={OLIVE} map={wall} roughness={0.9} />
      </mesh>
      <group position={[-3.26, 4.7, BODY_Z0 - BODY_D - 1.8]} rotation={[0, -Math.PI / 2, 0]}>
        {[-3.6, -1.8, 0, 1.8, 3.6].map((y, i) => (
          <Win key={y} x={0} y={y} w={0.8} h={1.2} lit={i % 3 !== 1} tone="#3a3a30" />
        ))}
      </group>
      <mesh position={[0.3, 9.45, BODY_Z0 - BODY_D - 1.8]}>
        <boxGeometry args={[7.2, 0.16, 1.8]} />
        <meshStandardMaterial color="#cfc8b3" roughness={0.9} />
      </mesh>
      {[-1.2, 0.2].map((x) => (
        <mesh key={x} position={[x, 10.0, BODY_Z0 - BODY_D - 1.8]} castShadow>
          <cylinderGeometry args={[0.38, 0.38, 0.95, 20]} />
          <meshStandardMaterial color="#b9c0c8" metalness={0.75} roughness={0.3} />
        </mesh>
      ))}
      <mesh position={[0.3, 3.8, BODY_Z0 - BODY_D - 3.4]} castShadow>
        <boxGeometry args={[6.8, 7.6, 1.8]} />
        {cream}
      </mesh>
      <group position={[-3.12, 3.8, BODY_Z0 - BODY_D - 3.4]} rotation={[0, -Math.PI / 2, 0]}>
        {[-2.6, -1.0, 0.6, 2.2, 3.2].map((y, i) => (
          <Win key={y} x={0} y={y} w={1.0} h={0.55} lit={i % 2 === 0} />
        ))}
      </group>
    </group>
  );
}
