"use client";

import type { ReactNode } from "react";
import { Copy, Move, Trash2, X } from "lucide-react";
import { OrnamentIcon } from "./OrnamentIcons";
import { FinishThumb } from "./Thumbs";
import { ORNAMENT_COLORS, ornamentInfo, packOrnFull, parseOrn } from "@/lib/items";
import type { DbDeco, DbUser, OrnFinish } from "@/lib/types";

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="mt-1.5 flex items-center gap-2 text-xs">
      <span className="w-[4.6rem] shrink-0 text-white/65">{label}</span>
      {children}
    </label>
  );
}

/** Info + live editor for the ornament the user tapped on the tree. */
export function OrnamentEditor({
  deco,
  mine,
  users,
  cheered,
  moving,
  onClose,
  onCheer,
  onDuplicate,
  onToggleMove,
  onRemove,
  onPatch,
}: {
  deco: DbDeco;
  mine: boolean;
  users: Record<string, DbUser>;
  cheered: boolean;
  moving: boolean;
  onClose: () => void;
  onCheer: () => void;
  onDuplicate: () => void;
  onToggleMove: () => void;
  onRemove: () => void;
  onPatch: (patch: Partial<DbDeco>) => void;
}) {
  const o = parseOrn(deco.color);
  const r = Math.hypot(deco.pos_x, deco.pos_z);
  const th = Math.atan2(deco.pos_z, deco.pos_x);
  const setPolar = (rr: number, tt: number, y: number) =>
    onPatch({ pos_x: Math.cos(tt) * rr, pos_z: Math.sin(tt) * rr, pos_y: y });
  const look = (patch: Partial<{ color: string; scale: number; finish: OrnFinish; rot: number }>) =>
    onPatch({ color: packOrnFull({ ...o, ...patch }) });

  return (
    <div className="panel absolute inset-x-2 bottom-44 z-30 max-h-[44dvh] overflow-y-auto p-3 pt-5 sm:inset-x-auto sm:bottom-40 sm:left-3 sm:max-h-[60dvh] sm:w-80">
      <div className="flex items-start gap-3">
        <OrnamentIcon k={deco.item_type} color={o.color} size={46} />
        <div className="min-w-0 flex-1">
          <div className="font-bold">{ornamentInfo(deco.item_type).label}</div>
          <div className="truncate text-xs text-white/70">แขวนโดย {users[deco.user_id]?.display_name ?? "ไม่ระบุชื่อ"}</div>
        </div>
        <button onClick={onClose} aria-label="ปิด" className="grid h-8 w-8 place-items-center rounded-full bg-white/10 hover:bg-white/25">
          <X size={16} />
        </button>
      </div>

      <div className="mt-2 flex flex-wrap gap-1.5">
        <button onClick={onCheer} disabled={cheered} className="btn btn-rose !px-3.5 !py-1.5 text-sm">
          ❤️ {deco.cheers_count}
        </button>
        {mine && (
          <>
            <button onClick={onDuplicate} className="pill bg-white/10 !py-1.5">
              <Copy size={13} /> ทำสำเนา
            </button>
            <button onClick={onToggleMove} data-active={moving} className="pill bg-white/10 !py-1.5">
              <Move size={13} /> {moving ? "แตะต้นไม้เพื่อวาง" : "แตะเพื่อย้าย"}
            </button>
            <button onClick={onRemove} className="pill bg-white/10 !py-1.5 hover:!bg-red-500/70">
              <Trash2 size={13} /> ลบ
            </button>
          </>
        )}
      </div>

      {mine ? (
        <>
          <p className="mt-2 rounded-lg bg-amber-300/10 px-2 py-1 text-[11px] text-amber-200">
            ✋ ลากของประดับบนต้นไม้ด้วยเมาส์/นิ้วได้เลย หรือปรับด้วยแถบด้านล่าง
          </p>
          <Row label="ขนาด">
            <input type="range" min={0.4} max={2.6} step={0.05} value={o.scale} onChange={(e) => look({ scale: Number(e.target.value) })} className="flex-1 accent-amber-300" />
            <span className="w-9 text-right tabular-nums text-white/70">{o.scale.toFixed(2)}×</span>
          </Row>
          <Row label="หมุนตัว">
            <input type="range" min={-180} max={180} step={5} value={o.rot} onChange={(e) => look({ rot: Number(e.target.value) })} className="flex-1 accent-amber-300" />
            <span className="w-9 text-right tabular-nums text-white/70">{Math.round(o.rot)}°</span>
          </Row>
          <Row label="สูง–ต่ำ">
            <input type="range" min={0.8} max={5.6} step={0.02} value={deco.pos_y} onChange={(e) => setPolar(r, th, Number(e.target.value))} className="flex-1 accent-amber-300" />
          </Row>
          <Row label="เข้า–ออก">
            <input type="range" min={0.05} max={2.1} step={0.02} value={r} onChange={(e) => setPolar(Number(e.target.value), th, deco.pos_y)} className="flex-1 accent-amber-300" />
          </Row>
          <Row label="รอบต้นไม้">
            <input
              type="range"
              min={-180}
              max={180}
              step={2}
              value={Math.round((th * 180) / Math.PI)}
              onChange={(e) => setPolar(r, (Number(e.target.value) * Math.PI) / 180, deco.pos_y)}
              className="flex-1 accent-amber-300"
            />
          </Row>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {ORNAMENT_COLORS.map((c) => (
              <button key={c} aria-label={`สี ${c}`} data-active={o.color.toLowerCase() === c} onClick={() => look({ color: c })} className="swatch" style={{ background: c }} />
            ))}
            <label
              className="swatch relative cursor-pointer overflow-hidden"
              style={{ background: "conic-gradient(#f43f5e,#f59e0b,#84cc16,#06b6d4,#8b5cf6,#f43f5e)" }}
              title="เลือกสีเอง"
            >
              <input
                type="color"
                value={/^#[0-9a-f]{6}$/i.test(o.color) ? o.color : "#e63946"}
                onChange={(e) => look({ color: e.target.value })}
                className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
              />
            </label>
          </div>
          <div className="mt-2 flex items-center gap-1.5">
            <span className="text-xs text-white/65">ผิว</span>
            {(["g", "m", "t"] as const).map((f) => (
              <button key={f} data-active={o.finish === f} onClick={() => look({ finish: f })} className="thumb !p-0.5" title={{ g: "เงา", m: "ด้าน", t: "กลิตเตอร์" }[f]}>
                <FinishThumb finish={f} color={o.color} />
              </button>
            ))}
          </div>
        </>
      ) : (
        <p className="mt-2 text-xs text-white/60">แตะ ❤️ เพื่อส่งกำลังใจให้ของประดับชิ้นนี้</p>
      )}
    </div>
  );
}
