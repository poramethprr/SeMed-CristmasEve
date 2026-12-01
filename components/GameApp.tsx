"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import confetti from "canvas-confetti";
import {
  Droplets,
  Gift,
  Maximize,
  Pencil,
  RotateCcw,
  Sprout,
  TreePine,
  Waves,
  type LucideIcon,
} from "lucide-react";
import Scene from "./scene/Scene";
import type { Quality } from "./scene/Effects";
import DevPanel from "./DevPanel";
import { IntroSplash } from "./IntroSplash";
import { CountdownBadge, Gallery, NameModal, Toasts, WishesWall } from "./Panels";
import { useUserSession } from "@/hooks/useUserSession";
import {
  useCheered,
  useCommunityTreeId,
  usePersonalTreeId,
  useTreeData,
  useUsers,
  useWishStockings,
} from "@/hooks/useData";
import { getSupabase, isSupabaseConfigured } from "@/lib/supabase";
import {
  PRE_EVENT_WATER_HINT,
  canWaterOrFertilize,
  getEventPhase,
  getTimeOverrideActive,
  type EventPhase,
} from "@/lib/eventTime";
import { ORNAMENTS, ORNAMENT_COLORS, TOPPERS, PROP_MESSAGES, ornamentInfo, packOrn } from "@/lib/items";
import { OrnamentIcon } from "./OrnamentIcons";
import { OrnamentEditor } from "./OrnamentEditor";
import { AtmosphereThumb, FinishThumb, GarlandThumb, LightThumb, SizeThumb } from "./Thumbs";
import type {
  Atmosphere,
  CameraPresetName,
  DbDeco,
  DbTree,
  Fx,
  GarlandMode,
  ItemType,
  LightMode,
  OrnFinish,
  OrnSize,
  Tool,
  TopperType,
} from "@/lib/types";

type Tab = "community" | "personal" | "gallery" | "wishes";

const TABS: { id: Tab; label: string }[] = [
  { id: "community", label: "🌲 ต้นไม้รวม" },
  { id: "personal", label: "🎄 ต้นไม้ของฉัน" },
  { id: "gallery", label: "🏆 ประกวด" },
  { id: "wishes", label: "🧦 คำอธิษฐาน" },
];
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
const PRESET_BTNS: { id: CameraPresetName; label: string; Icon: LucideIcon }[] = [
  { id: "overview", label: "ภาพรวม", Icon: Maximize },
  { id: "tree", label: "ใกล้ต้นไม้", Icon: TreePine },
  { id: "wishes", label: "ถุงเท้า", Icon: Gift },
  { id: "reset", label: "รีเซ็ต", Icon: RotateCcw },
];
const LIGHT_CYCLE_ORDER: LightMode[] = ["warm", "blink", "rainbow", "off"];
const GARLAND_OPTIONS: { id: GarlandMode; label: string }[] = [
  { id: "off", label: "ไม่มี" },
  { id: "gold", label: "ทอง" },
  { id: "silver", label: "เงิน" },
  { id: "red", label: "แดง" },
];

