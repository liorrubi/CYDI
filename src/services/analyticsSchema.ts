/*
 * © 2026 Lior Rubinovich. All rights reserved.
 * Unauthorized copying, modification, distribution, or commercial use is prohibited.
 */
// Single source of truth for every analytics event's exact param shape, shared by both
// the client (src/services/analytics.ts) and the Worker (worker/analyticsDO.ts imports
// straight from here, same as worker/dailyChallengeDO.ts already imports SHAPE_LIBRARY
// from ../src/engine/shapeLibrary.ts). Each event has its OWN schema - there is no
// generic catch-all shape, so an event never accepts a param it doesn't actually use.
//
// Field naming note: content-identifying fields are named contentKey/artistKey/packKey
// rather than *Id, specifically so they never collide with the PII-style identifier
// filtering in analytics.ts's sanitizeParams denylist (now or if that denylist is later
// hardened to a suffix/substring check). These are still just opaque content ids, never
// player/device ids.
// DELIBERATE ENGINE IMPORT (not the ContentRepository): this module is shared
// with the Cloudflare Worker, and src/content/contentRepository.ts pulls in
// artistPackLibrary, whose helpers read `import.meta.env` - which doesn't exist
// in the workerd runtime. Client code everywhere else must go through the
// repository; this file is the documented exception.
import { CATEGORIES, type CategoryId } from "../engine/shapeLibrary";
import { isRewardedAdPlacement, type RewardedAdPlacement } from "./ads/adPlacements";
import { isAdFailureReason, type AdFailureReason } from "./ads/adTypes";
import {
  isAdAttempt,
  isAdErrorCode,
  isAdLatencyBucket,
  isAdLoadSource,
  isAdNotReadyCause,
  isRewardedTapState,
  type AdLatencyBucket,
  type AdLoadSource,
  type AdNotReadyCause,
  type RewardedTapState,
} from "./ads/adDiagnostics";
import {
  IFX_MAX_CAP,
  IFX_MAX_VERSION,
  IFX_MIN_CAP,
  INTERSTITIAL_CELL_IDS,
  isEffectiveInterstitialCadence,
  isInterstitialArm,
  isInterstitialFailureReason,
  isInterstitialOutcome,
  type InterstitialArm,
  type InterstitialCellId,
  type InterstitialFailureReason,
  type InterstitialOutcome,
} from "./ads/interstitialConfigSchema";
import { INK_REFILL_BUCKET_MAX, INK_ROTATION_SLOTS, INK_SURFACES, type InkRotationSlot, type InkSurface } from "./ads/inkTrialConfigSchema";
import {
  BALANCE_BUCKETS,
  COIN_EARNED_SOURCES,
  COIN_SINKS,
  ECONOMY_MILESTONES,
  RETURN_MILESTONES,
  GAMES_BUCKETS,
  NEXT_TARGETS,
  PLAYER_AGE_BUCKETS,
  SHORTFALL_BUCKETS,
  SPEND_ORDINALS,
  STREAK_DAY_BUCKETS,
  STREAK_ROUTES,
  isOneOf,
  type BalanceBucket,
  type CoinEarnedSource,
  type CoinSink,
  type EconomyMilestone,
  type GamesBucket,
  type NextTarget,
  type PlayerAgeBucket,
  type ShortfallBucket,
  type SpendOrdinal,
  type StreakDayBucket,
  type StreakRoute,
} from "./economyBuckets";

export type GameType =
  | "shapeChallenge"
  | "dailyChallenge"
  | "megaChallenge"
  | "artistPack"
  | "specialChallenge"
  | "customChallenge"
  /**
   * A web SEO landing page's practice round (src/seo/landingPages.ts): the Shape
   * Challenge experience, played and scored for real, but persisting nothing - no
   * progression, coins or counters (see app/shapeRoundOutcome.ts).
   *
   * Its own game type rather than a `practice` param on top of "shapeChallenge",
   * because the Worker stores a `byGameType` breakdown for the funnel events and
   * would validate-then-DROP any new param (same reasoning as the mirrored
   * reward_bonus_* names below). This keeps SEO-practice usage measurable while
   * leaving the shapeChallenge funnel a clean real-play baseline. Web-only: the
   * Android app has no landing pages and can never emit it.
   */
  | "seoPractice"
  /** Play Together, the live multiplayer mode. Its own funnel, so multiplayer usage never skews the single-player numbers. */
  | "playTogether"
  /**
   * 0.61.0 Classic Runs: one Run ROUND (each round is a game_started / game_completed pair, like a Classic game).
   * Its own game type so Runs never blur the Classic baseline; interstitial-eligible exactly like Classic.
   */
  | "classicRun";

export type CategoryOrCustom = CategoryId | "custom";

/** Mirrors DIFFICULTY_OPTIONS in multiplayer/protocol.ts. Duplicated as a literal union rather than imported, so this schema stays importable by the Worker without dragging the protocol in. */
export const MP_DIFFICULTY_PARAMS = ["easy", "medium", "hard", "mixed"] as const;
export type MultiplayerDifficultyParam = (typeof MP_DIFFICULTY_PARAMS)[number];

/** Mirrors ROOM_PHASES in multiplayer/protocol.ts, for the same reason. */
export const MP_PHASE_PARAMS = ["LOBBY", "COUNTDOWN", "SHOW_SHAPE", "DRAWING", "ROUND_RESULTS", "FINAL_RESULTS", "ABANDONED"] as const;
export type MultiplayerPhaseParam = (typeof MP_PHASE_PARAMS)[number];

/** The three ways to play, as the home selector offers them. */
export const GAME_MODE_PARAMS = ["classic", "twoPlayers", "multiplayer"] as const;
export type GameModeParam = (typeof GAME_MODE_PARAMS)[number];

/** Which social mode paid out. Deliberately not "which room" or "which match". */
export const SOCIAL_SOURCE_PARAMS = ["multiplayer", "twoPlayers"] as const;
export type SocialSourceParam = (typeof SOCIAL_SOURCE_PARAMS)[number];

/** Mirrors SOCIAL_RANKS in social/socialRank.ts; a test keeps the two in step. */
export const SOCIAL_RANK_PARAMS = ["Rookie", "Challenger", "Competitor", "Social Artist", "Champion", "CYDI Master"] as const;
export type SocialRankParam = (typeof SOCIAL_RANK_PARAMS)[number];

/** One completion event per first-run explanation, not one per step. */
export const TUTORIAL_TYPE_PARAMS = ["classicModeIntro", "twoPlayers", "multiplayerHost", "multiplayerGuest"] as const;
export type TutorialTypeParam = (typeof TUTORIAL_TYPE_PARAMS)[number];

/**
 * Where a Google Play CTA was shown / clicked, for the web -> Play install
 * funnel. A CLOSED union, and deliberately a short one: the Worker keeps a
 * `bySurface` breakdown for the two play_store_* events (see
 * SURFACE_BREAKOUT_EVENTS in worker/analyticsDO.ts), and this validator is what
 * bounds that map's cardinality no matter what a client sends.
 *
 * "results" is any plain Classic web result; the three seo_* ids are the shape
 * landing pages whose practice round lands on that same result screen (see
 * app/playStoreCta.ts, which is the only thing that decides between them).
 * Never a path, never free text.
 *
 * Every id here is a surface that can actually render a CTA today. There is
 * deliberately NO "home": the web home screen's "Get the Android App" card is
 * currently unreachable on both platforms (HomeScreen.tsx renders it only
 * inside `!onWeb`, while its own showGetTheApp is `!isAndroidApp()`), so a
 * surface for it could report nothing but zeroes. Add one here explicitly if
 * and when a real CTA lands on the Game Hub.
 */
export const PLAY_STORE_SURFACE_PARAMS = ["results", "seo_circle", "seo_star", "seo_heart"] as const;
export type PlayStoreSurfaceParam = (typeof PLAY_STORE_SURFACE_PARAMS)[number];

/**
 * How long before `first_open` the Play install began - a DIAGNOSTIC dimension, never
 * an input to whether the event fires. See INSTALL_REFERRER_NOTES.md.
 *
 * It exists because `first_open` cannot be exact: clearing app data removes the local
 * marker while Play-side install metadata is unchanged, so the event can repeat while
 * the original installVersion still matches the running version. A genuine new install
 * lands in "h0_24" or "d1_7"; weight in the tail buckets is a hint that duplicates are
 * happening, and nothing more - it is never proof about any individual event.
 *
 * "unknown" covers an absent install-begin timestamp (Bundle.getLong returns 0, so
 * absent and epoch 0 are indistinguishable) and a negative age from a device clock
 * that moved backwards - the same case getSessionId already guards for.
 */
export const INSTALL_AGE_PARAMS = ["h0_24", "d1_7", "d7_30", "d30_plus", "unknown"] as const;
export type InstallAgeParam = (typeof INSTALL_AGE_PARAMS)[number];

/** Closed-set coercion, so a malformed or hostile body can never open a free-text key in byInstallAge. */
export function isInstallAgeParam(value: unknown): value is InstallAgeParam {
  return typeof value === "string" && (INSTALL_AGE_PARAMS as readonly string[]).includes(value);
}

/** Coins a game paid, and the balance bucket after crediting them. */
export type GameCompletedCoins = { coinsEarned: number; balanceBucket: BalanceBucket };

/** Economy context carried by the reward-offer funnel (all keys or none). */
export type RewardOfferEconomy = {
  balanceBucket: BalanceBucket;
  baseReward: number;
  /** 2 | 3 multiply the round's coins; 1 = no multiplier, a flat bonus (Rewarded experiment arm "plus100", see bonusCoins). */
  multiplier: 1 | 2 | 3;
  adAvailable: boolean;
  nextTarget: NextTarget;
  shortfallBucket: ShortfallBucket;
  adClosesGap: boolean;
  gamesBucket: GamesBucket;
};
/**
 * Rewarded Ads Experiment v1 (src/app/rewardedOfferCadence.ts): the two arms differ only in
 * reward value - "x3" triples the round's coins, "plus100" adds a flat 100.
 */
/**
 * "x3run" (0.59.0): the Classic offer triples the coins of the whole RUN since the last rendered offer (bonus 2 x
 * run, min +50 for at most 3 grants a day, max +400) - the accumulated arm of the 0.59.0 A/B against "x3".
 * Appended: the stored arm is a string, history keeps decoding.
 */
export const REWARD_EXPERIMENT_ARMS = ["x3", "plus100", "x3run"] as const;
export type RewardExperimentArm = (typeof REWARD_EXPERIMENT_ARMS)[number];
export type RewardOfferOutcome = "completed" | "skipped" | "failed";
const REWARD_OFFER_OUTCOMES: readonly RewardOfferOutcome[] = ["completed", "skipped", "failed"];
/**
 * Optional `skipStage` on reward_skipped / reward_bonus_skipped (0.57.0): where the offer was given up.
 * "offer" = skipped before any ad was shown (the offer was declined as presented); "ad" = an ad was shown
 * and closed without the reward, and the offer was then kept/skipped. Absent on older builds, so both the
 * old and the new key set validate.
 */
export const REWARD_SKIP_STAGES = ["offer", "ad"] as const;
export type RewardSkipStage = (typeof REWARD_SKIP_STAGES)[number];
/**
 * Experiment context on the Classic result offer's funnel events, alongside the economy
 * block (all keys or none): the arm, the offer's number within the analytics session, the
 * session's completed Classic games so far (heavy-user analysis), the coins the ad adds, and
 * the installation's interstitial arm ("none" = not in the interstitial experiment), so the
 * Rewarded results can be stratified by interstitial treatment/control.
 */
export const REWARD_INTERSTITIAL_ARMS = ["treatment", "control", "none"] as const;
export type RewardInterstitialArm = (typeof REWARD_INTERSTITIAL_ARMS)[number];
export type RewardOfferExperiment = {
  arm: RewardExperimentArm;
  offerNumber: number;
  sessionGames: number;
  bonusCoins: number;
  interstitialArm: RewardInterstitialArm;
  /** 0.57: the multi-cell interstitial experiment cell, present only for a participant (never with interstitialArm "none"). */
  ifxCell?: InterstitialCellId;
};
/**
 * 0.58.0 Rewarded Ink Trial. The inks a Trial can be offered for - the two premium Shop inks, in offer order.
 * The Shop product ids, never a new cosmetic id.
 */
