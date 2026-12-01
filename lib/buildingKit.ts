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
    ctx.lineJoin = "round";
    ctx.lineWidth = 14;
    ctx.strokeStyle = "#5a4300";
    ctx.strokeText("SEMe", 14, 175);
    ctx.fillStyle = "#ffd84a";
    ctx.fillText("SEMe", 14, 175);
    // the letter d: a green bowl with a medical cross, and an up-arrow as its stem (curled foot)
    const cx = 414;
    const cy = 138;
    ctx.fillStyle = "#4cc24f";
    ctx.strokeStyle = "#5a4300";
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(cx, cy, 36, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.fillRect(cx - 7, cy - 19, 14, 38);
    ctx.fillRect(cx - 19, cy - 7, 38, 14);
    const sx = cx + 46;
    ctx.lineCap = "round";
    ctx.lineWidth = 22;
    ctx.strokeStyle = "#5a4300";
    ctx.beginPath();
    ctx.moveTo(sx, 168);
    ctx.lineTo(sx, 62);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(sx, 172);
    ctx.quadraticCurveTo(sx + 4, 205, sx + 40, 196);
    ctx.stroke();
    ctx.lineWidth = 12;
    ctx.strokeStyle = "#ffd84a";
    ctx.beginPath();
    ctx.moveTo(sx, 170);
    ctx.lineTo(sx, 60);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(sx, 172);
    ctx.quadraticCurveTo(sx + 4, 205, sx + 40, 196);
    ctx.stroke();
    ctx.fillStyle = "#5a4300";
    ctx.beginPath();
    ctx.moveTo(sx, 8);
    ctx.lineTo(sx - 30, 66);
    ctx.lineTo(sx + 30, 66);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#ffd84a";
    ctx.beginPath();
    ctx.moveTo(sx, 20);
    ctx.lineTo(sx - 20, 58);
    ctx.lineTo(sx + 20, 58);
    ctx.closePath();
    ctx.fill();
    // little leaf on the M
    ctx.fillStyle = "#6fd072";
    ctx.beginPath();
    ctx.moveTo(318, 66);
    ctx.quadraticCurveTo(350, 36, 392, 48);
    ctx.quadraticCurveTo(372, 92, 318, 66);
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

// ---- detailed building art (v2) -------------------------------------------

let slats: THREE.CanvasTexture | null = null;
/** louvred grey cladding, tileable height-wise (also used as a bump map) */
export function makeSlatTexture(): THREE.CanvasTexture {
  if (slats) return slats;
  slats = tex(1024, 512, (ctx) => {
    ctx.fillStyle = "#9a9da3";
    ctx.fillRect(0, 0, 1024, 512);
    for (let x = 0; x < 1024; x += 8) {
      const g = ctx.createLinearGradient(x, 0, x + 8, 0);
      g.addColorStop(0, "#d3d6db");
      g.addColorStop(0.45, "#aab0b7");
      g.addColorStop(1, "#656a71");
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, 7, 512);
    }
    const v = ctx.createLinearGradient(0, 0, 0, 512);
    v.addColorStop(0, "rgba(255,255,255,0.08)");
    v.addColorStop(1, "rgba(0,0,0,0.16)");
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, 1024, 512);
  });
  return slats;
}

let nameText: THREE.CanvasTexture | null = null;
/** transparent overlay with the company name (sits on the beige leaf) — same 1024x650 frame as the leaves */
export function makeNameTexture(): THREE.CanvasTexture {
  if (nameText) return nameText;
  nameText = tex(2048, 1300, (ctx) => {
    ctx.scale(2, 2);
    ctx.textAlign = "left";
    ctx.shadowColor = "rgba(0,0,0,0.25)";
    ctx.shadowBlur = 3;
    ctx.shadowOffsetY = 2;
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
    ctx.fillStyle = "#2f9a3b";
    ctx.beginPath();
    ctx.ellipse(262, 362, 14, 7, -0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1c3d9c";
    ctx.font = `600 22px ${FONT}`;
    ctx.fillText("Alliance Group", 150, 430);
  });
  return nameText;
}

let plain: THREE.CanvasTexture | null = null;
/** plain cream rendered wall with panel joints + a little grain */
export function makePlainWallTexture(): THREE.CanvasTexture {
  if (plain) return plain;
  plain = tex(512, 512, (ctx) => {
    ctx.fillStyle = "#e8e1cc";
    ctx.fillRect(0, 0, 512, 512);
    let s = 17;
    const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 2500; i++) {
      ctx.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.06)" : "rgba(90,80,60,0.06)";
      ctx.fillRect(r() * 512, r() * 512, 2 + r() * 3, 2 + r() * 3);
    }
    ctx.strokeStyle = "rgba(110,100,80,0.35)";
    ctx.lineWidth = 3;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(0, i * 128);
      ctx.lineTo(512, i * 128);
      ctx.stroke();
    }
  }, true);
  return plain;
}

let sideText: THREE.CanvasTexture | null = null;
/** the embossed lettering along the roof edge of the side wall */
export function makeSideTextTexture(): THREE.CanvasTexture {
  if (sideText) return sideText;
  sideText = tex(2048, 128, (ctx) => {
    ctx.clearRect(0, 0, 2048, 128);
    ctx.fillStyle = "#ffffff";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `bold 84px ${FONT}`;
    ctx.fillText("อาคาร 20 ปี ศูนย์วิจัยทางการแพทย์อาชีวเวชศาสตร์ไทย", 1024, 70);
  });
  return sideText;
}

let stone: THREE.CanvasTexture | null = null;
/** veined grey stone cladding */
export function makeStoneTexture(): THREE.CanvasTexture {
  if (stone) return stone;
  stone = tex(256, 256, (ctx) => {
    ctx.fillStyle = "#a59f98";
    ctx.fillRect(0, 0, 256, 256);
    let s = 41;
    const r = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 160; i++) {
      ctx.strokeStyle = r() > 0.5 ? "rgba(255,255,255,0.13)" : "rgba(70,62,56,0.2)";
      ctx.lineWidth = 1 + r() * 3;
      ctx.beginPath();
      let x = r() * 256;
      let y = r() * 256;
      ctx.moveTo(x, y);
      for (let k = 0; k < 5; k++) {
        x += (r() - 0.3) * 60;
        y += (r() - 0.5) * 40;
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  });
  return stone;
}
