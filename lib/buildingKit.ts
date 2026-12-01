import * as THREE from "three";

/** Canvas-drawn artwork for the SEMed building (façade, walls, sign). */

function tex(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void, repeat = false) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

const FONT = `"Leelawadee UI","Noto Sans Thai","Tahoma","Sarabun",sans-serif`;

let facade: THREE.CanvasTexture | null = null;
/** grey louvred wall + big beige leaf with the company name + green leaf */
export function makeFacadeTexture(): THREE.CanvasTexture {
  if (facade) return facade;
  facade = tex(1024, 650, (ctx) => {
    // vertical slats
    ctx.fillStyle = "#9b9ea4";
    ctx.fillRect(0, 0, 1024, 650);
    for (let x = 0; x < 1024; x += 10) {
      ctx.fillStyle = "#c2c5ca";
      ctx.fillRect(x, 0, 4, 650);
      ctx.fillStyle = "#7d8087";
      ctx.fillRect(x + 6, 0, 3, 650);
    }
    const g = ctx.createLinearGradient(0, 0, 0, 650);
    g.addColorStop(0, "rgba(255,255,255,0.1)");
    g.addColorStop(1, "rgba(0,0,0,0.18)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 1024, 650);

    // big beige leaf
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.45)";
    ctx.shadowBlur = 22;
    ctx.shadowOffsetX = 10;
    ctx.shadowOffsetY = 12;
    const lg = ctx.createLinearGradient(40, 60, 600, 520);
    lg.addColorStop(0, "#e3d4a8");
    lg.addColorStop(1, "#cdb982");
    ctx.fillStyle = lg;
    ctx.beginPath();
    ctx.moveTo(34, 70);
    ctx.bezierCurveTo(190, 30, 360, 170, 600, 110);
    ctx.bezierCurveTo(700, 330, 520, 430, 610, 560);
    ctx.bezierCurveTo(430, 470, 200, 590, 34, 500);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // company text on the leaf
    ctx.textAlign = "left";
    ctx.fillStyle = "#2f9a3b";
    ctx.font = `bold 64px ${FONT}`;
    ctx.fillText("อาชีวเวชศาสตร์ไทย", 78, 268);
    ctx.font = `600 36px ${FONT}`;
    ctx.fillText("Thai Occupational Medicine", 78, 318);
    ctx.font = `bold 34px ${FONT}`;
    ctx.fillStyle = "#1c3d9c";
    ctx.fillText("by", 78, 392);
    ctx.fillStyle = "#e0b11d";
    ctx.font = `bold 62px "Georgia","Times New Roman",serif`;
    ctx.fillText("SEMed", 128, 400);
    ctx.fillStyle = "#1c3d9c";
    ctx.font = `600 22px ${FONT}`;
    ctx.fillText("Alliance Group", 150, 430);

    // green leaf
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.4)";
    ctx.shadowBlur = 16;
    ctx.shadowOffsetX = 8;
    ctx.shadowOffsetY = 10;
    const gg = ctx.createLinearGradient(700, 200, 880, 440);
    gg.addColorStop(0, "#58bd5e");
    gg.addColorStop(1, "#2f9a3b");
    ctx.fillStyle = gg;
    ctx.beginPath();
    ctx.moveTo(690, 430);
    ctx.bezierCurveTo(680, 290, 790, 250, 880, 200);
    ctx.bezierCurveTo(905, 330, 880, 430, 700, 440);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  });
  return facade;
}

