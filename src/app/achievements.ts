import { starRatingForScore } from "./constants";
import { getAllShapes } from "../content/contentRepository";
import { getLegacyVisitStreakBest } from "../services/dailyStreakStore";
import { normalizeStreak } from "./drawingStreak";
import { getSaveData } from "../services/saveStore";
import { normalizeRunsSave, type RunLifetime } from "../runs/runSaveModel";
import { getSharedChallengesCount } from "../services/sharedChallengesStore";
import { getTotalCompletedCount, type ShapeChallengeProgress } from "../services/shapeChallengeProgress";

export type AchievementStats = {
  fiveStarCount: number;
  aboveNinetyCount: number;
  hasHundredScore: boolean;
  unlockedShapesCount: number;
  totalShapesCount: number;
  hasCompletedFirst: boolean;
  /**
   * 0.59.0: the streak achievements' progress = max(the frozen pre-0.59 visit-streak best, the best Drawing Streak).
   * Only the Drawing Streak moves it from now on; the legacy value is a floor, so no progress ever goes backwards.
   */
  bestStreak: number;
  sharedChallengesCount: number;
  /** 0.61.0 Classic Runs lifetime stats (progress.classicRuns.lifetime; zeros for players who never ran). */
  runs: RunLifetime;
};

export type Achievement = {
  id: string;
  icon: string;
  name: string;
  description: string;
  coinReward: number;
  target: number;
  currentValue: (stats: AchievementStats) => number;
};

export function computeAchievementStats(progress: ShapeChallengeProgress): AchievementStats {
  const scores = Object.values(progress.bestScores);
  const unlockedShapesCount = getTotalCompletedCount(progress);
  return {
    fiveStarCount: scores.filter((s) => starRatingForScore(s) === 5).length,
    aboveNinetyCount: scores.filter((s) => s >= 90).length,
    hasHundredScore: scores.some((s) => s === 100),
    unlockedShapesCount,
    totalShapesCount: getAllShapes().length,
    hasCompletedFirst: unlockedShapesCount >= 1,
    // Read straight from the save (not drawingStreakStore), so the streak store can pay achievements without a cycle.
    bestStreak: Math.max(getLegacyVisitStreakBest(), normalizeStreak(getSaveData().progress.drawingStreak).best),
    sharedChallengesCount: getSharedChallengesCount(),
    runs: normalizeRunsSave(getSaveData().progress.classicRuns).lifetime,
  };
}

export function isAchievementUnlocked(achievement: Achievement, stats: AchievementStats): boolean {
  return achievement.currentValue(stats) >= achievement.target;
}

export function achievementProgressPercent(achievement: Achievement, stats: AchievementStats): number {
  const current = Math.min(achievement.currentValue(stats), achievement.target);
  return Math.round((current / achievement.target) * 100);
}

