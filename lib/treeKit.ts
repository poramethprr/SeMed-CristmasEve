import * as THREE from "three";

/** small deterministic PRNG so geometry/textures are pure & repeatable */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function canvasTex(size: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

/** grey needle detail; tinted green by vertex colours */
export function makeNeedleTexture(): THREE.CanvasTexture {
  return canvasTex(256, (ctx) => {
    const r = rng(11);
    ctx.fillStyle = "#b8b8b8";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 4200; i++) {
      const x = r() * 256;
      const y = r() * 256;
      const len = 9 + r() * 16;
      const ang = Math.PI / 2 + (r() - 0.5) * 1.1;
      const light = r() > 0.45;
      ctx.strokeStyle = light ? `rgba(255,255,255,${0.14 + r() * 0.3})` : `rgba(0,0,0,${0.1 + r() * 0.22})`;
      ctx.lineWidth = 0.9 + r() * 1.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      ctx.stroke();
    }
  });
}

export function makeBarkTexture(): THREE.CanvasTexture {
  return canvasTex(128, (ctx) => {
    const r = rng(23);
    ctx.fillStyle = "#6b4423";
    ctx.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 380; i++) {
      const x = r() * 128;
      const y = r() * 128;
      ctx.strokeStyle = r() > 0.5 ? `rgba(30,15,5,${0.25 + r() * 0.3})` : `rgba(160,110,60,${0.15 + r() * 0.2})`;
      ctx.lineWidth = 1 + r() * 2.2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (r() - 0.5) * 4, y + 12 + r() * 26);
      ctx.stroke();
    }
  });
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * One drooping tier of fir boughs: a cone whose skirt is scalloped into lobes
 * (the branch tips), with tips hanging lower, and snow dusted on shoulders/tips
 * via vertex colours.
 */
export function makeBoughGeometry(radius: number, height: number, seed: number, lobes: number): THREE.BufferGeometry {
  const g = new THREE.ConeGeometry(radius, height, 72, 10, false);
  const pos = g.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  const white = new THREE.Color(0.94, 0.97, 1);
  const r = rng(Math.floor(seed * 1000) + 5);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = Math.min(1, Math.max(0, (y + height / 2) / height)); // 0 skirt … 1 top
    const th = Math.atan2(z, x);
    const lobe = 0.5 + 0.5 * Math.cos(lobes * th + seed);
    const lobe2 = 0.5 + 0.5 * Math.cos(lobes * 2.7 * th + seed * 2.1);
    const bottom = Math.pow(1 - t, 1.35);
    const jitter = r() - 0.5;
    const s = 1 + bottom * (0.22 * lobe + 0.09 * lobe2) + jitter * 0.03 * bottom;
    pos.setX(i, x * s);
    pos.setZ(i, z * s);
    pos.setY(i, y - bottom * lobe * height * 0.16 + jitter * 0.02);

    const hue = 0.36 + 0.035 * lobe2 - 0.02 * (1 - t);
    c.setHSL(hue + 0.01, 0.66, 0.24 + 0.12 * lobe * (1 - t) + 0.05 * t + 0.03 * jitter);
    const snow = Math.min(1, (smooth(0.6, 1, lobe) * (1 - t) * 0.55 + smooth(0.62, 1, t) * 0.6) * (0.65 + 0.7 * r()));
    c.lerp(white, snow);
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

/** Boot silhouette used by the 3D mantel stockings (matches the 2D art). */
export function makeStockingShape(): THREE.Shape {
  const s = new THREE.Shape();
  // art box is 120x168 with y down; convert to y up and centre on the leg
  const P = (x: number, y: number): [number, number] => [(x - 58) / 100, -(y - 30) / 100];
  s.moveTo(...P(34, 30));
  s.lineTo(...P(82, 30));
  s.lineTo(...P(82, 98));
  s.bezierCurveTo(...P(82, 106), ...P(86, 111), ...P(92, 115));
  s.bezierCurveTo(...P(104, 122), ...P(113, 129), ...P(112, 140));
  s.bezierCurveTo(...P(111, 152), ...P(98, 157), ...P(84, 154));
  s.lineTo(...P(48, 148));
  s.bezierCurveTo(...P(38, 146), ...P(32, 138), ...P(34, 126));
  s.closePath();
  return s;
}

/** soft sparkling snow surface */
export function makeSnowTexture(): THREE.CanvasTexture {
  return canvasTex(256, (ctx) => {
    const r = rng(77);
    ctx.fillStyle = "#e9f0fb";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 900; i++) {
      const x = r() * 256;
      const y = r() * 256;
      const rad = 3 + r() * 14;
      const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
      const dark = r() > 0.5;
      g.addColorStop(0, dark ? "rgba(150,175,215,0.16)" : "rgba(255,255,255,0.22)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    for (let i = 0; i < 260; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.5 + r() * 0.5})`;
      ctx.fillRect(r() * 256, r() * 256, 1.4, 1.4);
    }
  });
}

/** rolling snowfield: flat around the action, gentle drifts outward, rim sinks away */
export function makeTerrainGeometry(radius = 17, seg = 110): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(radius * 2.2, radius * 2.2, seg, seg);
  g.rotateX(-Math.PI / 2);
  const pos = g.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  const low = new THREE.Color(0.7, 0.78, 0.92);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const d = Math.hypot(x, z);
    const n =
      Math.sin(x * 0.42 + 1.3) * Math.cos(z * 0.37) * 0.5 +
      Math.sin(x * 0.17 - z * 0.23 + 2) * 0.7 +
      Math.sin(x * 0.9) * Math.sin(z * 0.8) * 0.12;
    let h = n * 0.5 * smooth(6.5, 12, d);
    h -= smooth(radius - 1.5, radius + 1.5, d) * 1.2;
    pos.setY(i, h);
    c.setRGB(0.9, 0.94, 1).lerp(low, Math.min(1, Math.max(0, 0.5 - h * 0.7)) * 0.5);
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  g.computeVertexNormals();
  return g;
}