export const INK_TRIAL_INKS = ["rainbow", "diamondBlue"] as const;
export type InkTrialInk = (typeof INK_TRIAL_INKS)[number];
/**
 * The Trial lifecycle, one `ink_trial` row per stage per Trial (at most 5 rows per Trial: granted, started,
 * completed, cta_shown, and ONE cta outcome). No per-use rows.
 */
/** cta_shop (0.58.0): VIEW IN SHOP on the Keep-it card. A refill block reuses every stage, marked by `inkRefill`. */
export const INK_TRIAL_STAGES = ["granted", "started", "completed", "cta_shown", "cta_purchased", "cta_declined", "cta_dismissed", "cta_shop"] as const;
export type InkTrialStage = (typeof INK_TRIAL_STAGES)[number];
/**
 * An Ink Trial offer reuses the reward-offer funnel events (offer_shown / ad_started / ad_completed / ad_failed /
 * skipped) under its own placement, with its own small context block instead of the coin economy block: the ink,
 * the offer's number (Classic: in the session, as the coin offer; Play Together / 2 Players: this ink's lifetime
 * render count), the session's completed games/sessions so far, and whether a rewarded ad could be offered.
 * Classic adds the interstitial context the coin offer carries, so the two are comparable cell by cell.
 */
export type RewardOfferInk = {
  ink: InkTrialInk;
  offerNumber: number;
  sessionGames: number;
  adAvailable: boolean;
  interstitialArm?: RewardInterstitialArm;
  ifxCell?: InterstitialCellId;
  /** A +5 refill offered on a Keep-it card (same Ink placement and unit): its ordinal, bucket 1..5 (5 = 5th or later). Absent = the Trial offer. */
  inkRefill?: number;
};
/**
 * Optional on a CLASSIC offer (coin or ink): what the coin/ink rotation SCHEDULED for this opportunity. The
 * rendered type is the placement, so "scheduled ink, rendered coin" is the Ink -> Coin fallback.
 */
export type RewardRotation = { rotationSlot?: InkRotationSlot };
export type RewardOfferParams =
  | { placement: RewardedAdPlacement }
  | ({ placement: RewardedAdPlacement } & RewardOfferEconomy)
  | ({ placement: RewardedAdPlacement } & RewardOfferEconomy & RewardOfferExperiment & RewardRotation)
  | ({ placement: RewardedAdPlacement } & RewardOfferInk & RewardRotation);
/**
 * `deferredInterstitial` (cta_shown only, optional): the CTA owned its Result and an interstitial opportunity due on
 * that exit was deferred (left due, not consumed) - so CTA priority and the preserved opportunity can be verified.
 */
/** `inkRefill` (optional, 1..5, 5 = 5th or later): the row belongs to that +5 refill block of this Trial; absent = the first block. */
export type InkTrialParams = { inkStage: InkTrialStage; ink: InkTrialInk; inkSurface: InkSurface; deferredInterstitial?: boolean; inkRefill?: number };
/**
 * `inkTrialBefore` (0.58.0, shop_purchase_with_coins only, a Trial ink's penColor purchase): that ink's Trial
 * history at the moment of purchase, from the local Ink Trial store. `none` = never granted, `active` = bought while
 * its Trial was running, `ended` = bought after its Trial was used up (through the Keep-it CTA - which also sends
 * ink_trial cta_purchased - or later in the Shop). Aggregate Trial -> Shop attribution with no identifier.
 */
export const INK_TRIAL_BEFORE = ["none", "active", "ended"] as const;
export type InkTrialBefore = (typeof INK_TRIAL_BEFORE)[number];

const REWARD_OFFER_ECONOMY_KEYS = ["balanceBucket", "baseReward", "multiplier", "adAvailable", "nextTarget", "shortfallBucket", "adClosesGap", "gamesBucket"] as const;
const REWARD_OFFER_EXPERIMENT_KEYS = ["arm", "offerNumber", "sessionGames", "bonusCoins", "interstitialArm"] as const;
/** 0.57: the one optional addition to the experiment block (the key set is exact: either these keys, or these plus ifxCell). */
const REWARD_OFFER_IFX_KEY = "ifxCell";
/** Bounds for the experiment context: far above any real session, a value past them is a bug. */
const MAX_OFFER_NUMBER = 1000;
const MAX_SESSION_GAMES = 10_000;
/** Bounds: a real reward/earn is far below these; a value past them is a bug, dropped rather than stored. */
const MAX_ECONOMY_COINS = 100_000;

