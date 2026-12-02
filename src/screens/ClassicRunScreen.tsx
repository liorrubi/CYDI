/*
 * © 2026 Lior Rubinovich. All rights reserved.
 * Unauthorized copying, modification, distribution, or commercial use is prohibited.
 */
// Classic Runs (0.61.0): the endless memory run - an additional mode next to Classic (Classic itself is unchanged).
// Reuses the real DrawingCanvas, ShapeOverlayCanvas, scoring, sound engine, Achievement banner and rewarded ads.
// All rules live in runs/runEngine.ts; all writes in runs/runStore.ts (state first, coins second).
//
// Visual language (Phase 2 design pass): the run is a TRACK. During play the track fills toward the next gold coin
// flag; at the end it becomes the run's story (every round a pip, a flag where coins were paid). Everything else is
// quiet CYDI: white dotted paper for drawing, tactile buttons, purple for neutral actions, rose for the Run itself,
// gold only for coins and milestones.
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import DrawingCanvas, { drawSegmentedUserStroke, type DrawingCanvasHandle } from "../components/DrawingCanvas";
import ShapeOverlayCanvas from "../components/ShapeOverlayCanvas";
import AchievementUnlockedBanner from "../components/AchievementUnlockedBanner";
import { ACHIEVEMENTS, RUN_ACHIEVEMENT_IDS } from "../app/achievements";
import { getAllShapes } from "../content/contentRepository";
import { scoreAttempt } from "../engine/scoring";
import { ANALYZING_MIN_MS, CANVAS_SIZE } from "../app/constants";
import type { DrawingPath } from "../types/Challenge";
import type { Screen } from "../types/GameMode";
import { toAchievements, toClassicRuns, toHome } from "../app/routes";
import { useRoundStartScroll } from "../hooks/useRoundStartScroll";
import { getCoins, onCoinsChanged, revealPendingCoins } from "../services/coinsStore";
import { triggerCoinFlight } from "../engine/coinFlight";
import { getSelectedColor } from "../services/penColorStore";
import { getSelectedSkin } from "../services/penSkinStore";
import { getUnlockedAchievementIds } from "../services/achievementsStore";
import { isSoundEnabled, setSoundEnabled } from "../services/soundSettings";
import {
  playAchievementUnlockedSound, playChampionFanfare, playEncourageSound, playHeartGainSound, playRoundWinSound, playRunContinueSound, playRunEndSound,
  playSuccessSound, playToggleSound, primeAudioContext,
} from "../engine/soundEngine";
import { isAndroidApp } from "../services/nativeShare";
import { preloadRewardedAd, showRewardedAd, waitForRewardedAdClosed } from "../services/ads/rewardedAds";
import { runRunInterstitialCheckpoint } from "../services/ads/runInterstitials";
import { isRunContinueAdOn, isRunMultiplierAdOn } from "../services/ads/runsConfig";
import { shareRunResult } from "../services/resultShare";
import {
  CONTINUE, DAILY_MILESTONE_CAP, HEAL_EVERY, HIT_THRESHOLD, MAX_CONTINUES, MAX_HEARTS, MILESTONE_AFTER_30, MULTIPLIER, START_HEARTS,
  celebrationFor, continuePrice, continuesLeft, difficultyFor, emojiStrip, hitsToNextMilestone, milestoneCoinsAt, multiplierBonus, nextMilestone,
  type RunState, type StoredDrawing,
} from "../runs/runEngine";
import {
  canOfferMultiplier, commitScoredRound, completeTutorial, endActiveRun, getRunsSave, grantContinue, grantMultiplier, hasActiveRun, markResultFxPlayed,
  patchPending, popAchievementBanner, reportRoundStarted, resolveOutOfHearts, settleRunCredits, skipTutorial, startNewRun, startNextRound,
  type ClassicRunsSave,
} from "../runs/runStore";
import "../styles/classicRuns.css";

type Phase = "peek" | "draw" | "analyzing";
type Confirm = { title: string; body: string; keep: string; leave: string; onLeave: () => void } | null;

const shapeById = (id: string) => getAllShapes().find((s) => s.id === id)!;
/** Dev server only (never in a build): /play/runs?adpreview renders the ad options on the web for design review. */
const adPreview = (): boolean => import.meta.env.DEV && typeof location !== "undefined" && new URLSearchParams(location.search).has("adpreview");
/** Sounds / celebrations already played this page-load, so a re-render or StrictMode never repeats them. */
const fxDone = new Set<string>();

function toPath(d: StoredDrawing | null): DrawingPath | null {
  return d && d.points.length ? { points: d.points, breaks: d.breaks, canvasWidth: CANVAS_SIZE, canvasHeight: CANVAS_SIZE } : null;
}
/** saved strokes (from before a pause) + strokes drawn since, as ONE path for scoring and saving */
function mergePaths(a: DrawingPath | null, b: DrawingPath | null): DrawingPath | null {
  if (!a?.points.length) return b?.points.length ? b : null;
  if (!b?.points.length) return a;
  const n = a.points.length;
  return { points: [...a.points, ...b.points], canvasWidth: CANVAS_SIZE, canvasHeight: CANVAS_SIZE, breaks: [...(a.breaks ?? []), n, ...(b.breaks ?? []).map((i) => i + n)] };
}
function popLastSegment(p: DrawingPath): DrawingPath | null {
  const br = p.breaks ?? [];
  if (!br.length) return null;
  const last = br[br.length - 1];
  return { ...p, points: p.points.slice(0, last), breaks: br.slice(0, -1) };
}
const stored = (p: DrawingPath | null) => (p ? { points: p.points, breaks: p.breaks ?? [] } : null);

const PRICES = CONTINUE.prices.join(", then ");

// ---------------- small drawn icons (no emoji in the run chrome) ----------------
const HEART_PATH = "M12 21s-7.5-4.6-10-9.2C.3 8.6 2 4.5 5.8 4c2.3-.3 4.2 1 6.2 3.3C14 5 15.9 3.7 18.2 4 22 4.5 23.7 8.6 22 11.8 19.5 16.4 12 21 12 21z";
function HeartIcon({ filled = true, className = "" }: { filled?: boolean; className?: string }) {
  return (
    <svg className={`rn-heart-icon${filled ? " on" : " off"} ${className}`} viewBox="0 0 24 22" aria-hidden="true">
      <path d={HEART_PATH} />
    </svg>
  );
}
function CoinIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={`rn-coin ${className}`} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="6.2" className="rn-coin-inner" />
    </svg>
  );
}

type Props = { onNavigate: (screen: Screen) => void };

