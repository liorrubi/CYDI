/*
 * © 2026 Lior Rubinovich. All rights reserved.
 * Unauthorized copying, modification, distribution, or commercial use is prohibited.
 */
// Classic Runs (0.61.0): the endless memory run - an additional mode next to Classic (Classic itself is unchanged).
// Reuses the real DrawingCanvas, ShapeOverlayCanvas, scoring, sound engine, Achievement banner and rewarded ads.
// All rules live in runs/runEngine.ts; all writes in runs/runStore.ts (state first, coins second).
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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
import { preloadRewardedAd, showRewardedAd } from "../services/ads/rewardedAds";
import { runInterstitialCheckpoint } from "../services/ads/interstitialController";
import { isRunContinueAdOn, isRunMultiplierAdOn } from "../services/ads/runsConfig";
import { shareRunResult } from "../services/resultShare";
import {
  CONTINUE, DAILY_MILESTONE_CAP, HEAL_EVERY, HIT_THRESHOLD, MAX_CONTINUES, MAX_HEARTS, MILESTONE_AFTER_30, MULTIPLIER, START_HEARTS,
  celebrationFor, continuePrice, continuesLeft, difficultyFor, emojiStrip, hitsToNextMilestone, multiplierBonus, nextMilestone, type RunState, type StoredDrawing,
} from "../runs/runEngine";
import {
  canOfferMultiplier, commitScoredRound, endActiveRun, getRunsSave, grantContinue, grantMultiplier, hasActiveRun, markResultFxPlayed, markTutorialSeen,
  patchPending, popAchievementBanner, replayTutorial, reportRoundStarted, resolveOutOfHearts, settleRunCredits, skipTutorial, startNewRun, startNextRound,
  type ClassicRunsSave, type RunTutorialStep,
} from "../runs/runStore";
import "../styles/classicRuns.css";

type Phase = "peek" | "draw" | "analyzing";
type Confirm = { title: string; body: string; keep: string; leave: string; onLeave: () => void } | null;

