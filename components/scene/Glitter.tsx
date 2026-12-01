"use client";

import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

/**
 * Twinkling dust, drop-in for drei's <Sparkles>. Unlike it, a particle that drifts close to the
 * camera is capped in size and faded out — otherwise it balloons into a screen-filling flash.
 */
export function Glitter({
  count = 50,
  scale = 1,
  size = 4,
  speed = 1,
  color = "#ffffff",
  opacity = 1,
  position,
}: {
  count?: number;
  scale?: number | [number, number, number];
  size?: number;
  speed?: number;
  color?: string;
  opacity?: number;
  position?: [number, number, number];
}) {
  const dpr = useThree((s) => s.viewport.dpr);
  const mat = useRef<THREE.ShaderMaterial>(null);
  const sc = Array.isArray(scale) ? scale : ([scale, scale, scale] as [number, number, number]);

  const { positions, phases, sizes } = useMemo(() => {
    // deterministic spread (hash) so rendering stays pure
    const h = (n: number) => {
      const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
      return x - Math.floor(x);
    };
    const p = new Float32Array(count * 3);
    const ph = new Float32Array(count);
    const sz = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      p[i * 3] = (h(i * 3 + 1) - 0.5) * sc[0];
      p[i * 3 + 1] = (h(i * 3 + 2) - 0.5) * sc[1];
      p[i * 3 + 2] = (h(i * 3 + 3) - 0.5) * sc[2];
      ph[i] = h(i + 99);
      sz[i] = 0.5 + h(i + 7) * 0.9;
    }
    return { positions: p, phases: ph, sizes: sz };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [count, sc[0], sc[1], sc[2]]);

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uSize: { value: size },
      uSpeed: { value: speed },
      uOpacity: { value: opacity },
      uColor: { value: new THREE.Color(color) },
      uDpr: { value: 1 },
      uDrift: { value: new THREE.Vector3(sc[0], sc[1], sc[2]) },
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [size, speed, opacity, color, sc[0], sc[1], sc[2]],
  );

  useFrame(({ clock }) => {
    const m = mat.current;
    if (!m) return;
    m.uniforms.uTime.value = clock.elapsedTime;
    m.uniforms.uDpr.value = dpr;
  });

  return (
    <points position={position} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-aPhase" args={[phases, 1]} />
        <bufferAttribute attach="attributes-aSize" args={[sizes, 1]} />
      </bufferGeometry>
      <shaderMaterial
        ref={mat}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
        vertexShader={`
          attribute float aPhase;
          attribute float aSize;
          uniform float uTime, uSize, uSpeed, uDpr;
          uniform vec3 uDrift;
          varying float vTw;
          void main() {
            float t = uTime * uSpeed;
            vec3 p = position + vec3(sin(t * 0.7 + aPhase * 6.28), cos(t * 0.5 + aPhase * 3.7), sin(t * 0.6 + aPhase * 5.1)) * 0.06 * uDrift;
            vec4 mv = modelViewMatrix * vec4(p, 1.0);
            gl_Position = projectionMatrix * mv;
            float d = max(-mv.z, 0.001);
            float near = smoothstep(3.0, 8.0, d);
            vTw = (0.35 + 0.65 * sin(t * 2.2 + aPhase * 40.0) * 0.5 + 0.325) * near;
            gl_PointSize = min(uSize * aSize * 22.0 * uDpr / d, 34.0 * uDpr);
          }
        `}
        fragmentShader={`
          uniform vec3 uColor;
          uniform float uOpacity;
          varying float vTw;
          void main() {
            float r = length(gl_PointCoord - 0.5) * 2.0;
            float a = 1.0 - smoothstep(0.0, 1.0, r);
            a *= a;
            gl_FragColor = vec4(uColor * (1.0 + a), a * vTw * uOpacity);
          }
        `}
      />
    </points>
  );
}
