// Classic Run's OWN interstitial lane (owner decision, Phase 3 of 0.61.0).
//
// Launch posture: OFF. Run ships with NO interstitial ads by default; the capability is here so it can be switched on
// remotely later (the optional `interstitial` block of `config:ads:runs`) without an app update.
//
// Isolation from Classic (hard requirement):
//   - Run rounds NEVER call the Classic controller (interstitialController.ts): no Classic cadence counter, session
//     cap, arm, experiment cell, marker or play-segment summary is touched by a Run round.
//   - This module has its own persisted counters (RUN_IFX_STATE_KEY), its own config block, its own arm salt and its
//     own optional experiment. Classic never reads any of it.
//   - The only shared pieces are the ad itself (interstitialAds.ts: one SDK interstitial slot, one presentation at a
//     time) and the global safety rails, which apply to every interstitial: the Classic config's emergency
//     `enabled` switch, the network-country block (CU/IR/KP/SY) and consent (checked inside interstitialAds.ts).
//
// Fail closed: no config answer, no `runs` key, an invalid block, enabled=false, rollout 0, no persisted installation
// id, an ineligible country or the global interstitial switch off -> nothing is counted, loaded, recorded or shown.
//
// Placement: ONLY the natural transition between two rounds - the "Next round" tap on a scored, still-playing result.
// Never during memorization or drawing, never on the out-of-hearts / Continue screen, never after a Run rewarded ad
// (a rewarded Continue goes straight into the next round without a "Next round" tap), never on the summary.

import { trackEvent } from "../analytics";
import type { AnalyticsEventName, EventParamsMap, InterstitialCheckpointParams } from "../analyticsSchema";
import { getPersistedInstallationId, getSessionId } from "../analyticsIdentity";
import { getFrozenInterstitialConfig, isInterstitialLiveEnabled } from "./interstitialConfig";
import type { InterstitialArm } from "./interstitialConfigSchema";
import { stableBucket } from "./interstitialExperiment";
import { getInterstitialReadiness, invalidateInterstitial, preloadInterstitial, presentInterstitial, type PresentOutcome } from "./interstitialAds";
import { getRunInterstitialConfig } from "./runsConfig";
import type { RunIfxCellId, RunInterstitialConfig } from "./runsConfigSchema";
import { adLatencyBucket } from "./adDiagnostics";

export const RUN_IFX_STATE_KEY = "cydi.runInterstitial.v1";
/** Never reuse: changing a salt re-randomizes every installation. Independent of every Classic salt. */
const RUN_ARM_SALT = "cydi-run-interstitial-v1";
const RUN_CELL_SALT = "cydi-run-interstitial-cell-v1";
const BUCKETS_PER_PERCENT = 100; // stableBucket is 0..9,999

type TrackFn = <E extends AnalyticsEventName>(eventName: E, params: EventParamsMap[E]) => void;
type Storage = { read(): string | null; write(value: string): boolean };

type RunIfxState = {
  /** Completed Run rounds since the last Run opportunity (participants only). */
  roundsSince: number;
  /** Opportunities consumed in `sessionId` (the analytics session). */
  sessionId: string | null;
  opportunities: number;
};

const localStore: Storage = {
  read() {
    try {
      return localStorage.getItem(RUN_IFX_STATE_KEY);
    } catch {
      return null;
    }
  },
  write(value) {
    try {
      localStorage.setItem(RUN_IFX_STATE_KEY, value);
      return true;
    } catch {
      return false;
    }
  },
};

let track: TrackFn = trackEvent;
let store: Storage = localStore;
let configSource: () => RunInterstitialConfig | null = getRunInterstitialConfig;
let sessionIdSource: () => string = () => getSessionId();
let installationIdSource: () => string | null = getPersistedInstallationId;
/** The global rails: Classic's emergency switch + the network-country block. Both must allow it. */
let globalRailsSource: () => boolean = () => {
  const base = getFrozenInterstitialConfig();
  return base !== null && isInterstitialLiveEnabled() && base.countryEligible;
};

/** This result's opportunity is due (memory only; set when a round is recorded, cleared by the checkpoint). */
let dueThisResult = false;
let checkpointInFlight = false;

function loadState(): RunIfxState {
  try {
    const raw = store.read();
    const v = raw ? (JSON.parse(raw) as Partial<RunIfxState>) : {};
    return {
      roundsSince: Number.isInteger(v.roundsSince) && (v.roundsSince as number) >= 0 ? Math.min(v.roundsSince as number, 99) : 0,
      sessionId: typeof v.sessionId === "string" ? v.sessionId : null,
      opportunities: Number.isInteger(v.opportunities) && (v.opportunities as number) >= 0 ? Math.min(v.opportunities as number, 99) : 0,
    };
  } catch {
    return { roundsSince: 0, sessionId: null, opportunities: 0 };
  }
}
function saveState(s: RunIfxState): void {
  store.write(JSON.stringify(s));
}

/** Treatment = [0, p), control = [50%, 50% + p) for p <= 50; above 50 the control holdback shrinks (Classic's shape). */
export function runArmFor(installationId: string, rolloutPercent: number): InterstitialArm | "unassigned" {
  const p = Math.max(0, Math.min(100, Math.floor(rolloutPercent)));
  if (p === 0) return "unassigned";
  const bucket = stableBucket(RUN_ARM_SALT, installationId);
  const width = p * BUCKETS_PER_PERCENT;
  if (bucket < width) return "treatment";
  if (p <= 50) return bucket >= 50 * BUCKETS_PER_PERCENT && bucket < 50 * BUCKETS_PER_PERCENT + width ? "control" : "unassigned";
  return "control";
}

