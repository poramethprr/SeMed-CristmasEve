"use client";

import { useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { Camera, Eraser, Redo2, Shuffle, Trash2, Undo2, X } from "lucide-react";
import { StockingArt, STOCKING_PATH } from "./StockingArt";
import { OrnamentIcon, STICKER_KEYS } from "./OrnamentIcons";
import { PanelHeader } from "./PanelHeader";
import {
  ACCENT_COLORS,
  ART_H,
  ART_W,
  CUFFS,
  FONTS,
  PATTERNS,
  SOCK_COLORS,
  defaultDesign,
  fileToSmallJpeg,
  type CuffStyle,
  type Pattern,
  type StockingDesign,
  type TextFont,
} from "@/lib/design";

type Tab = "style" | "draw" | "sticker" | "text" | "photo";
const TABS: { id: Tab; icon: string; label: string }[] = [
  { id: "style", icon: "🧶", label: "ลายถัก" },
  { id: "draw", icon: "🖌️", label: "วาดเอง" },
  { id: "sticker", icon: "⭐", label: "สติกเกอร์" },
  { id: "text", icon: "🔤", label: "ข้อความ" },
  { id: "photo", icon: "📷", label: "รูปภาพ" },
];
const BRUSH_COLORS = ["#ffffff", "#111827", "#ef4444", "#f59e0b", "#fde047", "#22c55e", "#38bdf8", "#8b5cf6", "#ec4899", "#92400e"];
const BRUSH_SIZES = [4, 9, 16];

function Swatches({
  colors,
  value,
  onPick,
  custom,
}: {
  colors: string[];
  value: string;
  onPick: (c: string) => void;
  custom?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      {colors.map((c) => (
        <button
          key={c}
          aria-label={`สี ${c}`}
          data-active={value.toLowerCase() === c}
          onClick={() => onPick(c)}
          className="swatch !h-8 !w-8"
          style={{ background: c }}
        />
      ))}
      {custom && (
        <label
          className="swatch relative !h-8 !w-8 cursor-pointer overflow-hidden"
          style={{ background: "conic-gradient(#f43f5e,#f59e0b,#84cc16,#06b6d4,#8b5cf6,#f43f5e)" }}
          title="เลือกสีเอง"
        >
          <input
            type="color"
            value={/^#[0-9a-f]{6}$/i.test(value) ? value : "#d62828"}
            onChange={(e) => onPick(e.target.value)}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </label>
      )}
    </div>
  );
}

const Label = ({ children }: { children: React.ReactNode }) => (
  <div className="mb-1.5 mt-3 text-xs font-bold uppercase tracking-wide text-white/60 first:mt-0">{children}</div>
);

export function StockingStudio({
  initialMessage = "",
  sending,
  onClose,
  onSubmit,
}: {
  initialMessage?: string;
  sending: boolean;
  onClose: () => void;
  onSubmit: (design: StockingDesign, message: string, photo: string | null) => void;
}) {
  const [design, setDesign] = useState<StockingDesign>(defaultDesign);
  const [message, setMessage] = useState(initialMessage);
  const [photo, setPhoto] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("style");
  const [selected, setSelected] = useState<number | null>(null);
  const [brush, setBrush] = useState({ color: "#ffffff", size: 9, erase: false });
  const [photoErr, setPhotoErr] = useState("");

  const canvas = useRef<HTMLCanvasElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const undoStack = useRef<string[]>([]);
  const redoStack = useRef<string[]>([]);
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);

  const set = (patch: Partial<StockingDesign>) => setDesign((d) => ({ ...d, ...patch }));

  // ---------- freehand drawing ----------
  const pos = (e: RPointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * 240, y: ((e.clientY - r.top) / r.height) * 336 };
  };
  const snapshot = () => canvas.current?.toDataURL("image/png") ?? "";
  const restore = (url: string | undefined) => {
    const c = canvas.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
    if (!url) return;
    const img = new Image();
    img.onload = () => ctx.drawImage(img, 0, 0);
    img.src = url;
  };
  const commit = () => set({ drawing: snapshot() });

  const down = (e: RPointerEvent<HTMLCanvasElement>) => {
    const c = canvas.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    c.setPointerCapture(e.pointerId);
    undoStack.current.push(snapshot());
    if (undoStack.current.length > 20) undoStack.current.shift();
    redoStack.current = [];
    drawing.current = true;
    const p = pos(e);
    last.current = p;
    ctx.globalCompositeOperation = brush.erase ? "destination-out" : "source-over";
    ctx.fillStyle = brush.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, brush.size / 2, 0, Math.PI * 2);
    ctx.fill();
  };
  const move = (e: RPointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current) return;
    const ctx = canvas.current?.getContext("2d");
    if (!ctx || !last.current) return;
    const p = pos(e);
    ctx.globalCompositeOperation = brush.erase ? "destination-out" : "source-over";
    ctx.strokeStyle = brush.color;
    ctx.lineWidth = brush.size;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(last.current.x, last.current.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    last.current = p;
  };
  const up = () => {
    if (!drawing.current) return;
    drawing.current = false;
    last.current = null;
    commit();
  };
  const undo = () => {
    const prev = undoStack.current.pop();
    if (prev === undefined) return;
    redoStack.current.push(snapshot());
    restore(prev);
    setTimeout(commit, 60);
  };
  const redo = () => {
    const next = redoStack.current.pop();
    if (next === undefined) return;
    undoStack.current.push(snapshot());
    restore(next);
    setTimeout(commit, 60);
  };
  const clearDrawing = () => {
    undoStack.current.push(snapshot());
    restore(undefined);
    set({ drawing: undefined });
  };

  // ---------- stickers ----------
  const addSticker = (k: (typeof STICKER_KEYS)[number]) => {
    setDesign((d) => {
      if (d.stickers.length >= 20) return d;
      const n = d.stickers.length;
      const s = { k, x: 52 + ((n * 17) % 26), y: 70 + ((n * 23) % 50), s: 1.5, r: 0 };
      setSelected(n);
      return { ...d, stickers: [...d.stickers, s] };
    });
  };
  const patchSticker = (i: number, patch: Partial<StockingDesign["stickers"][number]>) =>
    setDesign((d) => ({ ...d, stickers: d.stickers.map((s, j) => (j === i ? { ...s, ...patch } : s)) }));
  const removeSticker = (i: number) => {
    setDesign((d) => ({ ...d, stickers: d.stickers.filter((_, j) => j !== i) }));
    setSelected(null);
  };
  const dragSticker = (i: number, e: RPointerEvent<SVGGElement>) => {
    e.stopPropagation();
    setSelected(i);
    setTab("sticker");
    const el = svg.current;
    if (!el) return;
    const k = ART_W / el.getBoundingClientRect().width;
    const start = { px: e.clientX, py: e.clientY, x: design.stickers[i].x, y: design.stickers[i].y };
    const mv = (ev: PointerEvent) =>
      patchSticker(i, {
        x: Math.max(8, Math.min(ART_W - 8, start.x + (ev.clientX - start.px) * k)),
        y: Math.max(8, Math.min(ART_H - 8, start.y + (ev.clientY - start.py) * k)),
      });
    const end = () => {
      window.removeEventListener("pointermove", mv);
      window.removeEventListener("pointerup", end);
    };
    window.addEventListener("pointermove", mv);
    window.addEventListener("pointerup", end);
  };

  const randomize = () => {
    const pick = <T,>(a: readonly T[]) => a[Math.floor(Math.random() * a.length)];
    set({
      color: pick(SOCK_COLORS.filter((c) => c !== "#ffffff")),
      pattern: pick(PATTERNS).id,
      patternColor: pick(ACCENT_COLORS),
      heel: pick(ACCENT_COLORS),
      cuff: pick(CUFFS).id,
      cuffColor: pick(["#ffffff", "#fde047", "#fca5a5", "#86efac"]),
    });
  };

  const onPhoto = async (f: File | undefined) => {
    if (!f) return;
    setPhotoErr("");
    try {
      setPhoto(await fileToSmallJpeg(f));
    } catch {
      setPhotoErr("อ่านรูปนี้ไม่ได้ ลองรูปอื่นนะ");
    }
  };

  const sel = selected !== null ? design.stickers[selected] : undefined;
  const ready = message.trim().length > 0 && !sending;

  return (
    <div className="fixed inset-0 z-[55] grid place-items-center bg-slate-950/70 p-2 backdrop-blur-sm sm:p-4">
      {/* shared clip so the drawing layer only shows inside the stocking */}
      <svg width="0" height="0" className="absolute" aria-hidden>
        <clipPath id="studio-bbox" clipPathUnits="objectBoundingBox">
          <path d={STOCKING_PATH} transform={`scale(${1 / ART_W} ${1 / ART_H})`} />
        </clipPath>
      </svg>

      <div className="panel relative rise-in flex max-h-[96dvh] w-full max-w-4xl flex-col">
        <div className="panel-snow" />
        <PanelHeader icon="🎨" title="ห้องออกแบบถุงเท้า" subtitle="แต่งถุงเท้าให้เป็นของคุณคนเดียว" onClose={onClose}>
          <button onClick={randomize} className="pill bg-white/10 !text-xs" title="สุ่มลายให้">
            <Shuffle size={14} /> สุ่ม
          </button>
        </PanelHeader>

        <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-3 pb-3 md:flex-row md:px-4">
          {/* ---- live preview ---- */}
          <div className="flex shrink-0 flex-col items-center md:w-[42%]">
            <div className="studio-stage relative grid w-full place-items-center rounded-3xl px-4 py-4">
              <div className="relative w-[150px] sm:w-[230px]">
                <StockingArt
                  design={design}
                  width={230}
                  className="h-auto w-full"
                  svgRef={svg}
                  selectedSticker={tab === "sticker" ? selected : null}
                  onStickerDown={tab === "draw" ? undefined : dragSticker}
                />
                <canvas
                  ref={canvas}
                  width={240}
                  height={336}
                  className="absolute inset-0 h-full w-full touch-none"
                  style={{
                    clipPath: "url(#studio-bbox)",
                    visibility: tab === "draw" ? "visible" : "hidden",
                    cursor: brush.erase ? "cell" : "crosshair",
                  }}
                  onPointerDown={down}
                  onPointerMove={move}
                  onPointerUp={up}
                  onPointerCancel={up}
                />
              </div>
            </div>
            <p className="mt-2 hidden text-center text-xs text-white/55 md:block">
              {tab === "draw" ? "วาดลงบนถุงเท้าได้เลย ✍️" : tab === "sticker" ? "ลากสติกเกอร์เพื่อย้ายตำแหน่ง" : "ตัวอย่างถุงเท้าของคุณ"}
            </p>
          </div>

          {/* ---- controls ---- */}
          <div className="flex min-w-0 flex-1 flex-col">
            <div className="flex gap-1 overflow-x-auto rounded-2xl bg-black/20 p-1 [scrollbar-width:none]">
              {TABS.map((t) => (
                <button key={t.id} data-active={tab === t.id} onClick={() => setTab(t.id)} className="tab !px-3 !py-2">
                  <span className="mr-1">{t.icon}</span>
                  {t.label}
                </button>
              ))}
            </div>

            <div className="mt-3 min-h-[11rem] flex-1">
              {tab === "style" && (
                <div>
                  <Label>สีถุงเท้า</Label>
                  <Swatches colors={SOCK_COLORS} value={design.color} onPick={(c) => set({ color: c })} custom />
                  <Label>ลายถัก</Label>
                  <div className="grid grid-cols-4 gap-2 sm:grid-cols-7">
                    {PATTERNS.map((p) => (
                      <button
                        key={p.id}
                        onClick={() => set({ pattern: p.id as Pattern })}
                        data-active={design.pattern === p.id}
                        className="thumb"
                      >
                        <StockingArt design={{ ...design, pattern: p.id, text: undefined, stickers: [], drawing: undefined, cuff: "none" }} width={44} shadow={false} />
                        <span>{p.label}</span>
                      </button>
                    ))}
                  </div>
                  <Label>สีของลาย</Label>
                  <Swatches colors={ACCENT_COLORS} value={design.patternColor} onPick={(c) => set({ patternColor: c })} custom />
                  <Label>ปลอกขอบถุงเท้า</Label>
                  <div className="grid grid-cols-4 gap-2">
                    {CUFFS.map((c) => (
                      <button key={c.id} onClick={() => set({ cuff: c.id as CuffStyle })} data-active={design.cuff === c.id} className="thumb">
                        <StockingArt design={{ ...design, cuff: c.id, text: undefined, stickers: [], drawing: undefined }} width={44} shadow={false} />
                        <span>{c.label}</span>
                      </button>
                    ))}
                  </div>
                  <Label>สีปลอกขอบ</Label>
                  <Swatches colors={["#ffffff", "#fde047", "#fca5a5", "#86efac", "#93c5fd", "#d8b4fe"]} value={design.cuffColor} onPick={(c) => set({ cuffColor: c })} custom />
                  <Label>สีส้นและปลายเท้า</Label>
                  <Swatches colors={ACCENT_COLORS} value={design.heel} onPick={(c) => set({ heel: c })} custom />
                </div>
              )}

              {tab === "draw" && (
                <div>
                  <Label>สีพู่กัน</Label>
                  <Swatches colors={BRUSH_COLORS} value={brush.erase ? "" : brush.color} onPick={(c) => setBrush((b) => ({ ...b, color: c, erase: false }))} custom />
                  <Label>ขนาดเส้น</Label>
                  <div className="flex items-center gap-2">
                    {BRUSH_SIZES.map((s) => (
                      <button
                        key={s}
                        onClick={() => setBrush((b) => ({ ...b, size: s }))}
                        data-active={brush.size === s && !brush.erase}
                        className="thumb !h-12 !w-12 !p-0"
                        aria-label={`เส้นขนาด ${s}`}
                      >
                        <span className="block rounded-full bg-white" style={{ width: s + 4, height: s + 4 }} />
                      </button>
                    ))}
                    <button
                      onClick={() => setBrush((b) => ({ ...b, erase: !b.erase }))}
                      data-active={brush.erase}
                      className="thumb !h-12 !w-14 !p-0"
                    >
                      <Eraser size={18} />
                    </button>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <button onClick={undo} className="pill bg-white/10"><Undo2 size={14} /> ย้อน</button>
                    <button onClick={redo} className="pill bg-white/10"><Redo2 size={14} /> ทำซ้ำ</button>
                    <button onClick={clearDrawing} className="pill bg-white/10"><Trash2 size={14} /> ล้าง</button>
                  </div>
                  <p className="mt-3 text-xs text-white/55">วาดบนตัวถุงเท้าได้เลย (ส่วนที่ล้นขอบจะถูกตัดอัตโนมัติ)</p>
                </div>
              )}

              {tab === "sticker" && (
                <div>
                  <Label>แตะเพื่อเพิ่มสติกเกอร์ ({design.stickers.length}/20)</Label>
                  <div className="grid grid-cols-5 gap-2 sm:grid-cols-7">
                    {STICKER_KEYS.map((k) => (
                      <button key={k} onClick={() => addSticker(k)} className="thumb !p-1.5" aria-label={k}>
                        <OrnamentIcon k={k} size={40} />
                      </button>
                    ))}
                  </div>
                  {sel && selected !== null && (
                    <div className="mt-3 rounded-2xl bg-black/20 p-3">
                      <div className="flex items-center gap-3">
                        <OrnamentIcon k={sel.k} size={34} color={sel.c} />
                        <span className="flex-1 text-sm font-semibold">สติกเกอร์ที่เลือก</span>
                        <button onClick={() => removeSticker(selected)} className="pill bg-rose-500/80 !py-1">
                          <Trash2 size={13} /> ลบ
                        </button>
                      </div>
                      <label className="mt-2 flex items-center gap-3 text-xs">
                        <span className="w-12 text-white/60">ขนาด</span>
                        <input type="range" min={0.6} max={3} step={0.05} value={sel.s} onChange={(e) => patchSticker(selected, { s: Number(e.target.value) })} className="flex-1 accent-amber-300" />
                      </label>
                      <label className="mt-1 flex items-center gap-3 text-xs">
                        <span className="w-12 text-white/60">หมุน</span>
                        <input type="range" min={-180} max={180} step={5} value={sel.r} onChange={(e) => patchSticker(selected, { r: Number(e.target.value) })} className="flex-1 accent-amber-300" />
                      </label>
                      {["bauble", "bow", "heart", "candy", "gift", "bell", "star", "candy_cane"].includes(sel.k) && (
                        <div className="mt-2">
                          <Swatches colors={["#e63946", "#f59e0b", "#fde047", "#22c55e", "#38bdf8", "#8b5cf6", "#ec4899", "#ffffff"]} value={sel.c ?? ""} onPick={(c) => patchSticker(selected, { c })} />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {tab === "text" && (
                <div>
                  <Label>ข้อความบนถุงเท้า (ชื่อ / คำอวยพรสั้นๆ)</Label>
                  <input
                    value={design.text?.value ?? ""}
                    maxLength={22}
                    onChange={(e) =>
                      set({ text: { value: e.target.value, color: design.text?.color ?? "#ffffff", font: design.text?.font ?? "hand" } })
                    }
                    placeholder="เช่น Merry Xmas / ชื่อของคุณ"
                    className="w-full rounded-2xl border-2 border-white/10 bg-white/95 px-4 py-2.5 text-slate-900 outline-none focus:border-amber-300"
                  />
                  <Label>สีตัวอักษร</Label>
                  <Swatches
                    colors={["#ffffff", "#fde047", "#111827", "#ef4444", "#22c55e", "#38bdf8", "#f472b6"]}
                    value={design.text?.color ?? "#ffffff"}
                    onPick={(c) => set({ text: { value: design.text?.value ?? "", font: design.text?.font ?? "hand", color: c } })}
                    custom
                  />
                  <Label>แบบตัวอักษร</Label>
                  <div className="grid grid-cols-3 gap-2">
                    {FONTS.map((f) => (
                      <button
                        key={f.id}
                        data-active={(design.text?.font ?? "hand") === f.id}
                        onClick={() => set({ text: { value: design.text?.value ?? "", color: design.text?.color ?? "#ffffff", font: f.id as TextFont } })}
                        className="thumb !py-2"
                      >
                        <span className="text-2xl !text-white" style={{ fontFamily: f.css, fontWeight: f.id === "bold" ? 800 : 600 }}>
                          Aa ก
                        </span>
                        <span>{f.label}</span>
                      </button>
                    ))}
                  </div>
                  {design.text?.value && (
                    <button onClick={() => set({ text: undefined })} className="pill mt-3 bg-white/10">
                      <X size={13} /> ลบข้อความ
                    </button>
                  )}
                </div>
              )}

              {tab === "photo" && (
                <div>
                  <Label>แนบรูปภาพ (ไม่บังคับ)</Label>
                  <p className="mb-2 text-xs text-white/60">รูปจะย่อให้เล็กอัตโนมัติ และแสดงในการ์ดเมื่อเพื่อนๆ เปิดอ่านคำอธิษฐาน</p>
                  {photo ? (
                    <div className="flex items-center gap-4">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={photo} alt="รูปที่แนบ" className="polaroid h-32 w-auto" />
                      <button onClick={() => setPhoto(null)} className="pill bg-rose-500/80">
                        <Trash2 size={14} /> เอารูปออก
                      </button>
                    </div>
                  ) : (
                    <label className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-white/25 bg-white/5 px-4 py-8 text-center transition hover:border-amber-300 hover:bg-white/10">
                      <Camera size={30} className="text-amber-300" />
                      <span className="text-sm font-semibold">เลือกรูป หรือถ่ายรูป</span>
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => onPhoto(e.target.files?.[0])} />
                    </label>
                  )}
                  {photoErr && <p className="mt-2 text-sm text-rose-300">{photoErr}</p>}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ---- message + submit ---- */}
        <div className="border-t border-white/10 bg-black/20 p-3 sm:p-4">
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            maxLength={280}
            rows={2}
            placeholder="เขียนคำอธิษฐานของคุณที่นี่…"
            className="font-hand w-full resize-none rounded-2xl border-2 border-transparent bg-[#fff8e7] p-3 text-base text-[#4a2c17] outline-none transition focus:border-amber-300"
          />
          <div className="mt-2.5 flex items-center gap-3">
            <span className="text-xs text-white/50">{message.length}/280</span>
            <button
              onClick={() => ready && onSubmit({ ...design, hasPhoto: !!photo }, message.trim(), photo)}
              disabled={!ready}
              className="btn btn-feed ml-auto"
            >
              {sending ? "กำลังแขวน…" : "แขวนถุงเท้า 🧦"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

