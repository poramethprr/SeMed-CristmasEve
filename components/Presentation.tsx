"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { OrnamentIcon } from "./OrnamentIcons";
import { useTreeData } from "@/hooks/useData";
import { getSupabase } from "@/lib/supabase";
import { ornamentInfo, parseOrn } from "@/lib/items";
import type { DbTree, DbUser } from "@/lib/types";

const PAGE_MS = 12000;
const MEDAL = ["🥇", "🥈", "🥉", "4", "5"];

function useCountUp(target: number, ms = 1200) {
  const [v, setV] = useState(0);
  useEffect(() => {
    let raf = 0;
    const t0 = performance.now();
    const from = 0;
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / ms);
      const e = 1 - Math.pow(1 - k, 3);
      setV(Math.round(from + (target - from) * e));
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}

function Stat({ icon, label, value, tone }: { icon: string; label: string; value: number; tone: string }) {
  const n = useCountUp(value);
  return (
    <div className="frame flex flex-col items-center justify-center gap-1 px-3 py-5 text-center" style={{ boxShadow: `0 0 28px -6px ${tone}` }}>
      <div className="text-4xl sm:text-5xl">{icon}</div>
      <div className="title-gradient text-4xl font-extrabold tabular-nums sm:text-6xl">{n.toLocaleString("th-TH")}</div>
      <div className="text-sm font-semibold text-white/80 sm:text-base">{label}</div>
    </div>
  );
}

function Row({ rank, left, name, sub, value }: { rank: number; left?: ReactNode; name: string; sub?: string; value: string }) {
  return (
    <div
      className={`frame rise-in flex items-center gap-3 px-3 py-2.5 sm:gap-4 sm:px-4 ${rank === 0 ? "frame-gold" : ""}`}
      style={{ animationDelay: `${rank * 110}ms` }}
    >
      <div className="grid h-9 w-9 shrink-0 place-items-center text-2xl font-extrabold sm:h-11 sm:w-11 sm:text-3xl">{MEDAL[rank]}</div>
      {left}
      <div className="min-w-0 flex-1">
        <div className="truncate text-base font-bold sm:text-xl">{name}</div>
        {sub && <div className="truncate text-xs text-white/65 sm:text-sm">{sub}</div>}
      </div>
      <div className="shrink-0 text-right text-lg font-extrabold tabular-nums text-amber-200 sm:text-2xl">{value}</div>
    </div>
  );
}

const Empty = ({ text }: { text: string }) => <p className="py-10 text-center text-lg text-white/60">{text}</p>;

/** Big-screen mode: live community-tree numbers + leaderboards, auto-rotating. */
export function Presentation({
  communityId,
  users,
  onClose,
}: {
  communityId: string | null;
  users: Record<string, DbUser>;
  onClose: () => void;
}) {
  const { tree, decos } = useTreeData(communityId);
  const [page, setPage] = useState(0);
  const [auto, setAuto] = useState(true);
  const [wishCount, setWishCount] = useState(0);
  const [contest, setContest] = useState<DbTree[]>([]);
  const PAGES = 4;

  // wishes count + contest standings, live
  useEffect(() => {
    const sb = getSupabase();
    if (!sb) return;
    let alive = true;
    const load = () => {
      sb.from("wishes")
        .select("id", { count: "exact", head: true })
        .then(({ count }) => alive && setWishCount(count ?? 0));
      sb.from("trees")
        .select("*")
        .eq("type", "personal")
        .order("votes_count", { ascending: false })
        .limit(5)
        .then(({ data }) => alive && data && setContest(data as DbTree[]));
    };
    load();
    const ch = sb
      .channel("present-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "wishes" }, load)
      .on("postgres_changes", { event: "*", schema: "public", table: "trees" }, load)
      .subscribe();
    return () => {
      alive = false;
      sb.removeChannel(ch);
    };
  }, []);

  const go = useCallback((d: number) => setPage((p) => (p + d + PAGES) % PAGES), []);

  useEffect(() => {
    if (!auto) return;
    const i = setInterval(() => setPage((p) => (p + 1) % PAGES), PAGE_MS);
    return () => clearInterval(i);
  }, [auto, page]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [go, onClose]);

  const decorators = useMemo(() => {
    const m = new Map<string, { n: number; cheers: number }>();
    for (const d of decos) {
      const c = m.get(d.user_id) ?? { n: 0, cheers: 0 };
      c.n += 1;
      c.cheers += d.cheers_count;
      m.set(d.user_id, c);
    }
    return [...m.entries()].sort((a, b) => b[1].n - a[1].n || b[1].cheers - a[1].cheers).slice(0, 5);
  }, [decos]);

  const topOrnaments = useMemo(
    () => [...decos].sort((a, b) => b.cheers_count - a.cheers_count).filter((d) => d.cheers_count > 0).slice(0, 5),
    [decos],
  );

  const name = (id: string | null) => (id && users[id]?.display_name) || "ไม่ระบุชื่อ";
  const TITLES = ["สถิติต้นไม้รวม", "อันดับนักแต่งต้นไม้", "ของประดับยอดนิยม", "ประกวดต้นไม้ส่วนตัว"];

  const fullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void document.documentElement.requestFullscreen?.();
  };

  return (
    <div className="pointer-events-none absolute inset-0 z-40">
      <div className="absolute inset-0" style={{ background: "linear-gradient(to left, rgba(6,10,28,.78), rgba(6,10,28,.4) 45%, rgba(6,10,28,0) 75%)" }} />
      <div className="absolute inset-x-0 top-0 h-28" style={{ background: "linear-gradient(to bottom, rgba(6,10,28,.6), rgba(6,10,28,0))" }} />

      <div className="pointer-events-none absolute left-4 top-4 flex items-center gap-3 sm:left-8 sm:top-6">
        <span className="logo-orb">🎄</span>
        <div className="leading-tight">
          <div className="title-gradient text-xl font-extrabold sm:text-3xl">ต้นไม้รวมขององค์กร</div>
          <div className="text-xs text-white/75 sm:text-sm">Christmas Event · ข้อมูลสด</div>
        </div>
      </div>

      <section className="pointer-events-auto absolute inset-x-3 bottom-20 top-20 flex flex-col rounded-3xl p-4 backdrop-blur-md sm:inset-x-auto sm:bottom-24 sm:right-6 sm:top-6 sm:w-[min(40rem,52vw)]" style={{ background: "rgba(8,14,36,.55)", boxShadow: "0 0 0 1px rgba(255,255,255,.12), 0 20px 60px rgba(0,0,0,.4)" }}>
        <h2 key={`t${page}`} className="rise-in mb-3 text-center text-2xl font-extrabold tracking-wide drop-shadow sm:text-4xl">
          {["📊", "🏅", "❤️", "🏆"][page]} {TITLES[page]}
        </h2>

        <div key={page} className="flex-1 overflow-y-auto [scrollbar-width:none]">
          {page === 0 && (
            <div className="grid grid-cols-2 gap-3">
              <Stat icon="💧" label="ครั้งที่รดน้ำ" value={tree?.water_count ?? 0} tone="#38bdf8" />
              <Stat icon="🌱" label="ครั้งที่ใส่ปุ๋ย" value={tree?.fertilizer_count ?? 0} tone="#84cc16" />
              <Stat icon="🌊" label="ครั้งที่เขย่าต้นไม้" value={tree?.shake_count ?? 0} tone="#a78bfa" />
              <Stat icon="🎁" label="ชิ้นของประดับ" value={decos.length} tone="#f472b6" />
              <Stat icon="🧦" label="คำอธิษฐาน" value={wishCount} tone="#fbbf24" />
              <Stat icon="👥" label="ผู้เข้าร่วม" value={Object.keys(users).length} tone="#34d399" />
            </div>
          )}

          {page === 1 && (
            <div className="flex flex-col gap-2.5">
              {decorators.length === 0 && <Empty text="ยังไม่มีใครแต่งต้นไม้รวม — เป็นคนแรกเลย!" />}
              {decorators.map(([id, s], i) => (
                <Row key={id} rank={i} name={name(id)} sub={`ได้รับกำลังใจ ❤️ ${s.cheers}`} value={`${s.n} ชิ้น`} />
              ))}
            </div>
          )}

          {page === 2 && (
            <div className="flex flex-col gap-2.5">
              {topOrnaments.length === 0 && <Empty text="ยังไม่มีของประดับที่ได้รับ ❤️ — ไปกดส่งกำลังใจกัน!" />}
              {topOrnaments.map((d, i) => (
                <Row
                  key={d.id}
                  rank={i}
                  left={<OrnamentIcon k={d.item_type} color={parseOrn(d.color).color} size={44} />}
                  name={ornamentInfo(d.item_type).label}
                  sub={`แขวนโดย ${name(d.user_id)}`}
                  value={`❤️ ${d.cheers_count}`}
                />
              ))}
            </div>
          )}

          {page === 3 && (
            <div className="flex flex-col gap-2.5">
              {contest.length === 0 && <Empty text="ยังไม่มีต้นไม้เข้าประกวด" />}
              {contest.map((t, i) => (
                <Row key={t.id} rank={i} name={`ต้นไม้ของ ${name(t.owner_id)}`} value={`❤️ ${t.votes_count}`} sub="คะแนนโหวต" />
              ))}
            </div>
          )}
        </div>
      </section>

      <div className="pointer-events-auto absolute inset-x-0 bottom-3 flex flex-col items-center gap-2 sm:bottom-5">
        <div className="glass flex items-center gap-1.5 rounded-full p-1.5">
          <button onClick={() => go(-1)} className="grid h-10 w-10 place-items-center rounded-full bg-white/10 hover:bg-white/25" aria-label="ก่อนหน้า">
            <ChevronLeft />
          </button>
          <div className="flex items-center gap-1.5 px-2">
            {TITLES.map((t, i) => (
              <button
                key={t}
                onClick={() => setPage(i)}
                aria-label={t}
                className={`h-2.5 rounded-full transition-all ${i === page ? "w-8 bg-amber-300" : "w-2.5 bg-white/40"}`}
              />
            ))}
          </div>
          <button onClick={() => go(1)} className="grid h-10 w-10 place-items-center rounded-full bg-white/10 hover:bg-white/25" aria-label="ถัดไป">
            <ChevronRight />
          </button>
          <button onClick={() => setAuto((a) => !a)} className="pill bg-white/10 !py-2" data-active={auto}>
            {auto ? "⏸ หยุดอัตโนมัติ" : "▶ เล่นอัตโนมัติ"}
          </button>
          <button onClick={fullscreen} className="grid h-10 w-10 place-items-center rounded-full bg-white/10 hover:bg-white/25" aria-label="เต็มจอ">
            <Expand size={18} />
          </button>
          <button onClick={onClose} className="grid h-10 w-10 place-items-center rounded-full bg-white/10 hover:bg-red-500/70" aria-label="ปิดโหมดนำเสนอ">
            <X size={18} />
          </button>
        </div>
        {auto && (
          <div className="h-1 w-52 overflow-hidden rounded-full bg-white/15">
            <div key={page} className="pbar h-full rounded-full bg-amber-300" style={{ animationDuration: `${PAGE_MS}ms` }} />
          </div>
        )}
      </div>
    </div>
  );
}
