/**
 * Central event-time utility.
 *
 * All phase checks are evaluated against absolute instants expressed in
 * Thailand time (Asia/Bangkok, UTC+7, no DST), so the result is identical
 * regardless of the client's device timezone.
 */

export const EVENT_TIMEZONE = "Asia/Bangkok" as const;

/** Dec 1, 2026 00:00 (UTC+7) — watering / fertilizing opens. */
export const EVENT_START = new Date("2026-12-01T00:00:00+07:00");
/** Dec 25, 2026 00:00 (UTC+7) — Christmas finale, trees auto-max. */
export const CHRISTMAS_START = new Date("2026-12-25T00:00:00+07:00");

/** Dec 24, 2026 00:00 (UTC+7) — every tree is fully grown from here, leaving a day to decorate. */
export const FULL_GROWTH_START = new Date("2026-12-24T00:00:00+07:00");

export type EventPhase = "PRE_EVENT" | "GROWING_PHASE" | "CHRISTMAS_DAY";

/** Effort (water = 1, fertilizer = 1.5) needed for the tree to reach full size on its own. */
export const ACTIONS_FOR_FULL = 5000; // 50 effort points = 1% of growth
export const POINTS_PER_PERCENT = 50;
/** today's combined care must pass this before the tree visibly advances right away */
export const DAILY_UNLOCK = 150;

/** Thailand calendar date (yyyy-mm-dd) */
export function bkkDate(now?: Date | number): string {
  return new Date(nowMs(now) + 7 * 3600e3).toISOString().slice(0, 10);
}

interface CareTree {
  water_count: number;
  fertilizer_count: number;
  day_key?: string | null;
  day_effort?: number | null;
}

/**
 * Effort that counts toward growth right now. Care given today is held back until the day's
 * total reaches DAILY_UNLOCK (then it all counts immediately); otherwise it counts from tomorrow.
 */
export function visibleEffort(t: CareTree, now?: Date | number): number {
  const total = Math.max(0, t.water_count) + Math.max(0, t.fertilizer_count) * 1.5;
  const today = t.day_key === bkkDate(now) ? Math.max(0, t.day_effort ?? 0) : 0;
  return today >= DAILY_UNLOCK ? total : Math.max(0, total - today);
}

/** growth progress as a whole percent 0..100 */
export function getProgressPct(t: CareTree, now?: Date | number): number {
  if (nowMs(now) >= FULL_GROWTH_START.getTime()) return 100;
  return Math.min(100, Math.floor(visibleEffort(t, now) / POINTS_PER_PERCENT));
}

/** effort care given today (for the "today" progress hint) */
export function todayEffort(t: CareTree, now?: Date | number): number {
  return t.day_key === bkkDate(now) ? Math.max(0, t.day_effort ?? 0) : 0;
}

export const PRE_EVENT_WATER_HINT = "เริ่มรดน้ำได้วันที่ 1 ธ.ค. 2569";

const toMs = (d: Date | number) => (typeof d === "number" ? d : d.getTime());
let runtimeOffset: number | null = null;

/** Dev mode: pretend "now" is the given instant (the clock keeps ticking). null = real time. */
export function setTimeOverride(target: Date | number | null): void {
  runtimeOffset =
    target === null ? null : toMs(target) - Date.now();
}
export const getTimeOverrideActive = () => runtimeOffset !== null;

/**
 * Optional dev/testing override, e.g. NEXT_PUBLIC_EVENT_NOW="2026-12-25T08:00:00+07:00".
 * The env var is ignored in production builds; use Dev mode (setTimeOverride) there.
 */
function devOverride(): number | null {
  if (runtimeOffset !== null) return Date.now() + runtimeOffset;
  if (process.env.NODE_ENV === "production") return null;
  const raw = process.env.NEXT_PUBLIC_EVENT_NOW;
  if (!raw) return null;
  const t = new Date(raw).getTime();
  return Number.isNaN(t) ? null : t;
}

/** Current epoch ms (honours overrides). */
export function nowMs(now?: Date | number): number {
  if (now !== undefined) return typeof now === "number" ? now : now.getTime();
  return devOverride() ?? Date.now();
}

export function getEventPhase(now?: Date | number): EventPhase {
  const t = nowMs(now);
  if (t < EVENT_START.getTime()) return "PRE_EVENT";
  if (t < CHRISTMAS_START.getTime()) return "GROWING_PHASE";
  return "CHRISTMAS_DAY";
}

/** Watering & fertilizing are allowed from Dec 1 onward (incl. Christmas Day). */
export function canWaterOrFertilize(now?: Date | number): boolean {
  return getEventPhase(now) !== "PRE_EVENT";
}

/** Naming, exploring, decorating and wishes are always available. */
export function canDecorate(): boolean {
  return true;
}

/**
 * Visual growth 0..1 for a tree.
 * - From Dec 24: always 1 (auto-max, regardless of counters).
 * - Before that: grows with water + fertilizer and reaches 100% once enough care is given.
 *   Fertilizer counts a bit more than water.
 */
export function getGrowth(t: CareTree, now?: Date | number): number {
  if (nowMs(now) >= FULL_GROWTH_START.getTime()) return 1;
  const effort = visibleEffort(t, now);
  const raw = Math.min(1, effort / ACTIONS_FOR_FULL);
  // Small seedling baseline (0.12) so the tree is never invisible.
  // Enough care can make the tree full-grown before Dec 24; otherwise Dec 24 does it.
  return 0.12 + raw * (1 - 0.12);
}

/** Number of foliage tiers (3..7) for a growth value. */
export function getFoliageTiers(growth: number): number {
  return Math.max(3, Math.min(7, 3 + Math.floor(growth * 4.99)));
}

export interface Countdown {
  totalMs: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

export function getCountdown(target: Date, now?: Date | number): Countdown {
  const totalMs = Math.max(0, target.getTime() - nowMs(now));
  const s = Math.floor(totalMs / 1000);
  return {
    totalMs,
    days: Math.floor(s / 86400),
    hours: Math.floor((s % 86400) / 3600),
    minutes: Math.floor((s % 3600) / 60),
    seconds: s % 60,
  };
}

/** The next milestone to count down to, or null once Christmas has begun. */
export function getNextMilestone(
  now?: Date | number,
): { label: string; target: Date } | null {
  const phase = getEventPhase(now);
  if (phase === "PRE_EVENT")
    return { label: "เริ่มรดน้ำ 1 ธ.ค. 2569", target: EVENT_START };
  if (phase === "GROWING_PHASE")
    return { label: "วันคริสต์มาส 25 ธ.ค. 2569", target: CHRISTMAS_START };
  return null;
}

/** Format an instant in Thailand time, independent of device timezone. */
export function formatBangkok(
  date: Date | number,
  opts: Intl.DateTimeFormatOptions = {
    dateStyle: "medium",
    timeStyle: "short",
  },
): string {
  return new Intl.DateTimeFormat("th-TH", {
    timeZone: EVENT_TIMEZONE,
    ...opts,
  }).format(date);
}