export default function ClassicRunScreen({ onNavigate }: Props) {
  const [st, setSt] = useState<ClassicRunsSave>(() => {
    settleRunCredits(); // crash recovery: coins a committed round still owed
    return getRunsSave();
  });
  const [view, setView] = useState<"start" | "run">(() => (hasActiveRun() ? "run" : "start"));
  const [confirm, setConfirm] = useState<Confirm>(null);
  const [help, setHelp] = useState(false);
  const [peeking, setPeeking] = useState(false);
  const [wallet, setWallet] = useState(() => getCoins());
  const busyRef = useRef(false);
  useEffect(() => onCoinsChanged(() => setWallet(getCoins())), []);

  const refresh = useCallback((next?: ClassicRunsSave) => setSt(next ?? getRunsSave()), []);
  const run = st.run;
  // First-use tutorial: a short visual walkthrough before the very first run (never in the middle of play).
  // "replay" is the same walkthrough opened from How to play; it never starts or changes a run.
  const [tour, setTour] = useState<null | "first" | "replay">(null);

  function startRun() {
    primeAudioContext();
    refresh(startNewRun());
    setView("run");
  }
  function beginRun() {
    const s = getRunsSave();
    if (!s.tutorial.introSeen && !s.tutorial.skipped) setTour("first");
    else startRun();
  }
  function requestNewRun() {
    const cur = getRunsSave();
    if (hasActiveRun(cur)) {
      setConfirm({
        title: "Start a new run?", body: `Your current run (${cur.run!.hits} hits) ends here. Everything it earned is kept.`,
        keep: "Keep my current run", leave: "End it and start new", onLeave: beginRun,
      });
    } else beginRun();
  }
  function endRunNow() {
    endActiveRun();
    refresh();
    setView("run");
  }
  function requestEndRun() {
    setConfirm({ title: "End this run?", body: "Your hits and coins so far are kept, but the run can't be resumed.", keep: "Keep playing", leave: "End run", onLeave: endRunNow });
  }

  async function nextFromResult() {
    if (busyRef.current) return;
    const cur = getRunsSave();
    if (!cur.run) return;
    if (cur.run.status === "out") {
      // Out of hearts: Continue screen (or the summary). Never an interstitial here: Run's own lane (OFF by default)
      // only ever runs on a "Next round" tap below, and a Continue goes straight into a retry of the missed shape.
      refresh(resolveOutOfHearts().save);
      return;
    }
    busyRef.current = true;
    try {
      // Run's OWN interstitial lane (OFF by default; Classic's counters are never touched): only here, between rounds.
      const checkpoint = runRunInterstitialCheckpoint();
      if (checkpoint) await checkpoint;
    } finally {
      busyRef.current = false;
    }
    refresh(startNextRound());
  }

  async function doContinue(viaCoins: boolean) {
    const cur = getRunsSave();
    if (!cur.run || busyRef.current) return;
    const expected = cur.run.continuesUsed;
    if (viaCoins) {
      if (grantContinue(expected, true)) playRunContinueSound();
      refresh();
      return;
    }
    busyRef.current = true;
    try {
      const result = await showRewardedAd("run_continue");
      // The Continue is saved the moment the reward arrives (a kill on the ad's end card keeps it), but the retry round
      // is shown only once the ad has left the screen: its peek must never run behind the ad.
      const granted = result.status === "rewarded" && grantContinue(expected, false);
      if (granted) {
        await waitForRewardedAdClosed();
        playRunContinueSound();
      }
      return result.status;
    } finally {
      busyRef.current = false;
      refresh();
    }
  }
  async function claimMultiplier(): Promise<string> {
    if (busyRef.current) return "busy";
    busyRef.current = true;
    try {
      const result = await showRewardedAd("run_multiplier");
      if (result.status === "rewarded") grantMultiplier();
      return result.status;
    } finally {
      busyRef.current = false;
      refresh();
    }
  }

  const goHome = () => onNavigate(toHome());
  const helpButton = (
    <button className="rn-icon-btn" aria-label="How to play" title="How to play" disabled={peeking} onClick={() => setHelp(true)}>
      <span aria-hidden="true">?</span>
    </button>
  );
  const banner = run?.ui === "summary" ? st.bannerQueue[0] : undefined;

  return (
    <div className="screen runs-screen">
      {view === "start" && (
        <StartScreen st={st} onStart={requestNewRun} onResume={() => setView("run")} onHelp={() => setHelp(true)}
          onAchievements={() => onNavigate(toAchievements(toClassicRuns()))} onHome={goHome} wallet={wallet} />
      )}

      {view === "run" && run && (
        <>
          {run.ui !== "summary" && <Hud run={run} st={st} wallet={wallet} onHome={() => setView("start")} help={helpButton} />}
          {run.ui === "round" && run.pending && (
            <RoundScreen key={`${run.runId}-${run.round}`} run={run} onScored={(attempt, score) => refresh(commitScoredRound(score, attempt))} onEnd={requestEndRun}
              setPeeking={setPeeking} />
          )}
          {run.ui === "result" && run.lastResult && (
            <ResultScreen key={`res-${run.runId}-${run.lastCommittedRound}`} run={run} onNext={nextFromResult} onEnd={requestEndRun}
              capReached={st.today.milestoneCoins >= DAILY_MILESTONE_CAP} />
          )}
          {run.ui === "over" && (
            <ContinueScreen run={run} wallet={wallet} onAd={() => doContinue(false)} onCoins={() => doContinue(true)} onEnd={endRunNow} />
          )}
          {run.ui === "summary" && (
            <SummaryScreen key={`sum-${run.runId}`} st={st} wallet={wallet} hasBanner={!!banner} onMultiplier={claimMultiplier} onAgain={startRun} onHome={goHome} />
          )}
        </>
      )}

      {view === "run" && banner && <RunAchievementBanner id={banner} onCollected={() => { popAchievementBanner(banner); refresh(); }} />}
      {help && <HowToPlay onClose={() => setHelp(false)} onReplay={() => { setHelp(false); setTour("replay"); }} />}
      {tour && (
        <Tour
          mode={tour}
          onFinish={() => { setTour(null); if (tour === "first") { completeTutorial(); startRun(); } }}
          onSkip={() => { setTour(null); if (tour === "first") { skipTutorial(); startRun(); } }}
          onClose={() => setTour(null)}
        />
      )}
      {confirm && <ConfirmDialog c={confirm} onKeep={() => setConfirm(null)} onLeave={() => { const c = confirm; setConfirm(null); c.onLeave(); }} />}
    </div>
  );
}

// ---------------- HUD: score, lives, the track ----------------
function SoundButton() {
  const [on, setOn] = useState(() => isSoundEnabled());
  return (
    <button className="rn-icon-btn" aria-label={on ? "Mute sound" : "Unmute sound"} aria-pressed={!on} title={on ? "Mute sound" : "Unmute sound"}
      onClick={() => { setSoundEnabled(!on); setOn(!on); playToggleSound(); }}>
      <svg viewBox="0 0 24 24" aria-hidden="true" className="rn-sound-glyph">
        <path d="M4 9.5h3.6L12 5.5v13l-4.4-4H4z" />
        {on ? <path className="rn-sound-wave" d="M15.5 8.8a4.4 4.4 0 0 1 0 6.4M18 6.4a7.8 7.8 0 0 1 0 11.2" /> : <path className="rn-sound-wave" d="M16 9.5l5 5M21 9.5l-5 5" />}
      </svg>
    </button>
  );
}

