import * as THREE from "three";

/** Soft round sprite used for snow flakes and glows (generated, no asset files). */
export function makeSpriteTexture(kind: "snow" | "glow"): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  if (kind === "snow") {
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.45, "rgba(255,255,255,0.85)");
    g.addColorStop(1, "rgba(255,255,255,0)");
  } else {
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.18, "rgba(255,255,255,0.5)");
    g.addColorStop(0.5, "rgba(255,255,255,0.12)");
    g.addColorStop(1, "rgba(255,255,255,0)");
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Red/white diagonal stripes for candy canes. */
export function makeCandyTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = "#e11d48";
  for (let i = -2; i < 6; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 16, 0);
    ctx.lineTo(i * 16 + 8, 0);
    ctx.lineTo(i * 16 + 40, 64);
    ctx.lineTo(i * 16 + 32, 64);
    ctx.closePath();
    ctx.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(1, 4);
  return t;
}

/**
 * Point sprites grow without limit as they pass close to the camera, which shows up as
 * random white flashes across the whole screen. Fade them out when near and cap their size.
 */
export function softenPoints(shader: { vertexShader: string }) {
  shader.vertexShader = shader.vertexShader.replace(
    "#include <fog_vertex>",
    `gl_PointSize = min(gl_PointSize, 48.0) * smoothstep(2.0, 6.0, -mvPosition.z);
    #include <fog_vertex>`,
  );
}

/** teardrop flame: white-hot core, orange body, transparent tip (use additively) */
export function makeFlameTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext("2d")!;
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(64, 6);
    ctx.bezierCurveTo(78, 70, 118, 120, 108, 180);
    ctx.bezierCurveTo(100, 235, 28, 235, 20, 180);
    ctx.bezierCurveTo(10, 120, 52, 80, 64, 6);
    ctx.closePath();
  };
  const g = ctx.createRadialGradient(64, 190, 6, 64, 170, 100);
  g.addColorStop(0, "rgba(255,250,210,1)");
  g.addColorStop(0.35, "rgba(255,190,60,0.95)");
  g.addColorStop(0.75, "rgba(255,90,10,0.55)");
  g.addColorStop(1, "rgba(255,60,0,0)");
  path();
  ctx.fillStyle = g;
  ctx.filter = "blur(6px)";
  ctx.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
