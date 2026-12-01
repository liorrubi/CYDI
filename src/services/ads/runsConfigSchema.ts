// Shared wire format for the 0.61.0 Classic Runs monetization switches, used by the client (runsConfig.ts,
// runInterstitials.ts) and the Worker (PUT /api/config/ads/runs, and the `runs` key of the
// `GET /api/config/ads/interstitial?v=3` body).
// Same "shared, dependency-free schema module" rule as coinOfferConfigSchema.ts: no imports, no browser APIs.
//
// One object, three independent controls:
//   continueAd    - "Watch ad · +2 ♥" on the Run's out-of-hearts screen (placement run_continue, Run unit).
//   multiplierAd  - the end-of-run "×3 milestone coins" ad (placement run_multiplier, Run unit, max +150).
//   interstitial  - OPTIONAL. Run's OWN between-rounds interstitial lane (owner decision, Phase 3): its own on/off
//                   (the Run kill switch), rollout, cadence, session cap and an optional A/B experiment. Completely
//                   separate from Classic's `config:ads:interstitial` / `config:ads:experiments`: Run rounds never
//                   touch Classic's counters, caps, arms or cells, and Classic never reads this block.
//
// ABSENT = OFF. A missing, unreadable or invalid value means everything is off: Runs still play in full, and the coin
// Continue (150 / 300 / 500) is always available - it is gameplay, not an ad placement.
// The interstitial block is judged ON ITS OWN on the client: an invalid block turns only Run interstitials off (the
// rewarded switches keep working). The Worker's PUT is stricter and refuses the whole object.
// Its own KV key: it never touches the interstitial config, its experiments, coin, Ink or retention.

export const RUNS_CONFIG_KV_KEY = "config:ads:runs";

/** Same envelope as Classic's experiment cells (interstitialConfigSchema IFX_*), restated because this module has no imports. */
export const RUN_IFX_MIN_CADENCE = 3;
export const RUN_IFX_MAX_CADENCE = 10;
export const RUN_IFX_MIN_CAP = 1;
export const RUN_IFX_MAX_CAP = 5;
export const RUN_IFX_CELL_IDS = ["A", "B", "C", "D", "E", "F"] as const;
export type RunIfxCellId = (typeof RUN_IFX_CELL_IDS)[number];

export type RunInterstitialCell = { id: RunIfxCellId; cadence: number; cap: number; weight: number };

export type RunInterstitialConfig = {
  /** The Run interstitial kill switch: false = no Run interstitial is counted, loaded or shown, whatever else says. */
  enabled: boolean;
  /** 0..100: share of installations in the Run treatment arm (an equal control arm is held out, as in Classic). */
  rolloutPercent: number;
  /** Completed Run rounds between two opportunities (3..10). */
  cadence: number;
  /** Opportunities per analytics session (1..5). */
  sessionCap: number;
  /** Optional future A/B test of Run cadence/cap: 2..6 cells, weights summing to 100, each cell 3..10 / 1..5. */
  experiment?: { version: number; cells: RunInterstitialCell[] };
};

export type RunsConfig = {
  /** Bumped by the operator on any change; kept for audits. */
  version: number;
  continueAd: boolean;
  multiplierAd: boolean;
  /** Absent = Run interstitials OFF (the launch default). */
  interstitial?: RunInterstitialConfig;
};

/**
 * The approved launch posture for Run interstitials (owner, Phase 3): OFF, 0% rollout, with the dormant cadence 7 /
 * cap 2 already in place so a future activation only flips `enabled` and the rollout. Not written anywhere by the app.
 */
export const RUN_INTERSTITIAL_DORMANT: RunInterstitialConfig = { enabled: false, rolloutPercent: 0, cadence: 7, sessionCap: 2 };

const KEYS = ["version", "continueAd", "multiplierAd"] as const;
const IFX_KEYS = ["enabled", "rolloutPercent", "cadence", "sessionCap"] as const;
const MAX_VERSION = 1_000_000;

const isRecord = (v: unknown): v is Record<string, unknown> => v !== null && typeof v === "object" && !Array.isArray(v);
const isInt = (v: unknown, min: number, max: number): v is number => typeof v === "number" && Number.isInteger(v) && v >= min && v <= max;
const keysExactly = (v: Record<string, unknown>, required: readonly string[], optional: readonly string[] = []) => {
  const keys = Object.keys(v);
  return required.every((k) => keys.includes(k)) && keys.every((k) => required.includes(k) || optional.includes(k));
};

