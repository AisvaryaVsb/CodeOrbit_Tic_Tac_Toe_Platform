import crypto from 'node:crypto';
import { AchievementDefinition, GameRecord } from '../types/index.js';
import { repository } from './repository.js';

export const ACHIEVEMENT_CATALOG: AchievementDefinition[] = [
  {
    type: 'FIRST_VICTORY',
    title: 'First Victory',
    description: 'Win your very first game of XO Intelligence.',
    icon: 'Trophy',
    category: 'victory',
  },
  {
    type: 'FIVE_WIN_STREAK',
    title: 'Five Wins in a Row',
    description: 'Achieve a winning streak of 5 consecutive matches.',
    icon: 'Flame',
    category: 'streak',
  },
  {
    type: 'AI_CHALLENGER',
    title: 'AI Challenger',
    description: 'Play at least 5 games against the computer AI.',
    icon: 'Bot',
    category: 'ai',
  },
  {
    type: 'STRATEGIC_MASTER',
    title: 'Strategic Master',
    description: 'Defeat the Medium AI or solve 3 tactical challenges.',
    icon: 'Brain',
    category: 'mastery',
  },
  {
    type: 'UNBEATABLE_CHAMPION',
    title: 'Unbeatable Champion',
    description: 'Hold the Hard AI to a draw (or win!) 3 times.',
    icon: 'ShieldCheck',
    category: 'ai',
  },
  {
    type: 'DEDICATED_PLAYER',
    title: 'Dedicated Strategist',
    description: 'Complete 10 total games across any mode.',
    icon: 'Award',
    category: 'mastery',
  },
];

export const achievementService = {
  async evaluateAndUnlockForUser(userId: string): Promise<AchievementDefinition[]> {
    const games = await repository.listGamesByUser(userId);
    const completed = games
      .filter((g) => g.status === 'completed')
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

    const attempts = await repository.listChallengeAttemptsByUser(userId);
    const solvedChallengeIds = new Set(attempts.filter((a) => a.solved).map((a) => a.challengeId));

    const wins = completed.filter((g) => g.resultForUser === 'win').length;
    const aiGames = completed.filter((g) => g.mode === 'human-vs-ai').length;
    const mediumWins = completed.filter(
      (g) => g.mode === 'human-vs-ai' && g.difficulty === 'medium' && g.resultForUser === 'win',
    ).length;
    const hardDrawsOrWins = completed.filter(
      (g) =>
        g.mode === 'human-vs-ai' &&
        g.difficulty === 'hard' &&
        (g.resultForUser === 'draw' || g.resultForUser === 'win'),
    ).length;

    let currentStreak = 0;
    let longestStreak = 0;
    for (const g of completed) {
      if (g.resultForUser === 'win') {
        currentStreak++;
        if (currentStreak > longestStreak) longestStreak = currentStreak;
      } else if (g.resultForUser === 'loss') {
        currentStreak = 0;
      }
    }

    const toUnlock: string[] = [];
    if (wins >= 1) toUnlock.push('FIRST_VICTORY');
    if (longestStreak >= 5) toUnlock.push('FIVE_WIN_STREAK');
    if (aiGames >= 5) toUnlock.push('AI_CHALLENGER');
    if (mediumWins >= 1 || solvedChallengeIds.size >= 3) toUnlock.push('STRATEGIC_MASTER');
    if (hardDrawsOrWins >= 3) toUnlock.push('UNBEATABLE_CHAMPION');
    if (completed.length >= 10) toUnlock.push('DEDICATED_PLAYER');

    const newlyUnlocked: AchievementDefinition[] = [];
    const now = new Date().toISOString();

    for (const type of toUnlock) {
      const unlocked = await repository.unlockAchievement({
        id: crypto.randomUUID(),
        userId,
        type,
        unlockedAt: now,
      });
      if (unlocked) {
        const def = ACHIEVEMENT_CATALOG.find((a) => a.type === type);
        if (def) newlyUnlocked.push(def);
      }
    }

    return newlyUnlocked;
  },

  async getUserAchievements(userId: string) {
    const unlocked = await repository.listAchievementsByUser(userId);
    const unlockedMap = new Map(unlocked.map((a) => [a.type, a.unlockedAt]));

    return ACHIEVEMENT_CATALOG.map((def) => ({
      ...def,
      unlocked: unlockedMap.has(def.type),
      unlockedAt: unlockedMap.get(def.type) ?? null,
    }));
  },
};