const wrapCache = new Map<string, THREE.CanvasTexture>();
/** gift-wrap paper: diagonal stripes, dots, snowflakes or plaid over a base colour */
export function makeWrapTexture(base: string, accent: string, kind: number): THREE.CanvasTexture {
  const key = `${base}|${accent}|${kind}`;
  const hit = wrapCache.get(key);
  if (hit) return hit;
  const tex = canvasTex(128, (ctx) => {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 128, 128);
    ctx.fillStyle = accent;
    ctx.strokeStyle = accent;
    ctx.globalAlpha = 0.55;
    const k = ((kind % 4) + 4) % 4;
    if (k === 0) {
      ctx.lineWidth = 9;
      for (let i = -128; i < 256; i += 32) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + 128, 128);
        ctx.stroke();
      }
    } else if (k === 1) {
      for (let y = 0; y < 128; y += 32)
        for (let x = 0; x < 128; x += 32) {
          ctx.beginPath();
          ctx.arc(x + 16 + ((y / 32) % 2) * 16 - 8, y + 16, 6, 0, Math.PI * 2);
          ctx.fill();
        }
    } else if (k === 2) {
      ctx.lineWidth = 3;
      for (let y = 16; y < 128; y += 64)
        for (let x = 16; x < 128; x += 64) {
          for (let a = 0; a < 3; a++) {
            ctx.beginPath();
            ctx.moveTo(x + Math.cos((a * Math.PI) / 3) * 14, y + Math.sin((a * Math.PI) / 3) * 14);
            ctx.lineTo(x - Math.cos((a * Math.PI) / 3) * 14, y - Math.sin((a * Math.PI) / 3) * 14);
            ctx.stroke();
          }
        }
    } else {
      ctx.fillRect(0, 0, 128, 14);
      ctx.fillRect(0, 64, 128, 14);
      ctx.fillRect(0, 0, 14, 128);
      ctx.fillRect(64, 0, 14, 128);
    }
    ctx.globalAlpha = 1;
    // paper grain + soft crease shading
    const r = rng(key.length * 31 + kind);
    for (let i = 0; i < 700; i++) {
      ctx.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)";
      ctx.fillRect(r() * 128, r() * 128, 2, 2);
    }
  });
  wrapCache.set(key, tex);
  return tex;
}