function Hud({ run, st, wallet, onHome, help }: { run: RunState; st: ClassicRunsSave; wallet: number; onHome: () => void; help: ReactNode }) {
  const delta: -1 | 0 | 1 | 2 = run.ui === "round" && run.justContinued ? 2 : run.ui === "result" ? run.lastResult?.heartDelta ?? 0 : 0;
  const animKey = `${run.lastCommittedRound}-${run.justContinued}-${run.continuesUsed}`;
  const left = continuesLeft(run);
  return (
    <header className="rn-hud">
      <button className="rn-pause" onClick={onHome} title="Pause the run" aria-label="Pause the run">
        <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1.2" /><rect x="14" y="5" width="4" height="14" rx="1.2" /></svg>
        <span>Pause</span>
      </button>
      <div className="rn-score" aria-label={`${run.hits} hits, round ${run.round}`}>
        <b>{run.hits}</b>
        <span className="rn-score-unit">{run.hits === 1 ? "hit" : "hits"}</span>
        <span className="rn-score-round">Round {run.round}</span>
      </div>
      <div className="rn-lives">
        <Hearts count={run.hearts} delta={delta} animKey={animKey} />
        <div className="rn-lives-sub">
          <HealProgress streak={run.healStreak} full={run.hearts >= MAX_HEARTS} />
          <span className="rn-cont-chip" title={`${left} Continue${left === 1 ? "" : "s"} left this run`} aria-label={`${left} Continues left`}>
            ↻ {left}
          </span>
        </div>
      </div>
      <MilestoneTrack hits={run.hits} collected={run.milestoneCoins} capReached={st.today.milestoneCoins >= DAILY_MILESTONE_CAP} />
      <WalletChip coins={wallet} />
      <div className="rn-tools">
        <SoundButton />
        {help}
      </div>
    </header>
  );
}

/** The player's whole coin balance (every mode), live: it changes the moment coins are credited or spent.
 *  Deliberately a different object from the run's own earnings ("+45 this run") and the next flag ("+45" on the track). */
function WalletChip({ coins }: { coins: number }) {
  const prev = useRef(coins);
  const [change, setChange] = useState<{ key: number; delta: number } | null>(null);
  useEffect(() => {
    const delta = coins - prev.current;
    prev.current = coins;
    if (delta === 0) return;
    setChange({ key: Date.now(), delta });
    const t = window.setTimeout(() => setChange(null), 1500);
    return () => window.clearTimeout(t);
  }, [coins]);
  const dir = change ? (change.delta > 0 ? " up" : " down") : "";
  return (
    <span className={`rn-wallet-chip${dir}`} title="Your wallet: all your coins">
      <CoinIcon />
      <span className="rn-wallet-text">
        <small>Wallet</small>
        <b>{coins}</b>
      </span>
      {change && (
        <span key={change.key} className={`rn-wallet-float${dir}`} aria-hidden="true">
          {change.delta > 0 ? `+${change.delta}` : `−${-change.delta}`}
        </span>
      )}
    </span>
  );
}

/** The track: hits since the last coin flag fill five pips toward the next gold flag (a miss never moves it back). */
function MilestoneTrack({ hits, collected, capReached, compact = false }: { hits: number; collected?: number; capReached: boolean; compact?: boolean }) {
  const m = nextMilestone(hits);
  const inBlock = hits - m.prev;
  const left = m.hits - hits;
  return (
    <div className={`rn-track${capReached ? " capped" : ""}${compact ? " compact" : ""}`}
      aria-label={capReached ? "Daily coin limit reached - the run goes on for your best" : `${left} more ${left === 1 ? "hit" : "hits"} to +${m.coins} coins`}>
      {collected !== undefined && !compact && (
        <span className="rn-track-bank" title="Coins this run has earned at its flags">
          <b>+{collected}</b>
          <small>this run</small>
        </span>
      )}
      <span className="rn-track-rail" aria-hidden="true">
        {Array.from({ length: 5 }, (_, i) => <span key={i} className={i < inBlock ? "rn-pip on" : "rn-pip"} />)}
        <span className="rn-flag">
          <CoinIcon />
          <b>+{capReached ? 0 : m.coins}</b>
        </span>
      </span>
      <span className="rn-track-label">{capReached ? "Daily coin limit reached" : <><b>{left}</b> to go</>}</span>
    </div>
  );
}

function Hearts({ count, delta, animKey }: { count: number; delta: -1 | 0 | 1 | 2; animKey: string }) {
  const [anim, setAnim] = useState<-1 | 0 | 1 | 2>(0);
  const lastKey = useRef<string>("");
  useEffect(() => {
    if (delta !== 0 && lastKey.current !== animKey) {
      lastKey.current = animKey;
      setAnim(delta);
      const t = window.setTimeout(() => setAnim(0), 1300);
      return () => window.clearTimeout(t);
    }
  }, [delta, animKey]);
  return (
    <div className="rn-hearts" role="img" aria-label={`${count} of ${MAX_HEARTS} hearts`}>
      {Array.from({ length: MAX_HEARTS }, (_, i) => {
        const filled = i < count;
        const cls = anim === -1 && i === count ? " lose" : (anim === 1 && i === count - 1) || (anim === 2 && filled) ? " gain" : "";
        return (
          <svg key={i} className={`rn-heart${filled ? " on" : " off"}${i >= START_HEARTS ? " bonus" : ""}${cls}`} viewBox="0 0 24 22" aria-hidden="true">
            <path d={HEART_PATH} />
          </svg>
        );
      })}
      {anim !== 0 && <span className={`rn-heart-float ${anim > 0 ? "gain" : "lose"}`}>{anim === 2 ? `+${CONTINUE.hearts}` : anim === 1 ? "+1" : "−1"}</span>}
    </div>
  );
}

/** The streak that wins a heart back: HEAL_EVERY segments filling toward a small heart. */
function HealProgress({ streak, full }: { streak: number; full: boolean }) {
  const left = HEAL_EVERY - streak;
  return (
    <div className={`rn-charge${full ? " full" : ""}`} aria-label={full ? `Hearts full. ${streak} of ${HEAL_EVERY} in a row` : `${left} more in a row for a heart`}>
      <span className="rn-charge-bar" aria-hidden="true">
        {Array.from({ length: HEAL_EVERY }, (_, i) => <span key={i} className={i < streak ? "on" : ""} />)}
      </span>
      <span className="rn-charge-label">{full ? "Hearts full" : <>{left} more <HeartIcon className="rn-charge-heart" /></>}</span>
    </div>
  );
}

