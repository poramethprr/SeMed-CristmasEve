"use client";

import { useEffect, useMemo, useState } from "react";
import { Heart, Shuffle } from "lucide-react";
import { getSupabase } from "@/lib/supabase";
import { PanelHeader } from "./PanelHeader";
import {
  getCountdown,
  getEventPhase,
  getNextMilestone,
  type Countdown as CountdownT,
} from "@/lib/eventTime";
import { packStocking } from "@/lib/items";
import { designFromWish, type StockingDesign } from "@/lib/design";
import { StockingArt } from "./StockingArt";
import { StockingStudio } from "./StockingStudio";
import type { DbDeco, DbTree, DbUser, DbWish } from "@/lib/types";

export const glass = "glass";

// ---- Countdown badge ---------------------------------------------------
export function CountdownBadge() {
  const [cd, setCd] = useState<{ label: string; c: CountdownT } | null>(null);
  useEffect(() => {
    const tick = () => {
      const m = getNextMilestone();
      setCd(m ? { label: m.label, c: getCountdown(m.target) } : null);
    };
    tick();
    const i = setInterval(tick, 1000);
    return () => clearInterval(i);
  }, []);
  if (!cd) return <span className="font-semibold text-amber-300">🎄 วันคริสต์มาสมาถึงแล้ว!</span>;
  const { days, hours, minutes, seconds } = cd.c;
  return (
    <span>
      ⏳{" "}
      <b className="tabular-nums">
        {days}ว {String(hours).padStart(2, "0")}:{String(minutes).padStart(2, "0")}:
        {String(seconds).padStart(2, "0")}
      </b>{" "}
      <span className="opacity-80">ถึง {cd.label}</span>
    </span>
  );
}

// ---- Name modal --------------------------------------------------------
export function NameModal({
  open,
  initial,
  dismissible,
  onSave,
  onClose,
}: {
  open: boolean;
  initial: string;
  dismissible: boolean;
  onSave: (n: string) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(initial);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/65 p-4 backdrop-blur-sm">
      <form
        className="panel relative rise-in w-full max-w-sm px-6 pb-6 pt-10 text-center"
        onSubmit={(e) => {
          e.preventDefault();
          if (name.trim()) onSave(name.trim());
        }}
      >
        <div className="panel-snow" />
        <div className="relative mx-auto grid h-24 w-24 place-items-center">
          <span className="absolute inset-0 rounded-full bg-emerald-400/25 blur-xl" />
          <span className="relative animate-bounce text-6xl drop-shadow-[0_6px_10px_rgba(0,0,0,.4)]">🎄</span>
          <span className="absolute -left-1 top-1 animate-pulse text-xl">✨</span>
          <span className="absolute -right-1 top-6 animate-pulse text-lg [animation-delay:.4s]">⭐</span>
          <span className="absolute bottom-0 left-2 animate-pulse text-base [animation-delay:.8s]">❄️</span>
        </div>
        <h2 className="title-gradient mt-2 text-2xl font-extrabold">
          {dismissible ? "เปลี่ยนชื่อที่แสดง" : "ยินดีต้อนรับ!"}
        </h2>
        <p className="mt-1 text-sm text-white/70">
          ชื่อนี้จะแสดงบนต้นไม้ ของประดับ และคำอธิษฐานของคุณ
        </p>
        <input
          autoFocus
          maxLength={30}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="พิมพ์ชื่อของคุณ…"
          className="mt-5 w-full rounded-2xl border-2 border-white/10 bg-white/95 px-4 py-3 text-center text-lg font-semibold text-slate-900 outline-none transition focus:border-emerald-400 focus:shadow-[0_0_0_4px_rgba(52,211,153,.3)]"
        />
        <div className="mt-5 flex gap-2">
          {dismissible && (
            <button type="button" onClick={onClose} className="pill flex-1 justify-center bg-white/10 !py-3">
              ยกเลิก
            </button>
          )}
          <button disabled={!name.trim()} className="btn btn-feed flex-1 justify-center">
            เริ่มเลย ✨
          </button>
        </div>
      </form>
    </div>
  );
}