const bkkToday = () => new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 10);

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
  const mantelWishes = useWishStockings(8);

  const [tab, setTab] = useState<Tab>("community");
  const [viewing, setViewing] = useState<string | null>(null);
  const [nameOpen, setNameOpen] = useState(false);
  const [atmosphere, setAtmosphere] = useState<Atmosphere>("aurora");
  const [lightMode, setLightMode] = useState<LightMode>("warm");
  const [preset, setPreset] = useState<{ name: CameraPresetName; nonce: number }>({
    name: "overview",
    nonce: 0,
  });
  const [quality, setQuality] = useState<Quality>(() => {
    // client-only component, so storage / navigator are available here
    const saved = localStorage.getItem("xmas.quality2");
    if (saved === "high" || saved === "mid" || saved === "low") return saved;
    const weak = /Android|iPhone|iPad/i.test(navigator.userAgent) || (navigator.hardwareConcurrency ?? 8) <= 4;
    return weak ? "low" : "mid";
  });
  const [shakeNonce, setShakeNonce] = useState(0);
  const [santaNonce, setSantaNonce] = useState(0);
  const [dockOpen, setDockOpen] = useState(false);
  const [dockHidden, setDockHidden] = useState(false);
  const presenting = false; // presentation now lives in its own tab (/present)
  const [moreOpen, setMoreOpen] = useState(false);
  const [fx, setFx] = useState<Fx>({ kind: "water", nonce: 0 });
  const [toolType, setToolType] = useState<ItemType | null>(null);
  const [opts, setOpts] = useState<{ color: string; size: OrnSize; finish: OrnFinish }>({
    color: ORNAMENT_COLORS[0],
    size: "m",
    finish: "g",
  });
  const tool: Tool | null = toolType ? { type: toolType, ...opts } : null;
  const [garland, setGarland] = useState<GarlandMode>("off");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [moving, setMoving] = useState(false);
  const [busy, setBusy] = useState(false);
  const [careDone, setCareDone] = useState<{ water?: string; fertilize?: string }>({});
  const [todayKey, setTodayKey] = useState(bkkToday);
  useEffect(() => {
    const i = setInterval(() => setTodayKey(bkkToday()), 60000);
    return () => clearInterval(i);
  }, []);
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
  const { tree, decos, setTree, upsertDeco, removeDeco, lock } = useTreeData(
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

  // ---- editing placed ornaments (drag / sliders / colour) ----
  const decosRef = useRef(decos);
  useEffect(() => {
    decosRef.current = decos;
  });
  const pending = useRef<Record<string, Partial<DbDeco>>>({});
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  const patchDeco = useCallback(
    (id: string, patch: Partial<DbDeco>, delay = 350) => {
      const cur = decosRef.current.find((x) => x.id === id);
      if (!cur) return;
      pending.current[id] = { ...pending.current[id], ...patch };
      lock(id, 1500);
      upsertDeco({ ...cur, ...pending.current[id] });
      clearTimeout(timers.current[id]);
      timers.current[id] = setTimeout(async () => {
        const body = pending.current[id];
        delete pending.current[id];
        const sb = getSupabase();
        if (!sb || !body) return;
        const { error } = await sb.from("decorations").update(body).eq("id", id);
        if (error) push(error.message);
      }, delay);
    },
    [lock, upsertDeco, push],
  );
  const canDragDeco = useCallback(
    (id: string) => {
      const x = decosRef.current.find((d) => d.id === id);
      return !!x && !!userId && x.user_id === userId && canEdit;
    },
    [userId, canEdit],
  );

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

  // once per kind per person per day (Thailand time); Dev mode is exempt
  const bkkDay = (iso?: string | null) => (iso ? new Date(new Date(iso).getTime() + 7 * 3600e3).toISOString().slice(0, 10) : "");
  const me = userId ? users[userId] : undefined;
  const devOn = getTimeOverrideActive();
  const wateredToday = !devOn && (bkkDay(me?.last_watered_at) === todayKey || careDone.water === todayKey);
  const fedToday = !devOn && (bkkDay(me?.last_fertilized_at) === todayKey || careDone.fertilize === todayKey);

  // ---- actions ----
  async function care(kind: "water" | "fertilize") {
    const sb = getSupabase();
    if (!sb || !tree || !userId || busy || !canEdit) return;
    if (!canCare) return push(PRE_EVENT_WATER_HINT);
    if (kind === "water" ? wateredToday : fedToday) return push(kind === "water" ? "วันนี้คุณรดน้ำไปแล้ว พรุ่งนี้มารดน้ำใหม่นะ 💧" : "วันนี้คุณใส่ปุ๋ยไปแล้ว พรุ่งนี้มาใส่ใหม่นะ 🌱");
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
    setCareDone((c) => ({ ...c, [kind]: todayKey }));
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
        color: packOrn(tool.color, tool.size, tool.finish),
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

  async function duplicateSelected() {
    const sb = getSupabase();
    if (!sb || !selected || !tree || !userId) return;
    const { data, error } = await sb
      .from("decorations")
      .insert({
        tree_id: tree.id,
        user_id: userId,
        item_type: selected.item_type,
        color: selected.color,
        pos_x: selected.pos_x * 1.0,
        pos_y: selected.pos_y - 0.18,
        pos_z: selected.pos_z * 1.0,
      })
      .select()
      .single();
    if (error) return push(error.message);
    upsertDeco(data as DbDeco);
    setSelectedId((data as DbDeco).id);
    push("ทำสำเนาแล้ว — ลากไปวางที่ใหม่ได้เลย");
  }

  async function cheerSelected() {
    const sb = getSupabase();
    if (!sb || !selected || cheered.has(selected.id)) return;
    addCheered(selected.id);
    upsertDeco({ ...selected, cheers_count: selected.cheers_count + 1 });
    await sb.rpc("cheer_decoration", { p_id: selected.id });
    confetti({ particleCount: 25, spread: 50, origin: { y: 0.6 }, scalar: 0.8, shapes: ["circle"], colors: ["#ff5d8f", "#ff9ebb"] });
  }

  async function clearAllDecos() {
    const sb = getSupabase();
    if (!sb || !tree || tree.type !== "personal" || tree.owner_id !== userId) return;
    if (decos.length === 0) return push("ต้นไม้ของคุณยังไม่มีของแต่ง");
    if (!window.confirm(`ลบของแต่งทั้งหมด ${decos.length} ชิ้นบนต้นไม้ของคุณ? ย้อนกลับไม่ได้`)) return;
    const ids = decos.map((d) => d.id);
    const { error } = await sb.from("decorations").delete().eq("tree_id", tree.id);
    if (error) return push(error.message);
    ids.forEach(removeDeco);
    setSelectedId(null);
    setMoving(false);
    push("ลบของแต่งทั้งหมดแล้ว 🧹");
  }

  async function chooseTopper(t: TopperType) {
    const sb = getSupabase();
    if (!sb || !tree || tree.type !== "personal" || tree.owner_id !== userId) return;
    const before = tree;
    setTree({ ...tree, topper: t });
    const { error } = await sb.from("trees").update({ topper: t }).eq("id", tree.id);
    if (error) {
      setTree(before);
      push(/topper|column|schema/i.test(error.message) ? "ยังไม่ได้เปิดฟีเจอร์ยอดต้นไม้ — รัน supabase/schema.sql ใหม่" : error.message);
    }
  }

  function shakeTree() {
    setShakeNonce((n) => n + 1);
    const sb = getSupabase();
    if (!sb || !tree || tree.type !== "community") return;
    setTree({ ...tree, shake_count: (tree.shake_count ?? 0) + 1 });
    void sb.rpc("shake_tree", { p_tree_id: tree.id }); // counts for the presentation screen
  }

  function startPresenting() {
    window.open("/present", "xmas-present", "noopener");
  }

  function goTab(t: Tab) {
    setTab(t);
    setSelectedId(null);
    setMoving(false);
    if (t === "community" || t === "personal") setViewing(null);
  }

  // The 3D scene gets callbacks whose identity never changes (they always call the latest
  // version), so unrelated React updates don't re-render / reconfigure the whole canvas.
  const latest = useRef({ handleTreeClick, canDragDeco, patchDeco, goTab, push });
  useEffect(() => {
    latest.current = { handleTreeClick, canDragDeco, patchDeco, goTab, push };
  });
  const sceneCb = useMemo(
    () => ({
      onSanta: () => {
        latest.current.push(PROP_MESSAGES.santa[Math.floor(Math.random() * PROP_MESSAGES.santa.length)]);
        confetti({ particleCount: 60, spread: 80, origin: { y: 0.3 }, colors: ["#ff4d4d", "#ffd23f", "#ffffff"] });
      },
      onTreeClick: (p: [number, number, number]) => void latest.current.handleTreeClick(p),
      canDragDeco: (id: string) => latest.current.canDragDeco(id),
      onDragMove: (id: string, p: [number, number, number]) =>
        latest.current.patchDeco(id, { pos_x: p[0], pos_y: p[1], pos_z: p[2] }, 140),
      onSelectDeco: (id: string | null) => {
        setSelectedId(id);
        if (!id) setMoving(false);
      },
      onOpenWishes: () => latest.current.goTab("wishes"),
    }),
    [],
  );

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
        topper={tree?.type === "personal" ? tree.topper ?? "star" : "star"}
        phase={phase}
        atmosphere={atmosphere}
        lightMode={lightMode}
        garland={garland}
        preset={preset}
        shakeNonce={shakeNonce}
        fx={fx}
        quality={quality}
        santaNonce={santaNonce}
        onSanta={sceneCb.onSanta}
        fullGrown={tab === "personal" || tree?.type === "personal"}
        placing={placing}
        selectedId={selectedId}
        onTreeClick={sceneCb.onTreeClick}
        canDragDeco={sceneCb.canDragDeco}
        onDragMove={sceneCb.onDragMove}
        onSelectDeco={sceneCb.onSelectDeco}
        onPropMessage={push}
        onOpenWishes={sceneCb.onOpenWishes}
        wishes={mantelWishes}
      />

      {!presenting && (
        <>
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
          <div className="pointer-events-auto flex items-center gap-1.5">
          <button onClick={startPresenting} className="glass pill !py-1.5" title="เปิดหน้านำเสนอในแท็บใหม่ (มุมกล้องอัตโนมัติ)">
            📺 <span className="hidden sm:inline">นำเสนอ</span>
          </button>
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
              <span className="glass chip">🌊 <b className="tabular-nums">{tree.shake_count ?? 0}</b></span>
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

      {/* ---- selected ornament card / editor ---- */}
      {selected && (
        <OrnamentEditor
          deco={selected}
          mine={selected.user_id === userId && canEdit}
          users={users}
          cheered={cheered.has(selected.id)}
          moving={moving}
          onClose={() => {
            setSelectedId(null);
            setMoving(false);
          }}
          onCheer={cheerSelected}
          onDuplicate={duplicateSelected}
          onToggleMove={() => setMoving((m) => !m)}
          onRemove={removeSelected}
          onPatch={(patch) => patchDeco(selected.id, patch)}
        />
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
                  <OrnamentIcon k={tool.type} color={tool.color} size={22} /> แตะต้นไม้เพื่อแขวน ·{" "}
                  <span
                    role="button"
                    className="underline"
                    onClick={(e) => {
                      e.stopPropagation();
                      setToolType(null);
                    }}
                  >
                    ยกเลิก
                  </span>
                </>
              ) : (
                <>🎁 ของประดับ {dockOpen ? "▾" : "▴"}</>
              )}
            </button>
            <button onClick={() => setDockHidden((h) => !h)} className="glass pill pointer-events-auto max-sm:!hidden" data-active={!dockHidden}>
              🎁 {dockHidden ? "แสดงแถบแต่งต้นไม้ ▴" : "ซ่อนแถบแต่งต้นไม้ ▾"}
            </button>
            <div
              className={`${dockOpen ? "flex" : "hidden"} glass rise-in pointer-events-auto max-w-full flex-col gap-2 rounded-3xl p-2.5 ${dockHidden ? "sm:!hidden" : "sm:flex"}`}
            >
              <div className="flex gap-1.5 overflow-x-auto pb-1 pt-1 [scrollbar-width:thin]">
                {ORNAMENTS.map((o) => (
                  <button
                    key={o.type}
                    title={o.label}
                    data-active={toolType === o.type}
                    onClick={() => {
                      setToolType((t) => (t === o.type ? null : o.type));
                      setDockOpen(false);
                    }}
                    className="dock-item"
                  >
                    <OrnamentIcon k={o.type} color={opts.color} size={42} className="dock-emoji" />
                    {o.label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 px-1 sm:justify-start">
                <div className="flex items-center gap-1.5">
                  {ORNAMENT_COLORS.map((c) => (
                    <button
                      key={c}
                      aria-label={`สี ${c}`}
                      data-active={opts.color === c}
                      onClick={() => setOpts((o) => ({ ...o, color: c }))}
                      className="swatch"
                      style={{ background: c }}
                    />
                  ))}
                  <label
                    className="swatch relative cursor-pointer overflow-hidden"
                    style={{ background: "conic-gradient(#f43f5e,#f59e0b,#84cc16,#06b6d4,#8b5cf6,#f43f5e)" }}
                    title="เลือกสีเอง"
                  >
                    <input
                      type="color"
                      value={/^#[0-9a-f]{6}$/i.test(opts.color) ? opts.color : "#e63946"}
                      onChange={(e) => setOpts((o) => ({ ...o, color: e.target.value }))}
                      className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                    />
                  </label>
                </div>
                <div className="flex items-center gap-1">
                  {(["s", "m", "l"] as const).map((s) => (
                    <button key={s} data-active={opts.size === s} onClick={() => setOpts((o) => ({ ...o, size: s }))} className="thumb !p-0.5" title={`ขนาด ${s}`}>
                      <SizeThumb size={s} color={opts.color} />
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1">
                  {(["g", "m", "t"] as const).map((f) => (
                    <button
                      key={f}
                      data-active={opts.finish === f}
                      onClick={() => setOpts((o) => ({ ...o, finish: f }))}
                      className="thumb !p-0.5"
                      title={{ g: "เงา", m: "ด้าน", t: "กลิตเตอร์" }[f]}
                    >
                      <FinishThumb finish={f} color={opts.color} />
                    </button>
                  ))}
                </div>
                <span className="hidden whitespace-nowrap text-xs text-white/70 lg:block">
                  {tool ? "👆 แตะที่ต้นไม้เพื่อแขวน" : "เลือกของประดับ แล้วแตะที่ต้นไม้"}
                </span>
              </div>
              {tree?.type === "personal" && tree.owner_id === userId && (
                <div className="flex items-center gap-1.5 overflow-x-auto px-1 pb-0.5">
                  <span className="shrink-0 text-xs font-bold text-amber-200">👑 ยอดต้นไม้</span>
                  {TOPPERS.map((tp) => (
                    <button key={tp.type} onClick={() => chooseTopper(tp.type)} data-active={(tree.topper ?? "star") === tp.type} className="thumb !h-auto !w-auto shrink-0 !flex-row !gap-1 !px-2 !py-1" title={tp.label}>
                      <span className="text-xl leading-none">{tp.emoji}</span>
                      <span>{tp.label}</span>
                    </button>
                  ))}
                  <button onClick={clearAllDecos} className="pill ml-auto shrink-0 bg-white/10 !py-1.5 hover:!bg-red-500/70" title="ลบของแต่งทั้งหมดบนต้นไม้ของฉัน">
                    🗑 ลบของแต่งทั้งหมด
                  </button>
                </div>
              )}
            </div>
          </>
        )}

        <div className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-2 sm:gap-2.5">
          {showCare && (
            <>
              <button
                onClick={() => care("water")}
                disabled={!canEdit || busy || wateredToday}
                title={!canCare ? PRE_EVENT_WATER_HINT : wateredToday ? "วันนี้รดน้ำแล้ว พรุ่งนี้มาใหม่นะ" : undefined}
                className="btn btn-water"
              >
                <Droplets size={18} /> {wateredToday ? "รดน้ำแล้ววันนี้ ✓" : "รดน้ำ"}
              </button>
              <button
                onClick={() => care("fertilize")}
                disabled={!canEdit || busy || fedToday}
                title={!canCare ? PRE_EVENT_WATER_HINT : fedToday ? "วันนี้ใส่ปุ๋ยแล้ว พรุ่งนี้มาใหม่นะ" : undefined}
                className="btn btn-feed"
              >
                <Sprout size={18} /> {fedToday ? "ใส่ปุ๋ยแล้ววันนี้ ✓" : "ใส่ปุ๋ย"}
              </button>
            </>
          )}
          <button onClick={shakeTree} className="btn btn-shake">
            <Waves size={18} /> เขย่า
          </button>
          <button onClick={() => setSantaNonce((n) => n + 1)} className="btn btn-santa">
            🎅 เรียกซานต้า
          </button>
        </div>

        <button
          onClick={() => setMoreOpen((o) => !o)}
          className="glass pill pointer-events-auto"
          data-active={moreOpen}
        >
          ⚙️ ตั้งค่า / มุมกล้อง {moreOpen ? "▾" : "▴"}
        </button>
        <div
          className={`${moreOpen ? "flex" : "hidden"} glass pointer-events-auto max-h-[46dvh] max-w-full flex-wrap items-start justify-center gap-x-4 gap-y-2 overflow-y-auto rounded-3xl p-2.5`}
        >
          <div>
            <div className="mb-1 text-center text-[10px] font-bold uppercase tracking-wide text-white/55">ท้องฟ้า</div>
            <div className="flex gap-1">
              {ATMOS.map((a) => (
                <button key={a.id} onClick={() => setAtmosphere(a.id)} data-active={atmosphere === a.id} className="thumb !p-1" title={a.label}>
                  <AtmosphereThumb id={a.id} />
                  <span>{a.label.replace(/^\S+\s/, "")}</span>
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="mb-1 text-center text-[10px] font-bold uppercase tracking-wide text-white/55">ไฟประดับ</div>
            <div className="flex gap-1">
              {LIGHT_CYCLE_ORDER.map((m) => (
                <button key={m} onClick={() => setLightMode(m)} data-active={lightMode === m} className="thumb !p-1" title={LIGHT_LABEL[m]}>
                  <LightThumb mode={m} />
                  <span>{LIGHT_LABEL[m]}</span>
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="mb-1 text-center text-[10px] font-bold uppercase tracking-wide text-white/55">สายระย้า</div>
            <div className="flex gap-1">
              {GARLAND_OPTIONS.map((g) => (
                <button key={g.id} onClick={() => setGarland(g.id)} data-active={garland === g.id} className="thumb !p-1" title={g.label}>
                  <GarlandThumb mode={g.id} />
                  <span>{g.label}</span>
                </button>
              ))}
            </div>
          </div>
          <div>
            <div className="mb-1 text-center text-[10px] font-bold uppercase tracking-wide text-white/55">มุมกล้อง</div>
            <div className="flex gap-1">
              {PRESET_BTNS.map((b) => (
                <button
                  key={b.id}
                  onClick={() => setPreset((p) => ({ name: b.id, nonce: p.nonce + 1 }))}
                  className="thumb !h-[3.7rem] !w-14"
                  title={b.label}
                >
                  <b.Icon size={20} />
                  <span>{b.label}</span>
                </button>
              ))}
            </div>
          </div>
          <button
            onClick={() =>
              setQuality((q) => {
                const n = q === "low" ? "mid" : q === "mid" ? "high" : "low";
                localStorage.setItem("xmas.quality2", n);
                return n;
              })
            }
            title="สลับคุณภาพกราฟิก (เครื่องช้าให้เลือกประหยัด)"
            className="pill self-center bg-white/10"
          >
            ✨ {{ high: "กราฟิกสูง (คมชัด)", mid: "กราฟิกกลาง", low: "กราฟิกประหยัด" }[quality]}
          </button>
        </div>

        {showCare && !canCare && (
          <p className="glass pointer-events-none max-w-full rounded-full px-4 py-1.5 text-center text-xs">
            🔒 {PRE_EVENT_WATER_HINT} — ตอนนี้แต่งต้นไม้และเขียนคำอธิษฐานได้เลย!
          </p>
        )}
      </footer>

        </>
      )}

      <Toasts items={toasts} />
      <IntroSplash />
      {!presenting && <DevPanel onTimeChange={refreshPhase} />}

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