let knit: THREE.CanvasTexture | null = null;
/** grey V-knit stitches (multiply with a colour) */
export function makeKnitTexture(): THREE.CanvasTexture {
  if (knit) return knit;
  knit = canvasTex(128, (ctx) => {
    ctx.fillStyle = "#c9c9c9";
    ctx.fillRect(0, 0, 128, 128);
    for (let row = 0; row < 16; row++)
      for (let col = 0; col < 16; col++) {
        const x = col * 8 + (row % 2) * 4;
        const y = row * 8;
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = "rgba(255,255,255,0.55)";
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + 2, y + 7);
        ctx.lineTo(x + 4, y);
        ctx.stroke();
        ctx.strokeStyle = "rgba(0,0,0,0.28)";
        ctx.beginPath();
        ctx.moveTo(x + 4.6, y + 0.5);
        ctx.lineTo(x + 6.4, y + 7);
        ctx.stroke();
      }
  });
  return knit;
}

let furTex: THREE.CanvasTexture | null = null;
/** short fur strokes in light grey (multiply with the coat colour) */
export function makeFurTexture(): THREE.CanvasTexture {
  if (furTex) return furTex;
  furTex = canvasTex(256, (ctx) => {
    const r = rng(404);
    ctx.fillStyle = "#cfcfcf";
    ctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 5200; i++) {
      const x = r() * 256;
      const y = r() * 256;
      const light = r() > 0.5;
      ctx.strokeStyle = light ? `rgba(255,255,255,${0.15 + r() * 0.3})` : `rgba(0,0,0,${0.1 + r() * 0.2})`;
      ctx.lineWidth = 0.8 + r() * 1.1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + (r() - 0.5) * 3, y + 4 + r() * 8);
      ctx.stroke();
    }
  });
  return furTex;
}

/** lumpy snow-capped boulder: displaced icosphere, grey rock with moss/grain, snow on top faces */
export function makeRockGeometry(seed: number): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(1, 4);
  const pos = g.attributes.position;
  const r = rng(seed * 977 + 3);
  const ph = [r() * 6, r() * 6, r() * 6];
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).normalize();
    const n =
      Math.sin(v.x * 2.3 + ph[0]) * Math.cos(v.y * 2.1 + ph[1]) * 0.22 +
      Math.sin(v.z * 3.7 + ph[2]) * Math.sin(v.x * 3.1 + ph[0]) * 0.12 +
      Math.sin(v.y * 7.1 + v.x * 5.3 + ph[1]) * 0.04;
    const k = 1 + n;
    pos.setXYZ(i, v.x * k * 1.15, Math.max(v.y * k * 0.72, -0.2), v.z * k);
  }
  g.computeVertexNormals();
  const nor = g.attributes.normal;
  const col = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  const snow = new THREE.Color(0.96, 0.98, 1);
  for (let i = 0; i < pos.count; i++) {
    const shade = 0.38 + 0.18 * Math.sin(pos.getX(i) * 9 + pos.getZ(i) * 7) * Math.cos(pos.getY(i) * 11) + (r() - 0.5) * 0.06;
    c.setRGB(shade * 0.95, shade, shade * 1.08);
    const up = nor.getY(i) + (r() - 0.5) * 0.18 + pos.getY(i) * 0.3;
    c.lerp(snow, Math.min(1, Math.max(0, (up - 0.35) * 3.2)));
    col[i * 3] = c.r;
    col[i * 3 + 1] = c.g;
    col[i * 3 + 2] = c.b;
  }
  g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  return g;
}