// ---- Toasts ------------------------------------------------------------
export function Toasts({ items }: { items: { id: number; text: string }[] }) {
  return (
    <div className="pointer-events-none fixed left-1/2 top-[7.5rem] z-40 flex w-[calc(100vw-1.5rem)] max-w-md -translate-x-1/2 flex-col items-center gap-2 sm:top-24">
      {items.map((t) => (
        <div
          key={t.id}
          className="glass toast-in max-w-full rounded-2xl border-l-4 !border-l-amber-300 px-4 py-2.5 text-sm shadow-xl"
        >
          {t.text}
        </div>
      ))}
    </div>
  );
}

// ---- Mini tree (gallery card) -----------------------------------------
function MiniTree({ decos }: { decos: DbDeco[] }) {
  const g = 1; // personal trees are always full-grown
  const tiers = 3 + Math.round(g * 3);
  return (
    <svg viewBox="0 0 100 130" className="h-32 w-full">
      <defs>
        <linearGradient id="mt-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0c1a3a" />
          <stop offset="1" stopColor="#1b2f63" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="100" height="130" rx="10" fill="url(#mt-bg)" />
      {[[12, 14], [80, 24], [60, 8], [28, 40], [90, 60]].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="1.1" fill="#fff" opacity="0.8" />
      ))}
      <ellipse cx="50" cy="122" rx="40" ry="7" fill="#e8f1ff" />
      <rect x="45" y="100" width="10" height="18" fill="#6b4423" />
      {Array.from({ length: tiers }, (_, i) => {
        const y = 100 - i * (62 / tiers) * (0.5 + g * 0.5) - 12;
        const w = (38 - i * (28 / tiers)) * (0.55 + g * 0.45);
        return (
          <polygon
            key={i}
            points={`50,${y - 26 * (0.6 + g * 0.4)} ${50 - w},${y + 8} ${50 + w},${y + 8}`}
            fill={i % 2 ? "#27905a" : "#1f7a4d"}
          />
        );
      })}
      {decos.slice(0, 40).map((d) => (
        <circle key={d.id} cx={50 + d.pos_x * 20} cy={118 - d.pos_y * 18} r="2.6" fill={d.color} />
      ))}
      {getEventPhase() === "CHRISTMAS_DAY" && (
        <polygon points="50,6 53,14 62,14 55,19 58,28 50,22 42,28 45,19 38,14 47,14" fill="#ffd23f" />
      )}
    </svg>
  );
}

