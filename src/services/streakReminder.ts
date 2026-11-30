// 0.60.0 opt-in Drawing Streak reminder (Android only). One LOCAL notification a day at most - nothing leaves the
// phone, no server, no push token.
//
// Why: the 30 Nov 2026 audit found streak continuation (day 1 -> 2: 13%) no better than the plain next-day return
// (14%) - the streak does not bring players back by itself. A reminder is the one lever aimed at that.
//
// Rules:
//   - Remote switch `retention.reminders` (absent = OFF). OFF = never offered, and anything scheduled is cancelled at
//     the next config answer. The player's own choice is kept, so switching back ON resumes for those who said yes.
//   - Offered ONCE, after the player's first completed streak day, as an in-app card ("Remind me" / "No thanks").
//     Only "Remind me" asks Android for the notification permission (Android 13+ shows its own prompt).
//   - The choice can be changed any time in Settings. Android's own notification settings always win.
//   - Schedule: one reminder for TOMORROW, at about the hour today's streak day was completed (clamped 10:00-20:00),
//     re-planned each time a day counts - so a player who already played today is never reminded today.
//     Inexact alarm (no exact-alarm permission): it may arrive a few minutes late, which is fine for this.
//
// Analytics (exact, once per player each, via progression_milestone - no new event): reminder_on (permission granted,
// first reminder scheduled), reminder_declined ("No thanks"), reminder_denied (Android refused the permission).

import { Capacitor } from "@capacitor/core";
import { isReminderSwitchOn, hasRetentionAnswer, onRetentionConfigAnswer } from "./ads/retentionConfig";
import { onReminderChoice } from "./economyAnalytics";

const PREF_KEY = "cydi.streakReminder.v1";
let platformOverride: string | null = null;
const platform = (): string => platformOverride ?? Capacitor.getPlatform();
/** The single notification id this feature ever uses (re-scheduling replaces it). */
export const STREAK_REMINDER_ID = 59001;
const CHANNEL_ID = "streak-reminder";
export const REMINDER_EARLIEST_HOUR = 10;
export const REMINDER_LATEST_HOUR = 20;

export type ReminderChoice = "on" | "off" | null;
type ReminderPrefs = { choice: ReminderChoice; offered: boolean; hour: number };

const DEFAULT_PREFS: ReminderPrefs = { choice: null, offered: false, hour: 19 };