export function achievementProgressLabel(achievement: Achievement, stats: AchievementStats): string {
  const current = Math.min(achievement.currentValue(stats), achievement.target);
  return `${current} of ${achievement.target}`;
}

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: "first-steps",
    icon: "🌟",
    name: "First Steps",
    description: "Complete your first challenge",
    coinReward: 50,
    target: 1,
    currentValue: (s) => (s.hasCompletedFirst ? 1 : 0),
  },
  {
    id: "perfect-start",
    icon: "⭐",
    name: "Perfect Start",
    description: "Earn your first 5-star rating",
    coinReward: 100,
    target: 1,
    currentValue: (s) => s.fiveStarCount,
  },
  {
    id: "perfect-x3",
    icon: "⭐⭐⭐⭐⭐",
    name: "Perfect x3",
    description: "3 challenges with 5 stars",
    coinReward: 150,
    target: 3,
    currentValue: (s) => s.fiveStarCount,
  },
  {
    id: "perfect-x5",
    icon: "⭐⭐⭐⭐⭐",
    name: "Perfect x5",
    description: "5 challenges with 5 stars",
    coinReward: 250,
    target: 5,
    currentValue: (s) => s.fiveStarCount,
  },
  {
    id: "perfect-x10",
    icon: "⭐⭐⭐⭐⭐",
    name: "Perfect x10",
    description: "10 challenges with 5 stars",
    coinReward: 500,
    target: 10,
    currentValue: (s) => s.fiveStarCount,
  },
  {
    id: "perfect-x25",
    icon: "⭐⭐⭐⭐⭐",
    name: "Perfect x25",
    description: "25 challenges with 5 stars",
    coinReward: 1000,
    target: 25,
    currentValue: (s) => s.fiveStarCount,
  },
  {
    id: "perfect-x50",
    icon: "⭐⭐⭐⭐⭐",
    name: "Perfect x50",
    description: "50 challenges with 5 stars",
    coinReward: 2000,
    target: 50,
    currentValue: (s) => s.fiveStarCount,
  },
  {
    id: "precision",
    icon: "🎖️",
    name: "Precision",
    description: "10 scores above 90%",
    coinReward: 250,
    target: 10,
    currentValue: (s) => s.aboveNinetyCount,
  },
  {
    id: "expert",
    icon: "🎯",
    name: "Expert",
    description: "25 scores above 90%",
    coinReward: 700,
    target: 25,
    currentValue: (s) => s.aboveNinetyCount,
  },
  {
    id: "perfection",
    icon: "💎",
    name: "Perfection",
    description: "Score 100% on any shape",
    coinReward: 500,
    target: 1,
    currentValue: (s) => (s.hasHundredScore ? 1 : 0),
  },
  {
    id: "explorer",
    icon: "🧭",
    name: "Explorer",
    description: "Unlock 10 shapes",
    coinReward: 200,
    target: 10,
    currentValue: (s) => s.unlockedShapesCount,
  },
  {
    id: "collector",
    icon: "🧩",
    name: "Collector",
    description: "Unlock 25 shapes",
    coinReward: 500,
    target: 25,
    currentValue: (s) => s.unlockedShapesCount,
  },
  {
    id: "painter",
    icon: "🧩",
    name: "Painter",
    description: "Unlock 50 shapes",
    coinReward: 1000,
    target: 50,
    currentValue: (s) => s.unlockedShapesCount,
  },
  {
    id: "master-explorer",
    icon: "🧩",
    name: "Master Explorer",
    description: "Unlock every shape",
    coinReward: 3000,
    target: getAllShapes().length,
    currentValue: (s) => s.unlockedShapesCount,
  },
  {
    id: "streak-3",
    icon: "🔥",
    name: "3-Day Streak",
    description: "Reach a 3-day Drawing Streak",
    coinReward: 100,
    target: 3,
    currentValue: (s) => s.bestStreak,
  },
  {
    id: "streak-7",
    icon: "🔥",
    name: "7-Day Streak",
    description: "Reach a 7-day Drawing Streak",
    coinReward: 250,
    target: 7,
    currentValue: (s) => s.bestStreak,
  },
  {
    id: "streak-14",
    icon: "🔥",
    name: "14-Day Streak",
    description: "Reach a 14-day Drawing Streak",
    coinReward: 500,
    target: 14,
    currentValue: (s) => s.bestStreak,
  },
  {
    id: "streak-30",
    icon: "🔥",
    name: "30-Day Streak",
    description: "Reach a 30-day Drawing Streak",
    coinReward: 1200,
    target: 30,
    currentValue: (s) => s.bestStreak,
  },
  {
    id: "streak-100",
    icon: "🔥",
    name: "100-Day Streak",
    description: "Reach a 100-day Drawing Streak",
    coinReward: 5000,
    target: 100,
    currentValue: (s) => s.bestStreak,
  },
  {
    id: "share-1",
    icon: "🤝",
    name: "First Invite",
    description: "Share 1 challenge with a friend",
    coinReward: 100,
    target: 1,
    currentValue: (s) => s.sharedChallengesCount,
  },
  {
    id: "share-3",
    icon: "🤝",
    name: "Challenge Sender",
    description: "Share 3 challenges with friends",
    coinReward: 300,
    target: 3,
    currentValue: (s) => s.sharedChallengesCount,
  },
  {
    id: "share-10",
    icon: "🤝",
    name: "Friendly Challenger",
    description: "Share 10 challenges with friends",
    coinReward: 500,
    target: 10,
    currentValue: (s) => s.sharedChallengesCount,
  },
  {
    id: "share-25",
    icon: "🤝",
    name: "Viral Player",
    description: "Share 25 challenges with friends",
    coinReward: 1000,
    target: 25,
    currentValue: (s) => s.sharedChallengesCount,
  },
  {
    id: "share-50",
    icon: "🤝",
    name: "CYDI Ambassador",
    description: "Share 50 challenges with friends",
    coinReward: 2500,
    target: 50,
    currentValue: (s) => s.sharedChallengesCount,
  },
  // 0.61.0 Classic Runs (owner-approved Phase 1 proposal: 13 one-time rewards, 5,500 coins in total). None of these
  // ids has a MEGA_CARDS entry, so they unlock no Mega card (megaShapeLibrary.ts) - deliberately.
  { id: "run-first", icon: "🏁", name: "First Run", description: "Finish your first Classic Run", coinReward: 50, target: 1, currentValue: (s) => s.runs.runsFinished },
  { id: "run-hits-10", icon: "🎯", name: "Into the Groove", description: "Score 10 hits in one Classic Run", coinReward: 100, target: 10, currentValue: (s) => s.runs.bestRun },
  { id: "run-hits-25", icon: "🎯", name: "Run Rhythm", description: "Score 25 hits in one Classic Run", coinReward: 250, target: 25, currentValue: (s) => s.runs.bestRun },
  { id: "run-hits-50", icon: "🏃", name: "Marathon Mind", description: "Score 50 hits in one Classic Run", coinReward: 500, target: 50, currentValue: (s) => s.runs.bestRun },
  { id: "run-hits-100", icon: "💯", name: "Centurion", description: "Score 100 hits in one Classic Run", coinReward: 1500, target: 100, currentValue: (s) => s.runs.bestRun },
  { id: "run-pure-25", icon: "🕊️", name: "Pure Run", description: "Reach 25 hits in a run before using any Continue", coinReward: 400, target: 25, currentValue: (s) => s.runs.bestCleanRun },
  { id: "run-row-10", icon: "⚡", name: "In the Zone", description: "Hit 10 shapes in a row in a Classic Run", coinReward: 150, target: 10, currentValue: (s) => s.runs.bestInARow },
  { id: "run-row-25", icon: "⚡", name: "Flawless Flow", description: "Hit 25 shapes in a row in a Classic Run", coinReward: 600, target: 25, currentValue: (s) => s.runs.bestInARow },
  { id: "run-hearts-5", icon: "💗", name: "Full Heart", description: "Reach 5 hearts in a Classic Run", coinReward: 150, target: 1, currentValue: (s) => (s.runs.reachedFiveHearts ? 1 : 0) },
  { id: "run-expert-10", icon: "🖋️", name: "Master Stroke", description: "Hit 10 of the hardest shapes in Classic Runs", coinReward: 300, target: 10, currentValue: (s) => s.runs.tier5Hits },
  { id: "run-comeback", icon: "↻", name: "Comeback", description: "Score 10 more hits after a Continue", coinReward: 200, target: 10, currentValue: (s) => s.runs.bestAfterContinue },
  { id: "run-total-250", icon: "🧠", name: "Seasoned Runner", description: "Score 250 hits across all Classic Runs", coinReward: 300, target: 250, currentValue: (s) => s.runs.totalHits },
  { id: "run-total-1000", icon: "👑", name: "Run Legend", description: "Score 1,000 hits across all Classic Runs", coinReward: 1000, target: 1000, currentValue: (s) => s.runs.totalHits },
];

/** 0.61.0: the Classic Runs achievements (shown under their own heading on the Achievements screen). */
export const RUN_ACHIEVEMENT_IDS: readonly string[] = ACHIEVEMENTS.filter((a) => a.id.startsWith("run-")).map((a) => a.id);

/** The achievements the Drawing Streak reaches (paid the moment a day counts, in any mode - services/achievementRewards.ts). */
export const STREAK_ACHIEVEMENT_IDS: readonly string[] = ["streak-3", "streak-7", "streak-14", "streak-30", "streak-100"];

/** Returns achievements that are now unlocked but weren't in `alreadyUnlockedIds`. */
export function findNewlyUnlockedAchievements(stats: AchievementStats, alreadyUnlockedIds: string[]): Achievement[] {
  return ACHIEVEMENTS.filter((a) => !alreadyUnlockedIds.includes(a.id) && isAchievementUnlocked(a, stats));
}