const shapeById = (id: string) => getAllShapes().find((s) => s.id === id)!;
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
const TUTORIAL_TEXT: Record<RunTutorialStep, string> = {
  memorize: "👀 Memorize this shape. It disappears in a moment.",
  draw: "✏️ Now draw it from memory, then tap Done.",
  hit: `🎯 ${HIT_THRESHOLD}% or more is a Hit. Below ${HIT_THRESHOLD}% costs a heart. You start with ${START_HEARTS} hearts.`,
  heal: `💗 ${HEAL_EVERY} Hits in a row = +1 heart, up to ${MAX_HEARTS}. The dots under your hearts count the streak (a miss resets only these dots).`,
  harder: "📈 Nice! Shapes get harder as your Hits grow. A miss gives you an easier one next.",
  coins: `🪙 Run coins come from milestones: +15 at 5 Hits, +30 at 10, +45 at 15... up to +90 at 30, then +${MILESTONE_AFTER_30.coins} every ${MILESTONE_AFTER_30.every}. Shapes from your Classic map also pay when you complete them or improve their stars.`,
  milestone: "🎉 Coin milestone! Every Hit in the run counts toward the next one - the gold bar at the top. A miss never resets it.",
  continue: `↻ Out of hearts? Continue up to ${MAX_CONTINUES} times per run for +${CONTINUE.hearts} hearts: watch an ad, or pay ${PRICES} coins.`,
  best: "🏆 Your score is your Hits. Runs that used a Continue are marked ↻. Your Clean best counts only runs without one.",
};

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
  const tutorialOn = !st.tutorial.skipped;
  const showStep = (s: RunTutorialStep) => tutorialOn && !st.tutorial.seen.includes(s);
  const coach = (s: RunTutorialStep) => (showStep(s) ? <Coach step={s} onOk={() => { markTutorialSeen(s); refresh(); }} onSkip={() => { skipTutorial(); refresh(); }} /> : null);

  function startRun() {
    primeAudioContext();
    refresh(startNewRun());
    setView("run");
  }
  function requestNewRun() {
    const cur = getRunsSave();
    if (hasActiveRun(cur)) {
      setConfirm({
        title: "Start a new run?", body: `Your current run (Hits ${cur.run!.hits}) will end. Its rewards so far are kept.`,
        keep: "Keep current run", leave: "End it and start new", onLeave: startRun,
      });
    } else startRun();
  }
  function endRunNow() {
    endActiveRun();
    refresh();
    setView("run");
  }
  function requestEndRun() {
    setConfirm({ title: "End this run?", body: "Your Hits and coins so far are kept, but the run cannot be resumed.", keep: "Keep playing", leave: "End run", onLeave: endRunNow });
  }

  async function nextFromResult() {
    if (busyRef.current) return;
    const cur = getRunsSave();
    if (!cur.run) return;
    if (cur.run.status === "out") {
      // Out of hearts: Continue screen (or the summary). No interstitial checkpoint here - a due opportunity stays
      // open and is shown at the next "Next round" (never right after a Run rewarded ad; nothing is suppressed).
      refresh(resolveOutOfHearts().save);
      return;
    }
    busyRef.current = true;
    try {
      const checkpoint = runInterstitialCheckpoint(); // the same placement Classic's "Next shape" uses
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
      if (result.status === "rewarded" && grantContinue(expected, false)) playRunContinueSound();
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
  const helpButton = <button className="runs-help" aria-label="How to play" title="How to play" disabled={peeking} onClick={() => setHelp(true)}>?</button>;
  const banner = run?.ui === "summary" ? st.bannerQueue[0] : undefined;

  return (
    <div className="screen runs-screen">
      {view === "start" && (
        <StartScreen st={st} onStart={requestNewRun} onResume={() => setView("run")} onHelp={() => setHelp(true)} onSkipTutorial={() => { skipTutorial(); refresh(); }}
          onAchievements={() => onNavigate(toAchievements(toClassicRuns()))} onHome={goHome} wallet={wallet} />
      )}

      {view === "run" && run && (
        <>
          <Hud run={run} st={st} onHome={() => setView("start")} help={helpButton} />
          {run.ui === "round" && run.pending && (
            <RoundScreen key={`${run.runId}-${run.round}`} run={run} onScored={(attempt, score) => refresh(commitScoredRound(score, attempt))} onEnd={requestEndRun}
              setPeeking={setPeeking} coach={coach} />
          )}
          {run.ui === "result" && run.lastResult && (
            <ResultScreen key={`res-${run.runId}-${run.lastCommittedRound}`} run={run} onNext={nextFromResult} onEnd={requestEndRun}
              capReached={st.today.milestoneCoins >= DAILY_MILESTONE_CAP}
              coach={(() => {
                const r = run.lastResult!;
                const step: RunTutorialStep | null = showStep("hit") ? "hit" : showStep("milestone") && r.celebrate ? "milestone" : showStep("harder") && run.hits >= 3 ? "harder" : showStep("heal") && run.round >= 2 ? "heal" : showStep("coins") && r.record.coins > 0 ? "coins" : null;
                return step ? coach(step) : null;
              })()} />
          )}
          {run.ui === "over" && (
            <ContinueScreen run={run} wallet={wallet} onAd={() => doContinue(false)} onCoins={() => doContinue(true)} onEnd={endRunNow} coach={coach("continue")} />
          )}
          {run.ui === "summary" && (
            <SummaryScreen key={`sum-${run.runId}`} st={st} wallet={wallet} hasBanner={!!banner} onMultiplier={claimMultiplier} onAgain={startRun} onHome={goHome} coach={coach("best")} />
          )}
        </>
      )}

      {view === "run" && banner && <RunAchievementBanner id={banner} onCollected={() => { popAchievementBanner(banner); refresh(); }} />}
      {help && <HowToPlay onClose={() => setHelp(false)} onReplay={() => { replayTutorial(); refresh(); setHelp(false); }} />}
      {confirm && <ConfirmDialog c={confirm} onKeep={() => setConfirm(null)} onLeave={() => { const c = confirm; setConfirm(null); c.onLeave(); }} />}
    </div>
  );
}

// ---------------- HUD, hearts, sound ----------------
function SoundButton() {
  const [on, setOn] = useState(() => isSoundEnabled());
  return (
    <button className="runs-sound" aria-label={on ? "Mute sound" : "Unmute sound"} aria-pressed={!on} title={on ? "Mute sound" : "Unmute sound"}
      onClick={() => { setSoundEnabled(!on); setOn(!on); playToggleSound(); }}>
      {on ? "🔊" : "🔇"}
    </button>
  );
}

function Hud({ run, st, onHome, help }: { run: RunState; st: ClassicRunsSave; onHome: () => void; help: React.ReactNode }) {
  const delta: -1 | 0 | 1 | 2 = run.ui === "round" && run.justContinued ? 2 : run.ui === "result" ? run.lastResult?.heartDelta ?? 0 : 0;
  const animKey = `${run.lastCommittedRound}-${run.justContinued}-${run.continuesUsed}`;
  return (
    <div className="runs-hud">
      <button className="runs-home" onClick={onHome} title="Pause the run">⏸ Pause</button>
      <div className="runs-count"><span className="runs-hits"><b>{run.hits}</b> run hits</span></div>
      <div className="runs-sub">Round {run.round} · ↻ {continuesLeft(run)} Continue{continuesLeft(run) === 1 ? "" : "s"} left</div>
      <MilestoneBar hits={run.hits} capReached={st.today.milestoneCoins >= DAILY_MILESTONE_CAP} />
      <div className="runs-tools"><SoundButton />{help}</div>
      <Hearts count={run.hearts} delta={delta} animKey={animKey} />
      <HealProgress streak={run.healStreak} full={run.hearts >= MAX_HEARTS} />
    </div>
  );
}

/** Progress toward the next coin milestone (cumulative run hits: a miss never moves it back). */
function MilestoneBar({ hits, capReached }: { hits: number; capReached: boolean }) {
  const m = nextMilestone(hits);
  const pct = Math.round(((hits - m.prev) / (m.hits - m.prev)) * 100);
  const left = m.hits - hits;
  return (
    <div className={`runs-ms${capReached ? " capped" : ""}`} aria-label={capReached ? "Daily run-coin cap reached" : `Next coin reward +${m.coins} at ${m.hits} hits, ${left} to go`}>
      <span className="runs-ms-label">{capReached ? "🪙 Daily coin cap reached" : <>🪙 <b>+{m.coins}</b> at {m.hits} hits</>}</span>
      <span className="runs-ms-track"><span className="runs-ms-fill" style={{ width: `${pct}%` }} /></span>
      <span className="runs-ms-left">{capReached ? "" : `${left} to go`}</span>
    </div>
  );
}

const HEART_PATH = "M12 21s-7.5-4.6-10-9.2C.3 8.6 2 4.5 5.8 4c2.3-.3 4.2 1 6.2 3.3C14 5 15.9 3.7 18.2 4 22 4.5 23.7 8.6 22 11.8 19.5 16.4 12 21 12 21z";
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
    <div className="runs-hearts" role="img" aria-label={`${count} hearts (start ${START_HEARTS}, max ${MAX_HEARTS})`}>
      {Array.from({ length: MAX_HEARTS }, (_, i) => {
        const filled = i < count;
        const cls = anim === -1 && i === count ? " lose" : (anim === 1 && i === count - 1) || (anim === 2 && filled) ? " gain" : "";
        return (
          <svg key={i} className={`runs-heart${filled ? " on" : " off"}${i >= START_HEARTS ? " extra" : ""}${cls}`} viewBox="0 0 24 22" aria-hidden="true">
            <path d={HEART_PATH} />
          </svg>
        );
      })}
      <span className="runs-hearts-count">{count}/{MAX_HEARTS}</span>
      {anim !== 0 && <span className={`runs-heart-float ${anim > 0 ? "gain" : "lose"}`}>{anim === 2 ? `+${CONTINUE.hearts} ♥` : anim === 1 ? "+1 ♥" : "−1 ♥"}</span>}
    </div>
  );
}

