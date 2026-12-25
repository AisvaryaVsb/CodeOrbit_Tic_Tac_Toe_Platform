import { Difficulty } from '../types/index.js';
import { repository } from './repository.js';

export interface SmartRecommendation {
  id: string;
  title: string;
  message: string;
  actionLabel: string;
  actionRoute: string;
}

export const analyticsService = {
  async getUserAnalytics(userId: string) {
    const games = await repository.listGamesByUser(userId);
    const completed = games
      .filter((g) => g.status === 'completed')
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

    const totalGames = completed.length;
    const totalWins = completed.filter((g) => g.resultForUser === 'win').length;
    const totalLosses = completed.filter((g) => g.resultForUser === 'loss').length;
    const totalDraws = completed.filter((g) => g.resultForUser === 'draw').length;

    const winRate = totalGames > 0 ? Number(((totalWins / totalGames) * 100).toFixed(1)) : 0;
    const drawPercentage =
      totalGames > 0 ? Number(((totalDraws / totalGames) * 100).toFixed(1)) : 0;

    let currentStreak = 0;
    let longestStreak = 0;
    for (const g of completed) {
      if (g.resultForUser === 'win') {
        currentStreak++;
        if (currentStreak > longestStreak) longestStreak = currentStreak;
      } else {
        currentStreak = 0;
      }
    }

    const totalDurationMs = completed.reduce((acc, g) => acc + (g.durationMs || 0), 0);
    const averageDurationSec =
      totalGames > 0 ? Number((totalDurationMs / totalGames / 1000).toFixed(1)) : 0;

    // Difficulty frequency & stats
    const difficultyBuckets: Record<
      Difficulty,
      { difficulty: string; games: number; wins: number; draws: number; losses: number; winRate: number }
    > = {
      easy: { difficulty: 'Easy', games: 0, wins: 0, draws: 0, losses: 0, winRate: 0 },
      medium: { difficulty: 'Medium', games: 0, wins: 0, draws: 0, losses: 0, winRate: 0 },
      hard: { difficulty: 'Hard', games: 0, wins: 0, draws: 0, losses: 0, winRate: 0 },
    };

    for (const g of completed) {
      if (g.mode === 'human-vs-ai' && g.difficulty) {
        const bucket = difficultyBuckets[g.difficulty];
        bucket.games++;
        if (g.resultForUser === 'win') bucket.wins++;
        else if (g.resultForUser === 'draw') bucket.draws++;
        else if (g.resultForUser === 'loss') bucket.losses++;
      }
    }

    let mostFrequentDifficulty: string = 'None yet';
    let maxDiffGames = 0;
    for (const key of ['easy', 'medium', 'hard'] as Difficulty[]) {
      const b = difficultyBuckets[key];
      b.winRate = b.games > 0 ? Number(((b.wins / b.games) * 100).toFixed(1)) : 0;
      if (b.games > maxDiffGames) {
        maxDiffGames = b.games;
        mostFrequentDifficulty = b.difficulty;
      }
    }

    // Performance over time (last 12 games rolling win rate)
    let runningWins = 0;
    const performanceOverTime = completed.slice(-15).map((g, idx) => {
      if (g.resultForUser === 'win') runningWins++;
      const count = idx + 1;
      return {
        gameLabel: `#${count}`,
        date: g.createdAt.slice(0, 10),
        result: g.resultForUser,
        winRate: Number(((runningWins / count) * 100).toFixed(1)),
        durationSec: Number(((g.durationMs || 0) / 1000).toFixed(1)),
      };
    });

    // Smart Recommendations derived from actual gameplay & mistakes
    const recommendations: SmartRecommendation[] = [];
    const totalMistakes = completed.reduce(
      (acc, g) => acc + g.moves.filter((m) => !m.isAI && m.isMistake).length,
      0,
    );

    if (totalGames === 0) {
      recommendations.push({
        id: 'rec-start',
        title: 'Play Your First Match',
        message: 'Start a quick game on Easy mode to learn how winning lines work.',
        actionLabel: 'Play Easy Mode',
        actionRoute: '/play',
      });
    } else {
      if (difficultyBuckets.easy.winRate >= 70 && difficultyBuckets.medium.games < 2) {
        recommendations.push({
          id: 'rec-step-up',
          title: 'Ready for Medium Difficulty',
          message: `You are winning ${difficultyBuckets.easy.winRate}% of your Easy matches. Try Medium to test your strategy!`,
          actionLabel: 'Try Medium AI',
          actionRoute: '/play',
        });
      }
      if (totalMistakes > 0) {
        recommendations.push({
          id: 'rec-mistakes',
          title: 'Review Missed Opportunities',
          message: `We noticed ${totalMistakes} move${totalMistakes > 1 ? 's' : ''} in recent games where a stronger square was open. Replay a match to see why.`,
          actionLabel: 'Open Game History',
          actionRoute: '/history',
        });
      }
      if (difficultyBuckets.hard.games > 0 && difficultyBuckets.hard.draws === 0 && difficultyBuckets.hard.wins === 0) {
        recommendations.push({
          id: 'rec-hard-tip',
          title: 'Aim for Center & Corners vs Hard AI',
          message: 'Hard AI never makes a mistake. Taking the center square or a corner first helps you force a draw.',
          actionLabel: 'Practice in Challenges',
          actionRoute: '/challenges',
        });
      }
      if (recommendations.length === 0) {
        recommendations.push({
          id: 'rec-challenges',
          title: 'Sharpen Your Tactics',
          message: 'Test your pattern recognition with quick tactical board puzzles in Challenge Mode.',
          actionLabel: 'Open Challenges',
          actionRoute: '/challenges',
        });
      }
    }

    return {
      summary: {
        totalGames,
        totalWins,
        totalLosses,
        totalDraws,
        winRate,
        drawPercentage,
        currentStreak,
        longestStreak,
        averageDurationSec,
        mostFrequentDifficulty,
      },
      charts: {
        outcomeDistribution: [
          { name: 'Wins', value: totalWins, color: '#14b8a6' },
          { name: 'Draws', value: totalDraws, color: '#6366f1' },
          { name: 'Losses', value: totalLosses, color: '#f43f5e' },
        ],
        performanceOverTime,
        difficultyComparison: [
          difficultyBuckets.easy,
          difficultyBuckets.medium,
          difficultyBuckets.hard,
        ],
      },
      recentMatches: [...completed].reverse().slice(0, 6),
      recommendations,
    };
  },

  async getLeaderboard() {
    const users = await repository.listUsers();
    const games = await repository.listAllCompletedGames();
    const achievements = await Promise.all(
      users.map(async (u) => ({
        userId: u.id,
        count: (await repository.listAchievementsByUser(u.id)).length,
      })),
    );
    const achMap = new Map(achievements.map((a) => [a.userId, a.count]));

    const entries = users
      .map((u) => {
        const userGames = games
          .filter((g) => g.userId === u.id)
          .sort((a, b) => a.createdAt.localeCompare(b.createdAt));

        const totalGames = userGames.length;
        const wins = userGames.filter((g) => g.resultForUser === 'win').length;
        const draws = userGames.filter((g) => g.resultForUser === 'draw').length;
        const losses = userGames.filter((g) => g.resultForUser === 'loss').length;
        const winRate = totalGames > 0 ? Number(((wins / totalGames) * 100).toFixed(1)) : 0;

        let streak = 0;
        let longestStreak = 0;
        for (const g of userGames) {
          if (g.resultForUser === 'win') {
            streak++;
            if (streak > longestStreak) longestStreak = streak;
          } else {
            streak = 0;
          }
        }

        return {
          userId: u.id,
          username: u.username,
          displayName: u.profile.displayName,
          avatarColor: u.profile.avatarColor,
          isGuest: u.isGuest,
          totalGames,
          wins,
          draws,
          losses,
          winRate,
          longestStreak,
          achievementsCount: achMap.get(u.id) ?? 0,
        };
      })
      .filter((e) => e.totalGames > 0);

    return {
      byWinRate: [...entries].sort(
        (a, b) => b.winRate - a.winRate || b.wins - a.wins || b.totalGames - a.totalGames,
      ),
      byMostGames: [...entries].sort((a, b) => b.totalGames - a.totalGames || b.wins - a.wins),
      byStreak: [...entries].sort((a, b) => b.longestStreak - a.longestStreak || b.winRate - a.winRate),
    };
  },
};
