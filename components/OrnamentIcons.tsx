"use client";

import { useId, type ReactNode } from "react";

/** Ornament / sticker artwork. All glyphs are drawn in a 48x48 box. */
export type GlyphKey =
  | "bauble" | "candy_cane" | "star" | "gift" | "bell"
  | "bow" | "snowflake" | "pinecone" | "gingerbread" | "heart"
  | "icicle" | "angel" | "candy" | "snowman" | "tree" | "holly";

export const STICKER_KEYS: GlyphKey[] = [
  "star", "heart", "snowflake", "tree", "gift", "bell", "candy_cane",
  "holly", "gingerbread", "snowman", "angel", "bow", "candy", "bauble",
];

const clean = (s: string) => s.replace(/[^a-zA-Z0-9]/g, "");

export function Glyph({ k, color = "#e63946" }: { k: GlyphKey; color?: string }) {
  const id = clean(useId());
  const hl = `hl${id}`;
  const sh = `sh${id}`;
  const gold = `gd${id}`;

  /** base colour + soft shadow + highlight overlay for a glossy 3D look */
  const shaded = (node: (fill: string) => ReactNode) => (
    <>
      {node(color)}
      {node(`url(#${sh})`)}
      {node(`url(#${hl})`)}
    </>
  );

  let art: ReactNode = null;
  switch (k) {
    case "bauble":
      art = (
        <>
          {shaded((f) => <circle cx="24" cy="28" r="16" fill={f} />)}
          <rect x="19" y="7" width="10" height="7" rx="2" fill={`url(#${gold})`} />
          <path d="M24 7 q0 -5 4 -5" stroke="#d4af37" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          <ellipse cx="18" cy="21" rx="4" ry="2.5" fill="#fff" opacity="0.55" transform="rotate(-30 18 21)" />
        </>
      );
      break;
    case "candy_cane":
      art = (
        <>
          <path d="M31 44 V18 a8 8 0 0 0 -16 0" stroke="#fff" strokeWidth="7" fill="none" strokeLinecap="round" />
          <path d="M31 44 V18 a8 8 0 0 0 -16 0" stroke={color} strokeWidth="7" fill="none" strokeLinecap="round" strokeDasharray="5 5.5" />
          <path d="M28.5 44 V18 a5.5 5.5 0 0 0 -11 0" stroke="#fff" strokeWidth="1.4" fill="none" opacity="0.5" />
        </>
      );
      break;
    case "star":
      art = shaded((f) => (
        <polygon points="24,3 29.5,17.5 45,18 33,27.5 37,42.5 24,34 11,42.5 15,27.5 3,18 18.5,17.5" fill={f} stroke="#fff" strokeOpacity="0.5" strokeWidth="1" strokeLinejoin="round" />
      ));
      break;
    case "gift":
      art = (
        <>
          {shaded((f) => <rect x="6" y="18" width="36" height="26" rx="3" fill={f} />)}
          <rect x="6" y="14" width="36" height="8" rx="2.5" fill={color} />
          <rect x="6" y="14" width="36" height="8" rx="2.5" fill={`url(#${hl})`} />
          <rect x="21" y="14" width="6" height="30" fill="#fff6d6" />
          <path d="M24 14 C14 2 6 10 24 14 C42 10 34 2 24 14Z" fill="#fff6d6" stroke="#e3c97a" strokeWidth="1" />
        </>
      );
      break;
    case "bell":
      art = (
        <>
          {shaded((f) => (
            <path d="M24 6 c-9 0 -13 8 -13 17 v6 l-5 7 h36 l-5 -7 v-6 c0 -9 -4 -17 -13 -17z" fill={f} />
          ))}
          <circle cx="24" cy="40" r="3.6" fill={`url(#${gold})`} />
          <circle cx="24" cy="5" r="3" fill="none" stroke="#d4af37" strokeWidth="1.8" />
        </>
      );
      break;
    case "bow":
      art = (
        <>
          {shaded((f) => <path d="M24 24 C12 6 2 14 6 26 C10 36 20 30 24 24Z" fill={f} />)}
          {shaded((f) => <path d="M24 24 C36 6 46 14 42 26 C38 36 28 30 24 24Z" fill={f} />)}
          <path d="M22 28 L14 44 L22 40Z" fill={color} />
          <path d="M26 28 L34 44 L26 40Z" fill={color} />
          <path d="M22 28 L14 44 L22 40Z" fill={`url(#${sh})`} />
          {shaded((f) => <rect x="19" y="19" width="10" height="11" rx="4" fill={f} />)}
        </>
      );
      break;
    case "snowflake":
      art = (
        <g stroke="#d6efff" strokeWidth="2.6" strokeLinecap="round" fill="none">
          {[0, 60, 120].map((r) => (
            <g key={r} transform={`rotate(${r} 24 24)`}>
              <line x1="24" y1="4" x2="24" y2="44" />
              <polyline points="19,10 24,15 29,10" />
              <polyline points="19,38 24,33 29,38" />
            </g>
          ))}
          <circle cx="24" cy="24" r="3" fill="#fff" stroke="none" />
        </g>
      );
      break;
    case "pinecone":
      art = (
        <>
          <line x1="24" y1="2" x2="24" y2="9" stroke="#8a6a3a" strokeWidth="2" />
          <ellipse cx="24" cy="27" rx="12" ry="18" fill="#6b4423" />
          {[0, 1, 2, 3, 4].map((r) =>
            [0, 1, 2].map((c) => (
              <path
                key={`${r}${c}`}
                d={`M${14 + c * 9 + (r % 2) * 4.5} ${14 + r * 7} q4.5 -3 9 0 q-1 7 -4.5 8 q-3.5 -1 -4.5 -8z`}
                fill={r % 2 ? "#8a5a2b" : "#9c6a35"}
                stroke="#4a2c14"
                strokeWidth="0.8"
              />
            )),
          )}
          <ellipse cx="19" cy="20" rx="3" ry="6" fill="#fff" opacity="0.15" />
        </>
      );
      break;
    case "gingerbread":
      art = (
        <>
          <g fill="#c4742b" stroke="#8f4f1c" strokeWidth="1.2">
            <circle cx="24" cy="12" r="8" />
            <rect x="15" y="19" width="18" height="16" rx="5" />
            <rect x="3" y="19" width="16" height="8" rx="4" />
            <rect x="29" y="19" width="16" height="8" rx="4" />
            <rect x="15" y="31" width="8" height="14" rx="4" />
            <rect x="25" y="31" width="8" height="14" rx="4" />
          </g>
          <circle cx="20.5" cy="10.5" r="1.4" fill="#fff" />
          <circle cx="27.5" cy="10.5" r="1.4" fill="#fff" />
          <path d="M20 15 q4 3.5 8 0" stroke="#fff" strokeWidth="1.5" fill="none" strokeLinecap="round" />
          {[24, 29].map((y) => <circle key={y} cx="24" cy={y} r="1.8" fill="#ef4444" />)}
          <path d="M5 23 h3 M40 23 h3 M17 41 h4 M27 41 h4" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
        </>
      );
      break;
    case "heart":
      art = shaded((f) => (
        <path d="M24 43 C6 30 2 18 8 11 C13 6 21 8 24 15 C27 8 35 6 40 11 C46 18 42 30 24 43Z" fill={f} />
      ));
      break;
    case "icicle":
      art = (
        <>
          <defs>
            <linearGradient id={`ic${id}`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#e8f8ff" />
              <stop offset="0.5" stopColor="#a8dcf7" />
              <stop offset="1" stopColor="#6fb9e3" />
            </linearGradient>
          </defs>
          <path d="M14 4 H34 L27 30 L24 46 L21 30Z" fill={`url(#ic${id})`} stroke="#fff" strokeOpacity="0.8" strokeWidth="1.2" />
          <path d="M19 8 L22 30" stroke="#fff" strokeWidth="2.4" opacity="0.7" strokeLinecap="round" />
        </>
      );
      break;
    case "angel":
      art = (
        <>
          <path d="M22 24 C6 8 -2 22 8 30 C14 34 20 30 22 28Z" fill="#fff" stroke="#dbe9f7" strokeWidth="1" />
          <path d="M26 24 C42 8 50 22 40 30 C34 34 28 30 26 28Z" fill="#fff" stroke="#dbe9f7" strokeWidth="1" />
          <path d="M24 20 L35 44 H13Z" fill="#fff" stroke="#dbe9f7" strokeWidth="1" />
          <path d="M24 20 L35 44 H13Z" fill={`url(#${sh})`} />
          <circle cx="24" cy="15" r="6.5" fill="#ffd7b5" />
          <ellipse cx="24" cy="6" rx="8" ry="2.6" fill="none" stroke="#ffd23f" strokeWidth="2.2" />
          <circle cx="21.8" cy="15" r="0.9" fill="#333" />
          <circle cx="26.2" cy="15" r="0.9" fill="#333" />
        </>
      );
      break;
    case "candy":
      art = (
        <>
          <path d="M4 12 L16 24 L4 36Z" fill="#fff" stroke={color} strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M44 12 L32 24 L44 36Z" fill="#fff" stroke={color} strokeWidth="1.6" strokeLinejoin="round" />
          {shaded((f) => <ellipse cx="24" cy="24" rx="13" ry="11" fill={f} />)}
          <path d="M14 20 q10 6 20 -2" stroke="#fff" strokeWidth="2.2" fill="none" opacity="0.8" strokeLinecap="round" />
          <path d="M14 29 q10 5 20 -1" stroke="#fff" strokeWidth="2.2" fill="none" opacity="0.6" strokeLinecap="round" />
        </>
      );
      break;
    case "snowman":
      art = (
        <>
          <circle cx="24" cy="36" r="10" fill="#fff" stroke="#cfdcec" strokeWidth="1" />
          <circle cx="24" cy="21" r="7.5" fill="#fff" stroke="#cfdcec" strokeWidth="1" />
          <rect x="17" y="9" width="14" height="8" rx="1.5" fill="#222" />
          <rect x="14" y="15" width="20" height="3" rx="1.5" fill="#222" />
          <path d="M24 22 L32 24 L24 25Z" fill="#ff8c1a" />
          <circle cx="21" cy="19.5" r="1" fill="#222" />
          <circle cx="27" cy="19.5" r="1" fill="#222" />
          <rect x="15" y="26.5" width="18" height="3.4" rx="1.7" fill="#d62828" />
          {[33, 38].map((y) => <circle key={y} cx="24" cy={y} r="1.3" fill="#333" />)}
        </>
      );
      break;
    case "tree":
      art = (
        <>
          <rect x="21" y="38" width="6" height="8" fill="#6b4423" />
          <polygon points="24,3 36,18 31,18 41,31 33,31 44,41 4,41 15,31 7,31 17,18 12,18" fill="#1f9d55" />
          <polygon points="24,3 36,18 31,18 41,31 33,31 44,41 4,41 15,31 7,31 17,18 12,18" fill={`url(#${sh})`} />
          <polygon points="24,3 30,12 24,10 18,12" fill="#fff" opacity="0.5" />
          {[[18, 24], [30, 30], [22, 36], [28, 18]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="2.3" fill={["#ef4444", "#fde047", "#60a5fa", "#f472b6"][i]} />
          ))}
          <polygon points="24,0 25.4,3.4 29,3.4 26.2,5.6 27.2,9 24,7 20.8,9 21.8,5.6 19,3.4 22.6,3.4" fill="#ffd23f" />
        </>
      );
      break;
    case "holly":
      art = (
        <>
          <path d="M24 28 C14 26 6 18 8 10 C14 12 20 16 24 28Z" fill="#1f7a4d" stroke="#145a37" strokeWidth="1" />
          <path d="M24 28 C34 26 42 18 40 10 C34 12 28 16 24 28Z" fill="#26904f" stroke="#145a37" strokeWidth="1" />
          <path d="M24 28 C16 34 8 42 14 46 C20 42 24 36 24 28Z" fill="#26904f" stroke="#145a37" strokeWidth="1" />
          {[[21, 30], [27, 30], [24, 35]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="4" fill="#e11d48" stroke="#9f1239" strokeWidth="1" />
          ))}
          <circle cx="20" cy="29" r="1.2" fill="#fff" opacity="0.8" />
        </>
      );
      break;
  }

  return (
    <g>
      <defs>
        <radialGradient id={hl} cx="0.32" cy="0.28" r="0.65">
          <stop offset="0" stopColor="#fff" stopOpacity="0.85" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.12" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={sh} cx="0.68" cy="0.75" r="0.8">
          <stop offset="0.35" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.45" />
        </radialGradient>
        <linearGradient id={gold} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff2a8" />
          <stop offset="0.5" stopColor="#e9b824" />
          <stop offset="1" stopColor="#b8860b" />
        </linearGradient>
      </defs>
      {art}
    </g>
  );
}

/** Standalone icon for buttons / tiles. */
export function OrnamentIcon({
  k,
  color = "#e63946",
  size = 44,
  className,
}: {
  k: GlyphKey;
  color?: string;
  size?: number;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} className={className} aria-hidden>
      <Glyph k={k} color={color} />
    </svg>
  );
}