function HealProgress({ streak, full }: { streak: number; full: boolean }) {
  const left = HEAL_EVERY - streak;
  const reward = full ? "+1 ♥ (hearts full)" : "+1 ♥";
  return (
    <div className={`runs-heal${full ? " full" : ""}`} aria-label={`In a row: ${streak} of ${HEAL_EVERY}. ${left} more for ${reward}`}>
      <span className="runs-heal-title">In a row</span>
      {Array.from({ length: HEAL_EVERY }, (_, i) => <span key={i} className={i < streak ? "dot on" : "dot"} />)}
      <span className="runs-heal-label">{left} more = {reward}</span>
    </div>
  );
}

// ---------------- round ----------------
function RoundScreen({ run, onScored, onEnd, coach, setPeeking }: {
  run: RunState; onScored: (attempt: StoredDrawing, score: number) => void; onEnd: () => void;
  coach: (s: RunTutorialStep) => React.ReactNode; setPeeking: (b: boolean) => void;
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
  return (
    <div className="runs-play">
      <div className="runs-stage">
        <div className="runs-coach-slot top">{phase === "peek" && coach("memorize")}{phase === "draw" && coach("draw")}</div>
        <div className="runs-canvas" data-phase={phase}>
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
          <canvas ref={overlayRef} className="runs-saved-strokes" width={CANVAS_SIZE} height={CANVAS_SIZE} aria-hidden="true" />
        </div>
      </div>
      <aside className="runs-side">
        {/* desktop: the tutorial card sits beside the canvas so it never pushes the canvas below the fold */}
        <div className="runs-coach-slot side">{phase === "peek" && coach("memorize")}{phase === "draw" && coach("draw")}</div>
        <div className="runs-phase">
          {phase === "peek" && <>👀 Memorize · {(initial.remaining / 1000).toFixed(1)} s</>}
          {phase === "draw" && <>✏️ Draw it from memory</>}
          {phase === "analyzing" && <>Scoring…</>}
        </div>
        {initial.resumed && phase === "draw" && <div className="runs-note">Resumed: same shape and drawing, no extra look</div>}
        {showDebug && <div className="runs-debug">{shape.name} · T{pending.tier} · {pending.type} · level {difficultyFor(run.hits).toFixed(2)}</div>}
        <div className="runs-actions">
          <button className="btn btn-secondary" disabled={phase !== "draw" || !combined?.points.length} onClick={undo}>Undo</button>
          <button className="btn btn-primary" disabled={phase !== "draw" || !combined?.points.length} onClick={done}>Done</button>
        </div>
        <button className="runs-link end" onClick={onEnd} disabled={phase === "analyzing"}>End run</button>
      </aside>
    </div>
  );
}

// ---------------- result ----------------
function ResultScreen({ run, onNext, onEnd, coach, capReached }: { run: RunState; onNext: () => void; onEnd: () => void; coach: React.ReactNode; capReached: boolean }) {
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
  const next = nextMilestone(run.hits);
  return (
    <div className="runs-card">
      {fresh && (last.celebrate || last.newBest) && <Celebration hits={run.hits} celebrate={last.celebrate} newBest={last.newBest} coins={last.milestoneCoins ?? 0} />}
      {coach}
      <div className={last.record.hit ? "runs-verdict hit" : "runs-verdict miss"}>
        {last.record.hit ? "HIT ✓" : "MISS −♥"} <span>{last.record.score}%</span>
      </div>
      <div className="runs-overlay"><ShapeOverlayCanvas target={shape.generate(CANVAS_SIZE)} attempt={toPath(last.attempt)!} ariaLabel="Target and your drawing" /></div>
      {last.heartDelta === 1 && <div className="runs-heal-msg">💗 {HEAL_EVERY} in a row: +1 heart! ({run.hearts}/{MAX_HEARTS})</div>}
      {!last.record.hit && run.status === "playing" && <div className="runs-easier">Next round is easier</div>}
      <div className={`runs-line ${last.record.type}`}>{last.classicLine}</div>
      {last.milestoneHits !== null && <div className="runs-milestone">🪙 Milestone · {last.milestoneHits} run hits · +{last.milestoneCoins ?? 0}</div>}
      {last.capped && <div className="runs-note">Daily run-coin cap reached ({DAILY_MILESTONE_CAP})</div>}
      {run.status === "playing" && !capReached && <div className="runs-next">Next reward: <b>+{next.coins} 🪙</b> at {next.hits} hits · {hitsToNextMilestone(run)} to go{!last.record.hit ? " (a miss never resets it)" : ""}</div>}
      {last.newBest && !last.celebrate && <div className="runs-milestone">🏆 New personal best!</div>}
      {last.achievements.map((id) => {
        const a = ACHIEVEMENTS.find((x) => x.id === id);
        return a ? <div key={id} className="runs-ach-toast">🏆 Achievement unlocked: <b>{a.icon} {a.name}</b> · collect {a.coinReward} 🪙 at the end of the run</div> : null;
      })}
      <button className="btn btn-primary runs-big" autoFocus onClick={onNext}>{run.status === "out" ? "Out of hearts →" : "Next round"}</button>
      {run.status === "playing" && <button className="runs-link end" onClick={onEnd}>End run</button>}
    </div>
  );
}

/** Short, non-blocking celebration: pointer-events none, auto-fades, lives only on the result screen (never over peek/draw). */
function Celebration({ hits, celebrate, newBest, coins }: { hits: number; celebrate: boolean; newBest: boolean; coins: number }) {
  const [show, setShow] = useState(true);
  useEffect(() => { const t = window.setTimeout(() => setShow(false), 2600); return () => window.clearTimeout(t); }, []);
  const c = celebrationFor(hits);
  const count = c.big || newBest ? 26 : 16;
  const bits = useMemo(() => Array.from({ length: count }, (_, i) => ({
    a: (i / count) * 360 + Math.random() * 12, d: 70 + Math.random() * (c.big ? 120 : 70), col: ["#f5b400", "#5b5bf7", "#1d9e6a", "#ff8fb0", "#ffffff"][i % 5],
  })), [count, c.big]);
  if (!show) return null;
  return (
    <div className={`runs-celebrate${c.big ? " big" : ""}`} aria-live="polite">
      <div className="runs-burst" aria-hidden="true">
        {bits.map((b, i) => <span key={i} style={{ "--a": `${b.a}deg`, "--d": `${b.d}px`, background: b.col } as React.CSSProperties} />)}
      </div>
      <div className="runs-celebrate-card">
        {celebrate ? <><div className="runs-celebrate-num">{hits}</div><div className="runs-celebrate-title">{c.title}</div><div className="runs-celebrate-sub">{c.sub}</div>{coins > 0 && <div className="runs-celebrate-coins">+{coins} 🪙</div>}</>
          : <div className="runs-celebrate-title">New personal best!</div>}
        {celebrate && newBest && <div className="runs-celebrate-sub gold">🏆 New personal best!</div>}
      </div>
    </div>
  );
}

// ---------------- continue / summary ----------------
function ContinueScreen({ run, wallet, onAd, onCoins, onEnd, coach }: { run: RunState; wallet: number; onAd: () => Promise<string | undefined>; onCoins: () => void; onEnd: () => void; coach: React.ReactNode }) {
  const price = continuePrice(run);
  const n = run.continuesUsed + 1;
  const left = continuesLeft(run);
  const adOn = isAndroidApp() && isRunContinueAdOn();
  const [adNote, setAdNote] = useState<string | null>(null);
  const [adBusy, setAdBusy] = useState(false);
  useEffect(() => { if (adOn) preloadRewardedAd("run_continue"); }, [adOn, run.continuesUsed]);
  const toNext = hitsToNextMilestone(run);
  async function watch() {
    setAdBusy(true);
    setAdNote(null);
    const status = await onAd();
    setAdBusy(false);
    if (status && status !== "rewarded" && status !== "dismissed") setAdNote("No ad is available right now - you can still continue with coins.");
  }
  return (
    <div className="runs-card center">
      {coach}
      <div className="runs-caps">OUT OF HEARTS</div>
      <div className="runs-bignum">{run.hits} hits</div>
      <div className="runs-pips" aria-label={`${left} of ${MAX_CONTINUES} Continues left`}>
        {Array.from({ length: MAX_CONTINUES }, (_, i) => <span key={i} className={i < run.continuesUsed ? "pip used" : "pip"}>↻</span>)}
        <span className="runs-pips-left">{left} of {MAX_CONTINUES} Continue{left === 1 ? "" : "s"} left</span>
      </div>
      <div className="runs-cont-next" aria-live="polite">🪙 Only <b>{toNext}</b> more hit{toNext === 1 ? "" : "s"} to <b>+{nextMilestone(run.hits).coins}</b> coins!</div>
      <div className="runs-cont-q">Continue {n} of {MAX_CONTINUES}: keep this run going with +{CONTINUE.hearts} ♥?</div>
      {adOn && <button className="btn btn-primary runs-big" autoFocus disabled={adBusy} onClick={watch}>{adBusy ? "Loading ad…" : `▶ Watch an ad · +${CONTINUE.hearts} ♥`}</button>}
      {wallet >= price
        ? <button className={`btn ${adOn ? "btn-secondary" : "btn-primary"} runs-big`} autoFocus={!adOn} disabled={adBusy} onClick={onCoins}>Pay {price} 🪙 · +{CONTINUE.hearts} ♥</button>
        : <div className="runs-cont-short">Pay {price} 🪙: you have {wallet} 🪙</div>}
      {adNote && <div className="runs-note">{adNote}</div>}
      <div className="runs-small">Coin price: {CONTINUE.prices.map((p, i) => (i === run.continuesUsed ? `[${p}]` : `${p}`)).join(" → ")}</div>
      <button className="runs-link" onClick={onEnd} disabled={adBusy}>No thanks, end run</button>
    </div>
  );
}

function SummaryScreen({ st, wallet, hasBanner, onMultiplier, onAgain, onHome, coach }: {
  st: ClassicRunsSave; wallet: number; hasBanner: boolean; onMultiplier: () => Promise<string>; onAgain: () => void; onHome: () => void; coach: React.ReactNode;
}) {
  const run = st.run!;
  const avg = run.history.length ? Math.round(run.history.reduce((a, r) => a + r.score, 0) / run.history.length) : 0;
  const bonus = multiplierBonus(run);
  const isBest = run.hits > 0 && run.hits >= st.best;
  const adOn = isAndroidApp() && isRunMultiplierAdOn() && canOfferMultiplier(st);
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
    setShareNote(outcome === "copied" ? "Link copied!" : outcome === "failed" ? "Couldn't share - try again." : null);
  }
  return (
    <div className="runs-card center">
      {coach}
      <div className="runs-caps">RUN OVER</div>
      <div className="runs-bignum">{run.hits} hits{run.continuesUsed ? ` ↻${run.continuesUsed}` : ""}</div>
      <div className="runs-gold">avg {avg}%{isBest ? " · New best!" : ` · Best ${st.best}`}</div>
      <div className="runs-strip">{emojiStrip(run)}</div>
      <div className="runs-coins">
        <div><b>Coins this run</b></div>
        <div>Run milestones +{run.milestoneCoins}{run.multiplierClaimed ? ` · ×3 bonus +${run.multiplierBonus}` : ""} · Classic progress +{run.classicCoins}</div>
        <div className="runs-small">Most in a row {run.maxInARow} · Max hearts {run.maxHearts} · Continues used {run.continuesUsed}/{MAX_CONTINUES}</div>
      </div>
      {adOn && bonus > 0 && (
        <>
          <button className="btn btn-primary" disabled={adBusy} onClick={watch}>{adBusy ? "Loading ad…" : `▶ Watch an ad · ×3 milestone coins: +${bonus} 🪙`}</button>
          <div className="runs-small">
            ×3 of your {run.milestoneCoins} milestone coins{run.milestoneCoins * (MULTIPLIER.factor - 1) > MULTIPLIER.maxBonus ? `, capped at +${MULTIPLIER.maxBonus}` : ""}. Classic progress and achievements are not multiplied.
          </div>
        </>
      )}
      {note && <div className="runs-note">{note}</div>}
      <button className="btn btn-secondary" onClick={share}>Share result</button>
      {shareNote && <div className="runs-note">{shareNote}</div>}
      <div className="runs-actions">
        <button className="btn btn-primary" onClick={onAgain}>Run again</button>
        <button className="btn btn-secondary" onClick={onHome}>Home</button>
      </div>
      <div className="runs-small">Best {st.best} · Clean best (no Continue) {st.cleanBest} · {wallet} 🪙</div>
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
  st: ClassicRunsSave; wallet: number; onStart: () => void; onResume: () => void; onHelp: () => void; onSkipTutorial: () => void; onAchievements: () => void; onHome: () => void;
}) {
  const { st } = props;
  const active = hasActiveRun(st);
  const showIntro = !st.tutorial.introSeen && !st.tutorial.skipped && !active;
  const done = RUN_ACHIEVEMENT_IDS.filter((id) => getUnlockedAchievementIds().includes(id)).length;
  return (
    <div className="runs-card">
      <div className="runs-start-head">
        <button className="runs-link" onClick={props.onHome} aria-label="Back to home">← Home</button>
        <div className="runs-tools"><SoundButton /><button className="runs-help" aria-label="How to play" onClick={props.onHelp}>?</button></div>
      </div>
      <h1 className="runs-title">Classic Run</h1>
      <p className="runs-tagline">How many shapes can you draw from memory in a row?</p>
      {showIntro ? (
        <div className="runs-intro">
          <div className="runs-intro-steps" aria-label="See, remember, draw, score">
            <div className="istep"><span>👀</span>See</div><div className="iarrow">→</div>
            <div className="istep"><span>🧠</span>Remember</div><div className="iarrow">→</div>
            <div className="istep"><span>✏️</span>Draw</div><div className="iarrow">→</div>
            <div className="istep"><span>🎯</span>{HIT_THRESHOLD}%+</div>
          </div>
          <div className="runs-intro-hearts">♥ ♥ ♥ <span className="extra">♡ ♡</span><span className="sub">Start with 3 hearts · a miss costs one · 5 in a row adds one (up to 5)</span></div>
          <button className="btn btn-primary runs-big" onClick={props.onStart}>▶ Play the tutorial run</button>
          <button className="runs-link" onClick={props.onSkipTutorial}>Skip tutorial</button>
        </div>
      ) : (
        <>
          <div className="runs-wallet">🪙 {props.wallet} · Best {st.best} · Clean best {st.cleanBest}</div>
          {active && (
            <button className="btn runs-resume runs-big" onClick={props.onResume}>
              ↻ Resume run · {st.run!.hits} hits · {"♥".repeat(Math.max(0, st.run!.hearts))} · {continuesLeft(st.run!)} Continue{continuesLeft(st.run!) === 1 ? "" : "s"} left
            </button>
          )}
          <button className={`btn ${active ? "btn-secondary" : "btn-primary runs-big"}`} onClick={props.onStart}>{active ? "Start a new run" : "▶ Start run"}</button>
        </>
      )}
      <button className="btn btn-secondary" onClick={props.onAchievements}>🏆 Run achievements · {done}/{RUN_ACHIEVEMENT_IDS.length}</button>
    </div>
  );
}