// ---- Contest gallery ---------------------------------------------------
export function Gallery({
  myId,
  users,
  viewingId,
  onView,
  onClose,
  notify,
}: {
  myId: string | null;
  users: Record<string, DbUser>;
  viewingId: string | null;
  onView: (id: string | null) => void;
  onClose: () => void;
  notify: (m: string) => void;
}) {
  const [trees, setTrees] = useState<DbTree[]>([]);
  const [decos, setDecos] = useState<DbDeco[]>([]);
  const [myVotes, setMyVotes] = useState<Set<string>>(new Set());
  const [reload, setReload] = useState(0);

  useEffect(() => {
    const sb = getSupabase();
    if (!sb) return;
    let alive = true;
    (async () => {
      const { data: t } = await sb.from("trees").select("*").eq("type", "personal");
      const list = (t ?? []) as DbTree[];
      const { data: d } = list.length
        ? await sb.from("decorations").select("*").in("tree_id", list.map((x) => x.id))
        : { data: [] };
      const { data: v } = myId
        ? await sb.from("tree_votes").select("tree_id").eq("user_id", myId)
        : { data: [] };
      if (!alive) return;
      setTrees(list);
      setDecos((d ?? []) as DbDeco[]);
      setMyVotes(new Set(((v ?? []) as { tree_id: string }[]).map((x) => x.tree_id)));
    })();
    return () => {
      alive = false;
    };
  }, [myId, reload]);

  useEffect(() => {
    const sb = getSupabase();
    if (!sb) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const bump = () => {
      clearTimeout(timer);
      timer = setTimeout(() => setReload((n) => n + 1), 600);
    };
    const ch = sb
      .channel("gallery-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "trees" }, bump)
      .on("postgres_changes", { event: "*", schema: "public", table: "tree_votes" }, bump)
      .on("postgres_changes", { event: "*", schema: "public", table: "decorations" }, bump)
      .subscribe();
    return () => {
      clearTimeout(timer);
      sb.removeChannel(ch);
    };
  }, []);

  const sorted = useMemo(
    () => [...trees].sort((a, b) => b.votes_count - a.votes_count),
    [trees],
  );

  async function toggleVote(t: DbTree) {
    const sb = getSupabase();
    if (!sb || !myId) return;
    const has = myVotes.has(t.id);
    const { error } = has
      ? await sb.from("tree_votes").delete().eq("tree_id", t.id).eq("user_id", myId)
      : await sb.from("tree_votes").insert({ tree_id: t.id, user_id: myId });
    if (error) return notify(error.message);
    setMyVotes((s) => {
      const n = new Set(s);
      if (has) n.delete(t.id);
      else n.add(t.id);
      return n;
    });
    setReload((n) => n + 1);
    notify(has ? "ยกเลิกโหวตแล้ว" : "โหวตแล้ว 🏆");
  }

  return (
    <aside className="panel rise-in absolute inset-x-2 bottom-2 z-30 flex max-h-[58dvh] flex-col sm:inset-x-auto sm:bottom-auto sm:right-3 sm:top-28 sm:max-h-[calc(100dvh-15rem)] sm:w-[23rem]">
      <div className="panel-snow" />
      <PanelHeader
        icon="🏆"
        title="ประกวดต้นไม้ส่วนตัว"
        subtitle={`${sorted.length} ต้นเข้าประกวด · กดโหวตต้นที่ชอบ`}
        onClose={onClose}
      />
      <div className="grid flex-1 grid-cols-2 gap-3 overflow-y-auto px-3 pb-4 [scrollbar-width:thin]">
        {sorted.length === 0 && (
          <p className="col-span-2 py-10 text-center text-sm text-white/60">
            ยังไม่มีต้นไม้ส่วนตัว — ไปที่แท็บ “ต้นไม้ของฉัน” เพื่อเริ่มแต่งต้นแรก!
          </p>
        )}
        {sorted.map((t, i) => {
          const mine = t.owner_id === myId;
          const top = i < 3 && t.votes_count > 0;
          return (
            <div
              key={t.id}
              className={`frame rise-in p-2 ${top ? "frame-gold" : ""} ${viewingId === t.id ? "!ring-2 !ring-amber-300" : ""}`}
              style={{ animationDelay: `${Math.min(i, 8) * 50}ms` }}
            >
              <div className="relative overflow-hidden rounded-xl">
                <MiniTree decos={decos.filter((d) => d.tree_id === t.id)} />
                {top && (
                  <span className="absolute left-1 top-1 text-2xl drop-shadow-[0_2px_4px_rgba(0,0,0,.5)]">
                    {["🥇", "🥈", "🥉"][i]}
                  </span>
                )}
              </div>
              <div className="mt-1.5 truncate text-sm font-bold">
                {(t.owner_id && users[t.owner_id]?.display_name) || "ไม่ระบุชื่อ"}
                {mine && <span className="ml-1 text-xs font-medium text-emerald-300">(คุณ)</span>}
              </div>
              <div className="mt-1.5 flex gap-1">
                <button
                  onClick={() => onView(viewingId === t.id ? null : t.id)}
                  className="pill flex-1 justify-center bg-white/12 !px-2 !py-1.5 !text-xs"
                >
                  {viewingId === t.id ? "👁 กำลังดู" : "ดู 3D"}
                </button>
                <button
                  disabled={mine}
                  onClick={() => toggleVote(t)}
                  title={mine ? "โหวตต้นไม้ตัวเองไม่ได้" : undefined}
                  className={`pill flex-1 justify-center !px-2 !py-1.5 !text-xs disabled:opacity-40 ${
                    myVotes.has(t.id) ? "!bg-rose-500" : "bg-white/12"
                  }`}
                >
                  <Heart size={12} fill={myVotes.has(t.id) ? "currentColor" : "none"} />
                  {t.votes_count}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}

// ---- Stocking wishes ---------------------------------------------------
const LIST_COLS = "id,user_id,message,stocking_color,cheers_count,created_at,design";

function ago(iso: string): string {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "เมื่อสักครู่";
  if (s < 3600) return `${Math.floor(s / 60)} นาทีที่แล้ว`;
  if (s < 86400) return `${Math.floor(s / 3600)} ชั่วโมงที่แล้ว`;
  return `${Math.floor(s / 86400)} วันที่แล้ว`;
}

export function WishesWall({
  myId,
  synced,
  users,
  cheered,
  addCheered,
  onClose,
  notify,
}: {
  myId: string | null;
  synced: boolean;
  users: Record<string, DbUser>;
  cheered: Set<string>;
  addCheered: (id: string) => void;
  onClose: () => void;
  notify: (m: string) => void;
}) {
  const [wishes, setWishes] = useState<DbWish[]>([]);
  const [photos, setPhotos] = useState<Record<string, string>>({});
  const [seed, setSeed] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);
  const [bounce, setBounce] = useState<{ id: string; n: number } | null>(null);
  const [view, setView] = useState<"line" | "grid">("line");
  const [studio, setStudio] = useState(false);
  const [sending, setSending] = useState(false);
  const [zoom, setZoom] = useState<string | null>(null);

  useEffect(() => {
    const sb = getSupabase();
    if (!sb) return;
    let alive = true;
    (async () => {
      const first = await sb.from("wishes").select(LIST_COLS).order("created_at", { ascending: false }).limit(150);
      let rows = first.data as DbWish[] | null;
      if (first.error) {
        // design column not created yet (old schema) → plain list
        const plain = await sb
          .from("wishes")
          .select("id,user_id,message,stocking_color,cheers_count,created_at")
          .order("created_at", { ascending: false })
          .limit(150);
        rows = plain.data as DbWish[] | null;
      }
      if (alive && rows) setWishes(rows);
    })();
    const ch = sb
      .channel("wishes-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "wishes" }, (p) => {
        if (p.eventType === "DELETE") {
          const id = (p.old as { id: string }).id;
          setWishes((w) => w.filter((x) => x.id !== id));
          return;
        }
        const full = p.new as DbWish;
        if (full.photo) {
          const ph = full.photo;
          setPhotos((s) => ({ ...s, [full.id]: ph }));
        }
        const row = { ...full };
        delete row.photo;
        setWishes((w) => {
          const i = w.findIndex((x) => x.id === row.id);
          if (i < 0) {
            setBounce({ id: row.id, n: Date.now() }); // a new stocking drops onto the line
            return [row, ...w];
          }
          const c = w.slice();
          c[i] = row;
          return c;
        });
      })
      .subscribe();
    return () => {
      alive = false;
      sb.removeChannel(ch);
    };
  }, []);

  // deterministic "shuffle": order by a hash of (id, seed); seed 0 = newest first
  const ordered = useMemo(() => {
    if (seed === 0) return wishes;
    const h = (s: string) => {
      let x = seed;
      for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 2654435761);
      return x >>> 0;
    };
    return [...wishes].sort((a, b) => h(a.id) - h(b.id));
  }, [wishes, seed]);
  const visible = view === "line" ? ordered.slice(0, 14) : ordered;

  const open = wishes.find((w) => w.id === openId) ?? null;
  const openDesign = open ? designFromWish(open) : null;
  const openPhoto = open ? photos[open.id] : undefined;

  // load the photo lazily when a wish with a photo is opened
  const needPhoto = !!open && !!openDesign?.hasPhoto && !openPhoto;
  useEffect(() => {
    const sb = getSupabase();
    if (!sb || !openId || !needPhoto) return;
    let alive = true;
    sb.from("wishes")
      .select("photo")
      .eq("id", openId)
      .single()
      .then(({ data }) => {
        const p = (data as { photo?: string | null } | null)?.photo;
        if (alive && p) setPhotos((s) => ({ ...s, [openId]: p }));
      });
    return () => {
      alive = false;
    };
  }, [openId, needPhoto]);

  async function submit(design: StockingDesign, message: string, photo: string | null) {
    const sb = getSupabase();
    if (!sb || !myId) return;
    setSending(true);
    const base = { user_id: myId, message, stocking_color: packStocking(design.color, "plain") };
    let { data, error } = await sb
      .from("wishes")
      .insert({ ...base, design, photo })
      .select("id")
      .single();
    if (error && /design|photo|column|schema/i.test(error.message)) {
      // database not migrated yet → save the plain wish so nothing is lost
      ({ data, error } = await sb.from("wishes").insert(base).select("id").single());
      if (!error) notify("บันทึกแล้ว แต่ยังไม่ได้เปิดการออกแบบเต็มรูปแบบ — รัน supabase/schema.sql ใหม่");
    }
    setSending(false);
    if (error) return notify(error.message);
    setStudio(false);
    setSeed(0);
    setView("line");
    if (data) {
      const id = (data as { id: string }).id;
      setOpenId(id);
      setBounce({ id, n: 1 });
      if (photo) setPhotos((s) => ({ ...s, [id]: photo }));
    }
    notify("แขวนถุงเท้าคำอธิษฐานแล้ว 🧦✨");
  }

  async function cheer(w: DbWish) {
    const sb = getSupabase();
    if (!sb || cheered.has(w.id)) return;
    addCheered(w.id);
    setWishes((all) => all.map((x) => (x.id === w.id ? { ...x, cheers_count: x.cheers_count + 1 } : x)));
    await sb.rpc("cheer_wish", { p_id: w.id });
  }

  const pickWish = (w: DbWish) => {
    setOpenId(w.id);
    setBounce({ id: w.id, n: (bounce?.n ?? 0) + 1 });
  };

  return (
    <>
      <section className="panel rise-in absolute inset-x-2 bottom-2 top-[9.5rem] z-30 mx-auto flex max-w-4xl flex-col sm:inset-x-3 sm:bottom-24 sm:top-28">
        <div className="panel-snow" />
        <PanelHeader icon="🧦" title="ถุงเท้าคำอธิษฐาน" subtitle={`${wishes.length} คำอธิษฐานบนกำแพงนี้`} onClose={onClose}>
          <button
            onClick={() => {
              setSeed(1 + Math.floor(Math.random() * 1e9));
              setOpenId(null);
            }}
            className="btn btn-gold !px-3.5 !py-2 text-sm"
          >
            <Shuffle size={15} /> <span className="hidden sm:inline">สุ่มคำอธิษฐาน</span>
            <span className="sm:hidden">สุ่ม</span>
          </button>
        </PanelHeader>

        <div className="flex gap-1 px-4 pb-2">
          {([["line", "🎄 ราวถุงเท้า"], ["grid", "🗂 ดูทั้งหมด"]] as const).map(([id, label]) => (
            <button key={id} data-active={view === id} onClick={() => setView(id)} className="pill bg-white/10 !py-1.5 !text-xs">
              {label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto [scrollbar-width:thin]">
          {/* opened wish */}
          {open && openDesign && (
            <div className="px-4 pb-2 pt-1">
              <div key={open.id} className="paper rise-in flex gap-3 sm:gap-4">
                <div className="shrink-0">
                  <StockingArt design={openDesign} width={92} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="whitespace-pre-wrap break-words text-lg leading-relaxed">“{open.message}”</p>
                  {openDesign.hasPhoto && (
                    <button onClick={() => openPhoto && setZoom(openPhoto)} className="polaroid mt-3 block" aria-label="ดูรูปใหญ่">
                      {openPhoto ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={openPhoto} alt="รูปที่แนบ" className="h-28 w-auto max-w-full object-cover" />
                      ) : (
                        <span className="grid h-28 w-36 place-items-center text-sm opacity-60">กำลังโหลดรูป…</span>
                      )}
                    </button>
                  )}
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold opacity-70">
                      — {users[open.user_id]?.display_name ?? "ไม่ระบุชื่อ"}
                      <span className="ml-2 text-xs font-normal opacity-70">{ago(open.created_at)}</span>
                    </span>
                    <button onClick={() => cheer(open)} disabled={cheered.has(open.id)} className="btn btn-rose !px-4 !py-1.5 text-sm">
                      Cheer ❤️ {open.cheers_count}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {view === "line" ? (
            <div className="relative px-4">
              <div className="garland" />
              <div className="-mt-2 flex gap-3 overflow-x-auto px-1 pb-3 pt-1 [scrollbar-width:none]">
                {visible.length === 0 && (
                  <p className="w-full py-8 text-center text-sm text-white/60">ยังไม่มีคำอธิษฐาน เป็นคนแรกเลย!</p>
                )}
                {visible.map((w) => {
                  const active = bounce?.id === w.id;
                  return (
                    <button
                      key={`${w.id}-${active ? bounce?.n : 0}`}
                      onClick={() => pickWish(w)}
                      className={`group relative flex shrink-0 origin-top flex-col items-center ${active ? "stocking-bounce" : "sway"} ${
                        openId === w.id ? "drop-shadow-[0_0_14px_rgba(255,220,120,0.95)]" : ""
                      }`}
                      aria-label="เปิดคำอธิษฐาน"
                    >
                      <span className="h-3 w-0.5 bg-amber-200/70" />
                      <StockingArt design={designFromWish(w)} width={78} />
                      <span className="absolute -bottom-1 text-xs opacity-0 transition group-hover:opacity-100">❤️ {w.cheers_count}</span>
                    </button>
                  );
                })}
              </div>
              {!open && visible.length > 0 && (
                <p className="py-3 text-center text-sm text-white/60">👆 แตะถุงเท้าเพื่ออ่านคำอธิษฐาน</p>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 px-4 pb-4 pt-1 sm:grid-cols-2">
              {visible.length === 0 && (
                <p className="col-span-full py-8 text-center text-sm text-white/60">ยังไม่มีคำอธิษฐาน เป็นคนแรกเลย!</p>
              )}
              {visible.map((w, i) => (
                <button
                  key={w.id}
                  onClick={() => pickWish(w)}
                  className={`frame rise-in flex gap-3 p-3 text-left ${openId === w.id ? "!ring-2 !ring-amber-300" : ""}`}
                  style={{ animationDelay: `${Math.min(i, 10) * 40}ms` }}
                >
                  <StockingArt design={designFromWish(w)} width={58} />
                  <span className="min-w-0 flex-1">
                    <span className="font-hand line-clamp-3 break-words text-sm leading-snug text-white/90">“{w.message}”</span>
                    <span className="mt-1.5 block truncate text-xs text-white/60">
                      {users[w.user_id]?.display_name ?? "ไม่ระบุชื่อ"} · {ago(w.created_at)} · ❤️ {w.cheers_count}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="border-t border-white/10 bg-black/15 p-3 sm:p-4">
          <button onClick={() => setStudio(true)} disabled={!synced} className="btn btn-gold w-full justify-center !py-3">
            🎨 ออกแบบถุงเท้า &amp; เขียนคำอธิษฐาน
          </button>
        </div>
      </section>

      {studio && <StockingStudio sending={sending} onClose={() => setStudio(false)} onSubmit={submit} />}

      {zoom && (
        <div className="fixed inset-0 z-[60] grid place-items-center bg-black/80 p-4" onClick={() => setZoom(null)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={zoom} alt="รูปที่แนบ" className="polaroid max-h-[88dvh] max-w-full" />
        </div>
      )}
    </>
  );
}
