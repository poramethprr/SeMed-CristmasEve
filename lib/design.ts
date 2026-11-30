import type { StockingStyle } from "./items";
import { parseStocking } from "./items";
import type { GlyphKey } from "@/components/OrnamentIcons";

export type Pattern = "knit" | "stripes" | "dots" | "snow" | "argyle" | "hearts" | "nordic";
export type CuffStyle = "fur" | "knit" | "stripe" | "none";
export type TextFont = "hand" | "bold" | "serif";

export interface StockingSticker {
  k: GlyphKey;
  x: number; // centre, in the 120x168 art box
  y: number;
  c?: string; // optional tint
  s: number; // size multiplier (1 = 26px)
  r: number; // rotation degrees
}

export interface StockingDesign {
  v: 1;
  color: string;
  pattern: Pattern;
  patternColor: string;
  heel: string;
  cuff: CuffStyle;
  cuffColor: string;
  text?: { value: string; color: string; font: TextFont };
  stickers: StockingSticker[];
  /** transparent PNG data URL of the freehand layer (240x336) */
  drawing?: string;
  /** true if a photo is attached (the photo itself is loaded on demand) */
  hasPhoto?: boolean;
}

export const ART_W = 120;
export const ART_H = 168;

export const PATTERNS: { id: Pattern; label: string }[] = [
  { id: "knit", label: "ถักเรียบ" },
  { id: "stripes", label: "ลายทาง" },
  { id: "dots", label: "ลายจุด" },
  { id: "snow", label: "เกล็ดหิมะ" },
  { id: "argyle", label: "ข้าวหลามตัด" },
  { id: "hearts", label: "หัวใจ" },
  { id: "nordic", label: "นอร์ดิก" },
];

export const CUFFS: { id: CuffStyle; label: string }[] = [
  { id: "fur", label: "ขนปุย" },
  { id: "knit", label: "ถักหนา" },
  { id: "stripe", label: "ลายทาง" },
  { id: "none", label: "ไม่มี" },
];

export const FONTS: { id: TextFont; label: string; css: string }[] = [
  { id: "hand", label: "ลายมือ", css: "var(--font-hand), cursive" },
  { id: "bold", label: "ตัวหนา", css: "var(--font-thai), sans-serif" },
  { id: "serif", label: "คลาสสิก", css: "Georgia, 'Times New Roman', serif" },
];

export const SOCK_COLORS = [
  "#d62828", "#16a34a", "#2563eb", "#db2777", "#f59e0b", "#7c3aed",
  "#0d9488", "#ffffff", "#111827", "#92400e",
];
export const ACCENT_COLORS = ["#ffffff", "#fde047", "#fca5a5", "#86efac", "#93c5fd", "#d8b4fe", "#111827"];

export const defaultDesign = (): StockingDesign => ({
  v: 1,
  color: "#d62828",
  pattern: "knit",
  patternColor: "#ffffff",
  heel: "#f5f5f4",
  cuff: "fur",
  cuffColor: "#ffffff",
  stickers: [],
});

const PATTERN_IDS = PATTERNS.map((p) => p.id) as string[];
const CUFF_IDS = CUFFS.map((p) => p.id) as string[];

/** Build a safe design from a wish row (new JSON design, or legacy "color|style"). */
export function designFromWish(w: { stocking_color: string; design?: unknown }): StockingDesign {
  const base = defaultDesign();
  const d = w.design as Partial<StockingDesign> | null | undefined;
  if (d && typeof d === "object" && d.v === 1) {
    return {
      ...base,
      color: typeof d.color === "string" ? d.color : base.color,
      pattern: PATTERN_IDS.includes(d.pattern as string) ? (d.pattern as Pattern) : base.pattern,
      patternColor: typeof d.patternColor === "string" ? d.patternColor : base.patternColor,
      heel: typeof d.heel === "string" ? d.heel : base.heel,
      cuff: CUFF_IDS.includes(d.cuff as string) ? (d.cuff as CuffStyle) : base.cuff,
      cuffColor: typeof d.cuffColor === "string" ? d.cuffColor : base.cuffColor,
      text: d.text && typeof d.text.value === "string" ? d.text : undefined,
      stickers: Array.isArray(d.stickers) ? d.stickers.slice(0, 24) : [],
      drawing: typeof d.drawing === "string" && d.drawing.startsWith("data:image/png") ? d.drawing : undefined,
      hasPhoto: !!d.hasPhoto,
    };
  }
  const legacy = parseStocking(w.stocking_color);
  const pat: Record<StockingStyle, Pattern> = { plain: "knit", stripe: "stripes", dots: "dots" };
  return { ...base, color: legacy.color, pattern: pat[legacy.style] };
}

/** Downscale a user photo to a small JPEG data URL so it fits comfortably in the database. */
export function fileToSmallJpeg(file: File, maxSide = 720, quality = 0.72): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, maxSide / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * k);
      c.height = Math.round(img.height * k);
      const ctx = c.getContext("2d");
      if (!ctx) return reject(new Error("canvas"));
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/jpeg", quality));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("image"));
    };
    img.src = url;
  });
}
