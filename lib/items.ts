import type { ItemType, OrnFinish, OrnSize } from "./types";

export const ORNAMENTS: { type: ItemType; label: string; emoji: string }[] = [
  { type: "bauble", label: "ลูกบอล", emoji: "🔴" },
  { type: "candy_cane", label: "ไม้เท้าลูกอม", emoji: "🍭" },
  { type: "star", label: "ดาว", emoji: "⭐" },
  { type: "gift", label: "ของขวัญ", emoji: "🎁" },
  { type: "bell", label: "กระดิ่ง", emoji: "🔔" },
  { type: "bow", label: "โบว์", emoji: "🎀" },
  { type: "snowflake", label: "เกล็ดหิมะ", emoji: "❄️" },
  { type: "pinecone", label: "ลูกสน", emoji: "🌰" },
  { type: "gingerbread", label: "คุกกี้ขิง", emoji: "🍪" },
  { type: "heart", label: "หัวใจ", emoji: "❤️" },
  { type: "icicle", label: "น้ำแข็งย้อย", emoji: "🧊" },
  { type: "angel", label: "นางฟ้า", emoji: "👼" },
  { type: "candy", label: "ลูกอม", emoji: "🍬" },
  { type: "snowman", label: "สโนว์แมน", emoji: "⛄" },
];

export const SIZE_SCALE: Record<OrnSize, number> = { s: 0.75, m: 1, l: 1.4 };

/**
 * decorations.color is free text, so appearance rides along: "#hex|scale|finish|rotation".
 * (scale may also be the legacy tokens s / m / l)
 */
export const packOrn = (color: string, size: OrnSize, finish: OrnFinish) =>
  `${color}|${SIZE_SCALE[size].toFixed(2)}|${finish}|0`;
export const packOrnFull = (o: { color: string; scale: number; finish: OrnFinish; rot: number }) =>
  `${o.color}|${o.scale.toFixed(2)}|${o.finish}|${Math.round(o.rot)}`;
export function parseOrn(raw: string): {
  color: string;
  size: OrnSize;
  scale: number;
  finish: OrnFinish;
  rot: number;
} {
  const [c, s, f, r] = raw.split("|");
  let scale = 1;
  if (s === "s") scale = SIZE_SCALE.s;
  else if (s === "l") scale = SIZE_SCALE.l;
  else if (s && s !== "m" && !Number.isNaN(parseFloat(s))) scale = Math.min(3, Math.max(0.3, parseFloat(s)));
  return {
    color: c || "#e63946",
    size: scale < 0.9 ? "s" : scale > 1.2 ? "l" : "m",
    scale,
    finish: (["g", "m", "t"].includes(f) ? f : "g") as OrnFinish,
    rot: r ? parseFloat(r) || 0 : 0,
  };
}

export const ornamentInfo = (t: ItemType) =>
  ORNAMENTS.find((o) => o.type === t) ?? ORNAMENTS[0];

export const TOPPERS: { type: import("./types").TopperType; label: string; emoji: string }[] = [
  { type: "star", label: "ดาว", emoji: "⭐" },
  { type: "angel", label: "นางฟ้า", emoji: "👼" },
  { type: "snowflake", label: "เกล็ดหิมะ", emoji: "❄️" },
  { type: "bow", label: "โบว์", emoji: "🎀" },
  { type: "heart", label: "หัวใจ", emoji: "❤️" },
  { type: "crown", label: "มงกุฎ", emoji: "👑" },
];

export const ORNAMENT_COLORS = [
  "#e63946",
  "#f4a261",
  "#ffd166",
  "#2a9d8f",
  "#4cc9f0",
  "#b388eb",
  "#ff7eb6",
  "#ffffff",
];

export const STOCKING_COLORS = [
  "#d62828",
  "#2a9d8f",
  "#3a86ff",
  "#ff7eb6",
  "#f4a261",
  "#8338ec",
];
export const STOCKING_STYLES = ["plain", "stripe", "dots"] as const;
export type StockingStyle = (typeof STOCKING_STYLES)[number];

/** The schema has a single `stocking_color` text column; style is packed as "color|style". */
export const packStocking = (color: string, style: StockingStyle) =>
  `${color}|${style}`;
export function parseStocking(raw: string): {
  color: string;
  style: StockingStyle;
} {
  const [c, s] = raw.split("|");
  const style = (STOCKING_STYLES as readonly string[]).includes(s)
    ? (s as StockingStyle)
    : "plain";
  return { color: c || "#d62828", style };
}

export const PROP_MESSAGES = {
  gift: [
    "🎁 ของขวัญกล่องนี้... ว่างเปล่า แต่เต็มไปด้วยความตั้งใจ!",
    "🎁 ห้ามแอบเปิดก่อนวันที่ 25 นะ!",
    "🎁 เขย่าดูแล้ว ได้ยินเสียงกริ๊งๆ",
  ],
  snowman: [
    "⛄ สวัสดี! ผมชื่อ โอลาฟ... เอ๊ย สโนว์แมน",
    "⛄ ช่วยหาแครอทให้หน่อยได้ไหม?",
    "⛄ อากาศกำลังดี ไม่ละลายหรอก!",
  ],
  fire: [
    "🔥 ไฟอุ่นๆ ช่วยให้ใจอบอุ่นด้วย",
    "🔥 เปรี๊ยะ! ประกายไฟลอยขึ้นฟ้า",
    "🔥 มาผิงไฟด้วยกันไหม?",
  ],
  mantel: ["🧦 ไปเขียนคำอธิษฐานกันเถอะ!"],
  elf: [
    "🧝 สวัสดีครับ! ผมเป็นเอลฟ์ผู้ช่วยซานต้า",
    "🧝 กำลังห่อของขวัญอยู่ ยุ่งสุดๆ เลย!",
    "🧝 เต้นรำกันไหม? ♪ ตะรัลล่า~",
    "🧝 ซานต้าบอกว่าปีนี้คุณเป็นเด็กดี!",
    "🧝 ช่วยรดน้ำต้นไม้ด้วยนะ ต้นไม้จะได้โตไวๆ",
  ],
  santa: [
    "🎅 โฮ่ โฮ่ โฮ่! สุขสันต์วันคริสต์มาส!",
    "🎅 ของขวัญกำลังมาแล้วนะ รอก่อนน้า",
    "🎅 รูดอล์ฟ จมูกแดง นำทางหน่อย! 🦌",
  ],
  cabin: [
    "🏠 ในกระท่อมมีโกโก้ร้อนๆ รออยู่นะ",
    "🏠 ได้กลิ่นคุกกี้ขิงจากปล่องไฟไหม?",
  ],
  reindeer: [
    "🦌 หิวแครอทจัง...",
    "🦌 พรุ่งนี้ต้องบินรอบโลกอีกแล้ว!",
  ],
};
