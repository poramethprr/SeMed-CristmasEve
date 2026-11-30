"use client";

import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Heart, Shuffle, X } from "lucide-react";
import { getSupabase } from "@/lib/supabase";
import {
  getCountdown,
  getEventPhase,
  getNextMilestone,
  type Countdown as CountdownT,
} from "@/lib/eventTime";
import {
  STOCKING_COLORS,
  STOCKING_STYLES,
  packStocking,
  parseStocking,
  type StockingStyle,
} from "@/lib/items";
import type { DbDeco, DbTree, DbUser, DbWish } from "@/lib/types";

export const glass = "glass";

// ---- Shared festive panel header --------------------------------------
function PanelHeader({
  icon,
  title,
  subtitle,
  onClose,
  children,
}: {
  icon: string;
  title: string;
  subtitle?: string;
  onClose?: () => void;
  children?: ReactNode;
}) {
  return (
    <header className="relative z-[1] flex items-center gap-3 px-4 pb-3 pt-8">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-rose-500 to-amber-400 text-2xl shadow-lg shadow-rose-950/50">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <h3 className="title-gradient truncate text-lg font-extrabold">{title}</h3>
        {subtitle && <p className="truncate text-xs text-white/65">{subtitle}</p>}
      </div>
      {children}
      {onClose && (
        <button
          onClick={onClose}
          aria-label="ปิด"
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/10 transition hover:rotate-90 hover:bg-white/25"
        >
          <X size={18} />
        </button>
      )}
    </header>
  );
}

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
function Stocking({ color, style, size = 72 }: { color: string; style: StockingStyle; size?: number }) {
  return (
    <svg viewBox="0 0 60 84" width={size} height={size * 1.4} aria-hidden className="drop-shadow-[0_6px_6px_rgba(0,0,0,.35)]">
      <path d="M14 8 h24 v38 q0 8 8 12 l8 4 q6 4 2 12 q-4 8 -14 4 l-22 -10 q-8 -4 -8 -14 z" fill={color} />
      <path d="M14 8 h8 v38 q0 8 8 12 l6 3 q-12 4 -22 -4 q-0 -2 0 -10 z" fill="#ffffff" opacity="0.14" />
      {style === "stripe" &&
        [22, 32, 42].map((y) => (
          <rect key={y} x="14" y={y} width="24" height="4" fill="#ffffff" opacity="0.8" />
        ))}
      {style === "dots" &&
        [[22, 20], [30, 28], [22, 36], [30, 44]].map(([x, y]) => (
          <circle key={`${x}${y}`} cx={x} cy={y} r="2.6" fill="#ffffff" opacity="0.85" />
        ))}
      <rect x="10" y="2" width="32" height="12" rx="5" fill="#ffffff" />
      <circle cx="26" cy="8" r="2" fill="#fde047" />
    </svg>
  );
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
  const [seed, setSeed] = useState(0);
  const [openId, setOpenId] = useState<string | null>(null);
  const [bounce, setBounce] = useState<{ id: string; n: number } | null>(null);
  const [msg, setMsg] = useState("");
  const [color, setColor] = useState(STOCKING_COLORS[0]);
  const [style, setStyle] = useState<StockingStyle>("plain");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const sb = getSupabase();
    if (!sb) return;
    let alive = true;
    sb.from("wishes")
      .select("*")
      .order("created_at", { ascending: false })
      .then(({ data }) => alive && data && setWishes(data as DbWish[]));
    const ch = sb
      .channel("wishes-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "wishes" }, (p) => {
        if (p.eventType === "DELETE") {
          const id = (p.old as { id: string }).id;
          setWishes((w) => w.filter((x) => x.id !== id));
          return;
        }
        const row = p.new as DbWish;
        setWishes((w) => {
          const i = w.findIndex((x) => x.id === row.id);
          if (i < 0) return [row, ...w];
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
  const visible = useMemo(() => {
    if (seed === 0) return wishes.slice(0, 12);
    const h = (s: string) => {
      let x = seed;
      for (let i = 0; i < s.length; i++) x = Math.imul(x ^ s.charCodeAt(i), 2654435761);
      return x >>> 0;
    };
    return [...wishes].sort((a, b) => h(a.id) - h(b.id)).slice(0, 12);
  }, [wishes, seed]);

  const open = wishes.find((w) => w.id === openId) ?? null;

  async function submit() {
    const sb = getSupabase();
    if (!sb || !myId || !msg.trim()) return;
    setSending(true);
    const { error } = await sb.from("wishes").insert({
      user_id: myId,
      message: msg.trim(),
      stocking_color: packStocking(color, style),
    });
    setSending(false);
    if (error) return notify(error.message);
    setMsg("");
    setSeed(0);
    notify("แขวนถุงเท้าคำอธิษฐานแล้ว 🧦✨");
  }

  async function cheer(w: DbWish) {
    const sb = getSupabase();
    if (!sb || cheered.has(w.id)) return;
    addCheered(w.id);
    setWishes((all) => all.map((x) => (x.id === w.id ? { ...x, cheers_count: x.cheers_count + 1 } : x)));
    await sb.rpc("cheer_wish", { p_id: w.id });
  }

  return (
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

      <div className="flex-1 overflow-y-auto [scrollbar-width:thin]">
        {/* glowing garland with hanging stockings */}
        <div className="relative px-4">
          <div className="garland" />
          <div className="-mt-2 flex gap-3 overflow-x-auto px-1 pb-3 pt-1 [scrollbar-width:none]">
            {visible.length === 0 && (
              <p className="w-full py-8 text-center text-sm text-white/60">ยังไม่มีคำอธิษฐาน เป็นคนแรกเลย!</p>
            )}
            {visible.map((w) => {
              const s = parseStocking(w.stocking_color);
              const active = bounce?.id === w.id;
              return (
                <button
                  key={`${w.id}-${active ? bounce?.n : 0}`}
                  onClick={() => {
                    setOpenId(w.id);
                    setBounce({ id: w.id, n: (bounce?.n ?? 0) + 1 });
                  }}
                  className={`group relative flex shrink-0 origin-top flex-col items-center ${
                    active ? "stocking-bounce" : "sway"
                  } ${openId === w.id ? "drop-shadow-[0_0_14px_rgba(255,220,120,0.95)]" : ""}`}
                  aria-label="เปิดคำอธิษฐาน"
                >
                  <span className="h-3 w-0.5 bg-amber-200/70" />
                  <Stocking color={s.color} style={s.style} />
                  <span className="absolute -bottom-1 text-xs opacity-0 transition group-hover:opacity-100">
                    ❤️ {w.cheers_count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* wish card: paper note with tape */}
        <div className="px-4 py-2">
          {open ? (
            <div key={open.id} className="paper rise-in">
              <p className="whitespace-pre-wrap break-words text-lg leading-relaxed">“{open.message}”</p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold opacity-70">
                  — {users[open.user_id]?.display_name ?? "ไม่ระบุชื่อ"}
                </span>
                <button
                  onClick={() => cheer(open)}
                  disabled={cheered.has(open.id)}
                  className="btn btn-rose !px-4 !py-1.5 text-sm"
                >
                  Cheer ❤️ {open.cheers_count}
                </button>
              </div>
            </div>
          ) : (
            <p className="py-4 text-center text-sm text-white/60">👆 แตะถุงเท้าเพื่ออ่านคำอธิษฐาน</p>
          )}
        </div>
      </div>

      {/* compose */}
      <div className="border-t border-white/10 bg-black/15 p-3 sm:p-4">
        <textarea
          value={msg}
          onChange={(e) => setMsg(e.target.value)}
          maxLength={280}
          rows={2}
          placeholder="เขียนคำอธิษฐานของคุณ…"
          className="font-hand w-full resize-none rounded-2xl border-2 border-transparent bg-[#fff8e7] p-3 text-base text-[#4a2c17] outline-none transition focus:border-amber-300"
        />
        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2">
          <div className="flex gap-1.5">
            {STOCKING_COLORS.map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                aria-label={`สี ${c}`}
                data-active={color === c}
                className="swatch"
                style={{ background: c }}
              />
            ))}
          </div>
          <div className="flex gap-1">
            {STOCKING_STYLES.map((s) => (
              <button key={s} onClick={() => setStyle(s)} data-active={style === s} className="pill bg-white/10 !py-1 !text-xs">
                {{ plain: "เรียบ", stripe: "ลายทาง", dots: "ลายจุด" }[s]}
              </button>
            ))}
          </div>
          <span className="text-xs text-white/50">{msg.length}/280</span>
          <button
            onClick={submit}
            disabled={!msg.trim() || sending || !synced}
            className="btn btn-feed ml-auto !py-2"
          >
            แขวนถุงเท้า 🧦
          </button>
        </div>
      </div>
    </section>
  );
}
