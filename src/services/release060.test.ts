// 0.60.0 - the REAL stores against an in-memory localStorage: the Streak Save purchase gate (3+ day streaks) and its
// analytics field, the D1 / D7 return milestones (once each, known first launch only, arm + reminder context), and the
// opt-in streak reminder (permission flow, inexact schedule for tomorrow, remote switch, once-per-player outcomes).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const store = new Map<string, string>();
(globalThis as Record<string, unknown>).localStorage = {
  getItem: (k: string) => store.get(k) ?? null,
  setItem: (k: string, v: string) => void store.set(k, v),
  removeItem: (k: string) => void store.delete(k),
  clear: () => store.clear(),
};
(globalThis as Record<string, unknown>).window = { addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => true, setTimeout, clearTimeout };
store.set("cydi.analyticsDebug.v1", "1");

const { registerAnalyticsProvider } = await import("./analytics.ts");
const { validateEventParams } = await import("./analyticsSchema.ts");
const { getSaveData, updateSaveData, replaceSaveData } = await import("./saveStore.ts");
const { createDefaultSaveData } = await import("./saveData.ts");
const { getCoins } = await import("./coinsStore.ts");
const { buyStreakSave, recordStreakActivity } = await import("./drawingStreakStore.ts");
const { _resetEconomyAnalyticsForTests, localDaysBetween, registerReturnMilestoneContext } = await import("./economyAnalytics.ts");
const { _resetRetentionConfigForTests } = await import("./ads/retentionConfig.ts");
const reminder = await import("./streakReminder.ts");

type Sent = { name: string; params: Record<string, unknown> };
const sent: Sent[] = [];
registerAnalyticsProvider({ name: "test-capture", trackEvent: (name: string, params: unknown) => void sent.push({ name, params: params as Record<string, unknown> }) } as never);
const flush = () => new Promise((r) => setTimeout(r, 5));
const named = (n: string) => sent.filter((s) => s.name === n).map((s) => s.params);

function fresh(coins = 0) {
  for (const k of [...store.keys()]) if (k !== "cydi.analyticsDebug.v1") store.delete(k);
  replaceSaveData(createDefaultSaveData());
  updateSaveData((d) => {
    d.progress.coins = coins;
  });
  _resetEconomyAnalyticsForTests();
  sent.length = 0;
}
const streak = (current: number, saves = 0) =>
  updateSaveData((d) => {
    d.progress.drawingStreak = { lastDay: "2026-12-01", current, best: current, saves, emberGranted: false };
  });

// ------------------------------------------------------------------------------------------ Streak Save gate ----

test("Save gate: no purchase for a 0-2 day streak (nothing spent); 3+ days buys and reports the streak it protects", async () => {
  for (const current of [0, 1, 2]) {
    fresh(1000);
    streak(current);
    assert.equal(buyStreakSave(), "too_short", `current ${current}`);
    assert.equal(getCoins(), 1000, "never spends on a refusal");
    await flush();
    assert.equal(named("coin_spent").length, 0);
  }
  fresh(1000);
  streak(3);
  assert.equal(buyStreakSave(), "bought");
  assert.equal(getCoins(), 700);
  await flush();
  const [spend] = named("coin_spent");
  assert.equal(spend.coinSink, "streak_save");
  assert.equal(spend.streakDay, "3");
  assert.equal(validateEventParams("coin_spent", spend).valid, true);
  // An at-risk 9-day streak (a missed day leaves `current` as it was) still counts as long enough.
  fresh(1000);
  streak(9);
  assert.equal(buyStreakSave(), "bought");
  await flush();
  assert.equal(named("coin_spent")[0].streakDay, "7_13");
});