/** The rewarded half: exactly the three keys (plus the optional `interstitial` key), each of the right type. */
function isValidRewardedPart(v: Record<string, unknown>): boolean {
  return (
    keysExactly(v, KEYS, ["interstitial"]) &&
    isInt(v.version, 1, MAX_VERSION) &&
    typeof v.continueAd === "boolean" &&
    typeof v.multiplierAd === "boolean"
  );
}

/** A Run interstitial block, or null when it is invalid in any way (a typo must never switch ads on). */
export function parseRunInterstitialConfig(value: unknown): RunInterstitialConfig | null {
  if (!isRecord(value) || !keysExactly(value, IFX_KEYS, ["experiment"])) return null;
  const { enabled, rolloutPercent, cadence, sessionCap } = value;
  if (typeof enabled !== "boolean" || !isInt(rolloutPercent, 0, 100)) return null;
  if (!isInt(cadence, RUN_IFX_MIN_CADENCE, RUN_IFX_MAX_CADENCE) || !isInt(sessionCap, RUN_IFX_MIN_CAP, RUN_IFX_MAX_CAP)) return null;
  const out: RunInterstitialConfig = { enabled, rolloutPercent, cadence, sessionCap };
  if (!("experiment" in value)) return out;
  const exp = value.experiment;
  if (!isRecord(exp) || !keysExactly(exp, ["version", "cells"]) || !isInt(exp.version, 1, MAX_VERSION) || !Array.isArray(exp.cells)) return null;
  if (exp.cells.length < 2 || exp.cells.length > RUN_IFX_CELL_IDS.length) return null;
  const cells: RunInterstitialCell[] = [];
  const seen = new Set<string>();
  let weights = 0;
  for (const c of exp.cells as unknown[]) {
    if (!isRecord(c) || !keysExactly(c, ["id", "cadence", "cap", "weight"])) return null;
    if (!(RUN_IFX_CELL_IDS as readonly unknown[]).includes(c.id) || seen.has(c.id as string)) return null;
    if (!isInt(c.cadence, RUN_IFX_MIN_CADENCE, RUN_IFX_MAX_CADENCE) || !isInt(c.cap, RUN_IFX_MIN_CAP, RUN_IFX_MAX_CAP) || !isInt(c.weight, 0, 100)) return null;
    seen.add(c.id as string);
    weights += c.weight;
    cells.push({ id: c.id as RunIfxCellId, cadence: c.cadence, cap: c.cap, weight: c.weight });
  }
  if (weights !== 100 || cells.filter((c) => c.weight > 0).length < 2) return null;
  out.experiment = { version: exp.version, cells };
  return out;
}

/** Strict validation of a WHOLE stored object (the Worker's PUT): the rewarded keys and, if present, a valid block. */
export function isValidStoredRunsConfig(value: unknown): value is RunsConfig {
  if (!isRecord(value) || !isValidRewardedPart(value)) return false;
  return !("interstitial" in value) || parseRunInterstitialConfig(value.interstitial) !== null;
}

/** A stored KV string -> the config, or null (absent/invalid = OFF). Never throws. */
export function parseStoredRunsConfig(raw: string): RunsConfig | null {
  try {
    const value: unknown = JSON.parse(raw);
    return isValidStoredRunsConfig(value) ? parseClientRunsConfig(value) : null;
  } catch {
    return null;
  }
}

/**
 * The `runs` key of a v3 answer -> the config, or null (absent/invalid = OFF). Never throws.
 * The interstitial block is judged on its own: an invalid one is dropped (Run interstitials OFF), the rewarded
 * switches still apply.
 */
export function parseClientRunsConfig(value: unknown): RunsConfig | null {
  if (!isRecord(value) || !isValidRewardedPart(value)) return null;
  const out: RunsConfig = { version: value.version as number, continueAd: value.continueAd as boolean, multiplierAd: value.multiplierAd as boolean };
  if ("interstitial" in value) {
    const ifx = parseRunInterstitialConfig(value.interstitial);
    if (ifx !== null) out.interstitial = ifx;
  }
  return out;
}
