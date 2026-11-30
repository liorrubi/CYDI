// Client side of the 0.60.0 retention switches. Rides the existing `GET /api/config/ads/interstitial?v=3` answer as
// its own top-level `retention` key (no extra request), exactly like the coin-offer and Ink Trial configs.
//
// FAIL-CLOSED: before any answer, after a 404, or with a missing/invalid `retention`, reminders are OFF and there is
// no interstitial grace - exactly the 0.59 behaviour. LIVE: the latest answer applies.

import { isQaBuild } from "../analyticsIdentity";
import { observeConfigBody } from "./interstitialConfig";
import { parseClientRetentionConfig, type RetentionConfig } from "./retentionConfigSchema";

let liveConfig: RetentionConfig | null = null;
let answered = false;
const listeners = new Set<() => void>();

/** Feeds this module from the v3 config answers. Called once at native startup, next to the coin-offer observer. */
export function installRetentionConfigObserver(): void {
  observeConfigBody((body) => {
    const value = body !== null && typeof body === "object" ? (body as Record<string, unknown>).retention : undefined;
    liveConfig = parseClientRetentionConfig(value);
    answered = true;
    for (const fn of listeners) {
      try {
        fn();
      } catch {
        /* a listener never breaks the config feed */
      }
    }
  });
}

/** Called after every config answer (so the reminder scheduler can cancel promptly when the switch goes OFF). */
export function onRetentionConfigAnswer(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export const RETENTION_QA_OVERRIDE_KEY = "cydi.qa.retentionConfig.v1";

function isDevBuild(): boolean {
  try {
    return import.meta.env.DEV === true;
  } catch {
    return false;
  }
}

/** Debuggable APK / dev server only: a JSON value under RETENTION_QA_OVERRIDE_KEY replaces the answer. Malformed = OFF. */
function readQaOverride(): RetentionConfig | null | undefined {
  if (!isQaBuild() && !isDevBuild()) return undefined;
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(RETENTION_QA_OVERRIDE_KEY);
  } catch {
    return undefined;
  }
  if (raw === null) return undefined;
  try {
    return parseClientRetentionConfig(JSON.parse(raw));
  } catch {
    return null;
  }
}

function currentConfig(): RetentionConfig | null {
  const qa = readQaOverride();
  return qa !== undefined ? qa : liveConfig;
}

/** May the opt-in streak reminder be offered and scheduled? (Platform and the player's own choice are checked by the caller.) */
export function isReminderSwitchOn(): boolean {
  return currentConfig()?.reminders === true;
}

/** Has a config answer (or a QA override) decided the switch yet? Before that, nothing is cancelled or scheduled. */
export function hasRetentionAnswer(): boolean {
  return answered || readQaOverride() !== undefined;
}

/** Lifetime Classic games before the first interstitial opportunity (0 = no grace). */
export function interstitialGraceGames(): number {
  return currentConfig()?.interstitialMinGames ?? 0;
}

export function _resetRetentionConfigForTests(config: RetentionConfig | null = null, hasAnswer = config !== null): void {
  liveConfig = config;
  answered = hasAnswer;
}