export type EventParamsMap = {
  app_open: Record<string, never>;
  /**
   * Android only: Play Install Referrer data was retrieved and carried a usable
   * referrer string, whose campaign labels ride in the envelope's `attribution`.
   * Legitimately fires for an EXISTING installation the first time it runs a build
   * that has this code, so it is not an install count - see `first_open` for that,
   * and INSTALL_REFERRER_NOTES.md for why the two are separate events.
   */
  install_attributed: Record<string, never>;
  /**
   * Android only: first launch OBSERVED for an installation whose original installed
   * version (Play's `installVersion`) matches the running app version.
   *
   * Deliberately not called "the first ever launch" and not an exact install counter:
   * clearing app data removes the local marker while Play's metadata is unchanged, so
   * this can repeat while the original version still matches. Accepted trade-off,
   * documented in INSTALL_REFERRER_NOTES.md along with the server-side dedupe key that
   * would fix it if it ever has to be exact.
   */
  first_open: { installAge: InstallAgeParam };
  shape_completed: { category: CategoryId; starRating: number; passed: boolean; isNewBest: boolean };
  /**
   * The same round result, for an SEO practice round only (gameType "seoPractice"
   * above). A mirrored NAME rather than a param for the same reason the
   * reward_bonus_* events use one: shape_completed is not a funnel event, so the
   * Worker keeps only total/byPlatform plus the score aggregates for it and drops
   * every param on ingest - a `practice` flag could never be reported on.
   *
   * Splitting the name also keeps averageScore/passRate (both derived from
   * shape_completed alone) as a real-play baseline that landing-page practice
   * attempts cannot skew, while still counting those attempts here.
   */
  shape_practice_completed: { category: CategoryId; starRating: number; passed: boolean; isNewBest: boolean };
  // --- Play Together -------------------------------------------------------
  // Aggregate shape only. Deliberately NO room code, nickname, seat id, player
  // id, seat token or drawing data: a room code plus a timestamp would identify
  // a specific group of people playing together, which is exactly the kind of
  // linkage the rest of this file exists to prevent. `platform` already rides
  // in the envelope, so Android and web split for free.
  mp_room_created: { roundCount: number; difficulty: MultiplayerDifficultyParam };
  /** Emitted by the joining player only, so it counts joins rather than every peer's view of them. */
  mp_player_joined: { playerCount: number };
  /** `mpDailyOrdinal` (1..7, 7 = 7+): this device's Nth multiplayer game today (local day); absent on repeats and on older builds. */
  mp_game_started: { playerCount: number; roundCount: number; difficulty: MultiplayerDifficultyParam; mpDailyOrdinal?: number };
  /** One per round, per client. `submitted` distinguishes a real attempt from a timed-out empty one. */
  mp_round_completed: { roundIndex: number; playerCount: number; submitted: boolean };
  mp_game_finished: { playerCount: number; roundCount: number };
  mp_rematch: { playerCount: number };
  /** The connection dropped mid-session. `phase` says where it hurt. */
  mp_disconnect: { phase: MultiplayerPhaseParam };
  // --- 2 Players (Pass & Play) ---------------------------------------------
  // Same rule as Play Together above, and it bites harder here: both players
  // type a name into the same device, so a name in an event would be a real
  // person sitting next to another real person. Counts and settings only -
  // never a name, and there is no room code or seat to leak in the first place.
  pp_game_started: { playerCount: number; roundCount: number; difficulty: MultiplayerDifficultyParam };
  /** One per round. `submitted` is false when at least one player let the clock run out on an empty canvas. */
  pp_round_completed: { roundIndex: number; playerCount: number; submitted: boolean };
  pp_game_finished: { playerCount: number; roundCount: number };
  pp_rematch: { playerCount: number };
  /** Quit from inside a running match. `roundIndex` is how far they got, which is the whole reason to record it. */
  pp_abandoned: { roundIndex: number; playerCount: number; roundCount: number };

  // --- 0.39.0: mode choice, leave/resume, progression, tutorials -----------
  // Same privacy rule as everything above, and the resume events are where it
  // would be easiest to get wrong: they carry NO room code, because a room code
  // plus a timestamp identifies a specific group of people.
  /** Fired only when the player actually taps a mode in the home selector. */
  game_mode_selected: { mode: GameModeParam };
  /** "Return to Game" was actually rendered - i.e. the room was checked and found live. */
  mp_resume_offered: Record<string, never>;
  /** Reconnected and a valid snapshot arrived. */
  mp_resume_success: Record<string, never>;
  /** The resume finally failed - never a transient retry. */
  mp_resume_failed: Record<string, never>;
  mp_leave_confirmed: Record<string, never>;
  mp_leave_cancelled: Record<string, never>;
  /** Emitted once per award actually banked, so a reconnect or remount cannot double-count it. */
  social_points_awarded: { source: SocialSourceParam; amount: number };
  social_rank_up: { source: SocialSourceParam; newRank: SocialRankParam };
  /** Read all the way through. Skipping reports tutorial_skipped instead, so "completed" means completed. */
  tutorial_completed: { tutorialType: TutorialTypeParam };
  tutorial_skipped: { tutorialType: TutorialTypeParam };

  /**
   * A Shop unlock paid for with in-game COINS. `price` is a coin cost, never money.
   *
   * CYDI has no real-money in-app purchase of any kind - no billing library is
   * linked and no Play product exists - so this event is virtual-economy activity
   * and must never be reported as revenue or added to AdMob earnings. Every emitter
   * calls `spendCoins(price)` first, so the direction is always coins OUT.
   *
   * LEGACY NAME. `shop_purchase_with_coins` is the canonical name; this one is kept
   * forever so builds that predate the rename keep validating. See
   * `CANONICAL_EVENT_ALIASES` in worker/analyticsDO.ts - the two are folded into one
   * counter at ingestion, so they are never counted twice.
   */
  purchase_completed: { productType: "penColor" | "penSkin" | "chestKey" | "megaCard"; tier: string; price: number };
  /** Canonical name for the coin-funded Shop unlock above; identical params. Not yet emitted by any client - see the rename note in AGENT_NOTES.md. */
  shop_purchase_with_coins: { productType: "penColor" | "penSkin" | "chestKey" | "megaCard"; tier: string; price: number; inkTrialBefore?: InkTrialBefore; inkRefill?: number };
  mega_card_unlocked: { rarity: "rare" | "epic" | "legendary" };
  artist_pack_link_clicked: { artistKey: string; packKey: string; hasAffiliate: boolean };
  game_started: { gameType: GameType; category: CategoryOrCustom; contentKey: string } & RunRoundField;
  // Coin-earning modes append GameCompletedCoins (coins this game paid + resulting
  // balance BUCKET) - see economyAnalytics.ts. Optional and all-or-nothing, so every
  // older client's three-key payload stays valid.
  //
  // 0.57: a Classic game_completed may also carry NextGameContext (nextOutcome + ifxCell) - see there.
  game_completed: GameCompletedParams & RunRoundField;
  result_shared: { gameType: GameType; category: CategoryOrCustom; contentKey: string };
  // Daily challenge episode referenced a shape this client couldn't resolve
  // (old cached catalog / offline) and a safe local substitute was played
  // instead. Opaque content ids only - never player/device data.
  daily_shape_fallback: { contentKey: string; substituteKey: string; hadCache: boolean };
  // Rewarded ad lifecycle (emitted only by src/services/ads/adAnalytics.ts).
  // `placement` and `reason` are closed unions owned by the ads module - never
  // free text, so no SDK error detail or sensitive info can reach analytics.
  // 0.56: the optional fields are bounded diagnostics (ads/adDiagnostics.ts), carried on the
  // events that already existed - never a new event. All absent from an older client.
  rewarded_ad_requested: { placement: RewardedAdPlacement; stateAtTap?: RewardedTapState };
  rewarded_ad_loaded: { placement: RewardedAdPlacement; source?: AdLoadSource; latency?: AdLatencyBucket };
  rewarded_ad_shown: { placement: RewardedAdPlacement };
  rewarded_ad_completed: { placement: RewardedAdPlacement };
  rewarded_ad_dismissed: { placement: RewardedAdPlacement };
  rewarded_ad_unavailable: RewardedAdFailureParams;
  rewarded_ad_failed: RewardedAdFailureParams;
  // Interstitial A/B experiment (emitted only by src/services/ads/interstitialController.ts).
  // Android-only, Shape Challenge only. Every value is a closed set from
  // ads/interstitialConfigSchema.ts; no opportunity id, no SDK message.
  /** One per consumed opportunity, in either arm. `reason` accompanies show_failed and nothing else. */
  interstitial_checkpoint: InterstitialCheckpointParams;
  /** The next eligible Shape Challenge game_started in the same session after a checkpoint. 0.57: participant context (ifx*) rides along when present. */
  interstitial_continuation: InterstitialContinuationParams;
  /** Rewarded experiment: the next Classic game_started in the same session after an offer (absence = abandonment after the offer). */
  reward_continuation: { arm: RewardExperimentArm; offerNumber: number; outcome: RewardOfferOutcome };
  /** A background interstitial load that produced no ad, with the bounded reason (from the GMA numeric code). */
  interstitial_load_failed: { reason: InterstitialFailureReason; attempt?: 1 | 2; code?: number; latency?: AdLatencyBucket };
  /** The SDK's own Dismissed callback - never inferred from the page becoming visible. */
  interstitial_dismissed: Record<string, never>;
  // Reward-offer UX funnel (emitted only by src/components/DoubleCoinsOffer.tsx).
  // A DIFFERENT, coarser layer than the rewarded_ad_* SDK-lifecycle events above:
  // these track what the PLAYER did/saw in the offer banner, not what the SDK did.
  // Funnel: offer_shown -> (skipped | ad_started -> (ad_completed | ad_failed)).
  // fallback_used is retained for historical data only: the math-quiz path it tracked
  // is now dev-only, so user-facing builds never emit it. `placement` only - no PII,
  // no new identifiers.
  //
  // Economy context (RewardOfferEconomy, appended by every current client): the
  // player's balance BUCKET, the offer's base reward and multiplier, whether a
  // rewarded ad could actually be served when the offer rendered, the next unlock
  // target and the shortfall to it. Optional and all-or-nothing, so older clients'
  // placement-only payloads stay valid.
  reward_offer_shown: RewardOfferParams;
  reward_ad_started: RewardOfferParams;
  reward_ad_completed: RewardOfferParams;
  reward_ad_failed: RewardOfferParams;
  reward_skipped: RewardOfferParams & { skipStage?: RewardSkipStage };
  reward_fallback_used: { placement: RewardedAdPlacement };
  // The SAME offer funnel, for the periodic 3× bonus round only (app/bonusRewardRound.ts).
  // Mirrored EVENT NAMES rather than a `multiplier`/`rewardType` param, because the
  // Worker aggregates by event name and keeps only total + byPlatform for these events -
  // params never reach storage (even `placement` is validated and then dropped), so a
  // new field would be silently discarded and could never be reported on. A ×3 round
  // emits only these, never the plain ones, so the two sets stay disjoint and the
  // existing reward_* counts remain a clean ×2-only baseline.
  reward_bonus_offer_shown: RewardOfferParams;
  reward_bonus_ad_started: RewardOfferParams;
  reward_bonus_ad_completed: RewardOfferParams;
  reward_bonus_ad_failed: RewardOfferParams;
  reward_bonus_skipped: RewardOfferParams & { skipStage?: RewardSkipStage };
  /** The one-per-session nudge after 3 consecutive skips actually rendered. */
  reward_reminder_shown: { placement: RewardedAdPlacement };
  /** The one-time "watch a short ad to double" explainer actually rendered - fires at
   * most once per player, on whichever reward offer they met first. */
  reward_double_tutorial_shown: { placement: RewardedAdPlacement };
  /** The one-time result-screen callout pointing at the continue action rendered. */
  result_actions_tutorial_shown: { placement: RewardedAdPlacement };
  /** Create Challenge feature discovery. No params: the prompt has no placement of
   * its own and we deliberately add no attribution plumbing for it. */
  create_discovery_shown: Record<string, never>;
  create_discovery_accepted: Record<string, never>;
  // --- Coin economy (src/services/economyAnalytics.ts) ------------------------
  // Balances are buckets only (economyBuckets.ts). coin_spent and
  // progression_milestone are EXACT (never sampled, durable ledger); coin_earned is
  // telemetry and covers only the sources no existing event carries.
  /** Every coin spend, from coinsStore.spendCoins - the sink is a required argument there. */
  // 0.60.0: a Streak Save purchase also carries the streak it protects (streakDay bucket of the current streak).
  coin_spent: { coinSink: CoinSink; price: number; balanceBucket: BalanceBucket; gamesBucket: GamesBucket; playerAgeBucket: PlayerAgeBucket; spendOrdinal: SpendOrdinal; streakDay?: StreakDayBucket };
  /** Once-per-player progression points (category_unlocked once per paid category). categoryOrdinal is 0 except on category_unlocked. */
  // 0.60.0: returned_d1 / returned_d7 also carry the interstitial arm (+ cell for a participant) and whether the player
  // had the streak reminder on - so D1 / D7 can be read per experiment arm and per reminder choice.
  progression_milestone: {
    milestone: EconomyMilestone;
    categoryOrdinal: number;
    balanceBucket: BalanceBucket;
    gamesBucket: GamesBucket;
    playerAgeBucket: PlayerAgeBucket;
    interstitialArm?: RewardInterstitialArm;
    ifxCell?: InterstitialCellId;
    reminderOn?: boolean;
    /** 0.61.0: return milestones only - whether this player had played Classic Run by then (the cannibalization read). */
    runsPlayed?: boolean;
  };
  /** Coins from sources that are not a game completion (achievements, chests, daily prizes), summed per source per tick. */
  /** streakDay + streakRoute: 0.59.0, only on coinSource daily_streak rows, always together. */
  // 0.60.0: a streak day's row also carries how many Streak Saves that day used (0..2).
  coin_earned: { coinSource: CoinEarnedSource; amount: number; balanceBucket: BalanceBucket; streakDay?: StreakDayBucket; streakRoute?: StreakRoute; savesUsed?: number };
  /** A challenge was created and saved - from the discovery prompt or anywhere else,
   * so this doubles as the overall "challenges created" measure. */
  challenge_created: Record<string, never>;

  // --- Web -> Google Play install funnel -----------------------------------
  // A pair, and it has to be a pair: the click alone cannot tell a surface that
  // converts well from one that is simply shown far more often, so the
  // impression is the denominator of a per-surface CTR
  // (play_store_click / play_store_cta_shown, split by `surface`).
  //
  // Unlike most non-funnel events, `surface` is NOT dropped on ingest - the
  // Worker keeps a bounded `bySurface` map for exactly these two events, which
  // is what makes the split reportable at all. Emitted on the WEB only; the
  // Android app never renders a CTA to its own listing.
  /** The CTA actually rendered - once per genuine appearance, never per rerender (app/playStoreCta.ts). */
  play_store_cta_shown: { surface: PlayStoreSurfaceParam };
  /** The player opened the Play Store listing from that CTA. */
  play_store_click: { surface: PlayStoreSurfaceParam };

  // --- 0.57: foreground play-session segment summary ----------------------------
  /**
   * One per foreground play segment that contained at least one completed Classic game, emitted when the app
   * genuinely goes to the background (never for an AdMob full-screen pause). Android only. TELEMETRY class: AE
   * only, never an exact/ledger event. Aggregate counters and the effective interstitial rules only - no
   * identifier of any kind. See src/services/ads/playSegmentSummary.ts.
   */
  session_summary: SessionSummaryParams;
  /**
   * 0.61.0: one per finished Classic Run (out of hearts with no Continue taken, or ended by the player). TELEMETRY class:
   * AE only, never an exact/ledger event, no extra request (rides the batch). Bounded counts and buckets only - no id,
   * no balance, no run id. See runs/runStore.ts endActiveRun().
   */
  run_ended: RunEndedParams;
  // --- 0.58.0: Rewarded Ink Trial lifecycle ------------------------------------
  /**
   * One row per lifecycle stage of one Trial (granted after a completed rewarded ad, started on the first play that
   * really draws with the Trial ink, completed after the last of its plays, the Try -> Buy CTA shown, and its one
   * outcome). At most 5 rows per Trial, never per use. EXACT (ledger) - low volume and a business decision.
   * `inkSurface` = where the stage happened. No identifier, no balance, no price.
   */
  ink_trial: InkTrialParams;
};

/**
 * Optional multi-cell interstitial experiment context (0.57), present only for an experiment participant and
 * ALL OR NOTHING (cell + version + cap together). Never an installation id, bucket or hash.
 */
export type InterstitialIfxContext = { ifxCell?: InterstitialCellId; ifxVersion?: number; ifxCap?: number };
export type InterstitialContinuationParams = { arm: InterstitialArm; outcome: InterstitialOutcome; gamesBetweenAds: number } & InterstitialIfxContext;

/**
 * What the checkpoint before a Classic game ended in, carried by that NEXT game's game_completed: a Classic game
 * that starts after an opportunity and then completes (a start that never completes = abandonment, simply no
 * completion). Mirrors INTERSTITIAL_OUTCOMES, with the control arm's "suppressed" named apart so it stays
 * distinguishable from a treatment one.
 */
export const NEXT_GAME_OUTCOMES = ["shown", "not_ready", "show_failed", "suppressed", "control", "control_suppressed"] as const;
export type NextGameOutcome = (typeof NEXT_GAME_OUTCOMES)[number];
/** nextOutcome and (participants only) ifxCell: both optional on the event, ifxCell only alongside nextOutcome, Classic only. */
export type NextGameContext = { nextOutcome: NextGameOutcome; ifxCell?: InterstitialCellId };
export type GameCompletedParams =
  | { gameType: GameType; category: CategoryOrCustom; contentKey: string }
  | ({ gameType: GameType; category: CategoryOrCustom; contentKey: string } & GameCompletedCoins)
  | ({ gameType: GameType; category: CategoryOrCustom; contentKey: string } & NextGameContext)
  | ({ gameType: GameType; category: CategoryOrCustom; contentKey: string } & GameCompletedCoins & NextGameContext);

/** Per-segment counters, all capped at SESSION_SUMMARY_MAX_COUNT; see the validator for the consistency rules. */
export const SESSION_SUMMARY_MAX_COUNT = 99;
export type SessionSummaryParams = {
  arm: InterstitialArm;
  /** Completed Classic games in the segment, 1..99 (a segment with none emits nothing). */
  classicGames: number;
  /** Interstitial opportunities consumed in the segment (any outcome), 0..99. */
  checkpoints: number;
  /** Interstitials actually shown (<= checkpoints). */
  shown: number;
  /** Treatment opportunities with no ad ready (<= checkpoints). */
  notReady: number;
  /** 1 = a second opportunity became due or was reached within the segment. */
  secondReached: 0 | 1;
  /** Rewarded ads shown during the segment (any placement). */
  rewardedShown: number;
  /** Rewarded offers deferred because an interstitial won the result-screen lane. */
  rewardedDeferred: number;
  /** The effective cadence / session cap in force (the baseline's, or the participant's cell's). */
  cadence: number;
  cap: number;
  /** Participant only, both together (the cap already travels as `cap`). */
  ifxCell?: InterstitialCellId;
  ifxVersion?: number;
};

/**
 * Control records only `control` (or `suppressed`); treatment never records `control`.
 * show_failed is the one outcome that carries a reason.
 */
/**
 * 0.56 readiness diagnostics on a treatment checkpoint (all optional, all bounded): the attempt
 * count for this opportunity (1|2, absent = none was made), the numeric GMA code of the last
 * failed load, why nothing was ready (not_ready only), and the loaded ad's load latency.
 */
export type InterstitialCheckpointDiag = { attempt?: 1 | 2; code?: number; notReadyCause?: AdNotReadyCause; latency?: AdLatencyBucket };

export type RewardedAdFailureParams = {
  placement: RewardedAdPlacement;
  reason: AdFailureReason;
  source?: AdLoadSource;
  code?: number;
  stateAtTap?: RewardedTapState;
  cause?: AdNotReadyCause;
  latency?: AdLatencyBucket;
};

/**
 * 0.60.0: the player's lifetime Classic games at the checkpoint (both arms, optional).
 * 0.61.0: `lane: "run"` marks an opportunity of Classic Run's OWN interstitial lane (runInterstitials.ts); Classic rows
 * never carry it, so every Classic series stays byte-identical and comparable with the history.
 */
type CheckpointExperience = { gamesBucket?: GamesBucket; lane?: "run" };

