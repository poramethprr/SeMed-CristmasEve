"use client";

import { useId, type PointerEvent as RPointerEvent } from "react";
import { Glyph } from "./OrnamentIcons";
import { ART_H, ART_W, FONTS, type StockingDesign } from "@/lib/design";

/** Silhouette of the stocking in the 120x168 art box. */
export const STOCKING_PATH =
  "M34 30 L82 30 L82 98 C82 106 86 111 92 115 C104 122 113 129 112 140 C111 152 98 157 84 154 L48 148 C38 146 32 138 34 126 Z";

const DEFAULT_TINT: Partial<Record<string, string>> = {
  bauble: "#e63946", bow: "#e63946", heart: "#e11d48", candy: "#e63946",
  candy_cane: "#e63946", gift: "#e63946", bell: "#f4c430", star: "#ffd23f",
};
const clean = (s: string) => s.replace(/[^a-zA-Z0-9]/g, "");

function wrap(text: string): string[] {
  const t = text.trim().slice(0, 22);
  if (t.length <= 9) return [t];
  const mid = Math.floor(t.length / 2);
  let cut = t.lastIndexOf(" ", mid + 2);
  if (cut < 3) cut = t.indexOf(" ", mid - 2);
  if (cut < 3) cut = mid;
  return [t.slice(0, cut).trim(), t.slice(cut).trim()].filter(Boolean);
}

export interface StockingArtProps {
  design: StockingDesign;
  /** rendered width in px (height follows the aspect ratio) */
  width?: number;
  className?: string;
  /** studio helpers */
  selectedSticker?: number | null;
  onStickerDown?: (index: number, e: RPointerEvent<SVGGElement>) => void;
  svgRef?: React.Ref<SVGSVGElement>;
  /** drop-shadow under the sock */
  shadow?: boolean;
}