export function loadReminderPrefs(): ReminderPrefs {
  try {
    const raw = localStorage.getItem(PREF_KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    const v = JSON.parse(raw) as Partial<ReminderPrefs>;
    const choice = v.choice === "on" || v.choice === "off" ? v.choice : null;
    const hour = typeof v.hour === "number" && Number.isInteger(v.hour) ? clampHour(v.hour) : DEFAULT_PREFS.hour;
    return { choice, offered: v.offered === true || choice !== null, hour };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

function savePrefs(p: ReminderPrefs): void {
  try {
    localStorage.setItem(PREF_KEY, JSON.stringify(p));
  } catch {
    /* in-memory only: the worst case is the card being offered again */
  }
}

export function clampHour(hour: number): number {
  return Math.min(REMINDER_LATEST_HOUR, Math.max(REMINDER_EARLIEST_HOUR, Math.floor(hour)));
}

/** When tomorrow's reminder goes off: tomorrow's local date at `hour`:00 (DST-safe - built from calendar fields). */
export function nextReminderAt(now: number, hour: number): Date {
  const d = new Date(now);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, clampHour(hour), 0, 0, 0);
}

/** The reminder's text: short, no pressure, no personal data. */
export function reminderBody(currentStreak: number): { title: string; body: string } {
  return currentStreak >= 2
    ? { title: `🔥 ${currentStreak}-day drawing streak`, body: "5 drawings today keep it going - any mode counts." }
    : { title: "🔥 Keep your drawing streak", body: "5 drawings today make it Day 2 - any mode counts." };
}

/** Is the feature available on this device at all (Android app + remote switch ON)? */
export function isReminderAvailable(): boolean {
  return platform() === "android" && isReminderSwitchOn();
}

/** Has the player switched reminders on (and is the feature available)? Read by the D1/D7 milestones. */
export function isStreakReminderOn(): boolean {
  return isReminderAvailable() && loadReminderPrefs().choice === "on";
}

/** Should the one-time opt-in card be shown now? Only after a completed streak day, only once, only when available. */
export function shouldOfferReminder(): boolean {
  if (!isReminderAvailable()) return false;
  const p = loadReminderPrefs();
  return p.choice === null && !p.offered;
}

type LocalNotificationsApi = (typeof import("@capacitor/local-notifications"))["LocalNotifications"];
// The plugin object is a Capacitor PROXY that answers every property - including `then`. Resolving a Promise with it
// (or returning it from an async function) makes JavaScript call `LocalNotifications.then()`, which Android rejects
// ("not implemented on android"): found on the Mi 8 in the 0.60.0 device gate. So it only ever travels inside a
// plain holder object and is unwrapped where it is used.
type PluginHolder = { api: LocalNotificationsApi } | null;
let pluginPromise: Promise<PluginHolder> | null = null;
let testPlugin: LocalNotificationsApi | null | undefined;

function pluginHolder(): Promise<PluginHolder> {
  if (testPlugin !== undefined) return Promise.resolve(testPlugin === null ? null : { api: testPlugin });
  if (platform() !== "android") return Promise.resolve(null);
  pluginPromise ??= import("@capacitor/local-notifications").then((m): PluginHolder => ({ api: m.LocalNotifications })).catch(() => null);
  return pluginPromise;
}

let channelReady = false;
async function ensureChannel(api: LocalNotificationsApi): Promise<void> {
  if (channelReady) return;
  try {
    await api.createChannel({ id: CHANNEL_ID, name: "Drawing streak reminder", description: "One reminder a day while your streak is waiting", importance: 3 });
  } catch {
    /* older Android: no channels */
  }
  channelReady = true;
}

async function cancelScheduled(api: LocalNotificationsApi): Promise<void> {
  try {
    await api.cancel({ notifications: [{ id: STREAK_REMINDER_ID }] });
  } catch {
    /* nothing scheduled */
  }
}

/** Plans tomorrow's reminder (replacing any other). Never throws. Returns whether one is now scheduled. */
async function scheduleTomorrow(api: LocalNotificationsApi, now: number, currentStreak: number): Promise<boolean> {
  try {
    const perm = await api.checkPermissions();
    if (perm.display !== "granted") return false;
    await ensureChannel(api);
    await cancelScheduled(api);
    const { title, body } = reminderBody(currentStreak);
    await api.schedule({
      notifications: [
        {
          id: STREAK_REMINDER_ID,
          title,
          body,
          channelId: CHANNEL_ID,
          smallIcon: "ic_stat_cydi",
          schedule: { at: nextReminderAt(now, loadReminderPrefs().hour), allowWhileIdle: false },
          isExactNotification: false,
        },
      ],
    });
    return true;
  } catch {
    return false;
  }
}

/**
 * The player answered the card (or the Settings switch). "on" asks Android for the permission first; a refusal leaves
 * the choice "off" (the switch in Settings can ask again). Resolves to the resulting choice.
 */
export async function setReminderChoice(choice: "on" | "off", ctx: { now?: number; currentStreak: number; fromOffer: boolean }): Promise<ReminderChoice> {
  const now = ctx.now ?? Date.now();
  const prefs = loadReminderPrefs();
  const api = (await pluginHolder())?.api ?? null;
  if (choice === "off" || api === null) {
    savePrefs({ ...prefs, choice: "off", offered: true });
    if (api) await cancelScheduled(api);
    if (ctx.fromOffer) onReminderChoice("reminder_declined");
    return "off";
  }
  let granted = false;
  try {
    const perm = await api.checkPermissions();
    granted = perm.display === "granted" || (await api.requestPermissions()).display === "granted";
  } catch {
    granted = false;
  }
  if (!granted) {
    savePrefs({ ...prefs, choice: "off", offered: true });
    onReminderChoice("reminder_denied");
    return "off";
  }
  savePrefs({ ...prefs, choice: "on", offered: true, hour: clampHour(new Date(now).getHours()) });
  await scheduleTomorrow(api, now, ctx.currentStreak);
  onReminderChoice("reminder_on");
  return "on";
}

/**
 * Android's current notification permission for CYDI, read WITHOUT prompting (Settings shows a note when the player
 * chose reminders but later blocked notifications in Android settings). "unavailable" off Android / without the plugin.
 */
export async function reminderPermissionState(): Promise<"granted" | "denied" | "prompt" | "unavailable"> {
  const api = (await pluginHolder())?.api ?? null;
  if (api === null) return "unavailable";
  try {
    const p = (await api.checkPermissions()).display;
    return p === "granted" ? "granted" : p === "denied" ? "denied" : "prompt";
  } catch {
    return "unavailable";
  }
}

/** The card was shown and dismissed without an answer (Back / outside tap): never offer it again. */
export function markReminderOffered(): void {
  savePrefs({ ...loadReminderPrefs(), offered: true });
}

/**
 * A streak day just counted. For a player who chose "on": remember this hour and plan tomorrow's reminder (today's,
 * if any, is replaced - they already played). Never throws, never blocks the celebration.
 */
export async function onStreakDayCompletedForReminder(currentStreak: number, now: number = Date.now()): Promise<void> {
  try {
    if (!isReminderAvailable()) return;
    const prefs = loadReminderPrefs();
    if (prefs.choice !== "on") return;
    savePrefs({ ...prefs, hour: clampHour(new Date(now).getHours()) });
    const api = (await pluginHolder())?.api ?? null;
    if (api) await scheduleTomorrow(api, now, currentStreak);
  } catch {
    /* a reminder never breaks the streak */
  }
}

/**
 * Keeps the scheduled state in line with the remote switch: after every config answer, switch OFF = cancel whatever
 * is scheduled (the choice is kept). Installed once at startup on Android.
 */
export function installStreakReminderSync(): () => void {
  if (platform() !== "android") return () => {};
  return onRetentionConfigAnswer(() => {
    if (!hasRetentionAnswer() || isReminderSwitchOn()) return;
    void pluginHolder().then((holder) => (holder ? cancelScheduled(holder.api) : undefined));
  });
}

export function _setReminderPluginForTests(api: LocalNotificationsApi | null | undefined, platformName: string | null = null): void {
  testPlugin = api;
  platformOverride = platformName;
  channelReady = false;
}