/** 0.61.0: a Classic Run round's number within its run (1..999), on that round's game_started / game_completed only. */
export type RunRoundField = { roundIndex?: number };
export const MAX_RUN_ROUND = 999;
export const RUN_END_REASONS = ["out", "quit"] as const;
export type RunEndReason = (typeof RUN_END_REASONS)[number];
/** Lifetime finished runs including this one - repeat play without any identifier. */
export const RUNS_BUCKETS = ["1", "2", "3_5", "6_10", "11_plus"] as const;
export type RunsBucket = (typeof RUNS_BUCKETS)[number];
export function runsBucket(finished: number): RunsBucket {
  return finished <= 1 ? "1" : finished === 2 ? "2" : finished <= 5 ? "3_5" : finished <= 10 ? "6_10" : "11_plus";
}
export type RunEndedParams = {
  /** out = hearts ran out and no (further) Continue was taken; quit = ended by the player while still playing. */
  endReason: RunEndReason;
  hits: number;
  /** Rounds played and scored, 0..999 (0 = ended before the first round was scored). */
  roundCount: number;
  /** Continues taken (0..3), of which via a rewarded ad (the rest paid with coins). */
  continuesUsed: number;
  continueAds: number;
  /** Times the Continue screen was offered (0..3; >= continuesUsed). */
  continueOffers: number;
  /** The run qualified for the ×3 offer (bonus > 0 and today's ×3 cap open) - the offer's denominator. */
  x3Eligible: boolean;
  /** Coins the run paid (milestones + Classic progress) - ×3 is reported apart (coin_earned run_multiplier). */
  coinsEarned: number;
  newBest: boolean;
  runsBucket: RunsBucket;
};
export type InterstitialCheckpointParams =
  | ({ arm: "control"; outcome: "control" | "suppressed"; gamesBetweenAds: number } & InterstitialIfxContext & CheckpointExperience)
  | ({ arm: "treatment"; outcome: "not_ready" | "shown" | "suppressed"; gamesBetweenAds: number } & InterstitialCheckpointDiag & InterstitialIfxContext & CheckpointExperience)
  | ({ arm: "treatment"; outcome: "show_failed"; gamesBetweenAds: number; reason: InterstitialFailureReason } & InterstitialCheckpointDiag & InterstitialIfxContext & CheckpointExperience);

export type AnalyticsEventName = keyof EventParamsMap;

export const ANALYTICS_EVENT_NAMES: AnalyticsEventName[] = [
  "app_open",
  "install_attributed",
  "first_open",
  "shape_completed",
  "shape_practice_completed",
  "purchase_completed",
  "shop_purchase_with_coins",
  "mega_card_unlocked",
  "artist_pack_link_clicked",
  "game_started",
  "game_completed",
  "result_shared",
  "daily_shape_fallback",
  "rewarded_ad_requested",
  "rewarded_ad_loaded",
  "rewarded_ad_shown",
  "rewarded_ad_completed",
  "rewarded_ad_dismissed",
  "rewarded_ad_unavailable",
  "rewarded_ad_failed",
  "interstitial_checkpoint",
  "interstitial_continuation",
  "reward_continuation",
  "interstitial_load_failed",
  "interstitial_dismissed",
  "reward_offer_shown",
  "reward_ad_started",
  "reward_ad_completed",
  "reward_ad_failed",
  "reward_skipped",
  "reward_fallback_used",
  "reward_bonus_offer_shown",
  "reward_bonus_ad_started",
  "reward_bonus_ad_completed",
  "reward_bonus_ad_failed",
  "reward_bonus_skipped",
  "reward_reminder_shown",
  "reward_double_tutorial_shown",
  "result_actions_tutorial_shown",
  "create_discovery_shown",
  "create_discovery_accepted",
  "challenge_created",
  "coin_spent",
  "progression_milestone",
  "coin_earned",
  "play_store_cta_shown",
  "play_store_click",
  "session_summary",
  "ink_trial",
  "mp_room_created",
  "mp_player_joined",
  "mp_game_started",
  "mp_round_completed",
  "mp_game_finished",
  "mp_rematch",
  "mp_disconnect",
  "pp_game_started",
  "pp_round_completed",
  "pp_game_finished",
  "pp_rematch",
  "pp_abandoned",
  "game_mode_selected",
  "mp_resume_offered",
  "mp_resume_success",
  "mp_resume_failed",
  "mp_leave_confirmed",
  "mp_leave_cancelled",
  "social_points_awarded",
  "social_rank_up",
  "tutorial_completed",
  "tutorial_skipped",
  "run_ended",
];

export type ValidationResult<E extends AnalyticsEventName> =
  | { valid: true; params: EventParamsMap[E] }
  | { valid: false };

const CATEGORY_IDS: CategoryId[] = CATEGORIES.map((c) => c.id);
const GAME_TYPES: GameType[] = [
  "shapeChallenge",
  "dailyChallenge",
  "megaChallenge",
  "artistPack",
  "specialChallenge",
  "customChallenge",
  "seoPractice",
  "playTogether",
  "classicRun",
];
const PRODUCT_TYPES = ["penColor", "penSkin", "chestKey", "megaCard"] as const;
const MEGA_RARITIES = ["rare", "epic", "legendary"] as const;

const MAX_STRING_LENGTH = 64;
const MAX_PRICE = 100_000;
// Opaque content identifiers only - letters, digits, dash, underscore, colon (e.g. "daily:42").
const SAFE_STRING_PATTERN = /^[A-Za-z0-9_:-]{1,64}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** True only if `obj`'s keys are exactly `keys` (no extras, none missing) - the "no partial/loose match" guarantee. */
function hasExactKeys(obj: Record<string, unknown>, keys: string[]): boolean {
  const objKeys = Object.keys(obj);
  if (objKeys.length !== keys.length) return false;
  return keys.every((k) => objKeys.includes(k));
}

function isSafeString(value: unknown): value is string {
  return typeof value === "string" && value.length <= MAX_STRING_LENGTH && SAFE_STRING_PATTERN.test(value);
}

function isBoolean(value: unknown): value is boolean {
  return typeof value === "boolean";
}

/** 2-8, the room's own bounds. A value outside them means a bug, not data worth keeping. */
function isPlayerCount(value: unknown): value is number {
  return isIntInRange(value, 1, 8);
}

/**
 * Every length ever offered. 3 is new in 0.57.0; 15 stays valid because installed 0.55/0.56 clients can still
 * play and report 15-round games. Kept literal (no import of the multiplayer protocol) like the rest of this file.
 */
function isRoundCountParam(value: unknown): value is number {
  return value === 3 || value === 5 || value === 10 || value === 15;
}

function isDifficultyParam(value: unknown): value is MultiplayerDifficultyParam {
  return typeof value === "string" && (MP_DIFFICULTY_PARAMS as readonly string[]).includes(value);
}

function isIntInRange(value: unknown, min: number, max: number): value is number {
  return typeof value === "number" && Number.isInteger(value) && value >= min && value <= max;
}

function isFinitePrice(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= MAX_PRICE;
}

function isCategoryOrCustom(value: unknown): value is CategoryOrCustom {
  return value === "custom" || (typeof value === "string" && (CATEGORY_IDS as string[]).includes(value));
}

/** Exported for worker/analyticsDO.ts's country x game-type breakout, which must not open a counter key for a gameType this schema would have rejected. */
export function isGameType(value: unknown): value is GameType {
  return typeof value === "string" && (GAME_TYPES as string[]).includes(value);
}

type Validator<E extends AnalyticsEventName> = (params: unknown) => ValidationResult<E>;