/** Realistic knitted Christmas stocking, fully driven by a StockingDesign. */
export function StockingArt({
  design: d,
  width = 120,
  className,
  selectedSticker,
  onStickerDown,
  svgRef,
  shadow = true,
}: StockingArtProps) {
  const id = clean(useId());
  const u = (n: string) => `${n}${id}`;
  const font = FONTS.find((f) => f.id === d.text?.font)?.css ?? FONTS[0].css;
  const lines = d.text?.value ? wrap(d.text.value) : [];
  const fs = lines.length
    ? Math.max(6.5, Math.min(13, 92 / Math.max(...lines.map((l) => l.length), 5) / 0.62))
    : 10;

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${ART_W} ${ART_H}`}
      width={width}
      height={(width * ART_H) / ART_W}
      className={className}
      style={shadow ? { filter: "drop-shadow(0 8px 8px rgba(0,0,0,.35))", touchAction: "none" } : { touchAction: "none" }}
    >
      <defs>
        <clipPath id={u("clip")}>
          <path d={STOCKING_PATH} />
        </clipPath>
        {/* soft round shading across the sock */}
        <linearGradient id={u("shade")} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0.32" />
          <stop offset="0.35" stopColor="#fff" stopOpacity="0.05" />
          <stop offset="0.75" stopColor="#000" stopOpacity="0.12" />
          <stop offset="1" stopColor="#000" stopOpacity="0.38" />
        </linearGradient>
        <linearGradient id={u("vshade")} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000" stopOpacity="0.22" />
          <stop offset="0.25" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.2" />
        </linearGradient>
        <radialGradient id={u("fur")} cx="0.4" cy="0.3" r="0.9">
          <stop offset="0" stopColor="#fff" />
          <stop offset="1" stopColor={d.cuffColor} />
        </radialGradient>
        {/* knit stitches: little Vs */}
        <pattern id={u("knit")} width="6" height="7" patternUnits="userSpaceOnUse">
          <path d="M0.7 0.4 L3 5.6 L5.3 0.4" stroke="#fff" strokeOpacity="0.3" strokeWidth="1.2" fill="none" strokeLinecap="round" />
          <path d="M0.7 1.7 L3 6.9 L5.3 1.7" stroke="#000" strokeOpacity="0.2" strokeWidth="1.2" fill="none" strokeLinecap="round" />
        </pattern>
        <pattern id={u("p-stripes")} width="120" height="14" patternUnits="userSpaceOnUse">
          <rect y="0" width="120" height="6.5" fill={d.patternColor} />
        </pattern>
        <pattern id={u("p-dots")} width="14" height="14" patternUnits="userSpaceOnUse">
          <circle cx="3.5" cy="3.5" r="2.4" fill={d.patternColor} />
          <circle cx="10.5" cy="10.5" r="2.4" fill={d.patternColor} />
        </pattern>
        <pattern id={u("p-snow")} width="22" height="22" patternUnits="userSpaceOnUse">
          <g stroke={d.patternColor} strokeWidth="1.3" strokeLinecap="round" transform="translate(11 11)">
            <line x1="-5" y1="0" x2="5" y2="0" />
            <line x1="-2.5" y1="-4.3" x2="2.5" y2="4.3" />
            <line x1="-2.5" y1="4.3" x2="2.5" y2="-4.3" />
          </g>
        </pattern>
        <pattern id={u("p-argyle")} width="22" height="22" patternUnits="userSpaceOnUse">
          <polygon points="11,1.5 20.5,11 11,20.5 1.5,11" fill={d.patternColor} opacity="0.6" />
          <polygon points="11,1.5 20.5,11 11,20.5 1.5,11" fill="none" stroke={d.patternColor} strokeWidth="0.8" />
        </pattern>
        <pattern id={u("p-hearts")} width="20" height="19" patternUnits="userSpaceOnUse">
          <path d="M10 15 C3 10.5 2 6 4.6 4.2 C7 2.6 9.3 4 10 6 C10.7 4 13 2.6 15.4 4.2 C18 6 17 10.5 10 15Z" fill={d.patternColor} opacity="0.9" />
        </pattern>
        <pattern id={u("p-nordic")} width="24" height="24" patternUnits="userSpaceOnUse">
          <rect y="10" width="24" height="3" fill={d.patternColor} opacity="0.85" />
          <polygon points="12,0 16,5 12,10 8,5" fill={d.patternColor} opacity="0.9" />
          <polygon points="0,13 4,18 0,23" fill={d.patternColor} opacity="0.7" />
          <polygon points="24,13 20,18 24,23" fill={d.patternColor} opacity="0.7" />
          <polygon points="12,14 16,19 12,24 8,19" fill={d.patternColor} opacity="0.9" />
        </pattern>
      </defs>

      {/* hanging loop */}
      <path d="M46 24 C44 4 66 4 64 24" fill="none" stroke="#e9b824" strokeWidth="3" strokeLinecap="round" />
      <path d="M46 24 C44 4 66 4 64 24" fill="none" stroke="#fff6bf" strokeWidth="1" strokeLinecap="round" opacity="0.7" />

      <g clipPath={`url(#${u("clip")})`}>
        {/* yarn colour */}
        <rect width={ART_W} height={ART_H} fill={d.color} />
        {d.pattern !== "knit" && <rect width={ART_W} height={ART_H} fill={`url(#${u(`p-${d.pattern}`)})`} />}
        {/* contrast heel + toe */}
        <path d="M30 110 C30 134 38 147 56 151 C64 140 64 120 56 108Z" fill={d.heel} />
        <path d="M90 115 C108 119 118 132 114 147 C108 160 90 159 83 154 C78 140 80 124 90 115Z" fill={d.heel} />
        <path d="M34 122 C36 138 44 144 54 147" fill="none" stroke={d.color} strokeWidth="1.2" strokeDasharray="2.6 2" opacity="0.8" />
        <path d="M92 124 C104 126 110 134 108 146" fill="none" stroke={d.color} strokeWidth="1.2" strokeDasharray="2.6 2" opacity="0.8" />
        {/* knit texture over everything */}
        <rect width={ART_W} height={ART_H} fill={`url(#${u("knit")})`} />
        {/* freehand layer */}
        {d.drawing && <image href={d.drawing} width={ART_W} height={ART_H} preserveAspectRatio="none" />}
        {/* text */}
        {lines.map((l, i) => (
          <text
            key={i}
            x="58"
            y={64 + (i - (lines.length - 1) / 2) * (fs + 3)}
            textAnchor="middle"
            fontFamily={font}
            fontWeight={d.text?.font === "bold" ? 800 : 600}
            fontSize={fs}
            fill={d.text?.color ?? "#fff"}
            stroke="rgba(0,0,0,.4)"
            strokeWidth="1.6"
            paintOrder="stroke"
            strokeLinejoin="round"
          >
            {l}
          </text>
        ))}
        {/* stickers */}
        {d.stickers.map((s, i) => (
          <g
            key={i}
            transform={`translate(${s.x} ${s.y}) rotate(${s.r}) scale(${(26 * s.s) / 48}) translate(-24 -24)`}
            onPointerDown={onStickerDown ? (e) => onStickerDown(i, e) : undefined}
            style={onStickerDown ? { cursor: "grab" } : undefined}
          >
            <Glyph k={s.k} color={s.c ?? DEFAULT_TINT[s.k]} />
            {selectedSticker === i && (
              <rect x="-2" y="-2" width="52" height="52" rx="6" fill="none" stroke="#fde047" strokeWidth="2.4" strokeDasharray="5 4" />
            )}
          </g>
        ))}
        {/* volume */}
        <rect width={ART_W} height={ART_H} fill={`url(#${u("shade")})`} pointerEvents="none" />
        <rect width={ART_W} height={ART_H} fill={`url(#${u("vshade")})`} pointerEvents="none" />
      </g>
      <path d={STOCKING_PATH} fill="none" stroke="rgba(0,0,0,.45)" strokeWidth="1.4" strokeLinejoin="round" />

      {/* cuff */}
      {d.cuff === "fur" && (
        <g>
          <rect x="27" y="17" width="62" height="22" rx="10" fill={`url(#${u("fur")})`} />
          {Array.from({ length: 10 }, (_, i) => (
            <circle key={i} cx={31 + i * 6.2} cy="38.5" r="4.2" fill={`url(#${u("fur")})`} />
          ))}
          {Array.from({ length: 9 }, (_, i) => (
            <circle key={`t${i}`} cx={34 + i * 6.2} cy="18" r="3.6" fill={`url(#${u("fur")})`} />
          ))}
          <path d="M31 26 q4 -3 8 0 M45 29 q4 -3 8 0 M60 25 q4 -3 8 0 M73 29 q4 -3 8 0" stroke="#000" strokeOpacity="0.1" strokeWidth="1.2" fill="none" />
        </g>
      )}
      {d.cuff === "knit" && (
        <g>
          <rect x="30" y="16" width="56" height="22" rx="4" fill={d.cuffColor} />
          <rect x="30" y="16" width="56" height="22" rx="4" fill={`url(#${u("knit")})`} />
          {[20, 25, 30, 35].map((y) => (
            <line key={y} x1="30" y1={y} x2="86" y2={y} stroke="#000" strokeOpacity="0.14" strokeWidth="1" />
          ))}
          <rect x="30" y="16" width="56" height="22" rx="4" fill="none" stroke="rgba(0,0,0,.3)" />
        </g>
      )}
      {d.cuff === "stripe" && (
        <g>
          <rect x="30" y="16" width="56" height="22" rx="5" fill={d.cuffColor} />
          {[18, 26, 34].map((y) => (
            <rect key={y} x="30" y={y} width="56" height="4" fill={d.color} />
          ))}
          <rect x="30" y="16" width="56" height="22" rx="5" fill={`url(#${u("shade")})`} />
          <rect x="30" y="16" width="56" height="22" rx="5" fill="none" stroke="rgba(0,0,0,.3)" />
        </g>
      )}
    </svg>
  );
}
