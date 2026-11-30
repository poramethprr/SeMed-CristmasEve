"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import confetti from "canvas-confetti";
import {
  Camera,
  Droplets,
  Lightbulb,
  Pencil,
  Sprout,
  Trash2,
  Move,
  Waves,
  X,
} from "lucide-react";
import Scene from "./scene/Scene";
import type { Quality } from "./scene/Effects";
import DevPanel from "./DevPanel";
import { CountdownBadge, Gallery, NameModal, Toasts, WishesWall } from "./Panels";
import { useUserSession } from "@/hooks/useUserSession";
import {
  useCheered,
  useCommunityTreeId,
  usePersonalTreeId,
  useTreeData,
  useUsers,
} from "@/hooks/useData";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import {
  PRE_EVENT_WATER_HINT,
  canWaterOrFertilize,
  getEventPhase,
  getTimeOverrideActive,
  type EventPhase,
} from "@/lib/eventTime";
import { ORNAMENTS, ORNAMENT_COLORS, PROP_MESSAGES, ornamentInfo } from "@/lib/items";
import type {
  Atmosphere,
  CameraPresetName,
  DbDeco,
  DbTree,
  Fx,
  LightMode,
  Tool,
} from "@/lib/types";

type Tab = "community" | "personal" | "gallery" | "wishes";

const TABS: { id: Tab; label: string }[] = [
  { id: "community", label: "🌲 ต้นไม้รวม" },
  { id: "personal", label: "🎄 ต้นไม้ของฉัน" },
  { id: "gallery", label: "🏆 ประกวด" },
  { id: "wishes", label: "🧦 คำอธิษฐาน" },
];
const LIGHT_CYCLE: LightMode[] = ["warm", "blink", "rainbow", "off"];
const LIGHT_LABEL: Record<LightMode, string> = {
  off: "ปิดไฟ",
  warm: "ไฟอุ่น",
  blink: "ไฟกะพริบ",
  rainbow: "ไฟรุ้ง",
};
const ATMOS: { id: Atmosphere; label: string }[] = [
  { id: "day", label: "☀️ วันหิมะ" },
  { id: "night", label: "🌙 คืนอบอุ่น" },
  { id: "aurora", label: "🌌 ออโรร่า" },
];
const PRESET_BTNS: { id: CameraPresetName; label: string }[] = [
  { id: "overview", label: "ภาพรวม" },
  { id: "tree", label: "ใกล้ต้นไม้" },
  { id: "wishes", label: "มุมคำอธิษฐาน" },
  { id: "reset", label: "รีเซ็ต" },
];

function usePhase(): [EventPhase, () => void] {
  const [p, setP] = useState<EventPhase>(() => getEventPhase());
  useEffect(() => {
    const i = setInterval(() => setP(getEventPhase()), 10000);
    return () => clearInterval(i);
  }, []);
  return [p, () => setP(getEventPhase())];
}