const VALIDATORS: { [E in AnalyticsEventName]: Validator<E> } = {
  app_open: (p) => validateNoParams(p),
  install_attributed: (p) => validateNoParams(p),
  first_open: (p) => {
    if (!isRecord(p) || !hasExactKeys(p, ["installAge"])) return { valid: false };
    if (!isInstallAgeParam(p.installAge)) return { valid: false };
    return { valid: true, params: { installAge: p.installAge } };
  },
  mp_room_created: (p) => {
    if (!isRecord(p) || !hasExactKeys(p, ["roundCount", "difficulty"])) return { valid: false };
    if (!isRoundCountParam(p.roundCount) || !isDifficultyParam(p.difficulty)) return { valid: false };
    return { valid: true, params: { roundCount: p.roundCount, difficulty: p.difficulty } };
  },
  mp_player_joined: (p) => {
    if (!isRecord(p) || !hasExactKeys(p, ["playerCount"])) return { valid: false };
    if (!isPlayerCount(p.playerCount)) return { valid: false };
    return { valid: true, params: { playerCount: p.playerCount } };
  },
  mp_game_started: (p) => {
    // Two exact shapes: the original three keys (older builds, and a repeat of an already-counted game) or
    // those plus mpDailyOrdinal. No other key combination is accepted.
    if (!isRecord(p)) return { valid: false };
    const withOrdinal = hasExactKeys(p, ["playerCount", "roundCount", "difficulty", "mpDailyOrdinal"]);
    if (!withOrdinal && !hasExactKeys(p, ["playerCount", "roundCount", "difficulty"])) return { valid: false };
    if (!isPlayerCount(p.playerCount) || !isRoundCountParam(p.roundCount) || !isDifficultyParam(p.difficulty)) return { valid: false };
    if (withOrdinal) {
      if (!isIntInRange(p.mpDailyOrdinal, 1, 7)) return { valid: false };
      return { valid: true, params: { playerCount: p.playerCount, roundCount: p.roundCount, difficulty: p.difficulty, mpDailyOrdinal: p.mpDailyOrdinal } };
    }
    return { valid: true, params: { playerCount: p.playerCount, roundCount: p.roundCount, difficulty: p.difficulty } };
  },
  mp_round_completed: (p) => {
    if (!isRecord(p) || !hasExactKeys(p, ["roundIndex", "playerCount", "submitted"])) return { valid: false };
    if (!isIntInRange(p.roundIndex, 0, 14) || !isPlayerCount(p.playerCount) || !isBoolean(p.submitted)) return { valid: false };
    return { valid: true, params: { roundIndex: p.roundIndex, playerCount: p.playerCount, submitted: p.submitted } };
  },
  mp_game_finished: (p) => {
    if (!isRecord(p) || !hasExactKeys(p, ["playerCount", "roundCount"])) return { valid: false };
    if (!isPlayerCount(p.playerCount) || !isRoundCountParam(p.roundCount)) return { valid: false };
    return { valid: true, params: { playerCount: p.playerCount, roundCount: p.roundCount } };
  },
  mp_rematch: (p) => {
    if (!isRecord(p) || !hasExactKeys(p, ["playerCount"])) return { valid: false };
    if (!isPlayerCount(p.playerCount)) return { valid: false };
    return { valid: true, params: { playerCount: p.playerCount } };
  },
  mp_disconnect: (p) => {
    if (!isRecord(p) || !hasExactKeys(p, ["phase"])) return { valid: false };
    if (typeof p.phase !== "string" || !(MP_PHASE_PARAMS as readonly string[]).includes(p.phase)) return { valid: false };
    return { valid: true, params: { phase: p.phase as MultiplayerPhaseParam } };
  },
  pp_game_started: (p) => {
    if (!isRecord(p) || !hasExactKeys(p, ["playerCount", "roundCount", "difficulty"])) return { valid: false };
    if (!isPlayerCount(p.playerCount) || !isRoundCountParam(p.roundCount) || !isDifficultyParam(p.difficulty)) return { valid: false };
    return { valid: true, params: { playerCount: p.playerCount, roundCount: p.roundCount, difficulty: p.difficulty } };
  },
  pp_round_completed: (p) => {
    if (!isRecord(p) || !hasExactKeys(p, ["roundIndex", "playerCount", "submitted"])) return { valid: false };
    if (!isIntInRange(p.roundIndex, 0, 14) || !isPlayerCount(p.playerCount) || !isBoolean(p.submitted)) return { valid: false };
    return { valid: true, params: { roundIndex: p.roundIndex, playerCount: p.playerCount, submitted: p.submitted } };
  },
  pp_game_finished: (p) => {
    if (!isRecord(p) || !hasExactKeys(p, ["playerCount", "roundCount"])) return { valid: false };
    if (!isPlayerCount(p.playerCount) || !isRoundCountParam(p.roundCount)) return { valid: false };
    return { valid: true, params: { playerCount: p.playerCount, roundCount: p.roundCount } };
  },
  pp_rematch: (p) => {
    if (!isRecord(p) || !hasExactKeys(p, ["playerCount"])) return { valid: false };
    if (!isPlayerCount(p.playerCount)) return { valid: false };
    return { valid: true, params: { playerCount: p.playerCount } };
  },
  pp_abandoned: (p) => {
    if (!isRecord(p) || !hasExactKeys(p, ["roundIndex", "playerCount", "roundCount"])) return { valid: false };
    if (!isIntInRange(p.roundIndex, 0, 14) || !isPlayerCount(p.playerCount) || !isRoundCountParam(p.roundCount)) return { valid: false };
    return { valid: true, params: { roundIndex: p.roundIndex, playerCount: p.playerCount, roundCount: p.roundCount } };
  },
  game_mode_selected: (p) => {
    if (!isRecord(p) || !hasExactKeys(p, ["mode"])) return { valid: false };
    if (typeof p.mode !== "string" || !(GAME_MODE_PARAMS as readonly string[]).includes(p.mode)) return { valid: false };
    return { valid: true, params: { mode: p.mode as GameModeParam } };
  },
  mp_resume_offered: (p) => validateNoParams(p),
  mp_resume_success: (p) => validateNoParams(p),
  mp_resume_failed: (p) => validateNoParams(p),
  mp_leave_confirmed: (p) => validateNoParams(p),
  mp_leave_cancelled: (p) => validateNoParams(p),
  social_points_awarded: (p) => {
    if (!isRecord(p) || !hasExactKeys(p, ["source", "amount"])) return { valid: false };
    if (typeof p.source !== "string" || !(SOCIAL_SOURCE_PARAMS as readonly string[]).includes(p.source)) return { valid: false };
    // 1-3 today; the range is deliberately narrow so a bug that pays out
    // something absurd is dropped rather than recorded.
    if (!isIntInRange(p.amount, 1, 10)) return { valid: false };
    return { valid: true, params: { source: p.source as SocialSourceParam, amount: p.amount } };
  },
  social_rank_up: (p) => {
    if (!isRecord(p) || !hasExactKeys(p, ["source", "newRank"])) return { valid: false };
    if (typeof p.source !== "string" || !(SOCIAL_SOURCE_PARAMS as readonly string[]).includes(p.source)) return { valid: false };
    if (typeof p.newRank !== "string" || !(SOCIAL_RANK_PARAMS as readonly string[]).includes(p.newRank)) return { valid: false };
    return { valid: true, params: { source: p.source as SocialSourceParam, newRank: p.newRank as SocialRankParam } };
  },
  tutorial_completed: (p) => validateTutorialEvent(p),
  tutorial_skipped: (p) => validateTutorialEvent(p),
  shape_completed: (p) => validateRoundResultEvent(p),
  shape_practice_completed: (p) => validateRoundResultEvent(p),
  // One validator, deliberately shared: the legacy and canonical names describe the
  // SAME coin-funded Shop unlock, so their params must never be able to drift apart.
  purchase_completed: (p) => validateCoinShopPurchase(p),
  shop_purchase_with_coins: (p) => validateCoinShopPurchase(p),
  mega_card_unlocked: (p) => {
    if (!isRecord(p) || !hasExactKeys(p, ["rarity"])) return { valid: false };
    const { rarity } = p;
    if (typeof rarity !== "string" || !(MEGA_RARITIES as readonly string[]).includes(rarity)) return { valid: false };
    return { valid: true, params: { rarity: rarity as EventParamsMap["mega_card_unlocked"]["rarity"] } };
  },
  artist_pack_link_clicked: (p) => {
    if (!isRecord(p) || !hasExactKeys(p, ["artistKey", "packKey", "hasAffiliate"])) return { valid: false };
    const { artistKey, packKey, hasAffiliate } = p;
    if (!isSafeString(artistKey) || !isSafeString(packKey)) return { valid: false };
    if (!isBoolean(hasAffiliate)) return { valid: false };
    return { valid: true, params: { artistKey, packKey, hasAffiliate } };
  },
  game_started: (p) => withRunRound<"game_started">(p, (q) => validateFunnelEvent<"game_started">(q)),
  game_completed: (p) => withRunRound<"game_completed">(p, (q) => validateGameCompleted(q)),
  run_ended: (p) => validateRunEnded(p),
  result_shared: (p) => validateFunnelEvent(p),
  daily_shape_fallback: (p) => {
    if (!isRecord(p) || !hasExactKeys(p, ["contentKey", "substituteKey", "hadCache"])) return { valid: false };
    const { contentKey, substituteKey, hadCache } = p;
    if (!isSafeString(contentKey) || !isSafeString(substituteKey) || !isBoolean(hadCache)) return { valid: false };
    return { valid: true, params: { contentKey, substituteKey, hadCache } };
  },
  rewarded_ad_requested: (p) => validateRewardedRequested(p),
  rewarded_ad_loaded: (p) => validateRewardedLoaded(p),
  rewarded_ad_shown: (p) => validateAdEvent(p),
  rewarded_ad_completed: (p) => validateAdEvent(p),
  rewarded_ad_dismissed: (p) => validateAdEvent(p),
  rewarded_ad_unavailable: (p) => validateAdFailureEvent(p),
  rewarded_ad_failed: (p) => validateAdFailureEvent(p),
  interstitial_checkpoint: (p) => validateInterstitialCheckpoint(p),
  interstitial_continuation: (p) => {
    if (!isRecord(p) || !hasKeysWithin(p, ["arm", "outcome", "gamesBetweenAds"], IFX_CONTEXT_KEYS)) return { valid: false };
    const { arm, outcome, gamesBetweenAds } = p;
    if (!isInterstitialArm(arm) || !isInterstitialOutcome(outcome) || !isEffectiveInterstitialCadence(gamesBetweenAds)) return { valid: false };
    if (!isArmOutcomePair(arm, outcome)) return { valid: false };
    const ifx = validateIfxContext(p);
    if (ifx === null) return { valid: false };
    return { valid: true, params: { arm, outcome, gamesBetweenAds, ...ifx } };
  },
  reward_continuation: (p) => {
    if (!isRecord(p) || !hasExactKeys(p, ["arm", "offerNumber", "outcome"])) return { valid: false };
    const { arm, offerNumber, outcome } = p;
    if (!isOneOf(REWARD_EXPERIMENT_ARMS, arm) || !isIntInRange(offerNumber, 1, MAX_OFFER_NUMBER) || !isOneOf(REWARD_OFFER_OUTCOMES, outcome)) return { valid: false };
    return { valid: true, params: { arm, offerNumber, outcome } };
  },
  interstitial_load_failed: (p) => {
    if (!isRecord(p) || !hasKeysWithin(p, ["reason"], ["attempt", "code", "latency"])) return { valid: false };
    if (!isInterstitialFailureReason(p.reason)) return { valid: false };
    if (!optionalField(p, "attempt", isAdAttempt) || !optionalField(p, "code", isAdErrorCode) || !optionalField(p, "latency", isAdLatencyBucket)) return { valid: false };
    return {
      valid: true,
      params: {
        reason: p.reason,
        ...("attempt" in p ? { attempt: p.attempt as 1 | 2 } : {}),
        ...("code" in p ? { code: p.code as number } : {}),
        ...("latency" in p ? { latency: p.latency as AdLatencyBucket } : {}),
      },
    };
  },
  interstitial_dismissed: (p) => validateNoParams(p),
  reward_offer_shown: (p) => validateRewardOfferEvent(p),
  reward_ad_started: (p) => validateRewardOfferEvent(p),
  reward_ad_completed: (p) => validateRewardOfferEvent(p),
  reward_ad_failed: (p) => validateRewardOfferEvent(p),
  reward_skipped: (p) => validateRewardSkipEvent<"reward_skipped">(p),
  reward_fallback_used: (p) => validateAdEvent(p),
  reward_bonus_offer_shown: (p) => validateRewardOfferEvent(p),
  reward_bonus_ad_started: (p) => validateRewardOfferEvent(p),
  reward_bonus_ad_completed: (p) => validateRewardOfferEvent(p),
  reward_bonus_ad_failed: (p) => validateRewardOfferEvent(p),
  reward_bonus_skipped: (p) => validateRewardSkipEvent<"reward_bonus_skipped">(p),
  reward_reminder_shown: (p) => validateAdEvent(p),
  reward_double_tutorial_shown: (p) => validateAdEvent(p),
  result_actions_tutorial_shown: (p) => validateAdEvent(p),
  create_discovery_shown: (p) => validateNoParams(p),
  create_discovery_accepted: (p) => validateNoParams(p),
  challenge_created: (p) => validateNoParams(p),
  coin_spent: (p) => {
    if (!isRecord(p) || !hasKeysWithin(p, ["coinSink", "price", "balanceBucket", "gamesBucket", "playerAgeBucket", "spendOrdinal"], ["streakDay"])) return { valid: false };
    const { coinSink, price, balanceBucket, gamesBucket, playerAgeBucket, spendOrdinal } = p;
    if (!isOneOf(COIN_SINKS, coinSink) || !isIntInRange(price, 1, MAX_ECONOMY_COINS)) return { valid: false };
    if (!isOneOf(BALANCE_BUCKETS, balanceBucket) || !isOneOf(GAMES_BUCKETS, gamesBucket)) return { valid: false };
    if (!isOneOf(PLAYER_AGE_BUCKETS, playerAgeBucket) || !isOneOf(SPEND_ORDINALS, spendOrdinal)) return { valid: false };
    const base = { coinSink, price, balanceBucket, gamesBucket, playerAgeBucket, spendOrdinal };
    if (!("streakDay" in p)) return { valid: true, params: base };
    // 0.60.0: only a Streak Save purchase carries the streak it protects.
    if (coinSink !== "streak_save" || !isOneOf(STREAK_DAY_BUCKETS, p.streakDay)) return { valid: false };
    return { valid: true, params: { ...base, streakDay: p.streakDay } };
  },
  progression_milestone: (p) => {
    if (!isRecord(p) || !hasKeysWithin(p, ["milestone", "categoryOrdinal", "balanceBucket", "gamesBucket", "playerAgeBucket"], ["interstitialArm", "ifxCell", "reminderOn", "runsPlayed"])) {
      return { valid: false };
    }
    const { milestone, categoryOrdinal, balanceBucket, gamesBucket, playerAgeBucket } = p;
    if (!isOneOf(ECONOMY_MILESTONES, milestone)) return { valid: false };
    // 1..64 on category_unlocked (the nth paid category), 0 on every other milestone.
    if (milestone === "category_unlocked" ? !isIntInRange(categoryOrdinal, 1, 64) : categoryOrdinal !== 0) return { valid: false };
    if (!isOneOf(BALANCE_BUCKETS, balanceBucket) || !isOneOf(GAMES_BUCKETS, gamesBucket) || !isOneOf(PLAYER_AGE_BUCKETS, playerAgeBucket)) return { valid: false };
    const base = { milestone, categoryOrdinal: categoryOrdinal as number, balanceBucket, gamesBucket, playerAgeBucket };
    const hasContext = "interstitialArm" in p || "ifxCell" in p || "reminderOn" in p || "runsPlayed" in p;
    if (!hasContext) return { valid: true, params: base };
    // 0.60.0: only the two return milestones carry context - the arm and the reminder choice always, the cell only for
    // an experiment participant (never with arm "none").
    if (!isOneOf(RETURN_MILESTONES, milestone) || !isOneOf(REWARD_INTERSTITIAL_ARMS, p.interstitialArm) || !isBoolean(p.reminderOn)) return { valid: false };
    if ("ifxCell" in p && (!isOneOf(INTERSTITIAL_CELL_IDS, p.ifxCell) || p.interstitialArm === "none")) return { valid: false };
    if ("runsPlayed" in p && !isBoolean(p.runsPlayed)) return { valid: false };
    return {
      valid: true,
      params: {
        ...base,
        interstitialArm: p.interstitialArm,
        reminderOn: p.reminderOn,
        ...("ifxCell" in p ? { ifxCell: p.ifxCell as InterstitialCellId } : {}),
        ...("runsPlayed" in p ? { runsPlayed: p.runsPlayed as boolean } : {}),
      },
    };
  },
  coin_earned: (p) => {
    if (!isRecord(p) || !hasKeysWithin(p, ["coinSource", "amount", "balanceBucket"], ["streakDay", "streakRoute", "savesUsed"])) return { valid: false };
    const { coinSource, amount, balanceBucket } = p;
    if (!isOneOf(COIN_EARNED_SOURCES, coinSource) || !isIntInRange(amount, 1, MAX_ECONOMY_COINS) || !isOneOf(BALANCE_BUCKETS, balanceBucket)) return { valid: false };
    const hasStreak = "streakDay" in p || "streakRoute" in p || "savesUsed" in p;
    if (!hasStreak) return { valid: true, params: { coinSource, amount, balanceBucket } };
    // A streak day's row only: both fields, both from their closed lists.
    if (coinSource !== "daily_streak" || !isOneOf(STREAK_DAY_BUCKETS, p.streakDay) || !isOneOf(STREAK_ROUTES, p.streakRoute)) return { valid: false };
    // 0.60.0: optional, only on a streak day's row (Saves that day used, 0..2).
    if ("savesUsed" in p && !isIntInRange(p.savesUsed, 0, 2)) return { valid: false };
    return {
      valid: true,
      params: { coinSource, amount, balanceBucket, streakDay: p.streakDay, streakRoute: p.streakRoute, ...("savesUsed" in p ? { savesUsed: p.savesUsed as number } : {}) },
    };
  },
  play_store_cta_shown: (p) => validatePlayStoreEvent(p),
  play_store_click: (p) => validatePlayStoreEvent(p),
  session_summary: (p) => validateSessionSummary(p),
  ink_trial: (p) => {
    if (!isRecord(p) || !hasKeysWithin(p, ["inkStage", "ink", "inkSurface"], ["deferredInterstitial", "inkRefill"])) return { valid: false };
    if (!isOneOf(INK_TRIAL_STAGES, p.inkStage) || !isOneOf(INK_TRIAL_INKS, p.ink) || !isOneOf(INK_SURFACES, p.inkSurface)) return { valid: false };
    // deferredInterstitial: a boolean, and only on cta_shown.
    if ("deferredInterstitial" in p && (p.inkStage !== "cta_shown" || !isBoolean(p.deferredInterstitial))) return { valid: false };
    // inkRefill: the refill block's bounded ordinal.
    if ("inkRefill" in p && !isIntInRange(p.inkRefill, 1, INK_REFILL_BUCKET_MAX)) return { valid: false };
    return {
      valid: true,
      params: {
        inkStage: p.inkStage,
        ink: p.ink,
        inkSurface: p.inkSurface,
        ...("deferredInterstitial" in p ? { deferredInterstitial: p.deferredInterstitial as boolean } : {}),
        ...("inkRefill" in p ? { inkRefill: p.inkRefill as number } : {}),
      },
    };
  },
};