/** SEMed brand sign (use with an emissive/basic material) */
let sign: THREE.CanvasTexture | null = null;
export function makeSignTexture(): THREE.CanvasTexture {
  if (sign) return sign;
  sign = tex(512, 256, (ctx) => {
    ctx.clearRect(0, 0, 512, 256);
    ctx.textAlign = "left";
    ctx.font = `bold 150px "Georgia","Times New Roman",serif`;
    ctx.lineWidth = 14;
    ctx.strokeStyle = "#5a4300";
    ctx.strokeText("SEM", 20, 175);
    ctx.fillStyle = "#ffd84a";
    ctx.fillText("SEM", 20, 175);
    ctx.strokeText("e", 285, 175);
    ctx.fillStyle = "#fff0a0";
    ctx.fillText("e", 285, 175);
    // medical cross + growth arrow
    ctx.fillStyle = "#4cc24f";
    ctx.beginPath();
    ctx.arc(372, 190, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.fillRect(364, 172, 16, 36);
    ctx.fillRect(354, 182, 36, 16);
    ctx.strokeStyle = "#ffd84a";
    ctx.lineWidth = 12;
    ctx.beginPath();
    ctx.moveTo(430, 200);
    ctx.bezierCurveTo(470, 215, 485, 150, 470, 60);
    ctx.stroke();
    ctx.fillStyle = "#ffd84a";
    ctx.beginPath();
    ctx.moveTo(470, 22);
    ctx.lineTo(446, 72);
    ctx.lineTo(494, 72);
    ctx.closePath();
    ctx.fill();
    // little leaf on the M
    ctx.fillStyle = "#6fd072";
    ctx.beginPath();
    ctx.moveTo(318, 70);
    ctx.quadraticCurveTo(350, 40, 392, 52);
    ctx.quadraticCurveTo(372, 96, 318, 70);
    ctx.fill();
  });
  return sign;
}

/** cream wall with window rows; `lit` returns the matching emissive map (only lit windows) */
const wallCache = new Map<string, THREE.CanvasTexture>();
export function makeWallTexture(kind: "map" | "glow", cols = 2, rows = 4, seed = 3): THREE.CanvasTexture {
  const key = `${kind}${cols}${rows}${seed}`;
  const hit = wallCache.get(key);
  if (hit) return hit;
  let s = seed * 9301 + 49297;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const lit: boolean[] = Array.from({ length: cols * rows }, () => rnd() > 0.45);
  const t = tex(512, 640, (ctx) => {
    if (kind === "map") {
      ctx.fillStyle = "#e9e2cd";
      ctx.fillRect(0, 0, 512, 640);
      ctx.strokeStyle = "rgba(120,110,90,0.35)";
      ctx.lineWidth = 3;
      for (let i = 1; i < rows; i++) {
        ctx.beginPath();
        ctx.moveTo(0, (i * 640) / rows);
        ctx.lineTo(512, (i * 640) / rows);
        ctx.stroke();
      }
    } else {
      ctx.fillStyle = "#000";
      ctx.fillRect(0, 0, 512, 640);
    }
    const cw = 512 / cols;
    const rh = 640 / rows;
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        const x = c * cw + cw * 0.18;
        const y = r * rh + rh * 0.28;
        const w = cw * 0.64;
        const h = rh * 0.42;
        if (kind === "map") {
          ctx.fillStyle = "#4f5e69";
          ctx.fillRect(x - 5, y - 5, w + 10, h + 10);
          const gl = ctx.createLinearGradient(x, y, x + w, y + h);
          gl.addColorStop(0, "#7ea2b0");
          gl.addColorStop(1, "#2a3a46");
          ctx.fillStyle = gl;
          ctx.fillRect(x, y, w, h);
          ctx.fillStyle = "#4f5e69";
          ctx.fillRect(x + w / 2 - 2, y, 4, h);
        } else if (lit[r * cols + c]) {
          ctx.fillStyle = "#ffcf7a";
          ctx.fillRect(x, y, w, h);
        }
      }
  });
  wallCache.set(key, t);
  return t;
}

let blue: THREE.CanvasTexture | null = null;
/** tiled blue glass curtain wall */
export function makeBlueGlassTexture(): THREE.CanvasTexture {
  if (blue) return blue;
  blue = tex(256, 256, (ctx) => {
    const g = ctx.createLinearGradient(0, 0, 256, 256);
    g.addColorStop(0, "#58b1e8");
    g.addColorStop(1, "#1f78b8");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = 3;
    for (let i = 0; i <= 256; i += 85) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 256);
      ctx.moveTo(0, i);
      ctx.lineTo(256, i);
      ctx.stroke();
    }
  });
  return blue;
}
