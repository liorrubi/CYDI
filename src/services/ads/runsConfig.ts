// Client side of the 0.61.0 Classic Runs monetization switches. Rides the existing
// `GET /api/config/ads/interstitial?v=3` answer as its own top-level `runs` key (no extra request).
//
// FAIL-CLOSED in every Play build: before any answer, after a 404, or with a missing/invalid `runs`, both Run ad
// placements are OFF (the Run shows only its coin Continue; no ×3 ad). The web never installs the observer (no
// rewarded path there), so web Runs are always coin-only.
//
// QA builds (debuggable APK, test ads only) default BOTH ON so the owner can playtest the approved placements; a JSON
// value under RUNS_QA_OVERRIDE_KEY replaces that default (e.g. {"version":1,"continueAd":false,"multiplierAd":false}).

import { isQaBuild } from "../analyticsIdentity";
import { observeConfigBody } from "./interstitialConfig";
import { parseClientRunsConfig, type RunInterstitialConfig, type RunsConfig } from "./runsConfigSchema";

let liveConfig: RunsConfig | null = null;

/** Feeds this module from the v3 config answers. Called once at native startup, next to the coin-offer observer. */
export function installRunsConfigObserver(): void {
  observeConfigBody((body) => {
    const runs = body !== null && typeof body === "object" ? (body as Record<string, unknown>).runs : undefined;
    liveConfig = parseClientRunsConfig(runs);
  });
}

export const RUNS_QA_OVERRIDE_KEY = "cydi.qa.runsConfig.v1";
const QA_DEFAULT: RunsConfig = { version: 0, continueAd: true, multiplierAd: true };

function isDevBuild(): boolean {
  try {
    return import.meta.env.DEV === true;
  } catch {
    return false;
  }
}

function currentConfig(): RunsConfig | null {
  if (!isQaBuild() && !isDevBuild()) return liveConfig;
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(RUNS_QA_OVERRIDE_KEY);
  } catch {
    raw = null;
  }
  if (raw === null) return QA_DEFAULT;
  try {
    return parseClientRunsConfig(JSON.parse(raw));
  } catch {
    return null;
  }
}

/** May the Run's out-of-hearts screen offer "Watch ad · +2 ♥"? (Platform and ad readiness are checked by the caller.) */
export function isRunContinueAdOn(): boolean {
  return currentConfig()?.continueAd === true;
}

/** May the run summary offer the ×3 milestone-coins ad? (Platform, readiness and the daily cap are checked by the caller.) */
export function isRunMultiplierAdOn(): boolean {
  return currentConfig()?.multiplierAd === true;
}

/**
 * Run's own interstitial block, or null = Run interstitials OFF (absent, invalid, no answer yet - fail closed).
 * Unlike the rewarded switches, QA builds do NOT default it on: it needs an explicit QA override that carries an
 * `interstitial` block, so an activation test is always deliberate and isolated.
 */
export function getRunInterstitialConfig(): RunInterstitialConfig | null {
  return currentConfig()?.interstitial ?? null;
}

export function _resetRunsConfigForTests(config: RunsConfig | null = null): void {
  liveConfig = config;
}