/**
 * The coin-funded Shop unlock, under either of its two names.
 *
 * `price` is a COIN cost. It is validated here and then discarded - no counter
 * breakout stores it - so the amount can never reach a report, let alone a revenue
 * figure. See the doc comment on `purchase_completed` for why that matters.
 */
function validateCoinShopPurchase<E extends "purchase_completed" | "shop_purchase_with_coins">(p: unknown): ValidationResult<E> {
  if (!isRecord(p) || !hasKeysWithin(p, ["productType", "tier", "price"], ["inkTrialBefore", "inkRefill"])) return { valid: false };
  const { productType, tier, price } = p;
  if (typeof productType !== "string" || !(PRODUCT_TYPES as readonly string[]).includes(productType)) return { valid: false };
  if (!isSafeString(tier)) return { valid: false };
  if (!isFinitePrice(price)) return { valid: false };
  // 0.58.0: a Trial ink's penColor purchase may state its Trial history - only there, and only from the closed set.
  if ("inkTrialBefore" in p) {
    if (productType !== "penColor" || !isOneOf(INK_TRIAL_INKS, tier) || !isOneOf(INK_TRIAL_BEFORE, p.inkTrialBefore)) return { valid: false };
    // inkRefill: only beside a Trial history (never with none), bounded.
    if ("inkRefill" in p && (p.inkTrialBefore === "none" || !isIntInRange(p.inkRefill, 1, INK_REFILL_BUCKET_MAX))) return { valid: false };
    return {
      valid: true,
      params: { productType, tier, price, inkTrialBefore: p.inkTrialBefore, ...("inkRefill" in p ? { inkRefill: p.inkRefill } : {}) } as EventParamsMap[E],
    };
  }
  if ("inkRefill" in p) return { valid: false };
  return { valid: true, params: { productType, tier, price } as EventParamsMap[E] };
}

/** The two tutorial outcomes share a payload: which explanation, and nothing else. */
function validateTutorialEvent<E extends "tutorial_completed" | "tutorial_skipped">(p: unknown): ValidationResult<E> {
  if (!isRecord(p) || !hasExactKeys(p, ["tutorialType"])) return { valid: false };
  if (typeof p.tutorialType !== "string" || !(TUTORIAL_TYPE_PARAMS as readonly string[]).includes(p.tutorialType)) return { valid: false };
  return { valid: true, params: { tutorialType: p.tutorialType as TutorialTypeParam } as EventParamsMap[E] };
}

/**
 * The install-funnel pair. Shared so the impression and the click can never
 * disagree about what a surface is - a CTR whose numerator and denominator
 * accepted different values would be worse than no CTR at all.
 */
function validatePlayStoreEvent<E extends "play_store_cta_shown" | "play_store_click">(p: unknown): ValidationResult<E> {
  if (!isRecord(p) || !hasExactKeys(p, ["surface"])) return { valid: false };
  if (typeof p.surface !== "string" || !(PLAY_STORE_SURFACE_PARAMS as readonly string[]).includes(p.surface)) return { valid: false };
  return { valid: true, params: { surface: p.surface as PlayStoreSurfaceParam } as EventParamsMap[E] };
}

/** Events that carry no params at all. Anything in the payload is a bug, and a rejected event is safer than a leaked one. */
function validateNoParams<E extends AnalyticsEventName>(p: unknown): ValidationResult<E> {
  if (!isRecord(p) || Object.keys(p).length !== 0) return { valid: false };
  return { valid: true, params: {} as EventParamsMap[E] };
}

/** Every key of `p` is in `required` or `optional`, and every `required` key is present. */
function hasKeysWithin(p: Record<string, unknown>, required: readonly string[], optional: readonly string[]): boolean {
  const keys = Object.keys(p);
  return required.every((k) => keys.includes(k)) && keys.every((k) => required.includes(k) || optional.includes(k));
}

/** An optional bounded field: absent is fine, present must satisfy `ok`. */
function optionalField(p: Record<string, unknown>, key: string, ok: (v: unknown) => boolean): boolean {
  return !(key in p) || ok(p[key]);
}

function validateAdEvent<
  E extends
    | "rewarded_ad_requested"
    | "rewarded_ad_loaded"
    | "rewarded_ad_shown"
    | "rewarded_ad_completed"
    | "rewarded_ad_dismissed"
    | "reward_offer_shown"
    | "reward_ad_started"
    | "reward_ad_completed"
    | "reward_ad_failed"
    | "reward_skipped"
    | "reward_fallback_used"
    | "reward_bonus_offer_shown"
    | "reward_bonus_ad_started"
    | "reward_bonus_ad_completed"
    | "reward_bonus_ad_failed"
    | "reward_bonus_skipped"
    | "reward_reminder_shown"
    | "reward_double_tutorial_shown"
    | "result_actions_tutorial_shown",
>(p: unknown): ValidationResult<E> {
  if (!isRecord(p) || !hasExactKeys(p, ["placement"])) return { valid: false };
  if (!isRewardedAdPlacement(p.placement)) return { valid: false };
  return { valid: true, params: { placement: p.placement } as EventParamsMap[E] };
}

const REWARDED_DIAG_OPTIONAL_KEYS = ["source", "code", "stateAtTap", "cause", "latency"] as const;

function validateRewardedRequested(p: unknown): ValidationResult<"rewarded_ad_requested"> {
  if (!isRecord(p) || !hasKeysWithin(p, ["placement"], ["stateAtTap"])) return { valid: false };
  if (!isRewardedAdPlacement(p.placement) || !optionalField(p, "stateAtTap", isRewardedTapState)) return { valid: false };
  return { valid: true, params: { placement: p.placement, ...("stateAtTap" in p ? { stateAtTap: p.stateAtTap as RewardedTapState } : {}) } };
}

function validateRewardedLoaded(p: unknown): ValidationResult<"rewarded_ad_loaded"> {
  if (!isRecord(p) || !hasKeysWithin(p, ["placement"], ["source", "latency"])) return { valid: false };
  if (!isRewardedAdPlacement(p.placement) || !optionalField(p, "source", isAdLoadSource) || !optionalField(p, "latency", isAdLatencyBucket)) return { valid: false };
  return {
    valid: true,
    params: {
      placement: p.placement,
      ...("source" in p ? { source: p.source as AdLoadSource } : {}),
      ...("latency" in p ? { latency: p.latency as AdLatencyBucket } : {}),
    },
  };
}

function validateAdFailureEvent<E extends "rewarded_ad_unavailable" | "rewarded_ad_failed">(
  p: unknown,
): ValidationResult<E> {
  if (!isRecord(p) || !hasKeysWithin(p, ["placement", "reason"], REWARDED_DIAG_OPTIONAL_KEYS)) return { valid: false };
  if (!isRewardedAdPlacement(p.placement) || !isAdFailureReason(p.reason)) return { valid: false };
  if (
    !optionalField(p, "source", isAdLoadSource) ||
    !optionalField(p, "code", isAdErrorCode) ||
    !optionalField(p, "stateAtTap", isRewardedTapState) ||
    !optionalField(p, "cause", isAdNotReadyCause) ||
    !optionalField(p, "latency", isAdLatencyBucket)
  ) {
    return { valid: false };
  }
  const params: RewardedAdFailureParams = { placement: p.placement, reason: p.reason };
  if ("source" in p) params.source = p.source as AdLoadSource;
  if ("code" in p) params.code = p.code as number;
  if ("stateAtTap" in p) params.stateAtTap = p.stateAtTap as RewardedTapState;
  if ("cause" in p) params.cause = p.cause as AdNotReadyCause;
  if ("latency" in p) params.latency = p.latency as AdLatencyBucket;
  return { valid: true, params: params as EventParamsMap[E] };
}

/** Which outcomes each arm can produce - an impossible pair is a bug, and is rejected rather than counted. */
function isArmOutcomePair(arm: InterstitialArm, outcome: InterstitialOutcome): boolean {
  if (outcome === "suppressed") return true;
  return arm === "control" ? outcome === "control" : outcome !== "control";
}

const CHECKPOINT_DIAG_KEYS = ["attempt", "code", "notReadyCause", "latency"] as const;
const IFX_CONTEXT_KEYS = ["ifxCell", "ifxVersion", "ifxCap"] as const;

/**
 * The participant context of an interstitial event: none of the three keys, or all three, each in its closed
 * range. A partial set, a bad value or an unknown cell is `null` (the caller fails the whole event).
 */
function validateIfxContext(p: Record<string, unknown>): InterstitialIfxContext | null {
  const present = IFX_CONTEXT_KEYS.filter((k) => k in p).length;
  if (present === 0) return {};
  if (present !== IFX_CONTEXT_KEYS.length) return null;
  const { ifxCell, ifxVersion, ifxCap } = p;
  if (!isOneOf(INTERSTITIAL_CELL_IDS, ifxCell) || !isIntInRange(ifxVersion, 1, IFX_MAX_VERSION) || !isIntInRange(ifxCap, IFX_MIN_CAP, IFX_MAX_CAP)) return null;
  return { ifxCell, ifxVersion, ifxCap };
}

const SESSION_SUMMARY_KEYS = ["arm", "classicGames", "checkpoints", "shown", "notReady", "secondReached", "rewardedShown", "rewardedDeferred", "cadence", "cap"] as const;