// ---------------- round: memorize, draw ----------------
function RoundScreen({ run, onScored, onEnd, setPeeking }: {
  run: RunState; onScored: (attempt: StoredDrawing, score: number) => void; onEnd: () => void; setPeeking: (b: boolean) => void;
}) {
  const pending = run.pending!;
  const shape = shapeById(pending.shapeId);
  const target = useMemo(() => shape.generate(CANVAS_SIZE), [shape]);
  // Resume rule: a peek interrupted WITHOUT a clean pause (reload, kill) counts as fully shown - never a second look.
  const initial = useMemo(() => {
    const p = getRunsSave().run?.pending ?? pending;
    if (!p.peekDone && p.peekRunningSince) {
      patchPending(run.runId, run.round, { peekDone: true, peekRunningSince: null, peekShownMs: p.peekMs });
      reportRoundStarted(p.shapeId);
      return { peekDone: true, remaining: 0, saved: toPath(p.drawing), resumed: true };
    }
    return { peekDone: p.peekDone, remaining: Math.max(0, p.peekMs - p.peekShownMs), saved: toPath(p.drawing), resumed: p.peekDone && (p.drawing !== null || p.peekShownMs > 0) };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [phase, setPhase] = useState<Phase>(initial.peekDone || initial.remaining === 0 ? "draw" : "peek");
  useRoundStartScroll(phase === "peek" ? `${run.runId}-${run.round}` : false);
  const [saved, setSaved] = useState<DrawingPath | null>(initial.saved);
  const [fresh, setFresh] = useState<DrawingPath | null>(null);
  const canvasRef = useRef<DrawingCanvasHandle>(null);
  const overlayRef = useRef<HTMLCanvasElement>(null);
  const penColor = useMemo(() => getSelectedColor(), []);
  const penSkin = useMemo(() => getSelectedSkin(), []);
  const combined = mergePaths(saved, fresh);
  const combinedRef = useRef(combined);
  combinedRef.current = combined;
  const persistDrawing = (d: DrawingPath | null) => patchPending(run.runId, run.round, { drawing: stored(d) });

  // Peek: counts its shown time; a clean pause (Pause / app hidden) keeps the remainder for later.
  useEffect(() => {
    if (phase !== "peek") { setPeeking(false); return; }
    setPeeking(true);
    let startedAt = Date.now();
    patchPending(run.runId, run.round, { peekRunningSince: startedAt });
    let remaining = initial.remaining;
    let timer = window.setTimeout(finish, remaining);
    function finish() {
      patchPending(run.runId, run.round, { peekDone: true, peekRunningSince: null, peekShownMs: pending.peekMs });
      reportRoundStarted(pending.shapeId);
      setPhase("draw");
    }
    function pause() {
      window.clearTimeout(timer);
      remaining = Math.max(0, remaining - (Date.now() - startedAt));
      patchPending(run.runId, run.round, { peekShownMs: pending.peekMs - remaining, peekRunningSince: null });
    }
    function resume() {
      startedAt = Date.now();
      patchPending(run.runId, run.round, { peekRunningSince: startedAt });
      timer = window.setTimeout(finish, remaining);
    }
    const onVis = () => (document.hidden ? pause() : resume());
    document.addEventListener("visibilitychange", onVis);
    return () => { document.removeEventListener("visibilitychange", onVis); if (!document.hidden) pause(); setPeeking(false); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  // Save the drawing when leaving (Pause) or when the app is hidden.
  useEffect(() => {
    const save = () => persistDrawing(combinedRef.current);
    document.addEventListener("visibilitychange", save);
    window.addEventListener("pagehide", save);
    return () => { document.removeEventListener("visibilitychange", save); window.removeEventListener("pagehide", save); save(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Restored strokes are drawn on a transparent layer above the live canvas.
  useEffect(() => {
    const c = overlayRef.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    ctx.clearRect(0, 0, c.width, c.height);
    if (saved?.points.length) drawSegmentedUserStroke(ctx, saved.points, saved.breaks ?? [], penColor);
  }, [saved, phase, penColor]);

  function undo() {
    if (fresh?.points.length) { canvasRef.current?.undoLastStroke(); return; }
    if (saved) { const next = popLastSegment(saved); setSaved(next); persistDrawing(next); }
  }
  function done() {
    const path = combinedRef.current;
    if (!path?.points.length) return;
    setPhase("analyzing");
    window.setTimeout(() => onScored({ points: path.points, breaks: path.breaks ?? [] }, Math.round(scoreAttempt(target, path).total)), ANALYZING_MIN_MS);
  }

  const showDebug = import.meta.env.DEV;
  const hasInk = !!combined?.points.length;
  const peekStyle = { "--rn-peek-ms": `${initial.remaining}ms`, "--rn-peek-from": `${pending.peekMs ? initial.remaining / pending.peekMs : 1}` } as CSSProperties;
  return (
    <div className={`rn-play is-${phase}`}>
      <div className="rn-stage">
        <div className={`rn-paper rn-canvas is-${phase}`}>
          {phase === "peek" && <span className="rn-peekbar" style={peekStyle} aria-hidden="true" />}
          <DrawingCanvas
            ref={canvasRef}
            width={CANVAS_SIZE}
            height={CANVAS_SIZE}
            disabled={phase !== "draw"}
            ghostPath={target}
            showGhost={phase === "peek"}
            ghostSolid
            strokeColor={penColor}
            penSkin={penSkin}
            onChange={setFresh}
            onComplete={(p) => { setFresh(p); persistDrawing(mergePaths(saved, p)); }}
            ariaLabel="Classic Run drawing area"
          />
          <canvas ref={overlayRef} className="rn-saved-strokes" width={CANVAS_SIZE} height={CANVAS_SIZE} aria-hidden="true" />
        </div>
      </div>
      <aside className="rn-side">
        <div className="rn-phase" aria-live="polite">
          <h2 className="rn-phase-title">{phase === "peek" ? "Memorize" : phase === "draw" ? "Draw it" : "Scoring…"}</h2>
          <p className="rn-phase-hint">
            {phase === "peek" ? `${run.justContinued ? "Same shape, one more try. " : ""}You have ${(initial.remaining / 1000).toFixed(1)} seconds to look.` : phase === "draw" ? "From memory, as close as you can." : "Comparing your drawing with the shape."}
          </p>
        </div>
        {initial.resumed && phase === "draw" && <p className="rn-note">Resumed where you left off - same shape, same strokes, no second look.</p>}
        {showDebug && <p className="rn-debug">{shape.name} · T{pending.tier} · {pending.type} · level {difficultyFor(run.hits).toFixed(2)}</p>}
        {/* phones: a bar pinned to the bottom edge, so Done is always on screen */}
        <div className="rn-actions rn-dock">
          <button className="rn-btn rn-btn-primary" disabled={phase !== "draw" || !hasInk} onClick={done}>Done</button>
          <button className="rn-btn rn-btn-quiet" disabled={phase !== "draw" || !hasInk} onClick={undo}>Undo</button>
        </div>
        <button className="rn-link" onClick={onEnd} disabled={phase === "analyzing"}>End run</button>
      </aside>
    </div>
  );
}

// ---------------- result ----------------
function ResultScreen({ run, onNext, onEnd, capReached }: { run: RunState; onNext: () => void; onEnd: () => void; capReached: boolean }) {
  const last = run.lastResult!;
  const fxKey = `${run.runId}-${run.lastCommittedRound}`;
  // Sound + celebration play once per round: not again after a refresh, Pause/Resume or a re-mount.
  const [fresh] = useState(() => !last.fxPlayed && !fxDone.has(fxKey));
  useEffect(() => {
    if (!fresh || fxDone.has(fxKey)) return;
    fxDone.add(fxKey);
    if (last.newBest || (last.celebrate && celebrationFor(run.hits).big)) playChampionFanfare();
    else if (last.celebrate) playSuccessSound();
    else if (last.achievements.length) playAchievementUnlockedSound();
    else if (last.heartDelta === 1) playHeartGainSound();
    else if (last.record.hit) playRoundWinSound();
    else playEncourageSound();
    markResultFxPlayed(run.lastCommittedRound);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const shape = shapeById(last.record.shapeId);
  const hit = last.record.hit;
  const out = run.status === "out";
  return (
    <div className={`rn-result ${hit ? "is-hit" : "is-miss"}`}>
      {fresh && (last.celebrate || last.newBest) && <Celebration hits={run.hits} celebrate={last.celebrate} newBest={last.newBest} coins={last.milestoneCoins ?? 0} />}
      <figure className="rn-compare">
        <div className="rn-paper rn-compare-paper">
          <ShapeOverlayCanvas target={shape.generate(CANVAS_SIZE)} attempt={toPath(last.attempt)!} ariaLabel={`${shape.name}: the shape and your drawing`} />
        </div>
        <figcaption>{shape.name}</figcaption>
      </figure>
      <header className="rn-result-head">
        <div className={`rn-verdict ${hit ? "hit" : "miss"}`}>
          <span className="rn-verdict-word">{hit ? "Hit" : "Miss"}</span>
          <span className="rn-verdict-score">{last.record.score}<small>%</small></span>
        </div>
      </header>
      <section className="rn-result-body">
        <ul className="rn-outcomes">
          {last.heartDelta === 1 && <li className="rn-outcome heart"><HeartIcon /> <span><b>+1 heart</b> for {HEAL_EVERY} in a row</span></li>}
          {last.heartDelta === -1 && (
            <li className="rn-outcome heart lost"><HeartIcon filled={false} /> <span><b>−1 heart</b>{run.hearts > 0 ? ` · ${run.hearts} left` : ""}{!out ? ". The next shape is easier." : ""}</span></li>
          )}
          {last.milestoneHits !== null && (
            <li className="rn-outcome coin"><CoinIcon /> <span><b>+{last.milestoneCoins ?? 0} coins</b> for reaching {last.milestoneHits} hits</span></li>
          )}
          {last.capped && <li className="rn-outcome muted"><span>Daily coin limit reached ({DAILY_MILESTONE_CAP}). The run goes on for your best.</span></li>}
          <li className={`rn-outcome line ${last.record.type}`}><span>{last.classicLine}</span></li>
          {last.newBest && !last.celebrate && <li className="rn-outcome best"><span><b>New personal best</b></span></li>}
          {last.achievements.map((id) => {
            const a = ACHIEVEMENTS.find((x) => x.id === id);
            return a ? <li key={id} className="rn-outcome ach"><span className="rn-ach-icon" aria-hidden="true">{a.icon}</span> <span><b>{a.name}</b> unlocked · collect {a.coinReward} coins at the end of the run</span></li> : null;
          })}
        </ul>
        {!out && !capReached && <MilestoneTrack hits={run.hits} capReached={false} compact />}
        <div className="rn-cta rn-dock">
          <button className={`rn-btn ${out ? "rn-btn-run" : "rn-btn-primary"} rn-btn-big`} autoFocus onClick={onNext}>{out ? "Out of hearts" : "Next round"}</button>
        </div>
        {!out && <button className="rn-link" onClick={onEnd}>End run</button>}
      </section>
    </div>
  );
}

/** Short, non-blocking celebration: pointer-events none, auto-fades, lives only on the result screen (never over peek/draw). */
function Celebration({ hits, celebrate, newBest, coins }: { hits: number; celebrate: boolean; newBest: boolean; coins: number }) {
  const [show, setShow] = useState(true);
  useEffect(() => { const t = window.setTimeout(() => setShow(false), 2600); return () => window.clearTimeout(t); }, []);
  const c = celebrationFor(hits);
  const count = c.big || newBest ? 28 : 18;
  const bits = useMemo(() => Array.from({ length: count }, (_, i) => ({
    a: (i / count) * 360 + Math.random() * 12, d: 80 + Math.random() * (c.big ? 130 : 80), col: ["#f5b400", "#7b7bff", "#e0466b", "#ffd75a", "#ffffff"][i % 5],
  })), [count, c.big]);
  if (!show) return null;
  return (
    <div className={`rn-celebrate${c.big ? " big" : ""}`} aria-live="polite">
      <div className="rn-burst" aria-hidden="true">
        {bits.map((b, i) => <span key={i} style={{ "--a": `${b.a}deg`, "--d": `${b.d}px`, background: b.col } as CSSProperties} />)}
      </div>
      <div className="rn-celebrate-card">
        {celebrate && coins > 0 && (
          <div className="rn-medal" aria-hidden="true">
            <span>+{coins}</span>
          </div>
        )}
        {celebrate ? (
          <>
            <p className="rn-celebrate-num">{hits} hits</p>
            <p className="rn-celebrate-title">{c.title}</p>
          </>
        ) : (
          <p className="rn-celebrate-title">New personal best</p>
        )}
        {celebrate && newBest && <p className="rn-celebrate-best">New personal best</p>}
      </div>
    </div>
  );
}

// ---------------- continue ----------------
function ContinueScreen({ run, wallet, onAd, onCoins, onEnd }: { run: RunState; wallet: number; onAd: () => Promise<string | undefined>; onCoins: () => void; onEnd: () => void }) {
  const price = continuePrice(run);
  const n = run.continuesUsed + 1;
  const adOn = (isAndroidApp() || adPreview()) && isRunContinueAdOn();
  const [adNote, setAdNote] = useState<string | null>(null);
  const [adBusy, setAdBusy] = useState(false);
  useEffect(() => { if (adOn) preloadRewardedAd("run_continue"); }, [adOn, run.continuesUsed]);
  const toNext = hitsToNextMilestone(run);
  const next = nextMilestone(run.hits);
  async function watch() {
    setAdBusy(true);
    setAdNote(null);
    const status = await onAd();
    setAdBusy(false);
    if (status && status !== "rewarded" && status !== "dismissed") setAdNote("No ad is available right now. You can still continue with coins.");
  }
  const canPay = wallet >= price;
  return (
    <div className="rn-panel rn-continue">
      <div className="rn-out-hearts" aria-hidden="true">
        {Array.from({ length: START_HEARTS }, (_, i) => <HeartIcon key={i} filled={false} />)}
      </div>
      <h2 className="rn-continue-title">Out of hearts</h2>
      <p className="rn-continue-sub">
        <b>{run.hits}</b> {run.hits === 1 ? "hit" : "hits"} so far. Keep the run alive with {CONTINUE.hearts} more hearts?
      </p>
      <div className="rn-goal">
        <CoinIcon />
        <span>
          <b>{toNext}</b> more {toNext === 1 ? "hit" : "hits"} to the next flag: <b>+{next.coins} coins</b>
        </span>
      </div>
      <div className={`rn-options${adOn ? " two" : ""}`}>
        {adOn && (
          <button className="rn-option ad" disabled={adBusy} onClick={watch}>
            <span className="rn-option-reward"><HeartIcon /><HeartIcon /> +{CONTINUE.hearts}</span>
            <span className="rn-option-title">{adBusy ? "Loading ad…" : "Watch an ad"}</span>
            <span className="rn-option-sub">Free</span>
          </button>
        )}
        <button className="rn-option coins" disabled={adBusy || !canPay} onClick={onCoins}>
          <span className="rn-option-reward"><HeartIcon /><HeartIcon /> +{CONTINUE.hearts}</span>
          <span className="rn-option-title"><CoinIcon /> {price} coins</span>
          <span className="rn-option-sub">{canPay ? `You have ${wallet}` : `You have ${wallet} - not enough`}</span>
        </button>
      </div>
      {adNote && <p className="rn-note">{adNote}</p>}
      <div className="rn-ladder" aria-label={`Continue ${n} of ${MAX_CONTINUES}`}>
        <span>Continue {n} of {MAX_CONTINUES}</span>
        <span className="rn-ladder-steps">
          {CONTINUE.prices.map((p, i) => (
            <span key={p} className={i < run.continuesUsed ? "used" : i === run.continuesUsed ? "now" : ""}>{p}</span>
          ))}
        </span>
      </div>
      <button className="rn-link" onClick={onEnd} disabled={adBusy}>End the run</button>
    </div>
  );
}

// ---------------- summary ----------------
/** The run's story: one pip per round (hit / miss), a gold flag after every round that reached a coin milestone. */
function RunStory({ run }: { run: RunState }) {
  let hits = 0;
  return (
    <ol className="rn-story" aria-label={`${run.history.length} rounds, ${run.hits} hits`}>
      {run.history.map((r, i) => {
        if (r.hit) hits++;
        const flag = r.hit && milestoneCoinsAt(hits) > 0;
        return (
          <li key={i} className={`${r.hit ? (r.score >= 90 ? "great" : "hit") : "miss"}${flag ? " flagged" : ""}`} title={`Round ${i + 1}: ${r.score}%`}>
            {flag && <span className="rn-story-flag" aria-hidden="true"><CoinIcon /></span>}
          </li>
        );
      })}
    </ol>
  );
}

function SummaryScreen({ st, wallet, hasBanner, onMultiplier, onAgain, onHome }: {
  st: ClassicRunsSave; wallet: number; hasBanner: boolean; onMultiplier: () => Promise<string>; onAgain: () => void; onHome: () => void;
}) {
  const run = st.run!;
  const avg = run.history.length ? Math.round(run.history.reduce((a, r) => a + r.score, 0) / run.history.length) : 0;
  const bonus = multiplierBonus(run);
  const isBest = run.hits > 0 && run.hits >= st.best;
  const adOn = (isAndroidApp() || adPreview()) && isRunMultiplierAdOn() && canOfferMultiplier(st);
  const [adBusy, setAdBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [shareNote, setShareNote] = useState<string | null>(null);
  useEffect(() => { if (adOn) preloadRewardedAd("run_multiplier"); }, [adOn]);
  useEffect(() => {
    const key = `sum-${run.runId}`;
    if (fxDone.has(key)) return;
    fxDone.add(key);
    if (isBest && run.hits >= 3) playChampionFanfare();
    else if (!hasBanner) playRunEndSound(); // the achievement banner brings its own fanfare
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  async function watch() {
    setAdBusy(true);
    setNote(null);
    const status = await onMultiplier();
    setAdBusy(false);
    if (status !== "rewarded" && status !== "dismissed" && status !== "busy") setNote("No ad is available right now.");
  }
  async function share() {
    const last = run.history[run.history.length - 1];
    const def = last ? shapeById(last.shapeId) : null;
    const outcome = await shareRunResult({ hits: run.hits, continuesUsed: run.continuesUsed, strip: emojiStrip(run), best: st.best, lastShape: def ? { category: def.category, id: def.id } : null });
    setShareNote(outcome === "copied" ? "Link copied" : outcome === "failed" ? "Couldn't share - try again." : null);
  }
  const total = run.milestoneCoins + run.multiplierBonus + run.classicCoins;
  const capped = run.milestoneCoins * (MULTIPLIER.factor - 1) > MULTIPLIER.maxBonus;
  return (
    <div className="rn-summary">
      <section className="rn-panel rn-sum-hero">
        <p className="rn-sum-kicker">Run over</p>
        <div className="rn-sum-score">
          <b>{run.hits}</b>
          <span>{run.hits === 1 ? "hit" : "hits"}</span>
          {run.continuesUsed > 0 && <span className="rn-sum-cont" title={`${run.continuesUsed} Continue${run.continuesUsed === 1 ? "" : "s"} used`}>↻{run.continuesUsed}</span>}
        </div>
        {isBest ? <p className="rn-pb new">New personal best</p> : <p className="rn-pb">Your best is {st.best}</p>}
        <RunStory run={run} />
        <dl className="rn-stats">
          <div><dt>Average</dt><dd>{avg}%</dd></div>
          <div><dt>Best streak</dt><dd>{run.maxInARow}</dd></div>
          <div><dt>Most hearts</dt><dd>{run.maxHearts}</dd></div>
          <div><dt>Continues</dt><dd>{run.continuesUsed}/{MAX_CONTINUES}</dd></div>
        </dl>
      </section>
      <section className="rn-panel rn-sum-coins" aria-labelledby="rn-coins-title">
        <h3 id="rn-coins-title">Coins this run</h3>
        <p className="rn-coins-total"><CoinIcon /> +{total}</p>
        <dl className="rn-coin-rows">
          <div><dt>Milestones</dt><dd>+{run.milestoneCoins}</dd></div>
          {run.multiplierClaimed && <div><dt>×3 bonus</dt><dd>+{run.multiplierBonus}</dd></div>}
          <div><dt>Classic progress</dt><dd>+{run.classicCoins}</dd></div>
        </dl>
        {adOn && bonus > 0 && (
          <div className="rn-x3">
            <p className="rn-x3-title">Triple your milestone coins</p>
            <p className="rn-x3-body">
              One ad adds <b>+{bonus} coins</b>{capped ? `, the most one run can add` : ""}. Classic progress and achievements stay as they are.
            </p>
            <button className="rn-btn rn-btn-gold" disabled={adBusy} onClick={watch}>{adBusy ? "Loading ad…" : `Watch an ad · +${bonus}`}</button>
          </div>
        )}
        {note && <p className="rn-note">{note}</p>}
        <p className="rn-wallet">Wallet {wallet} coins · clean best {st.cleanBest}</p>
      </section>
      <div className="rn-sum-actions">
        <button className="rn-btn rn-btn-run rn-btn-big" onClick={onAgain}>Run again</button>
        <button className="rn-btn rn-btn-quiet" onClick={onHome}>Home</button>
        <button className="rn-btn rn-btn-quiet" onClick={share}>Share result</button>
        {shareNote && <p className="rn-note">{shareNote}</p>}
      </div>
    </div>
  );
}

// ---------------- achievements (Classic's banner, Classic's pending-coin reveal) ----------------
function RunAchievementBanner({ id, onCollected }: { id: string; onCollected: () => void }) {
  const a = ACHIEVEMENTS.find((x) => x.id === id);
  useEffect(() => {
    const key = `ach-${id}`;
    if (!fxDone.has(key)) { fxDone.add(key); playAchievementUnlockedSound(); }
  }, [id]);
  if (!a) { onCollected(); return null; }
  return <AchievementUnlockedBanner achievement={a} onCollect={(el) => { triggerCoinFlight(el); revealPendingCoins(); }} onDismissed={onCollected} />;
}

// ---------------- start ----------------
function StartScreen(props: {
  st: ClassicRunsSave; wallet: number; onStart: () => void; onResume: () => void; onHelp: () => void; onAchievements: () => void; onHome: () => void;
}) {
  const { st } = props;
  const active = hasActiveRun(st);
  const done = RUN_ACHIEVEMENT_IDS.filter((id) => getUnlockedAchievementIds().includes(id)).length;
  return (
    <div className="rn-start">
      <div className="rn-start-bar">
        <button className="rn-link back" onClick={props.onHome}>Home</button>
        <div className="rn-tools">
          <SoundButton />
          <button className="rn-icon-btn" aria-label="How to play" onClick={props.onHelp}><span aria-hidden="true">?</span></button>
        </div>
      </div>
      <section className="rn-panel rn-start-hero">
        <div className="rn-start-art" aria-hidden="true">
          <span className="rn-start-hearts">
            {Array.from({ length: MAX_HEARTS }, (_, i) => <HeartIcon key={i} filled={i < START_HEARTS} />)}
          </span>
          <span className="rn-start-rail">
            {Array.from({ length: 5 }, (_, i) => <span key={i} className={i < 3 ? "rn-pip on" : "rn-pip"} />)}
            <span className="rn-flag"><CoinIcon /><b>+15</b></span>
          </span>
        </div>
        <h1 className="rn-start-title">Classic Run</h1>
        <p className="rn-start-lede">How many shapes can you draw from memory in a row? Three hearts, harder shapes as you go, and coins at every flag.</p>
        {active ? (
          <div className="rn-resume">
            <div className="rn-resume-info">
              <span className="rn-resume-hits"><b>{st.run!.hits}</b> hits so far</span>
              <span className="rn-resume-hearts">
                {Array.from({ length: MAX_HEARTS }, (_, i) => <HeartIcon key={i} filled={i < st.run!.hearts} />)}
              </span>
            </div>
            <button className="rn-btn rn-btn-run rn-btn-big" onClick={props.onResume}>Resume run</button>
            <button className="rn-link" onClick={props.onStart}>Start a new run instead</button>
          </div>
        ) : (
          <button className="rn-btn rn-btn-run rn-btn-big" onClick={props.onStart}>Start run</button>
        )}
      </section>
      <section className="rn-start-side">
        <dl className="rn-pb-tiles">
          <div className="best"><dt>Best</dt><dd>{st.best}<small> hits</small></dd></div>
          <div><dt>Clean best</dt><dd>{st.cleanBest}<small> hits</small></dd></div>
          <div><dt>Wallet</dt><dd><CoinIcon /> {props.wallet}</dd></div>
        </dl>
        <button className="rn-ach-row" onClick={props.onAchievements}>
          <span className="rn-ach-row-title">Run achievements</span>
          <span className="rn-ach-row-bar" aria-hidden="true"><span style={{ width: `${(done / RUN_ACHIEVEMENT_IDS.length) * 100}%` }} /></span>
          <span className="rn-ach-row-count">{done} of {RUN_ACHIEVEMENT_IDS.length}</span>
        </button>
      </section>
    </div>
  );
}

// ---------------- overlays ----------------
// ---------------- first-use tutorial: six short visual cards, before the first run only ----------------
const STAR = "M50 8 L61 38 L93 38 L67 57 L77 88 L50 69 L23 88 L33 57 L7 38 L39 38 Z";
/** a slightly wobbly hand-drawn version of the star, for the "draw" card */
const STAR_DRAWN = "M51 11 L60 39 L90 40 L66 58 L75 86 L51 70 L25 85 L34 58 L10 39 L40 37 Z";

function TourPaper({ children, bar = false }: { children: ReactNode; bar?: boolean }) {
  return (
    <div className="rn-tour-paper">
      {bar && <span className="rn-tour-peekbar" />}
      <svg viewBox="0 0 100 100">{children}</svg>
    </div>
  );
}
function TourPips({ on, n = 5 }: { on: number; n?: number }) {
  return <>{Array.from({ length: n }, (_, i) => <span key={i} className={i < on ? "rn-pip on" : "rn-pip"} />)}</>;
}

function tourSteps(): { title: string; body: ReactNode; art: ReactNode }[] {
  return [
    {
      title: "Look closely",
      body: <>A shape appears for a few seconds. Remember it before the bar runs out.</>,
      art: <TourPaper bar><path className="rn-tour-ghost" d={STAR} /></TourPaper>,
    },
    {
      title: "Draw it from memory",
      body: <>Draw the shape as close as you can, then tap Done. Undo removes your last stroke.</>,
      art: (
        <div className="rn-tour-row">
          <TourPaper><path className="rn-tour-ink" pathLength={1} d={STAR_DRAWN} /></TourPaper>
          <span className="rn-tour-done">Done</span>
        </div>
      ),
    },
    {
      title: `${HIT_THRESHOLD}% or more is a Hit`,
      body: <>A Hit keeps you going. Below {HIT_THRESHOLD}% is a miss, and a miss costs one heart. Shapes get harder as you go; after a miss, the next one is easier.</>,
      art: (
        <div className="rn-tour-score">
          <span className="rn-tour-meter"><span className="rn-tour-mark" style={{ left: `${HIT_THRESHOLD}%` }}><b>{HIT_THRESHOLD}%</b></span></span>
          <span className="rn-tour-chips">
            <span className="rn-tour-chip hit"><b>72%</b> Hit</span>
            <span className="rn-tour-chip miss"><b>41%</b> Miss <HeartIcon filled={false} /> −1</span>
          </span>
        </div>
      ),
    },
    {
      title: "Hearts",
      body: <>You start with {START_HEARTS} hearts and can hold {MAX_HEARTS}. {HEAL_EVERY} Hits in a row win one back. A miss resets that streak, never your hits.</>,
      art: (
        <div className="rn-tour-hearts">
          <span className="rn-tour-heartrow">
            {Array.from({ length: MAX_HEARTS }, (_, i) => <HeartIcon key={i} filled={i < START_HEARTS} className={i === START_HEARTS ? "rn-tour-regain" : ""} />)}
          </span>
          <span className="rn-charge"><span className="rn-charge-bar rn-tour-charge">{Array.from({ length: HEAL_EVERY }, (_, i) => <span key={i} style={{ animationDelay: `${i * 0.35}s` }} />)}</span><span className="rn-charge-label">{HEAL_EVERY} in a row <HeartIcon className="rn-charge-heart" /></span></span>
        </div>
      ),
    },
    {
      title: "Coins on the track",
      body: <>Every Hit moves you along the track. Gold flags pay +{milestoneCoinsAt(5)} at 5 Hits, +{milestoneCoinsAt(10)} at 10, +{milestoneCoinsAt(15)} at 15, and more after that. A miss never moves you back.</>,
      art: (
        <div className="rn-tour-track">
          {[5, 10, 15].map((h, k) => (
            <span key={h} className="rn-tour-seg">
              <TourPips on={k === 0 ? 5 : k === 1 ? 2 : 0} />
              <span className={`rn-flag${k === 0 ? " reached" : ""}`}><CoinIcon /><b>+{milestoneCoinsAt(h)}</b></span>
            </span>
          ))}
        </div>
      ),
    },
    {
      title: "Out of hearts? Continue",
      body: <>Continue up to {MAX_CONTINUES} times a run for +{CONTINUE.hearts} hearts and another look at the shape you missed: with an ad where available, or with {PRICES} coins from your wallet.</>,
      art: (
        <div className="rn-tour-continue">
          <span className="rn-tour-opt ad"><span><HeartIcon /><HeartIcon /> +{CONTINUE.hearts}</span><small>Ad</small></span>
          <span className="rn-tour-opt"><span><HeartIcon /><HeartIcon /> +{CONTINUE.hearts}</span><small><CoinIcon /> {CONTINUE.prices[0]}</small></span>
          <span className="rn-tour-ladder">{CONTINUE.prices.map((p) => <span key={p}>{p}</span>)}</span>
        </div>
      ),
    },
  ];
}

function Tour({ mode, onFinish, onSkip, onClose }: { mode: "first" | "replay"; onFinish: () => void; onSkip: () => void; onClose: () => void }) {
  const steps = useMemo(tourSteps, []);
  const [i, setI] = useState(0);
  const last = i === steps.length - 1;
  const step = steps[i];
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowRight" && !last) setI(i + 1);
      else if (e.key === "ArrowLeft" && i > 0) setI(i - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [i, last, onClose]);
  return (
    <div className="rn-modal" role="dialog" aria-modal="true" aria-labelledby="rn-tour-title" aria-describedby="rn-tour-body">
      <div className="rn-modal-box rn-tour">
        <div className="rn-tour-top">
          <span className="rn-tour-count">{i + 1} of {steps.length}</span>
          <button className="rn-link" onClick={mode === "first" ? onSkip : onClose}>{mode === "first" ? "Skip" : "Close"}</button>
        </div>
        <div className="rn-tour-art" key={i} aria-hidden="true">{step.art}</div>
        <div className="rn-tour-text" aria-live="polite">
          <h2 id="rn-tour-title">{step.title}</h2>
          <p id="rn-tour-body">{step.body}</p>
        </div>
        <div className="rn-tour-dots" aria-hidden="true">
          {steps.map((_, k) => <span key={k} className={k === i ? "on" : k < i ? "done" : ""} />)}
        </div>
        <div className="rn-tour-nav">
          {i > 0 ? <button className="rn-btn rn-btn-quiet" onClick={() => setI(i - 1)}>Back</button> : <span />}
          <button className={`rn-btn ${last && mode === "first" ? "rn-btn-run" : "rn-btn-primary"}`} autoFocus onClick={() => (last ? onFinish() : setI(i + 1))}>
            {last ? (mode === "first" ? "Start the run" : "Got it") : "Next"}
          </button>
        </div>
      </div>
    </div>
  );
}

function HowToPlay({ onClose, onReplay }: { onClose: () => void; onReplay: () => void }) {
  const rows: [string, ReactNode][] = [
    ["Look, then draw", <>A shape appears for a moment. Draw it from memory and tap Done.</>],
    ["Hits and hearts", <>{HIT_THRESHOLD}% or more is a hit. A miss costs one of your hearts. You start with {START_HEARTS} and can hold {MAX_HEARTS}; {HEAL_EVERY} hits in a row win one back.</>],
    ["Coins on the track", <>Every hit moves you along the track. Gold flags pay +15 at 5 hits, +30 at 10, +45 at 15, +60 at 20, +75 at 25 and +90 at 30, then +{MILESTONE_AFTER_30.coins} every {MILESTONE_AFTER_30.every} hits, up to {DAILY_MILESTONE_CAP} a day. A miss never moves you back.</>],
    ["Harder as you go", <>Shapes get harder as your hits grow. After a miss, the next one is easier. Classic shapes also count on your Classic map.</>],
    ["Continue", <>Out of hearts? Continue up to {MAX_CONTINUES} times a run for +{CONTINUE.hearts} hearts and a retry of the shape you missed - with an ad where available, or with {CONTINUE.prices.join(" / ")} coins.</>],
    ["×3 at the end", <>Where ads are available, one ad triples a run's milestone coins (at most +{MULTIPLIER.maxBonus}).</>],
    ["Your best", <>Your score is your hits. Runs that used a Continue show ↻; your clean best counts only runs without one.</>],
    ["Pause any time", <>Pause keeps your run exactly as it is - same shape, same strokes.</>],
  ];
  return (
    <div className="rn-modal" role="dialog" aria-modal="true" aria-labelledby="rn-htp-title" onClick={onClose}>
      <div className="rn-modal-box wide" onClick={(e) => e.stopPropagation()}>
        <h2 id="rn-htp-title">How Classic Run works</h2>
        <dl className="rn-htp">
          {rows.map(([title, body]) => (
            <div key={title}>
              <dt>{title}</dt>
              <dd>{body}</dd>
            </div>
          ))}
        </dl>
        <div className="rn-modal-actions">
          <button className="rn-btn rn-btn-primary" autoFocus onClick={onClose}>Close</button>
          <button className="rn-btn rn-btn-quiet" onClick={onReplay}>Replay the tutorial</button>
        </div>
      </div>
    </div>
  );
}

function ConfirmDialog({ c, onKeep, onLeave }: { c: NonNullable<Confirm>; onKeep: () => void; onLeave: () => void }) {
  return (
    <div className="rn-modal" role="alertdialog" aria-modal="true" aria-labelledby="rn-cf-title">
      <div className="rn-modal-box center">
        <h2 id="rn-cf-title">{c.title}</h2>
        <p className="rn-cf-body">{c.body}</p>
        <button className="rn-btn rn-btn-primary rn-btn-big" autoFocus onClick={onKeep}>{c.keep}</button>
        <button className="rn-link danger" onClick={onLeave}>{c.leave}</button>
      </div>
    </div>
  );
}