test("Save gate: the sheet offers no purchase and no keep box for a 1-2 day streak (source)", () => {
  const sheet = readFileSync(new URL("../components/StreakSheet.tsx", import.meta.url), "utf8");
  assert.match(sheet, /const longEnough = current >= STREAK_SAVE_MIN_STREAK;/);
  assert.match(sheet, /const canBuy = longEnough && /);
  assert.match(sheet, /const keepBox = isKeepableAtRisk\(view\) \|\|/);
  assert.match(sheet, /const badge = shortMiss \? undefined : BADGE\[view\.status\];/);
  assert.match(sheet, /"Saves from Day 3"/);
  // Home strip and Daily chip: a 1-2 day streak that missed a day reads as starting again, never "at risk".
  const strip = readFileSync(new URL("../components/StreakStrip.tsx", import.meta.url), "utf8");
  assert.match(strip, /isKeepableAtRisk\(v\) \? "At risk · tap for options" : `Starts again today/);
  assert.match(readFileSync(new URL("../components/StreakChip.tsx", import.meta.url), "utf8"), /const risk = isKeepableAtRisk\(view\);/);
});

test("isKeepableAtRisk: only a 3+ day streak that missed a day can be kept", async () => {
  const { isKeepableAtRisk } = await import("../app/drawingStreak.ts");
  assert.equal(isKeepableAtRisk({ status: "at_risk", current: 2 }), false);
  assert.equal(isKeepableAtRisk({ status: "at_risk", current: 3 }), true);
  assert.equal(isKeepableAtRisk({ status: "active", current: 9 }), false);
});

// ------------------------------------------------------------------------------------------ D1 / D7 ----

const DAY0 = new Date(2026, 11, 1, 13, 0, 0).getTime(); // local 1 Dec 13:00
const at = (days: number, hour = 13) => new Date(2026, 11, 1 + days, hour, 0, 0).getTime();

test("return milestones: day 1 and day 7 after first launch, once each, only for a known first launch", async () => {
  fresh(0);
  registerReturnMilestoneContext(() => ({ interstitialArm: "treatment", ifxCell: "C", reminderOn: true }));
  recordStreakActivity("classic", { now: DAY0 }); // first launch = day 0
  recordStreakActivity("classic", { now: at(1, 9) });
  recordStreakActivity("classic", { now: at(1, 20) }); // same day: no repeat
  recordStreakActivity("classic", { now: at(3) }); // day 3: nothing
  recordStreakActivity("multiplayer", { now: at(7) });
  recordStreakActivity("classic", { now: at(8) });
  await flush();
  const ms = named("progression_milestone").filter((p) => String(p.milestone).startsWith("returned_"));
  assert.deepEqual(
    ms.map((p) => p.milestone),
    ["returned_d1", "returned_d7"],
  );
  for (const p of ms) {
    assert.equal(p.interstitialArm, "treatment");
    assert.equal(p.ifxCell, "C");
    assert.equal(p.reminderOn, true);
    assert.equal(validateEventParams("progression_milestone", p).valid, true);
  }
  // A player who already had progress when tracking started has no known day 0: nothing is reported.
  fresh(500);
  updateSaveData((d) => {
    d.progress.completedRounds = 40;
  });
  recordStreakActivity("classic", { now: at(1) });
  await flush();
  assert.equal(named("progression_milestone").filter((p) => String(p.milestone).startsWith("returned_")).length, 0);
});

test("return milestones: a non-participant carries arm 'none' and never a cell", async () => {
  fresh(0);
  registerReturnMilestoneContext(() => ({ interstitialArm: "none", ifxCell: "A", reminderOn: false }));
  recordStreakActivity("daily", { now: DAY0 });
  recordStreakActivity("daily", { now: at(1) });
  await flush();
  const [p] = named("progression_milestone");
  assert.equal(p.interstitialArm, "none");
  assert.equal("ifxCell" in p, false);
  assert.equal(validateEventParams("progression_milestone", p).valid, true);
});

test("localDaysBetween counts calendar days (late night -> early morning is 1 day)", () => {
  assert.equal(localDaysBetween(new Date(2026, 11, 1, 23, 50).getTime(), new Date(2026, 11, 2, 0, 10).getTime()), 1);
  assert.equal(localDaysBetween(new Date(2026, 11, 1, 0, 10).getTime(), new Date(2026, 11, 1, 23, 50).getTime()), 0);
  assert.equal(localDaysBetween(new Date(2026, 2, 25, 12).getTime(), new Date(2026, 3, 1, 12).getTime()), 7, "across a DST change");
});

// ------------------------------------------------------------------------------------------ Reminder ----

function fakeApi(grant: boolean) {
  const calls = { schedule: [] as unknown[], cancel: 0, request: 0, channel: 0 };
  let granted = false;
  const api = {
    checkPermissions: async () => ({ display: granted ? "granted" : "prompt" }),
    requestPermissions: async () => {
      calls.request++;
      granted = grant;
      return { display: grant ? "granted" : "denied" };
    },
    schedule: async (o: unknown) => void calls.schedule.push(o),
    cancel: async () => void calls.cancel++,
    createChannel: async () => void calls.channel++,
  };
  return { api, calls };
}
const ON = { version: 1, reminders: true };

test("reminder: OFF by default - not offered, not available - until the remote switch says so, and never on web", () => {
  fresh(0);
  _resetRetentionConfigForTests(null);
  reminder._setReminderPluginForTests(fakeApi(true).api as never, "android");
  assert.equal(reminder.shouldOfferReminder(), false);
  _resetRetentionConfigForTests(ON);
  assert.equal(reminder.shouldOfferReminder(), true);
  reminder._setReminderPluginForTests(fakeApi(true).api as never, "web");
  assert.equal(reminder.isReminderAvailable(), false, "web: never");
});

test("reminder: 'Remind me' asks permission, schedules ONE inexact reminder for tomorrow, reports reminder_on once", async () => {
  fresh(0);
  _resetRetentionConfigForTests(ON);
  const { api, calls } = fakeApi(true);
  reminder._setReminderPluginForTests(api as never, "android");
  const now = new Date(2026, 11, 1, 22, 30).getTime();
  assert.equal(await reminder.setReminderChoice("on", { now, currentStreak: 1, fromOffer: true }), "on");
  assert.equal(calls.request, 1);
  assert.equal(calls.schedule.length, 1);
  const n = (calls.schedule[0] as { notifications: Record<string, unknown>[] }).notifications[0];
  assert.equal(n.id, reminder.STREAK_REMINDER_ID);
  assert.equal(n.isExactNotification, false, "inexact: no exact-alarm permission needed");
  const when = (n.schedule as { at: Date }).at;
  assert.equal(when.getDate(), 2, "tomorrow");
  assert.equal(when.getHours(), 20, "22:30 is clamped to the 20:00 latest");
  assert.equal(reminder.shouldOfferReminder(), false, "answered: never offered again");
  assert.equal(reminder.isStreakReminderOn(), true);
  // A later counted day re-plans tomorrow (replacing) at that day's hour.
  await reminder.onStreakDayCompletedForReminder(2, new Date(2026, 11, 2, 11, 15).getTime());
  const n2 = (calls.schedule[1] as { notifications: Record<string, unknown>[] }).notifications[0];
  assert.equal((n2.schedule as { at: Date }).at.getDate(), 3);
  assert.equal((n2.schedule as { at: Date }).at.getHours(), 11);
  assert.match(String(n2.title), /2-day drawing streak/);
  await flush();
  assert.deepEqual(named("progression_milestone").map((p) => p.milestone), ["reminder_on"]);
});

test("reminder: Android refusing the permission leaves it off (reminder_denied); 'No thanks' is reminder_declined; nothing scheduled", async () => {
  fresh(0);
  _resetRetentionConfigForTests(ON);
  const denied = fakeApi(false);
  reminder._setReminderPluginForTests(denied.api as never, "android");
  assert.equal(await reminder.setReminderChoice("on", { currentStreak: 1, fromOffer: true }), "off");
  assert.equal(denied.calls.schedule.length, 0);
  fresh(0);
  const declined = fakeApi(true);
  reminder._setReminderPluginForTests(declined.api as never, "android");
  assert.equal(await reminder.setReminderChoice("off", { currentStreak: 1, fromOffer: true }), "off");
  assert.equal(declined.calls.request, 0, "No thanks never shows Android's prompt");
  await reminder.onStreakDayCompletedForReminder(2);
  assert.equal(declined.calls.schedule.length, 0, "an 'off' player is never scheduled");
  await flush();
  assert.deepEqual(named("progression_milestone").map((p) => p.milestone), ["reminder_declined"]);
});

test("reminder: the remote switch going OFF stops scheduling (the choice is kept for when it returns)", async () => {
  fresh(0);
  _resetRetentionConfigForTests(ON);
  const { api, calls } = fakeApi(true);
  reminder._setReminderPluginForTests(api as never, "android");
  await reminder.setReminderChoice("on", { currentStreak: 1, fromOffer: true });
  _resetRetentionConfigForTests({ ...ON, reminders: false });
  await reminder.onStreakDayCompletedForReminder(2);
  assert.equal(calls.schedule.length, 1, "no new schedule while OFF");
  assert.equal(reminder.isStreakReminderOn(), false, "D1/D7 context reads OFF while the switch is OFF");
  assert.equal(reminder.loadReminderPrefs().choice, "on", "the player's choice is kept");
});

test("reminder: nextReminderAt is tomorrow by the calendar (DST-safe) and clamped to 10:00-20:00", () => {
  assert.equal(reminder.nextReminderAt(new Date(2026, 2, 28, 12).getTime(), 7).getHours(), 10);
  const d = reminder.nextReminderAt(new Date(2026, 2, 28, 12).getTime(), 15);
  assert.equal(d.getDate(), 29);
  assert.equal(d.getHours(), 15);
  assert.equal(reminder.nextReminderAt(new Date(2026, 11, 31, 18).getTime(), 18).getFullYear(), 2027);
});

test("reminder: Android manifest has no exact-alarm permission; the status-bar icon exists; the toast says what tomorrow pays", () => {
  const manifest = readFileSync(new URL("../../android/app/src/main/AndroidManifest.xml", import.meta.url), "utf8");
  assert.match(manifest, /<uses-permission android:name="android\.permission\.SCHEDULE_EXACT_ALARM" tools:node="remove" \/>/);
  assert.doesNotMatch(manifest, /USE_EXACT_ALARM/);
  assert.ok(readFileSync(new URL("../../android/app/src/main/res/drawable/ic_stat_cydi.xml", import.meta.url), "utf8").includes("#FFFFFFFF"));
  const toast = readFileSync(new URL("../components/StreakCelebration.tsx", import.meta.url), "utf8");
  assert.match(toast, /`Tomorrow \+\$\{streakRewardFor\(c\.day \+ 1\)\} 🪙`/);
  void getSaveData;
});

test("reminder: permission revoked later in Android settings - nothing is scheduled, nothing prompts, the state is readable", async () => {
  fresh(0);
  _resetRetentionConfigForTests(ON);
  const { api, calls } = fakeApi(true);
  reminder._setReminderPluginForTests(api as never, "android");
  await reminder.setReminderChoice("on", { currentStreak: 1, fromOffer: true });
  assert.equal(calls.schedule.length, 1);
  const requestsBefore = calls.request;
  (api as { checkPermissions: () => Promise<{ display: string }> }).checkPermissions = async () => ({ display: "denied" });
  await reminder.onStreakDayCompletedForReminder(2);
  assert.equal(calls.schedule.length, 1, "no schedule without the permission");
  assert.equal(calls.request, requestsBefore, "a counted day never prompts");
  assert.equal(await reminder.reminderPermissionState(), "denied");
  // Turning it off from Settings never prompts and cancels what is scheduled.
  const cancels = calls.cancel;
  assert.equal(await reminder.setReminderChoice("off", { currentStreak: 2, fromOffer: false }), "off");
  assert.equal(calls.request, requestsBefore);
  assert.ok(calls.cancel > cancels, "cancelled");
});

test("reminder: works with a Capacitor-style PROXY plugin that answers `then` (the Mi 8 'LocalNotifications.then() is not implemented' bug)", async () => {
  fresh(0);
  _resetRetentionConfigForTests(ON);
  const { api, calls } = fakeApi(true);
  // Like Capacitor's plugin proxy: every unknown property is a native method - including `then`, which rejects.
  const proxy = new Proxy(api as Record<string, unknown>, {
    get: (target, prop) => (prop in target ? target[prop as string] : () => Promise.reject(new Error(`"LocalNotifications.${String(prop)}()" is not implemented on android`))),
  });
  reminder._setReminderPluginForTests(proxy as never, "android");
  assert.equal(await reminder.setReminderChoice("on", { currentStreak: 1, fromOffer: true }), "on");
  assert.equal(calls.schedule.length, 1, "scheduled through the proxy");
  assert.equal(await reminder.reminderPermissionState(), "granted");
  await reminder.onStreakDayCompletedForReminder(2);
  assert.equal(calls.schedule.length, 2);
  assert.equal(await reminder.setReminderChoice("off", { currentStreak: 2, fromOffer: false }), "off");
});

test("reminder Settings row re-checks the permission when the app returns to the foreground (Mi 8 gate finding)", () => {
  const row = readFileSync(new URL("../components/StreakReminderToggle.tsx", import.meta.url), "utf8");
  assert.match(row, /document\.addEventListener\("visibilitychange", onVisible\)/);
  assert.match(row, /if \(state === "granted"\) setNote\(null\);/, "allowed again: the note goes away");
  assert.match(row, /document\.removeEventListener\("visibilitychange", onVisible\)/);
  assert.doesNotMatch(row, /requestPermissions/, "the row never prompts by itself");
});