/** session_summary: the ten exact keys, plus ifxCell + ifxVersion together or not at all. */
function validateSessionSummary(p: unknown): ValidationResult<"session_summary"> {
  if (!isRecord(p) || !hasKeysWithin(p, SESSION_SUMMARY_KEYS, ["ifxCell", "ifxVersion"])) return { valid: false };
  if (("ifxCell" in p) !== ("ifxVersion" in p)) return { valid: false };
  const { arm, classicGames, checkpoints, shown, notReady, secondReached, rewardedShown, rewardedDeferred, cadence, cap } = p;
  if (!isInterstitialArm(arm) || !isIntInRange(classicGames, 1, SESSION_SUMMARY_MAX_COUNT)) return { valid: false };
  if (!isIntInRange(checkpoints, 0, SESSION_SUMMARY_MAX_COUNT) || !isIntInRange(shown, 0, SESSION_SUMMARY_MAX_COUNT) || !isIntInRange(notReady, 0, SESSION_SUMMARY_MAX_COUNT)) return { valid: false };
  if (!isIntInRange(rewardedShown, 0, SESSION_SUMMARY_MAX_COUNT) || !isIntInRange(rewardedDeferred, 0, SESSION_SUMMARY_MAX_COUNT)) return { valid: false };
  if (secondReached !== 0 && secondReached !== 1) return { valid: false };
  if (!isEffectiveInterstitialCadence(cadence) || !isIntInRange(cap, IFX_MIN_CAP, IFX_MAX_CAP)) return { valid: false };
  // Every shown or not-ready outcome is a consumed opportunity; a control arm shows nothing and is never "not ready".
  if (shown + notReady > checkpoints) return { valid: false };
  if (arm === "control" && (shown !== 0 || notReady !== 0)) return { valid: false };
  const params: SessionSummaryParams = { arm, classicGames, checkpoints, shown, notReady, secondReached, rewardedShown, rewardedDeferred, cadence, cap };
  if ("ifxCell" in p) {
    if (!isOneOf(INTERSTITIAL_CELL_IDS, p.ifxCell) || !isIntInRange(p.ifxVersion, 1, IFX_MAX_VERSION)) return { valid: false };
    params.ifxCell = p.ifxCell;
    params.ifxVersion = p.ifxVersion;
  }
  return { valid: true, params };
}

function validateInterstitialCheckpoint(p: unknown): ValidationResult<"interstitial_checkpoint"> {
  if (!isRecord(p)) return { valid: false };
  const { arm, outcome, gamesBetweenAds } = p;
  if (!isInterstitialArm(arm) || !isInterstitialOutcome(outcome) || !isEffectiveInterstitialCadence(gamesBetweenAds)) return { valid: false };
  if (!isArmOutcomePair(arm, outcome)) return { valid: false };
  const base = ["arm", "outcome", "gamesBetweenAds"];
  const failed = outcome === "show_failed";
  // Diagnostics belong to the treatment arm only (a control opportunity loads and shows nothing).
  // 0.60.0: both arms may carry the player's lifetime Classic games bucket (abandonment by experience).
  // 0.61.0: `lane: "run"` (Classic Run's own lane) is optional on both arms.
  const optional: readonly string[] = arm === "treatment" ? [...CHECKPOINT_DIAG_KEYS, ...IFX_CONTEXT_KEYS, "gamesBucket", "lane"] : [...IFX_CONTEXT_KEYS, "gamesBucket", "lane"];
  if (!hasKeysWithin(p, failed ? [...base, "reason"] : base, optional)) return { valid: false };
  const ifx = validateIfxContext(p);
  if (ifx === null) return { valid: false };
  if (
    !optionalField(p, "attempt", isAdAttempt) ||
    !optionalField(p, "code", isAdErrorCode) ||
    !optionalField(p, "notReadyCause", isAdNotReadyCause) ||
    !optionalField(p, "latency", isAdLatencyBucket)
  ) {
    return { valid: false };
  }
  // A not-ready cause explains exactly the not_ready outcome.
  if ("notReadyCause" in p && outcome !== "not_ready") return { valid: false };
  if (!optionalField(p, "gamesBucket", (v) => isOneOf(GAMES_BUCKETS, v))) return { valid: false };
  if (!optionalField(p, "lane", (v) => v === "run")) return { valid: false };
  const experience = { ...("gamesBucket" in p ? { gamesBucket: p.gamesBucket as GamesBucket } : {}), ...("lane" in p ? { lane: "run" as const } : {}) };
  const diag: InterstitialCheckpointDiag = {};
  if ("attempt" in p) diag.attempt = p.attempt as 1 | 2;
  if ("code" in p) diag.code = p.code as number;
  if ("notReadyCause" in p) diag.notReadyCause = p.notReadyCause as AdNotReadyCause;
  if ("latency" in p) diag.latency = p.latency as AdLatencyBucket;
  if (failed) {
    if (!isInterstitialFailureReason(p.reason)) return { valid: false };
    return { valid: true, params: { arm: "treatment", outcome, gamesBetweenAds, reason: p.reason, ...diag, ...ifx, ...experience } };
  }
  return { valid: true, params: { arm, outcome, gamesBetweenAds, ...diag, ...ifx, ...experience } as InterstitialCheckpointParams };
}

/** 0.61.0: `roundIndex` (1..999) may ride on a Classic Run round's game_started / game_completed - nothing else's. */
function withRunRound<E extends "game_started" | "game_completed">(p: unknown, inner: (q: unknown) => ValidationResult<E>): ValidationResult<E> {
  if (!isRecord(p) || !("roundIndex" in p)) return inner(p);
  const { roundIndex, ...rest } = p;
  if (rest.gameType !== "classicRun" || !isIntInRange(roundIndex, 1, MAX_RUN_ROUND)) return { valid: false };
  const base = inner(rest);
  return base.valid ? ({ valid: true, params: { ...base.params, roundIndex } } as ValidationResult<E>) : base;
}

const RUN_ENDED_KEYS = ["endReason", "hits", "roundCount", "continuesUsed", "continueAds", "continueOffers", "x3Eligible", "coinsEarned", "newBest", "runsBucket"] as const;
/** run_ended: the ten exact keys, bounded, and internally consistent (ads <= taken <= offered <= 3). */
function validateRunEnded(p: unknown): ValidationResult<"run_ended"> {
  if (!isRecord(p) || !hasExactKeys(p, [...RUN_ENDED_KEYS])) return { valid: false };
  const { endReason, hits, roundCount, continuesUsed, continueAds, continueOffers, x3Eligible, coinsEarned, newBest } = p;
  if (!isOneOf(RUN_END_REASONS, endReason) || !isOneOf(RUNS_BUCKETS, p.runsBucket)) return { valid: false };
  if (!isIntInRange(hits, 0, MAX_RUN_ROUND) || !isIntInRange(roundCount, 0, MAX_RUN_ROUND) || hits > roundCount) return { valid: false };
  if (!isIntInRange(continueOffers, 0, 3) || !isIntInRange(continuesUsed, 0, 3) || !isIntInRange(continueAds, 0, 3)) return { valid: false };
  if (continueAds > continuesUsed || continuesUsed > continueOffers) return { valid: false };
  if (!isBoolean(x3Eligible) || !isBoolean(newBest) || !isIntInRange(coinsEarned, 0, MAX_ECONOMY_COINS)) return { valid: false };
  return {
    valid: true,
    params: { endReason, hits, roundCount, continuesUsed, continueAds, continueOffers, x3Eligible, coinsEarned, newBest, runsBucket: p.runsBucket as RunsBucket },
  };
}

/** shape_completed and its SEO-practice twin: one contract, so the two can never drift apart. */
function validateRoundResultEvent<E extends "shape_completed" | "shape_practice_completed">(
  p: unknown,
): ValidationResult<E> {
  if (!isRecord(p) || !hasExactKeys(p, ["category", "starRating", "passed", "isNewBest"])) return { valid: false };
  const { category, starRating, passed, isNewBest } = p;
  if (typeof category !== "string" || !(CATEGORY_IDS as string[]).includes(category)) return { valid: false };
  if (!isIntInRange(starRating, 0, 5)) return { valid: false };
  if (!isBoolean(passed) || !isBoolean(isNewBest)) return { valid: false };
  return { valid: true, params: { category: category as CategoryId, starRating, passed, isNewBest } as EventParamsMap[E] };
}

function validateFunnelEvent<E extends "game_started" | "game_completed" | "result_shared">(
  p: unknown,
): ValidationResult<E> {
  if (!isRecord(p) || !hasExactKeys(p, ["gameType", "category", "contentKey"])) return { valid: false };
  const { gameType, category, contentKey } = p;
  if (!isGameType(gameType)) return { valid: false };
  if (!isCategoryOrCustom(category)) return { valid: false };
  if (!isSafeString(contentKey)) return { valid: false };
  return { valid: true, params: { gameType, category, contentKey } as EventParamsMap[E] };
}

/**
 * game_completed: the three funnel keys, plus - all or nothing - the coin block (GameCompletedCoins), plus (0.57,
 * independent of the coin block) the next-game context: `nextOutcome` alone or with `ifxCell`, Classic only. Every
 * older payload (no nextOutcome / ifxCell) stays valid; `ifxCell` without `nextOutcome` is not a valid shape.
 */
function validateGameCompleted(p: unknown): ValidationResult<"game_completed"> {
  if (!isRecord(p)) return { valid: false };
  const { nextOutcome, ifxCell, ...withoutNext } = p;
  const hasNext = "nextOutcome" in p;
  if (!hasNext && "ifxCell" in p) return { valid: false };
  const base = validateGameCompletedCoins(withoutNext);
  if (!base.valid) return base;
  if (!hasNext) return base;
  if (p.gameType !== "shapeChallenge" || !isOneOf(NEXT_GAME_OUTCOMES, nextOutcome)) return { valid: false };
  if ("ifxCell" in p && !isOneOf(INTERSTITIAL_CELL_IDS, ifxCell)) return { valid: false };
  return { valid: true, params: { ...base.params, nextOutcome, ...("ifxCell" in p ? { ifxCell: ifxCell as InterstitialCellId } : {}) } };
}

/** The pre-0.57 game_completed contract: the three funnel keys, plus - all or nothing - the coin block. */
function validateGameCompletedCoins(p: Record<string, unknown>): ValidationResult<"game_completed"> {
  if (!("coinsEarned" in p) && !("balanceBucket" in p)) return validateFunnelEvent<"game_completed">(p);
  const { coinsEarned, balanceBucket, ...funnel } = p;
  const base = validateFunnelEvent<"game_completed">(funnel);
  if (!base.valid) return base;
  if (!isIntInRange(coinsEarned, 0, MAX_ECONOMY_COINS) || !isOneOf(BALANCE_BUCKETS, balanceBucket)) return { valid: false };
  return { valid: true, params: { ...base.params, coinsEarned, balanceBucket } };
}

/** The reward-offer funnel: placement, plus - all or nothing - the RewardOfferEconomy block. */
function validateRewardOfferEvent<
  E extends
    | "reward_offer_shown"
    | "reward_ad_started"
    | "reward_ad_completed"
    | "reward_ad_failed"
    | "reward_skipped"
    | "reward_bonus_offer_shown"
    | "reward_bonus_ad_started"
    | "reward_bonus_ad_completed"
    | "reward_bonus_ad_failed"
    | "reward_bonus_skipped",
>(p: unknown): ValidationResult<E> {
  if (!isRecord(p)) return { valid: false };
  if (Object.keys(p).length === 1) return validateAdEvent(p) as ValidationResult<E>;
  // 0.58.0: the Ink Trial offer shape (its own context block, never the coin economy block).
  if ("ink" in p) return validateInkOfferEvent<E>(p);
  // 0.58.0: the Classic coin offer may carry what the coin/ink rotation scheduled. Optional; the old key sets stay valid.
  if ("rotationSlot" in p) {
    const { rotationSlot, ...rest } = p;
    if (!isOneOf(INK_ROTATION_SLOTS, rotationSlot)) return { valid: false };
    const base = validateRewardOfferEvent<E>(rest);
    // Only the experiment shape (the Classic Result offer) can be scheduled by the rotation.
    if (!base.valid || !("arm" in (base.params as Record<string, unknown>))) return { valid: false };
    return { valid: true, params: { ...base.params, rotationSlot } as EventParamsMap[E] };
  }
  const experimentKeys = ["placement", ...REWARD_OFFER_ECONOMY_KEYS, ...REWARD_OFFER_EXPERIMENT_KEYS];
  const withIfxCell = hasExactKeys(p, [...experimentKeys, REWARD_OFFER_IFX_KEY]);
  const withExperiment = withIfxCell || hasExactKeys(p, experimentKeys);
  if (!withExperiment && !hasExactKeys(p, ["placement", ...REWARD_OFFER_ECONOMY_KEYS])) return { valid: false };
  const { placement, balanceBucket, baseReward, multiplier, adAvailable, nextTarget, shortfallBucket, adClosesGap, gamesBucket } = p;
  if (!isRewardedAdPlacement(placement)) return { valid: false };
  if (!isOneOf(BALANCE_BUCKETS, balanceBucket) || !isIntInRange(baseReward, 1, MAX_ECONOMY_COINS)) return { valid: false };
  if (!isBoolean(adAvailable) || !isBoolean(adClosesGap)) return { valid: false };
  if (!isOneOf(NEXT_TARGETS, nextTarget) || !isOneOf(SHORTFALL_BUCKETS, shortfallBucket) || !isOneOf(GAMES_BUCKETS, gamesBucket)) return { valid: false };
  const economy = { placement, balanceBucket, baseReward, multiplier, adAvailable, nextTarget, shortfallBucket, adClosesGap, gamesBucket };
  if (!withExperiment) {
    // Every other offer: the standard ×2 and the old periodic ×3.
    if (multiplier !== 2 && multiplier !== 3) return { valid: false };
    return { valid: true, params: economy as EventParamsMap[E] };
  }
  const { arm, offerNumber, sessionGames, bonusCoins, interstitialArm } = p;
  if (!isOneOf(REWARD_EXPERIMENT_ARMS, arm) || !isOneOf(REWARD_INTERSTITIAL_ARMS, interstitialArm)) return { valid: false };
  // The multiplier must agree with the arm: x3 advertises 3, plus100 is a flat bonus (1); x3run (0.59.0) is 3, or 1
  // when its flat +50 minimum applied.
  if (arm === "x3run" ? multiplier !== 3 && multiplier !== 1 : multiplier !== (arm === "x3" ? 3 : 1)) return { valid: false };
  if (!isIntInRange(offerNumber, 1, MAX_OFFER_NUMBER) || !isIntInRange(sessionGames, 0, MAX_SESSION_GAMES) || !isIntInRange(bonusCoins, 1, MAX_ECONOMY_COINS)) return { valid: false };
  if (withIfxCell && (!isOneOf(INTERSTITIAL_CELL_IDS, p.ifxCell) || interstitialArm === "none")) return { valid: false };
  return { valid: true, params: { ...economy, arm, offerNumber, sessionGames, bonusCoins, interstitialArm, ...(withIfxCell ? { ifxCell: p.ifxCell as InterstitialCellId } : {}) } as EventParamsMap[E] };
}