export default function GameApp() {
  const { userId, displayName, needsName, synced, saveName } = useUserSession();
  const [phase, refreshPhase] = usePhase();
  const users = useUsers();
  const { cheered, addCheered } = useCheered();

  const [tab, setTab] = useState<Tab>("community");
  const [viewing, setViewing] = useState<string | null>(null);
  const [nameOpen, setNameOpen] = useState(false);
  const [atmosphere, setAtmosphere] = useState<Atmosphere>("day");
  const [lightMode, setLightMode] = useState<LightMode>("warm");
  const [preset, setPreset] = useState<{ name: CameraPresetName; nonce: number }>({
    name: "overview",
    nonce: 0,
  });
  const [quality, setQuality] = useState<Quality>(() => {
    // client-only component, so storage / navigator are available here
    const saved = localStorage.getItem("xmas.quality");
    if (saved === "high" || saved === "low") return saved;
    const weak = /Android|iPhone|iPad/i.test(navigator.userAgent) || (navigator.hardwareConcurrency ?? 8) <= 4;
    return weak ? "low" : "high";
  });
  const [shakeNonce, setShakeNonce] = useState(0);
  const [santaNonce, setSantaNonce] = useState(0);
  const [dockOpen, setDockOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [fx, setFx] = useState<Fx>({ kind: "water", nonce: 0 });
  const [tool, setTool] = useState<Tool | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [moving, setMoving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toasts, setToasts] = useState<{ id: number; text: string }[]>([]);
  const toastId = useRef(0);

  const push = useCallback((text: string) => {
    const id = ++toastId.current;
    setToasts((t) => [...t.slice(-2), { id, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3500);
  }, []);

  // ---- which tree is on stage ----
  const communityId = useCommunityTreeId();
  const personalId = usePersonalTreeId(userId, synced && !!displayName, push);
  const sceneTreeId =
    viewing ?? (tab === "personal" ? personalId : communityId);

  const usersRef = useRef(users);
  useEffect(() => {
    usersRef.current = users;
  });
  const onRemoteDeco = useCallback(
    (d: DbDeco) => {
      if (d.user_id === userId) return;
      const who = usersRef.current[d.user_id]?.display_name ?? "ใครบางคน";
      push(`${ornamentInfo(d.item_type).emoji} ${who} แขวน${ornamentInfo(d.item_type).label}`);
    },
    [userId, push],
  );
  const { tree, decos, setTree, upsertDeco, removeDeco } = useTreeData(
    sceneTreeId,
    onRemoteDeco,
  );

  const canEdit =
    !!tree && !!userId && (tree.type === "community" || tree.owner_id === userId);
  const canCare = canWaterOrFertilize();
  // personal trees are always full-grown: no watering / fertilizing
  const showCare = tab !== "personal" && tree?.type !== "personal";
  const placing = canEdit && (!!tool || moving);
  const selected = decos.find((d) => d.id === selectedId) ?? null;

  // ---- realtime "events" broadcast (toasts for others' watering) ----
  const events = useRef<ReturnType<NonNullable<ReturnType<typeof getSupabase>>["channel"]> | null>(null);
  const sceneTreeRef = useRef<string | null>(null);
  useEffect(() => {
    sceneTreeRef.current = sceneTreeId;
  });
  useEffect(() => {
    const sb = getSupabase();
    if (!sb) return;
    const ch = sb
      .channel("xmas-events")
      .on("broadcast", { event: "care" }, ({ payload }) => {
        const p = payload as { kind: "water" | "fertilize"; name: string; treeId: string };
        if (p.treeId !== sceneTreeRef.current) return;
        push(`${p.kind === "water" ? "💧" : "🌱"} ${p.name} ${p.kind === "water" ? "รดน้ำ" : "ใส่ปุ๋ย"}ต้นไม้`);
        setFx((f) => ({ kind: p.kind, nonce: f.nonce + 1 }));
      })
      .subscribe();
    events.current = ch;
    return () => {
      sb.removeChannel(ch);
      events.current = null;
    };
  }, [push]);

  // ---- Christmas Day ambience ----
  useEffect(() => {
    if (phase !== "CHRISTMAS_DAY") return;
    const end = Date.now() + 1800;
    const frame = () => {
      confetti({ particleCount: 4, angle: 60, spread: 60, origin: { x: 0, y: 0.7 } });
      confetti({ particleCount: 4, angle: 120, spread: 60, origin: { x: 1, y: 0.7 } });
      if (Date.now() < end) requestAnimationFrame(frame);
    };
    frame();
  }, [phase]);

  // ---- actions ----
  async function care(kind: "water" | "fertilize") {
    const sb = getSupabase();
    if (!sb || !tree || !userId || busy || !canEdit) return;
    if (!canCare) return push(PRE_EVENT_WATER_HINT);
    setBusy(true);
    const { data, error } = await sb.rpc("care_for_tree", {
      p_tree_id: tree.id,
      p_user_id: userId,
      p_kind: kind,
      p_dev: getTimeOverrideActive(),
    });
    setTimeout(() => setBusy(false), 900);
    if (error) return push(error.message);
    setTree(data as DbTree);
    setFx((f) => ({ kind, nonce: f.nonce + 1 }));
    confetti({
      particleCount: phase === "CHRISTMAS_DAY" ? 90 : 30,
      spread: 70,
      origin: { y: 0.85 },
      colors: kind === "water" ? ["#6fc3ff", "#bfe8ff", "#ffffff"] : ["#b6ff6a", "#ffd166", "#2a9d8f"],
    });
    push(kind === "water" ? "💧 รดน้ำแล้ว!" : "🌱 ใส่ปุ๋ยแล้ว!");
    events.current?.send({
      type: "broadcast",
      event: "care",
      payload: { kind, name: displayName, treeId: tree.id },
    });
  }

  async function handleTreeClick(p: [number, number, number]) {
    const sb = getSupabase();
    if (!sb || !tree || !userId) return;
    if (moving && selected) {
      const { data, error } = await sb
        .from("decorations")
        .update({ pos_x: p[0], pos_y: p[1], pos_z: p[2] })
        .eq("id", selected.id)
        .select()
        .single();
      if (error) return push(error.message);
      upsertDeco(data as DbDeco);
      setMoving(false);
      return push("ย้ายของประดับแล้ว");
    }
    if (!tool || !canEdit) return;
    if (!synced) return push("กำลังเตรียมข้อมูลผู้ใช้ รอสักครู่...");
    const { data, error } = await sb
      .from("decorations")
      .insert({
        tree_id: tree.id,
        user_id: userId,
        item_type: tool.type,
        color: tool.color,
        pos_x: p[0],
        pos_y: p[1],
        pos_z: p[2],
      })
      .select()
      .single();
    if (error) return push(error.message);
    upsertDeco(data as DbDeco);
  }

  // ---- contest vote for the tree on stage ----
  const [votedTrees, setVotedTrees] = useState<Record<string, boolean>>({});
  const stageTreeId = tree?.id;
  const stageIsPersonal = tree?.type === "personal";
  useEffect(() => {
    const sb = getSupabase();
    if (!sb || !userId || !stageTreeId || !stageIsPersonal) return;
    let alive = true;
    sb.from("tree_votes")
      .select("tree_id")
      .eq("tree_id", stageTreeId)
      .eq("user_id", userId)
      .maybeSingle()
      .then(({ data }) => {
        if (alive) setVotedTrees((v) => ({ ...v, [stageTreeId]: !!data }));
      });
    return () => {
      alive = false;
    };
  }, [stageTreeId, stageIsPersonal, userId]);

  async function toggleVote() {
    const sb = getSupabase();
    if (!sb || !tree || !userId || tree.type !== "personal") return;
    if (!synced) return push("กำลังเตรียมข้อมูลผู้ใช้ รอสักครู่...");
    const has = !!votedTrees[tree.id];
    const { error } = has
      ? await sb.from("tree_votes").delete().eq("tree_id", tree.id).eq("user_id", userId)
      : await sb.from("tree_votes").insert({ tree_id: tree.id, user_id: userId });
    if (error) return push(error.message);
    setVotedTrees((v) => ({ ...v, [tree.id]: !has }));
    push(has ? "ยกเลิกโหวตแล้ว" : "❤️ โหวตให้ต้นไม้นี้แล้ว!");
    if (!has) confetti({ particleCount: 40, spread: 60, origin: { y: 0.3 }, colors: ["#ff5d8f", "#ffd166"] });
  }

  async function removeSelected() {
    const sb = getSupabase();
    if (!sb || !selected) return;
    const { error } = await sb.from("decorations").delete().eq("id", selected.id);
    if (error) return push(error.message);
    removeDeco(selected.id);
    setSelectedId(null);
    setMoving(false);
  }

  async function cheerSelected() {
    const sb = getSupabase();
    if (!sb || !selected || cheered.has(selected.id)) return;
    addCheered(selected.id);
    upsertDeco({ ...selected, cheers_count: selected.cheers_count + 1 });
    await sb.rpc("cheer_decoration", { p_id: selected.id });
    confetti({ particleCount: 25, spread: 50, origin: { y: 0.6 }, scalar: 0.8, shapes: ["circle"], colors: ["#ff5d8f", "#ff9ebb"] });
  }

  function goTab(t: Tab) {
    setTab(t);
    setSelectedId(null);
    setMoving(false);
    if (t === "community" || t === "personal") setViewing(null);
  }

  if (!isSupabaseConfigured) {
    return (
      <div className="grid h-dvh place-items-center bg-slate-900 p-6 text-center text-white">
        <div>
          <div className="text-5xl">🔧</div>
          <p className="mt-3 text-lg font-bold">ยังไม่ได้ตั้งค่า Supabase</p>
          <p className="mt-1 text-sm text-white/70">
            ใส่ NEXT_PUBLIC_SUPABASE_URL และ NEXT_PUBLIC_SUPABASE_ANON_KEY แล้ว Redeploy
          </p>
        </div>
      </div>
    );
  }

  const owner = tree?.owner_id ? users[tree.owner_id]?.display_name : null;
  const treeTitle =
    tree?.type === "personal"
      ? tree.owner_id === userId
        ? "ต้นไม้ของฉัน"
        : `ต้นไม้ของ ${owner ?? "..."}`
      : "ต้นไม้รวมขององค์กร";

  return (
    <div className="fixed inset-0 overflow-hidden bg-slate-900 text-white">
      <Scene
        tree={tree}
        decos={decos}
        phase={phase}
        atmosphere={atmosphere}
        lightMode={lightMode}
        preset={preset}
        shakeNonce={shakeNonce}
        fx={fx}
        quality={quality}
        santaNonce={santaNonce}
        onSanta={() => {
          push(PROP_MESSAGES.santa[Math.floor(Math.random() * PROP_MESSAGES.santa.length)]);
          confetti({ particleCount: 60, spread: 80, origin: { y: 0.3 }, colors: ["#ff4d4d", "#ffd23f", "#ffffff"] });
        }}
        fullGrown={tab === "personal" || tree?.type === "personal"}
        placing={placing}
        selectedId={selectedId}
        onTreeClick={handleTreeClick}
        onSelectDeco={(id) => {
          setSelectedId(id);
          if (!id) setMoving(false);
        }}
        onPropMessage={push}
        onOpenWishes={() => goTab("wishes")}
      />

      {/* ---- top bar ---- */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-20 flex flex-col gap-2 p-2.5 pt-[max(0.625rem,env(safe-area-inset-top))] sm:gap-3 sm:p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="glass pointer-events-auto flex min-w-0 items-center gap-2.5 rounded-full py-1.5 pl-2 pr-4 sm:gap-3 sm:py-2 sm:pl-2.5 sm:pr-5">
            <span className="logo-orb">🎄</span>
            <div className="min-w-0 leading-tight">
              <div className="title-gradient truncate text-base font-extrabold tracking-wide sm:text-lg">Christmas Event</div>
              <div className="truncate text-[11px] text-white/80 sm:text-xs">
                <CountdownBadge />
              </div>
            </div>
          </div>
          <button
            onClick={() => setNameOpen(true)}
            className="glass pill pointer-events-auto shrink-0 !py-1.5 !pl-1.5 !pr-2 sm:!pr-4"
            aria-label="แก้ไขชื่อ"
          >
            <span className="avatar">{(displayName ?? "?").slice(0, 1).toUpperCase()}</span>
            <span className="hidden max-w-40 truncate sm:inline">{displayName ?? "ตั้งชื่อ"}</span>
            <Pencil size={14} className="opacity-70" />
          </button>
        </div>

        <nav className="glass pointer-events-auto flex w-fit max-w-full gap-1 overflow-x-auto rounded-full p-1 [scrollbar-width:none]">
          {TABS.map((t) => (
            <button key={t.id} onClick={() => goTab(t.id)} data-active={tab === t.id} className="tab">
              {t.label}
            </button>
          ))}
        </nav>

        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 sm:gap-2">
          <span className="glass chip font-bold">{treeTitle}</span>
          {tree?.type === "community" && (
            <>
              <span className="glass chip">💧 <b className="tabular-nums">{tree.water_count}</b></span>
              <span className="glass chip">🌱 <b className="tabular-nums">{tree.fertilizer_count}</b></span>
            </>
          )}
          {tree?.type === "personal" && (
            <button
              onClick={toggleVote}
              disabled={tree.owner_id === userId}
              title={tree.owner_id === userId ? "โหวตต้นไม้ตัวเองไม่ได้" : undefined}
              className={`btn !px-4 !py-1.5 text-sm ${votedTrees[tree.id] ? "btn-rose" : "btn-gold"} disabled:!opacity-100 disabled:!filter-none disabled:cursor-default`}
            >
              ❤️ {tree.owner_id === userId ? "คะแนนโหวต" : votedTrees[tree.id] ? "โหวตแล้ว" : "โหวตต้นไม้นี้"}
              <b className="tabular-nums">· {tree.votes_count}</b>
            </button>
          )}
          {phase === "CHRISTMAS_DAY" && (
            <span className="merry chip font-extrabold">⭐ Merry Christmas!</span>
          )}
          {tab === "personal" && !personalId && (
            <span className="chip text-white/80">กำลังเตรียมต้นไม้ของคุณ...</span>
          )}
          {viewing && (
            <button onClick={() => setViewing(null)} className="btn btn-gold !px-4 !py-1.5 text-sm">
              กลับต้นไม้รวม ✕
            </button>
          )}
        </div>
      </header>

      {/* ---- panels ---- */}
      {tab === "gallery" && (
        <Gallery
          myId={userId}
          users={users}
          viewingId={viewing}
          onView={setViewing}
          onClose={() => goTab("community")}
          notify={push}
        />
      )}
      {tab === "wishes" && (
        <WishesWall
          myId={userId}
          synced={synced}
          users={users}
          cheered={cheered}
          addCheered={addCheered}
          onClose={() => goTab("community")}
          notify={push}
        />
      )}

      {/* ---- selected ornament card ---- */}
      {selected && (
        <div className={`panel absolute bottom-44 left-2 z-30 w-64 max-w-[calc(100vw-1rem)] p-3 pt-5 sm:bottom-40 sm:left-3`}>
          <div className="flex items-start justify-between">
            <div>
              <div className="text-lg">
                {ornamentInfo(selected.item_type).emoji} {ornamentInfo(selected.item_type).label}
              </div>
              <div className="text-sm text-white/75">
                แขวนโดย {users[selected.user_id]?.display_name ?? "ไม่ระบุชื่อ"}
              </div>
            </div>
            <button onClick={() => { setSelectedId(null); setMoving(false); }} aria-label="ปิด">
              <X size={16} />
            </button>
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <button
              onClick={cheerSelected}
              disabled={cheered.has(selected.id)}
              className="rounded-full bg-rose-500 px-3 py-1 text-sm font-semibold disabled:opacity-60"
            >
              ❤️ {selected.cheers_count}
            </button>
            {selected.user_id === userId && (
              <>
                <button
                  onClick={() => setMoving((m) => !m)}
                  className={`flex items-center gap-1 rounded-full px-3 py-1 text-sm ${moving ? "bg-amber-400 text-slate-900" : "bg-white/15"}`}
                >
                  <Move size={13} /> {moving ? "แตะต้นไม้เพื่อวาง" : "ย้าย"}
                </button>
                <button onClick={removeSelected} className="flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-sm hover:bg-red-500/70">
                  <Trash2 size={13} /> ลบ
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* ---- bottom controls ---- */}
      <footer className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-col items-center gap-2 p-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] sm:gap-3 sm:p-4">
        {canEdit && (
          <>
            {/* phones: collapsed into one tidy button */}
            <button
              onClick={() => setDockOpen((o) => !o)}
              className="glass pill pointer-events-auto sm:!hidden"
              data-active={dockOpen}
            >
              {tool ? (
                <>
                  {ORNAMENTS.find((o) => o.type === tool.type)?.emoji} แตะต้นไม้เพื่อแขวน ·{" "}
                  <span
                    role="button"
                    className="underline"
                    onClick={(e) => {
                      e.stopPropagation();
                      setTool(null);
                    }}
                  >
                    ยกเลิก
                  </span>
                </>
              ) : (
                <>🎁 ของประดับ {dockOpen ? "▾" : "▴"}</>
              )}
            </button>
            <div
              className={`${dockOpen ? "flex" : "hidden"} glass rise-in pointer-events-auto max-w-full items-center gap-3 overflow-x-auto rounded-3xl px-3 pb-2 pt-3 [scrollbar-width:none] sm:flex`}
            >
              <div className="flex gap-1.5">
                {ORNAMENTS.map((o) => (
                  <button
                    key={o.type}
                    title={o.label}
                    data-active={tool?.type === o.type}
                    onClick={() => {
                      setTool((t) => (t?.type === o.type ? null : { type: o.type, color: t?.color ?? ORNAMENT_COLORS[0] }));
                      setDockOpen(false);
                    }}
                    className="dock-item"
                  >
                    <span className="dock-emoji">{o.emoji}</span>
                    {o.label}
                  </button>
                ))}
              </div>
              <div className="hidden h-10 w-px bg-white/20 sm:block" />
              <div className="flex flex-col items-start gap-1">
                <div className="flex gap-1.5">
                  {ORNAMENT_COLORS.map((c) => (
                    <button
                      key={c}
                      aria-label={`สี ${c}`}
                      data-active={tool?.color === c}
                      onClick={() => setTool((t) => ({ type: t?.type ?? "bauble", color: c }))}
                      className="swatch"
                      style={{ background: c }}
                    />
                  ))}
                </div>
                <span className="hidden whitespace-nowrap text-xs text-white/75 sm:block">
                  {tool ? "👆 แตะที่ต้นไม้เพื่อแขวน" : "เลือกของประดับ แล้วแตะที่ต้นไม้"}
                </span>
              </div>
            </div>
          </>
        )}

        <div className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-2 sm:gap-2.5">
          {showCare && (
            <>
              <button
                onClick={() => care("water")}
                disabled={!canEdit || busy}
                title={!canCare ? PRE_EVENT_WATER_HINT : undefined}
                className="btn btn-water"
              >
                <Droplets size={18} /> รดน้ำ
              </button>
              <button
                onClick={() => care("fertilize")}
                disabled={!canEdit || busy}
                title={!canCare ? PRE_EVENT_WATER_HINT : undefined}
                className="btn btn-feed"
              >
                <Sprout size={18} /> ใส่ปุ๋ย
              </button>
            </>
          )}
          <button onClick={() => setShakeNonce((n) => n + 1)} className="btn btn-shake">
            <Waves size={18} /> เขย่า
          </button>
          <button onClick={() => setSantaNonce((n) => n + 1)} className="btn btn-santa">
            🎅 เรียกซานต้า
          </button>
        </div>

        <button
          onClick={() => setMoreOpen((o) => !o)}
          className="glass pill pointer-events-auto sm:!hidden"
          data-active={moreOpen}
        >
          ⚙️ ตั้งค่า / มุมกล้อง {moreOpen ? "▾" : "▴"}
        </button>
        <div
          className={`${moreOpen ? "flex" : "hidden"} glass pointer-events-auto max-w-full flex-wrap items-center justify-center gap-1 rounded-3xl p-1.5 sm:flex sm:rounded-full`}
        >
          <button
            onClick={() => setLightMode((m) => LIGHT_CYCLE[(LIGHT_CYCLE.indexOf(m) + 1) % LIGHT_CYCLE.length])}
            data-active={lightMode !== "off"}
            className="pill"
          >
            <Lightbulb size={15} /> {LIGHT_LABEL[lightMode]}
          </button>
          <span className="hidden h-5 w-px bg-white/20 sm:block" />
          {ATMOS.map((a) => (
            <button key={a.id} onClick={() => setAtmosphere(a.id)} data-active={atmosphere === a.id} className="pill">
              {a.label}
            </button>
          ))}
          <span className="hidden h-5 w-px bg-white/20 sm:block" />
          <Camera size={15} className="ml-1 opacity-70" />
          {PRESET_BTNS.map((b) => (
            <button
              key={b.id}
              onClick={() => setPreset((p) => ({ name: b.id, nonce: p.nonce + 1 }))}
              className="pill !px-2.5"
            >
              {b.label}
            </button>
          ))}
          <span className="hidden h-5 w-px bg-white/20 sm:block" />
          <button
            onClick={() =>
              setQuality((q) => {
                const n = q === "high" ? "low" : "high";
                localStorage.setItem("xmas.quality", n);
                return n;
              })
            }
            title="สลับคุณภาพกราฟิก (เครื่องช้าให้เลือกประหยัด)"
            className="pill"
          >
            ✨ {quality === "high" ? "กราฟิกสูง" : "กราฟิกประหยัด"}
          </button>
        </div>

        {showCare && !canCare && (
          <p className="glass pointer-events-none max-w-full rounded-full px-4 py-1.5 text-center text-xs">
            🔒 {PRE_EVENT_WATER_HINT} — ตอนนี้แต่งต้นไม้และเขียนคำอธิษฐานได้เลย!
          </p>
        )}
      </footer>

      <Toasts items={toasts} />
      <DevPanel onTimeChange={refreshPhase} />

      <NameModal
        key={nameOpen ? "edit" : needsName ? "first" : "closed"}
        open={needsName || nameOpen}
        initial={displayName ?? ""}
        dismissible={!needsName}
        onSave={async (n) => {
          await saveName(n);
          setNameOpen(false);
        }}
        onClose={() => setNameOpen(false)}
      />
    </div>
  );
}
