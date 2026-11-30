"use client";

import { useId } from "react";
import type { Atmosphere, GarlandMode, LightMode, OrnFinish, OrnSize } from "@/lib/types";

const clean = (s: string) => s.replace(/[^a-zA-Z0-9]/g, "");

/** Tiny landscape preview for the sky picker. */
export function AtmosphereThumb({ id }: { id: Atmosphere }) {
  const u = clean(useId());
  const sky = {
    day: ["#8fd0ff", "#e9f6ff"],
    night: ["#0c0724", "#33286e"],
    aurora: ["#030a1c", "#0e4a5c"],
  }[id];
  return (
    <svg viewBox="0 0 64 40" className="h-10 w-16 overflow-hidden rounded-lg" aria-hidden>
      <defs>
        <linearGradient id={`s${u}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={sky[0]} />
          <stop offset="1" stopColor={sky[1]} />
        </linearGradient>
        <linearGradient id={`a${u}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7dffb0" stopOpacity="0" />
          <stop offset="0.5" stopColor="#3dffa0" stopOpacity="0.9" />
          <stop offset="1" stopColor="#8a5cff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="64" height="40" fill={`url(#s${u})`} />
      {id === "day" && (
        <>
          <circle cx="49" cy="11" r="9" fill="#ffe08a" opacity="0.35" />
          <circle cx="49" cy="11" r="5.5" fill="#ffd54a" />
          <ellipse cx="18" cy="9" rx="8" ry="2.6" fill="#fff" opacity="0.8" />
        </>
      )}
      {id !== "day" &&
        [[8, 6], [20, 12], [34, 5], [56, 20], [14, 22], [44, 9]].map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="0.9" fill="#fff" opacity="0.9" />
        ))}
      {id === "night" && (
        <>
          <circle cx="48" cy="11" r="8" fill="#fff3c4" opacity="0.25" />
          <circle cx="48" cy="11" r="5" fill="#fff3c4" />
          <circle cx="50" cy="9.5" r="4.4" fill="#33286e" opacity="0.35" />
        </>
      )}
      {id === "aurora" && (
        <>
          <path d="M-2 22 C10 4 20 26 32 10 C44 -4 54 24 66 8 L66 28 L-2 28Z" fill={`url(#a${u})`} />
          <path d="M-2 26 C12 12 24 30 38 16 C50 6 58 22 66 14 L66 30 L-2 30Z" fill="#35e0ff" opacity="0.28" />
        </>
      )}
      <path d="M0 33 C14 27 24 31 36 28 C48 25 56 30 64 27 V40 H0Z" fill={id === "day" ? "#ffffff" : "#c9d6f2"} />
      <polygon points="14,31 19,19 24,31" fill="#1f7a4d" />
      <polygon points="12,31 19,24 26,31" fill="#27905a" />
      <polygon points="40,32 44,23 48,32" fill="#1f7a4d" />
      {id !== "day" && <circle cx="19" cy="22" r="1" fill="#ffd27a" />}
    </svg>
  );
}

/** A string of bulbs showing how each light mode looks. */
export function LightThumb({ mode }: { mode: LightMode }) {
  const u = clean(useId());
  const cols =
    mode === "warm"
      ? Array(7).fill("#ffd27a")
      : mode === "rainbow"
        ? ["#ff4d4d", "#ff9f43", "#ffd84d", "#7dff6b", "#4dd2ff", "#8b5cf6", "#ff7ee0"]
        : mode === "blink"
          ? ["#fff4c2", "#4a3a18", "#fff4c2", "#4a3a18", "#fff4c2", "#4a3a18", "#fff4c2"]
          : Array(7).fill("#3b4256");
  return (
    <svg viewBox="0 0 64 24" className="h-6 w-16" aria-hidden>
      <defs>
        <filter id={`g${u}`}>
          <feGaussianBlur stdDeviation="1.6" />
        </filter>
      </defs>
      <path d="M2 6 C16 16 24 4 32 12 C40 20 50 6 62 8" stroke="#1c1f2b" strokeWidth="1.4" fill="none" />
      {cols.map((c, i) => {
        const x = 5 + i * 9;
        const y = 8 + Math.sin(i * 1.1) * 4 + 2;
        return (
          <g key={i}>
            {mode !== "off" && c !== "#4a3a18" && <circle cx={x} cy={y + 3} r="4.2" fill={c} opacity="0.6" filter={`url(#g${u})`} />}
            <ellipse cx={x} cy={y + 3} rx="2.1" ry="2.8" fill={c} />
            <rect x={x - 1} y={y - 0.5} width="2" height="2" fill="#1c1f2b" />
          </g>
        );
      })}
    </svg>
  );
}