const INK_OFFER_REQUIRED_KEYS = ["placement", "ink", "offerNumber", "sessionGames", "adAvailable"] as const;
const INK_OFFER_OPTIONAL_KEYS = ["interstitialArm", "ifxCell", "rotationSlot", "inkRefill"] as const;
/** The Ink offer placements - an ink block on any other placement is a bug and is rejected. */
const INK_OFFER_PLACEMENTS: readonly RewardedAdPlacement[] = ["shape_challenge_ink_trial", "play_together_ink_trial", "two_players_ink_trial"];

/** The Ink Trial offer funnel shape (RewardOfferInk). ifxCell needs a participant interstitialArm; rotationSlot is Classic-only. */
function validateInkOfferEvent<E extends AnalyticsEventName>(p: Record<string, unknown>): ValidationResult<E> {
  if (!hasKeysWithin(p, INK_OFFER_REQUIRED_KEYS, INK_OFFER_OPTIONAL_KEYS)) return { valid: false };
  const { placement, ink, offerNumber, sessionGames, adAvailable } = p;
  if (!isRewardedAdPlacement(placement) || !INK_OFFER_PLACEMENTS.includes(placement)) return { valid: false };
  if (!isOneOf(INK_TRIAL_INKS, ink) || !isBoolean(adAvailable)) return { valid: false };
  if (!isIntInRange(offerNumber, 1, MAX_OFFER_NUMBER) || !isIntInRange(sessionGames, 0, MAX_SESSION_GAMES)) return { valid: false };
  const classic = placement === "shape_challenge_ink_trial";
  if (!optionalField(p, "interstitialArm", (v) => isOneOf(REWARD_INTERSTITIAL_ARMS, v))) return { valid: false };
  if ("ifxCell" in p && (!isOneOf(INTERSTITIAL_CELL_IDS, p.ifxCell) || p.interstitialArm === undefined || p.interstitialArm === "none")) return { valid: false };
  if ("rotationSlot" in p && (!classic || !isOneOf(INK_ROTATION_SLOTS, p.rotationSlot))) return { valid: false };
  // A +5 refill: its bounded ordinal, and never a rotation slot (it is offered by the Keep-it card, not the rotation).
  if ("inkRefill" in p && (!isIntInRange(p.inkRefill, 1, INK_REFILL_BUCKET_MAX) || "rotationSlot" in p)) return { valid: false };
  const params: Record<string, unknown> = { placement, ink, offerNumber, sessionGames, adAvailable };
  if ("interstitialArm" in p) params.interstitialArm = p.interstitialArm;
  if ("ifxCell" in p) params.ifxCell = p.ifxCell;
  if ("rotationSlot" in p) params.rotationSlot = p.rotationSlot;
  if ("inkRefill" in p) params.inkRefill = p.inkRefill;
  return { valid: true, params: params as EventParamsMap[E] };
}

/**
 * reward_skipped / reward_bonus_skipped: the reward-offer funnel shape, plus an optional `skipStage`
 * (REWARD_SKIP_STAGES). The old key sets (no skipStage) stay valid; any other skipStage value, or a
 * skipStage on a payload that is otherwise invalid, fails the whole event.
 */
function validateRewardSkipEvent<E extends "reward_skipped" | "reward_bonus_skipped">(p: unknown): ValidationResult<E> {
  if (!isRecord(p) || !("skipStage" in p)) return validateRewardOfferEvent<E>(p);
  const { skipStage, ...rest } = p;
  if (!isOneOf(REWARD_SKIP_STAGES, skipStage)) return { valid: false };
  const base = validateRewardOfferEvent<E>(rest);
  if (!base.valid) return base;
  return { valid: true, params: { ...base.params, skipStage } as EventParamsMap[E] };
}

/** All-or-nothing: an unknown event name or any single invalid/extra/missing param fails the whole event. */
export function validateEventParams<E extends AnalyticsEventName>(eventName: E, params: unknown): ValidationResult<E> {
  const validator = VALIDATORS[eventName] as Validator<E> | undefined;
  if (!validator) return { valid: false };
  return validator(params);
}

export function isAnalyticsEventName(value: unknown): value is AnalyticsEventName {
  return typeof value === "string" && (ANALYTICS_EVENT_NAMES as string[]).includes(value);
}

/**
 * Which client surface an event came from - the Android app vs. the website.
 * Deliberately sent as a sibling of `params` in the ingest body rather than as a
 * param, so no per-event schema changes (and no risk of it colliding with the
 * sanitizeParams denylist). Values are exactly Capacitor's `getPlatform()`
 * strings; "unknown" covers app versions shipped before this field existed, so
 * old data is never silently attributed to the wrong surface.
 *
 * This is a coarse build-type label, not a device or user identifier: it adds no
 * new data collection, and every event stays an aggregate counter increment.
 */
export const ANALYTICS_PLATFORMS = ["android", "ios", "web"] as const;
export type AnalyticsPlatform = (typeof ANALYTICS_PLATFORMS)[number] | "unknown";

/** Closed-set coercion, so a malformed or hostile body can never inflate the platform counter with arbitrary keys. */
export function normalizeAnalyticsPlatform(value: unknown): AnalyticsPlatform {
  return typeof value === "string" && (ANALYTICS_PLATFORMS as readonly string[]).includes(value)
    ? (value as AnalyticsPlatform)
    : "unknown";
}

/**
 * Which release an event came from - `APP_VERSION`, the hand-bumped product
 * version that `android/app/build.gradle`'s versionName already mirrors. Rides
 * alongside `params` like `platform` does, for the same reason: no per-event
 * schema change and no collision with the sanitizeParams denylist.
 *
 * Web and Android ship independently, so at any moment the live site and the
 * live APK can legitimately report DIFFERENT versions - that difference is the
 * point of the dimension, and nothing here assumes they match.
 *
 * The version cannot be a closed set (new releases keep appearing), so instead
 * the FORMAT is closed: unlike `platform`, an unguarded string field here would
 * be an arbitrary-key write primitive against the counter map that lives in one
 * Durable Object value. Same reasoning as analyticsUsage's ID_PATTERN.
 */
const APP_VERSION_PATTERN = /^\d{1,2}\.\d{1,2}\.\d{1,3}$/;

/** Strict-format coercion; "unknown" for missing values (clients older than this field) and for anything malformed or hostile. */
export function normalizeAppVersion(value: unknown): string {
  return typeof value === "string" && APP_VERSION_PATTERN.test(value) ? value : "unknown";
}

/**
 * Which BUILD an event came from - `APP_BUILD`, the short git SHA Vite injects
 * at build time. It is what distinguishes two web deploys of the same
 * `APP_VERSION`, and a local QA APK from the shipped release of the same
 * version.
 *
 * SHAs are unbounded cardinality, so this is deliberately NOT broken out on
 * every event - only on `app_open` (see worker/analyticsDO.ts), which is enough
 * to see which builds are actually in the field.
 *
 * `resolveAppBuild()` in vite.config.ts falls back to a "YYYY-MM-DD HH:MM"
 * timestamp when git is unavailable. That fallback is per-build-environment
 * noise rather than a build identity, so it is deliberately rejected here and
 * counted as "unknown".
 */
const APP_BUILD_PATTERN = /^[0-9a-f]{7,12}$/;

/** Strict-format coercion: short hex SHA only. Timestamp fallbacks, missing values and hostile input all become "unknown". */
export function normalizeAppBuild(value: unknown): string {
  return typeof value === "string" && APP_BUILD_PATTERN.test(value) ? value : "unknown";
}

/**
 * The native Android versionCode (Capacitor App.getInfo().build), sent ONLY by the
 * Android app and only once the native package info has been read. A monotonic
 * integer, which is what tells two APKs of the same versionName apart (0.51.0 was
 * both vc44 and vc45). Kept, like appBuild, only on `app_open`.
 *
 * Format-closed for the same arbitrary-key reason as appVersion: 1-9 digits, no
 * leading zero. Missing (web, older clients, native info not read yet) and
 * malformed values are "unknown".
 */
const APP_VERSION_CODE_PATTERN = /^[1-9]\d{0,8}$/;

export function normalizeAppVersionCode(value: unknown): string {
  const text = typeof value === "number" && Number.isInteger(value) ? String(value) : value;
  return typeof text === "string" && APP_VERSION_CODE_PATTERN.test(text) ? text : "unknown";
}

// --- Asia/Jerusalem date-range helpers, shared by ingestion (day bucket key) and the
// --- admin report (daily/weekly/monthly range math). ---

// Re-exported from the shared single source of truth so existing callers that
// import it from here (e.g. worker/analyticsDO.ts) keep working unchanged.
export { israelDateKey } from "../app/israelDate";

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Strict "YYYY-MM-DD" check, including rejecting out-of-range values like day 32 or month 13. */
export function isValidDateKey(key: string): boolean {
  if (!DATE_KEY_PATTERN.test(key)) return false;
  const [y, m, d] = key.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function toDateKey(date: Date): string {
  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`;
}

/**
 * Shifts a "YYYY-MM-DD" calendar date by `days`. Only ever used on calendar dates (never
 * on an actual instant), so representing it as UTC midnight for the arithmetic is safe -
 * calendar day math doesn't depend on timezone offset.
 */
function addDaysToDateKey(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  return toDateKey(new Date(Date.UTC(y, m - 1, d + days)));
}

export type DateRange = { startDate: string; endDate: string };

/** Israel week = Sunday-Saturday. Returns the Sunday on/before `dateKey` through the following Saturday. */
export function weeklyRange(dateKey: string): DateRange {
  const [y, m, d] = dateKey.split("-").map(Number);
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0 = Sunday .. 6 = Saturday
  const startDate = addDaysToDateKey(dateKey, -weekday);
  const endDate = addDaysToDateKey(startDate, 6);
  return { startDate, endDate };
}

/** Calendar month containing `dateKey`: the 1st through the last day of that month. */
export function monthlyRange(dateKey: string): DateRange {
  const [y, m] = dateKey.split("-").map(Number);
  const startDate = `${y}-${pad2(m)}-01`;
  const lastDay = new Date(Date.UTC(y, m, 0)).getUTCDate(); // day 0 of next month = last day of this month
  const endDate = `${y}-${pad2(m)}-${pad2(lastDay)}`;
  return { startDate, endDate };
}

/** Every "YYYY-MM-DD" date key from startDate to endDate inclusive. Capped defensively - callers only ever pass day/week/month-sized ranges. */
export function datesInRange(startDate: string, endDate: string): string[] {
  const dates: string[] = [];
  let cur = startDate;
  for (let i = 0; i < 400 && cur <= endDate; i++) {
    dates.push(cur);
    cur = addDaysToDateKey(cur, 1);
  }
  return dates;
}