type RunParticipation = { arm: InterstitialArm; cadence: number; cap: number; cell: { id: RunIfxCellId; version: number } | null };

/** Null = this installation takes no part right now (every fail-closed case above). */
export function runParticipation(): RunParticipation | null {
  const config = configSource();
  if (config === null || !config.enabled || config.rolloutPercent <= 0) return null;
  if (!globalRailsSource()) return null;
  const id = installationIdSource();
  if (id === null) return null;
  const arm = runArmFor(id, config.rolloutPercent);
  if (arm === "unassigned") return null;
  const exp = config.experiment;
  if (exp === undefined) return { arm, cadence: config.cadence, cap: config.sessionCap, cell: null };
  // An experiment splits BOTH arms into the same cells, so a cell's control and treatment stay comparable.
  const point = stableBucket(`${RUN_CELL_SALT}:${exp.version}`, id) / BUCKETS_PER_PERCENT; // 0..99.99
  let acc = 0;
  const cell = exp.cells.find((c) => (acc += c.weight) > point) ?? exp.cells[exp.cells.length - 1];
  return { arm, cadence: cell.cadence, cap: cell.cap, cell: { id: cell.id, version: exp.version } };
}

/**
 * A Run round was scored and committed (exactly once per round). Advances ONLY Run's counter; Classic is untouched.
 * Returns whether the coming "Next round" is an opportunity.
 */
export function recordRunRoundCompleted(): boolean {
  dueThisResult = false;
  const who = runParticipation();
  if (who === null) return false;
  const sessionId = sessionIdSource();
  const s = loadState();
  const sameSession = s.sessionId === sessionId;
  const next: RunIfxState = { roundsSince: Math.min(s.roundsSince + 1, 99), sessionId, opportunities: sameSession ? s.opportunities : 0 };
  saveState(next);
  dueThisResult = next.roundsSince >= who.cadence && next.opportunities < who.cap;
  // Load ahead for the treatment arm only (control never loads or shows): from one round before the opportunity.
  if (who.arm === "treatment" && next.opportunities < who.cap && next.roundsSince >= who.cadence - 1) {
    const ready = getInterstitialReadiness();
    if (ready.state !== "ready" && ready.state !== "loading" && ready.state !== "showing") preloadInterstitial(1);
  }
  return dueThisResult;
}

/**
 * The player tapped "Next round" on a scored, still-playing result. Null = continue at once (nothing due, control,
 * not ready). A promise only while an ad is presented; it resolves once (true = go on, false = the safety timeout
 * released it and the caller should stay on the result).
 */
export function runRunInterstitialCheckpoint(): Promise<boolean> | null {
  if (!dueThisResult || checkpointInFlight) return null;
  dueThisResult = false;
  const who = runParticipation();
  if (who === null) return null;
  const sessionId = sessionIdSource();
  const readiness = getInterstitialReadiness();
  // Consumed BEFORE anything is shown, so a kill mid-ad still counts it once.
  const s = loadState();
  saveState({ roundsSince: 0, sessionId, opportunities: (s.sessionId === sessionId ? s.opportunities : 0) + 1 });

  const record = (result: PresentOutcome | { outcome: "control" }) => {
    const ifx = who.cell ? { ifxCell: who.cell.id, ifxVersion: who.cell.version, ifxCap: who.cap } : {};
    let params: InterstitialCheckpointParams;
    if (who.arm === "control") params = { arm: "control", outcome: "control", gamesBetweenAds: who.cadence, lane: "run", ...ifx };
    else if (result.outcome === "show_failed") params = { arm: "treatment", outcome: "show_failed", gamesBetweenAds: who.cadence, reason: result.reason, lane: "run", ...ifx };
    else {
      const diag = result.outcome === "not_ready" ? { notReadyCause: result.cause } : readiness.state === "ready" && readiness.loadLatencyMs !== null ? { latency: adLatencyBucket(readiness.loadLatencyMs) } : {};
      params = { arm: "treatment", outcome: result.outcome as "shown" | "not_ready", gamesBetweenAds: who.cadence, lane: "run", ...diag, ...ifx };
    }
    track("interstitial_checkpoint", params);
  };

  if (who.arm === "control") {
    record({ outcome: "control" });
    return null;
  }
  checkpointInFlight = true;
  const release = presentInterstitial({ onOutcome: record });
  invalidateInterstitial(); // the opportunity is consumed; an unused load never carries over
  if (release === null) {
    checkpointInFlight = false;
    return null;
  }
  return release.then((how) => {
    checkpointInFlight = false;
    return how === "continue";
  });
}

/** Debug / QA readout (no ids). */
export function getRunInterstitialDebugInfo(): { participating: boolean; arm: string | null; cadence: number | null; cap: number | null; state: RunIfxState; due: boolean } {
  const who = runParticipation();
  return { participating: who !== null, arm: who?.arm ?? null, cadence: who?.cadence ?? null, cap: who?.cap ?? null, state: loadState(), due: dueThisResult };
}

export function _resetRunInterstitialsForTests(options: {
  track?: TrackFn;
  store?: Storage;
  config?: () => RunInterstitialConfig | null;
  sessionId?: () => string;
  installationId?: () => string | null;
  globalRails?: () => boolean;
} = {}): void {
  track = options.track ?? trackEvent;
  store = options.store ?? localStore;
  configSource = options.config ?? getRunInterstitialConfig;
  sessionIdSource = options.sessionId ?? (() => getSessionId());
  installationIdSource = options.installationId ?? getPersistedInstallationId;
  globalRailsSource =
    options.globalRails ??
    (() => {
      const base = getFrozenInterstitialConfig();
      return base !== null && isInterstitialLiveEnabled() && base.countryEligible;
    });
  dueThisResult = false;
  checkpointInFlight = false;
}