/** Twisted tinsel garland preview. */
export function GarlandThumb({ mode }: { mode: GarlandMode }) {
  if (mode === "off")
    return (
      <svg viewBox="0 0 64 24" className="h-6 w-16" aria-hidden>
        <circle cx="32" cy="12" r="8" fill="none" stroke="#94a3b8" strokeWidth="2" strokeDasharray="3 3" />
        <line x1="26" y1="18" x2="38" y2="6" stroke="#94a3b8" strokeWidth="2" />
      </svg>
    );
  const col = { gold: ["#fff2a8", "#e9b824", "#a87a00"], silver: ["#ffffff", "#cfd8e3", "#7c8796"], red: ["#ff6b6b", "#c1121f", "#7a0a12"] }[mode];
  return (
    <svg viewBox="0 0 64 24" className="h-6 w-16" aria-hidden>
      <path d="M2 14 C10 2 18 22 26 12 C34 2 42 22 50 12 C56 6 60 10 62 12" stroke={col[2]} strokeWidth="6" fill="none" strokeLinecap="round" />
      <path d="M2 14 C10 2 18 22 26 12 C34 2 42 22 50 12 C56 6 60 10 62 12" stroke={col[1]} strokeWidth="4.4" fill="none" strokeLinecap="round" />
      <path d="M2 14 C10 2 18 22 26 12 C34 2 42 22 50 12 C56 6 60 10 62 12" stroke={col[0]} strokeWidth="1.4" fill="none" strokeLinecap="round" strokeDasharray="2 4" />
    </svg>
  );
}

/** Ornament size preview: the same bauble at three scales. */
export function SizeThumb({ size, color }: { size: OrnSize; color: string }) {
  const r = { s: 6, m: 9, l: 13 }[size];
  return (
    <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden>
      <circle cx="16" cy="18" r={r} fill={color} />
      <circle cx="16" cy="18" r={r} fill="url(#none)" />
      <ellipse cx={16 - r * 0.35} cy={18 - r * 0.4} rx={r * 0.3} ry={r * 0.2} fill="#fff" opacity="0.6" />
      <rect x="14" y={18 - r - 3} width="4" height="3" rx="1" fill="#d4af37" />
    </svg>
  );
}

/** Finish preview: glossy / matte / glitter ball. */
export function FinishThumb({ finish, color }: { finish: OrnFinish; color: string }) {
  const u = clean(useId());
  return (
    <svg viewBox="0 0 32 32" className="h-8 w-8" aria-hidden>
      <defs>
        <radialGradient id={`h${u}`} cx="0.32" cy="0.28" r="0.7">
          <stop offset="0" stopColor="#fff" stopOpacity={finish === "g" ? 0.95 : finish === "t" ? 0.5 : 0.15} />
          <stop offset="1" stopColor="#000" stopOpacity={finish === "m" ? 0.18 : 0.4} />
        </radialGradient>
      </defs>
      <circle cx="16" cy="17" r="11" fill={color} />
      <circle cx="16" cy="17" r="11" fill={`url(#h${u})`} />
      {finish === "t" &&
        [[10, 12], [20, 10], [14, 20], [22, 19], [17, 14], [11, 17], [19, 23]].map(([x, y], i) => (
          <path key={i} d={`M${x} ${y - 2} L${x + 0.7} ${y - 0.7} L${x + 2} ${y} L${x + 0.7} ${y + 0.7} L${x} ${y + 2} L${x - 0.7} ${y + 0.7} L${x - 2} ${y} L${x - 0.7} ${y - 0.7}Z`} fill="#fff" opacity="0.9" />
        ))}
      <rect x="14" y="4" width="4" height="3.4" rx="1" fill="#d4af37" />
    </svg>
  );
}