// ---------------- overlays ----------------
function Coach({ step, onOk, onSkip }: { step: RunTutorialStep; onOk: () => void; onSkip: () => void }) {
  return (
    <div className="runs-coach" role="status">
      <div className="runs-coach-text">{TUTORIAL_TEXT[step]}</div>
      <div className="runs-coach-actions"><button className="btn btn-primary btn-compact" onClick={onOk}>Got it</button><button className="runs-link" onClick={onSkip}>Skip tutorial</button></div>
    </div>
  );
}

function HowToPlay({ onClose, onReplay }: { onClose: () => void; onReplay: () => void }) {
  return (
    <div className="runs-modal" role="dialog" aria-modal="true" aria-labelledby="runs-htp-title" onClick={onClose}>
      <div className="runs-modal-box" onClick={(e) => e.stopPropagation()}>
        <h2 id="runs-htp-title">How to play Classic Run</h2>
        <ul className="runs-htp">
          <li><b>👀 Memorize</b> the shape. It disappears after a moment.</li>
          <li><b>✏️ Draw it</b> from memory, then tap <b>Done</b>.</li>
          <li><b>🎯 {HIT_THRESHOLD}% or more is a Hit.</b> Below that you lose a heart.</li>
          <li><b>♥ Start with {START_HEARTS} hearts, hold up to {MAX_HEARTS}.</b> The run ends when they are all gone.</li>
          <li><b>💗 {HEAL_EVERY} Hits in a row</b> add one heart, up to {MAX_HEARTS}. A miss resets only this streak.</li>
          <li><b>🪙 Coin milestones</b> count all your Hits in the run: +15 at 5, +30 at 10, +45 at 15, +60 at 20, +75 at 25, +90 at 30, then +{MILESTONE_AFTER_30.coins} every {MILESTONE_AFTER_30.every} Hits (up to {DAILY_MILESTONE_CAP} a day). A miss never resets them.</li>
          <li><b>📈 Shapes get harder</b> as your Hits grow. After a miss, the next shape is easier.</li>
          <li><b>⭐ Classic shapes</b> in a run count for your Classic map too, and pay their star coins when you complete them or improve their stars.</li>
          <li><b>↻ Continue</b> up to {MAX_CONTINUES} times per run when you run out: +{CONTINUE.hearts} hearts for an ad (where available), or {CONTINUE.prices.join(" / ")} coins.</li>
          <li><b>▶ ×3</b> at the end of a run triples your milestone coins (max +{MULTIPLIER.maxBonus}) for one ad, where available.</li>
          <li><b>🏆 Score = Hits.</b> Your Best counts every run; runs with a Continue are marked ↻. <b>Clean best</b> counts only runs without one.</li>
          <li><b>🏅 Classic Run achievements</b> are collected at the end of a run.</li>
          <li><b>⏸ Pause</b> keeps your run. Resume picks up exactly where you left off. 🔊 mutes or unmutes sound.</li>
        </ul>
        <div className="runs-actions">
          <button className="btn btn-secondary" onClick={onReplay}>Replay tutorial</button>
          <button className="btn btn-primary" autoFocus onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}

function ConfirmDialog({ c, onKeep, onLeave }: { c: NonNullable<Confirm>; onKeep: () => void; onLeave: () => void }) {
  return (
    <div className="runs-modal" role="alertdialog" aria-modal="true" aria-labelledby="runs-cf-title">
      <div className="runs-modal-box center">
        <h2 id="runs-cf-title">{c.title}</h2>
        <p className="runs-cf-body">{c.body}</p>
        <button className="btn btn-primary runs-big" autoFocus onClick={onKeep}>{c.keep}</button>
        <button className="runs-link danger" onClick={onLeave}>{c.leave}</button>
      </div>
    </div>
  );
}

